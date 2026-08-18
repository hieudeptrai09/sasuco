"use client";

import { ClockCircleOutlined } from "@ant-design/icons";
import { WEEKDAY_LABEL, WEEKDAY_ORDER } from "@/lib/constants/labels";
import type { WeeklySlot } from "@/lib/types";
import { formatTimeRange } from "@/lib/utils/time";

/** Sắp xếp lịch tuần theo thói quen Việt Nam: T2 → CN, rồi theo giờ. */
export function sortWeeklyPattern(slots: WeeklySlot[]): WeeklySlot[] {
  return [...slots].sort(
    (a, b) =>
      WEEKDAY_ORDER.indexOf(a.dayOfWeek) - WEEKDAY_ORDER.indexOf(b.dayOfWeek) ||
      a.startTime.localeCompare(b.startTime),
  );
}

/** ["Thứ hai 07:30 – 09:30", …] */
export function weeklyPatternLines(slots: WeeklySlot[]): string[] {
  return sortWeeklyPattern(slots).map(
    (slot) =>
      `${WEEKDAY_LABEL[slot.dayOfWeek]} ${formatTimeRange(slot.startTime, slot.endTime)}`,
  );
}

/** Một dòng gọn dùng trong bảng: "Thứ hai 07:30 – 09:30 · Thứ tư 07:30 – 09:30" */
export function weeklyPatternText(slots: WeeklySlot[]): string {
  const lines = weeklyPatternLines(slots);
  return lines.length > 0 ? lines.join(" · ") : "Chưa có lịch";
}

export function WeeklyPatternList({ slots }: { slots: WeeklySlot[] }) {
  const lines = weeklyPatternLines(slots);
  if (lines.length === 0) {
    return <span className="text-black/45">Chưa có lịch hằng tuần</span>;
  }
  return (
    <ul className="m-0 list-none space-y-0.5 p-0">
      {lines.map((line) => (
        <li key={line} className="flex items-center gap-1.5 text-black/65">
          <ClockCircleOutlined className="text-black/35" />
          <span>{line}</span>
        </li>
      ))}
    </ul>
  );
}
