"use client";

import { Progress, Skeleton, Typography } from "antd";
import type { TableProps } from "antd";
import { DataTable } from "@/lib/components/common/data-table";
import { useQuery } from "@/lib/hooks/use-collection";
import { studentAttendanceInCourse } from "@/lib/services/attendance-service";
import { activeEnrollmentsOfCourse } from "@/lib/services/enrollment-service";
import {
  attendancesRepo,
  enrollmentsRepo,
  sessionsRepo,
  studentProfilesRepo,
  usersRepo,
} from "@/lib/storage/db";
import { formatPercent } from "@/lib/utils/format";

interface RosterRow {
  /** = studentId */
  id: string;
  fullName: string;
  studentCode: string;
  email: string;
  phone: string;
  attended: number;
  totalSessions: number;
  rate: number;
}

/**
 * Danh sách học viên của một khoá kèm chuyên cần cá nhân.
 *
 * Được mount lại mỗi lần mở dòng mở rộng nên `courseId` cố định trong suốt
 * vòng đời của component — an toàn với `useQuery`.
 */
export function CourseRoster({ courseId }: { courseId: string }) {
  const { data: rows, loading } = useQuery<RosterRow[]>(
    () =>
      activeEnrollmentsOfCourse(courseId)
        .map((enrollment) => {
          const user = usersRepo.find(enrollment.studentId);
          const profile = studentProfilesRepo.findOne(
            (p) => p.userId === enrollment.studentId,
          );
          const summary = studentAttendanceInCourse(courseId, enrollment.studentId);
          return {
            id: enrollment.studentId,
            fullName: user?.fullName ?? "(không rõ)",
            studentCode: profile?.studentCode ?? "—",
            email: user?.email ?? "—",
            phone: user?.phone ?? "—",
            attended: summary.present + summary.late,
            totalSessions: summary.total,
            rate: summary.rate,
          };
        })
        .sort((a, b) => a.fullName.localeCompare(b.fullName, "vi")),
    [enrollmentsRepo, usersRepo, attendancesRepo, sessionsRepo, studentProfilesRepo],
    [],
  );

  const columns: TableProps<RosterRow>["columns"] = [
    {
      title: "Học viên",
      dataIndex: "fullName",
      render: (value: string, row) => (
        <div className="min-w-0">
          <div className="font-medium">{value}</div>
          <div className="text-xs text-black/45">{row.studentCode}</div>
        </div>
      ),
    },
    { title: "Email", dataIndex: "email" },
    { title: "Điện thoại", dataIndex: "phone" },
    {
      title: "Chuyên cần",
      dataIndex: "rate",
      width: 220,
      render: (_: number, row) =>
        row.totalSessions === 0 ? (
          <Typography.Text type="secondary">Chưa điểm danh</Typography.Text>
        ) : (
          <div className="flex items-center gap-2">
            <Progress
              percent={Math.round(row.rate * 100)}
              size="small"
              className="!mb-0 w-24"
              showInfo={false}
              strokeColor={row.rate >= 0.8 ? "#26a65b" : "#faad14"}
            />
            <span className="whitespace-nowrap text-sm">
              {formatPercent(row.rate)}{" "}
              <span className="text-black/45">
                ({row.attended}/{row.totalSessions} buổi)
              </span>
            </span>
          </div>
        ),
    },
  ];

  if (loading) return <Skeleton active paragraph={{ rows: 3 }} />;

  return (
    <div className="py-1">
      <Typography.Text strong className="mb-2 block">
        Danh sách học viên ({rows.length})
      </Typography.Text>
      <DataTable<RosterRow>
        data={rows}
        columns={columns}
        size="small"
        pagination={false}
        emptyText="Khoá học chưa có học viên nào đang theo học."
      />
    </div>
  );
}
