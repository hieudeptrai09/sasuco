"use client";

import {
  ClockCircleOutlined,
  EnvironmentOutlined,
  UserOutlined,
} from "@ant-design/icons";
import { Card, Typography } from "antd";
import { SessionStatusTag } from "@/lib/components/common/status-tag";
import type { SessionStatus } from "@/lib/types";
import { formatTimeRange } from "@/lib/utils/time";

/** Buổi học đã được nối sẵn tên khoá / giảng viên / phòng để hiển thị. */
export interface StudentSessionView {
  id: string;
  courseId: string;
  courseName: string;
  courseCode: string;
  date: string;
  startTime: string;
  endTime: string;
  status: SessionStatus;
  teacherName: string;
  roomLabel: string;
  topic?: string;
}

export function SessionCard({ session }: { session: StudentSessionView }) {
  const dimmed = session.status === "cancelled";

  return (
    <Card
      size="small"
      variant="outlined"
      className={dimmed ? "opacity-60" : undefined}
      styles={{ body: { padding: 10 } }}
    >
      <div className="flex items-center justify-between gap-2">
        <span className="flex items-center gap-1 text-sm font-semibold text-[#1668dc]">
          <ClockCircleOutlined />
          {formatTimeRange(session.startTime, session.endTime)}
        </span>
        <SessionStatusTag status={session.status} />
      </div>

      <Typography.Paragraph
        className="!mb-1 !mt-1.5 font-medium"
        ellipsis={{ rows: 2, tooltip: session.courseName }}
      >
        {session.courseName}
      </Typography.Paragraph>

      <div className="space-y-0.5 text-xs text-black/55">
        <div className="flex items-center gap-1.5">
          <UserOutlined />
          <span className="truncate">{session.teacherName}</span>
        </div>
        <div className="flex items-center gap-1.5">
          <EnvironmentOutlined />
          <span className="truncate">{session.roomLabel}</span>
        </div>
        {session.topic ? (
          <div className="truncate italic">Chủ đề: {session.topic}</div>
        ) : null}
      </div>
    </Card>
  );
}
