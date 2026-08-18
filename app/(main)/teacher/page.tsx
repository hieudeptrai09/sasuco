"use client";

import {
  CalendarOutlined,
  CheckSquareOutlined,
  ClockCircleOutlined,
  EnvironmentOutlined,
  LeftOutlined,
  RightOutlined,
  TeamOutlined,
} from "@ant-design/icons";
import { Button, Card, Empty, Skeleton, Tag, Typography } from "antd";
import Link from "next/link";
import { useMemo, useState } from "react";
import { PageHeader } from "@/lib/components/common/page-header";
import { SessionStatusTag } from "@/lib/components/common/status-tag";
import { StatCard } from "@/lib/components/dashboard/stat-card";
import { WEEKDAY_LABEL } from "@/lib/constants/labels";
import { useCollection } from "@/lib/hooks/use-collection";
import { useAuth } from "@/lib/providers/auth-provider";
import { byDateTime } from "@/lib/services/schedule-service";
import {
  coursesRepo,
  enrollmentsRepo,
  roomsRepo,
  sessionsRepo,
} from "@/lib/storage/db";
import type { ClassSession, DayOfWeek } from "@/lib/types";
import {
  DATE_FORMAT,
  ISO_DATE,
  dayjs,
  endOfWeekVN,
  startOfWeekVN,
  todayIso,
} from "@/lib/utils/date";
import { durationHours, formatTimeRange } from "@/lib/utils/time";

