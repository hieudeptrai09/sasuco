"use client";

import { Tag } from "antd";

/** Xếp loại theo điểm tổng kết (thang 10), khớp với báo cáo của trung tâm. */
export function classifyGrade(total: number | null): string {
  if (total === null) return "—";
  if (total < 5) return "Yếu";
  if (total < 6.5) return "Trung bình";
  if (total < 8) return "Khá";
  if (total < 9) return "Giỏi";
  return "Xuất sắc";
}

const COLOR: Record<string, string> = {
  Yếu: "red",
  "Trung bình": "orange",
  Khá: "blue",
  Giỏi: "green",
  "Xuất sắc": "purple",
};

export function GradeClassTag({ total }: { total: number | null }) {
  const label = classifyGrade(total);
  if (total === null) return <span className="text-black/25">—</span>;
  return <Tag color={COLOR[label]}>{label}</Tag>;
}
