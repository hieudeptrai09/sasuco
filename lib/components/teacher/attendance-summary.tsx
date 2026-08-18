"use client";

import { Tag } from "antd";
import {
  ATTENDANCE_STATUS_COLOR,
  ATTENDANCE_STATUS_LABEL,
} from "@/lib/constants/labels";
import type { AttendanceSummary } from "@/lib/services/attendance-service";
import type { AttendanceStatus } from "@/lib/types";
import { formatPercent } from "@/lib/utils/format";

const ORDER: AttendanceStatus[] = ["present", "absent", "late", "excused"];

interface AttendanceSummaryTagsProps {
  summary: AttendanceSummary;
  /** Hiển thị thêm tỉ lệ chuyên cần ở cuối */
  showRate?: boolean;
}

/** Dải thẻ tóm tắt: có mặt / vắng / đi muộn / có phép. */
export function AttendanceSummaryTags({
  summary,
  showRate = true,
}: AttendanceSummaryTagsProps) {
  return (
    <div className="flex flex-wrap items-center gap-2">
      {ORDER.map((status) => (
        <Tag key={status} color={ATTENDANCE_STATUS_COLOR[status]}>
          {ATTENDANCE_STATUS_LABEL[status]}: <b>{summary[status]}</b>
        </Tag>
      ))}
      <Tag>
        Tổng: <b>{summary.total}</b>
      </Tag>
      {showRate ? (
        <span className="text-sm text-black/45">
          Chuyên cần: <b>{formatPercent(summary.rate)}</b>
        </span>
      ) : null}
    </div>
  );
}