export default function TeacherSchedulePage() {
  const { user, status } = useAuth();
  const teacherId = user?.id ?? "";

  const [weekOffset, setWeekOffset] = useState(0);

  const { data: sessions, loading } = useCollection(sessionsRepo);
  const { data: courses } = useCollection(coursesRepo);
  const { data: rooms } = useCollection(roomsRepo);
  const { data: enrollments } = useCollection(enrollmentsRepo);

  const weekStart = startOfWeekVN(dayjs().add(weekOffset, "week"));
  const weekEnd = endOfWeekVN(dayjs().add(weekOffset, "week"));
  const fromIso = weekStart.format(ISO_DATE);
  const toIso = weekEnd.format(ISO_DATE);

  // Chỉ lấy buổi dạy của chính giảng viên đang đăng nhập
  const mySessions = useMemo(
    () =>
      teacherId
        ? sessions.filter((s) => s.teacherId === teacherId).sort(byDateTime)
        : [],
    [sessions, teacherId],
  );

  const weekSessions = useMemo(
    () => mySessions.filter((s) => s.date >= fromIso && s.date <= toIso),
    [mySessions, fromIso, toIso],
  );

  const courseById = useMemo(
    () => new Map(courses.map((c) => [c.id, c])),
    [courses],
  );

  const roomById = useMemo(() => new Map(rooms.map((r) => [r.id, r])), [rooms]);

  const enrolledByCourse = useMemo(() => {
    const map = new Map<string, number>();
    for (const e of enrollments) {
      if (e.status !== "active") continue;
      map.set(e.courseId, (map.get(e.courseId) ?? 0) + 1);
    }
    return map;
  }, [enrollments]);

  const myCourses = useMemo(
    () => (teacherId ? courses.filter((c) => c.teacherId === teacherId) : []),
    [courses, teacherId],
  );

  const activeCourseCount = useMemo(
    () =>
      myCourses.filter((c) => c.status === "open" || c.status === "running")
        .length,
    [myCourses],
  );

  const totalHours = useMemo(
    () =>
      Math.round(
        weekSessions
          .filter((s) => s.status !== "cancelled")
          .reduce((sum, s) => sum + durationHours(s.startTime, s.endTime), 0) *
          10,
      ) / 10,
    [weekSessions],
  );

  const days = useMemo(() => {
    const out: { iso: string; label: string; list: ClassSession[] }[] = [];
    for (let i = 0; i < 7; i += 1) {
      const d = weekStart.add(i, "day");
      const iso = d.format(ISO_DATE);
      out.push({
        iso,
        label: WEEKDAY_LABEL[d.day() as DayOfWeek] + ", " + d.format(DATE_FORMAT),
        list: weekSessions.filter((s) => s.date === iso),
      });
    }
    return out;
  }, [weekStart, weekSessions]);

  if (status === "loading" || loading) {
    return <Skeleton active paragraph={{ rows: 8 }} />;
  }

  const today = todayIso();
  const weekLabel = weekStart.format(DATE_FORMAT) + " – " + weekEnd.format(DATE_FORMAT);
  const completedCount = weekSessions.filter(
    (s) => s.status === "completed",
  ).length;

  return (
    <div>
      <PageHeader
        title="Lịch dạy của tôi"
        subtitle={
          <>
            Tuần {weekLabel}
            {weekOffset === 0 ? (
              <Tag color="blue" className="ml-2">
                Tuần hiện tại
              </Tag>
            ) : null}
          </>
        }
        extra={
          <>
            <Button
              icon={<LeftOutlined />}
              onClick={() => setWeekOffset((v) => v - 1)}
            >
              Tuần trước
            </Button>
            <Button
              type={weekOffset === 0 ? "primary" : "default"}
              icon={<CalendarOutlined />}
              onClick={() => setWeekOffset(0)}
            >
              Tuần này
            </Button>
            <Button
              onClick={() => setWeekOffset((v) => v + 1)}
              iconPosition="end"
              icon={<RightOutlined />}
            >
              Tuần sau
            </Button>
          </>
        }
      />

      <div className="mb-4 grid gap-3 sm:grid-cols-3">
        <StatCard
          title="Số buổi dạy tuần này"
          value={weekSessions.length}
          suffix="buổi"
          prefix={<CalendarOutlined />}
          footer={"Trong đó " + completedCount + " buổi đã hoàn thành"}
        />
        <StatCard
          title="Tổng số giờ dạy"
          value={totalHours}
          suffix="giờ"
          prefix={<ClockCircleOutlined />}
          accent="#faad14"
          footer="Không tính các buổi đã huỷ"
        />
        <StatCard
          title="Khoá đang phụ trách"
          value={activeCourseCount}
          suffix="khoá"
          prefix={<TeamOutlined />}
          accent="#26a65b"
          footer={"Trên tổng " + myCourses.length + " khoá được phân công"}
        />
      </div>

      {weekSessions.length === 0 ? (
        <Card variant="outlined">
          <Empty description={"Tuần " + weekLabel + " bạn không có buổi dạy nào."} />
        </Card>
      ) : (
        <div className="space-y-3">
          {days.map((day) => {
            const isToday = day.iso === today;
            return (
              <Card
                key={day.iso}
                variant="outlined"
                className={isToday ? "!border-[#1668dc]" : undefined}
                styles={{ body: { padding: 16 } }}
                title={
                  <span className="flex flex-wrap items-center gap-2">
                    <span className={isToday ? "text-[#1668dc]" : undefined}>
                      {day.label}
                    </span>
                    {isToday ? <Tag color="blue">Hôm nay</Tag> : null}
                    <span className="text-xs font-normal text-black/45">
                      {day.list.length > 0
                        ? day.list.length + " buổi"
                        : "Không có buổi dạy"}
                    </span>
                  </span>
                }
              >
                {day.list.length === 0 ? (
                  <Typography.Text type="secondary">
                    Bạn được nghỉ trong ngày này.
                  </Typography.Text>
                ) : (
                  <div className="space-y-2">
                    {day.list.map((session) => {
                      const course = courseById.get(session.courseId);
                      const room = roomById.get(session.roomId);
                      const count = enrolledByCourse.get(session.courseId) ?? 0;

                      return (
                        <div
                          key={session.id}
                          className="flex flex-wrap items-center gap-x-4 gap-y-2 rounded-lg border border-black/8 px-3 py-2"
                        >
                          <div className="w-32 shrink-0 font-mono text-sm font-medium">
                            {formatTimeRange(session.startTime, session.endTime)}
                          </div>

                          <div className="min-w-40 flex-1">
                            <div className="font-medium">
                              {course
                                ? course.code + " — " + course.name
                                : "(khoá học không rõ)"}
                            </div>
                            {session.topic ? (
                              <div className="text-xs text-black/45">
                                Nội dung: {session.topic}
                              </div>
                            ) : null}
                          </div>

                          <div className="flex items-center gap-1 text-sm text-black/65">
                            <EnvironmentOutlined />
                            {room
                              ? room.code + " — " + room.name
                              : "(chưa rõ phòng)"}
                          </div>

                          <div className="flex items-center gap-1 text-sm text-black/65">
                            <TeamOutlined />
                            {count} học viên
                          </div>

                          <SessionStatusTag status={session.status} />

                          {session.status !== "cancelled" ? (
                            <Link href={`/teacher/attendance/${session.id}`}>
                              <Button
                                type="primary"
                                icon={<CheckSquareOutlined />}
                              >
                                Điểm danh
                              </Button>
                            </Link>
                          ) : null}
                        </div>
                      );
                    })}
                  </div>
                )}
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
}
