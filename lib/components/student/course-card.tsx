"use client";

import {
  CalendarOutlined,
  CheckCircleOutlined,
  DollarOutlined,
  EnvironmentOutlined,
  UserOutlined,
  WarningOutlined,
} from "@ant-design/icons";
import { Alert, Button, Card, Progress, Tag, Tooltip, Typography } from "antd";
import { WeeklyPatternList } from "@/lib/components/student/weekly-pattern";
import { MSGF } from "@/lib/constants/messages";
import type { CourseWithStats } from "@/lib/services/course-service";
import { formatDate } from "@/lib/utils/date";
import { formatVnd } from "@/lib/utils/format";

/** Khoá đang mở, kèm các thông tin ràng buộc riêng của học viên đang xem. */
export interface OpenCourseView extends CourseWithStats {
  roomLabel: string;
  /** Đã có bản ghi đăng ký chưa huỷ */
  alreadyEnrolled: boolean;
  /** Tên khoá đang học bị trùng lịch, nếu có */
  clashCourseName: string | null;
}

/** Ngưỡng coi là "sắp đầy" */
const NEARLY_FULL_SEATS = 3;
const NEARLY_FULL_RATE = 0.8;
/** Trong bao nhiêu ngày trước khai giảng thì cảnh báo nguy cơ bị huỷ */
const AT_RISK_DAYS = 10;

export function CourseCard({
  course,
  onEnroll,
  submitting,
}: {
  course: OpenCourseView;
  onEnroll: (course: OpenCourseView) => void;
  submitting: boolean;
}) {
  const remaining = Math.max(course.maxStudents - course.enrolledCount, 0);
  const isFull = course.enrolledCount >= course.maxStudents;
  const nearlyFull =
    !isFull &&
    (remaining <= NEARLY_FULL_SEATS || course.fillRate >= NEARLY_FULL_RATE);
  const atRisk =
    course.isBelowMin &&
    course.daysToStart >= 0 &&
    course.daysToStart <= AT_RISK_DAYS;
  const missing = Math.max(course.minStudents - course.enrolledCount, 0);

  const blocked = course.alreadyEnrolled || isFull;
  const hint = course.alreadyEnrolled
    ? MSGF.alreadyEnrolled(course.name)
    : isFull
      ? MSGF.courseFull(course.enrolledCount, course.maxStudents)
      : course.clashCourseName
        ? MSGF.scheduleOverlapWithOwn(course.clashCourseName)
        : `Học phí ${formatVnd(course.fee)} — khai giảng ngày ${formatDate(course.startDate)}`;

  return (
    <Card
      hoverable={!blocked}
      variant="outlined"
      className="h-full"
      classNames={{ root: "flex flex-col", body: "flex grow flex-col" }}
      styles={{ body: { padding: 18 } }}
      title={
        <span className="block truncate font-semibold" title={course.name}>
          {course.name}
        </span>
      }
      extra={<Tag className="!mr-0 font-mono">{course.code}</Tag>}
    >
      <div className="mb-2 flex flex-wrap gap-1">
        {course.alreadyEnrolled ? (
          <Tag color="green" icon={<CheckCircleOutlined />}>
            Bạn đã đăng ký
          </Tag>
        ) : null}
        {isFull ? <Tag color="red">Đã đủ sĩ số</Tag> : null}
        {nearlyFull ? (
          <Tag color="orange">Sắp đầy — còn {remaining} chỗ</Tag>
        ) : null}
        {course.clashCourseName ? (
          <Tag color="volcano" icon={<WarningOutlined />}>
            Trùng lịch
          </Tag>
        ) : null}
      </div>

      <Typography.Paragraph
        type="secondary"
        className="!mb-3 text-sm"
        ellipsis={{ rows: 2, tooltip: course.description }}
      >
        {course.description || "Chưa có mô tả."}
      </Typography.Paragraph>

      <div className="mb-3 space-y-1 text-sm">
        <div className="flex items-center gap-1.5 text-black/65">
          <UserOutlined className="text-black/35" />
          <span className="truncate">{course.teacherName}</span>
        </div>
        <div className="flex items-center gap-1.5 text-black/65">
          <EnvironmentOutlined className="text-black/35" />
          <span className="truncate">{course.roomLabel}</span>
        </div>
        <WeeklyPatternList slots={course.weeklyPattern} />
        <div className="flex items-center gap-1.5 text-black/65">
          <CalendarOutlined className="text-black/35" />
          <span>
            {formatDate(course.startDate)} – {formatDate(course.endDate)}
          </span>
        </div>
        <div className="flex items-center gap-1.5 font-semibold text-[#d46b08]">
          <DollarOutlined />
          <span>{formatVnd(course.fee)}</span>
        </div>
      </div>

      <div className="mb-3">
        <div className="mb-0.5 flex items-center justify-between text-xs text-black/45">
          <span>Sĩ số</span>
          <span>
            {course.enrolledCount}/{course.maxStudents} · tối thiểu{" "}
            {course.minStudents}
          </span>
        </div>
        <Progress
          percent={Math.round(course.fillRate * 100)}
          strokeColor={isFull ? "#cf1322" : nearlyFull ? "#d46b08" : "#1668dc"}
          format={() => `${course.enrolledCount}/${course.maxStudents}`}
          size="small"
        />
      </div>

      {atRisk ? (
        <Alert
          type="warning"
          showIcon
          className="!mb-3"
          message={MSGF.daysUntilStartShort(course.daysToStart, missing)}
          description={`Khoá có thể bị huỷ nếu đến ngày khai giảng vẫn chưa đủ ${course.minStudents} học viên.`}
        />
      ) : null}

      <div className="mt-auto pt-1">
        <Tooltip title={hint}>
          {/* span bọc ngoài để tooltip vẫn hiện khi nút bị vô hiệu hoá */}
          <span className="block">
            <Button
              type="primary"
              block
              disabled={blocked}
              loading={submitting}
              onClick={() => onEnroll(course)}
            >
              {course.alreadyEnrolled
                ? "Đã đăng ký"
                : isFull
                  ? "Đã đủ sĩ số"
                  : "Đăng ký"}
            </Button>
          </span>
        </Tooltip>
      </div>
    </Card>
  );
}
