import dayjs, { type Dayjs } from "dayjs";
import "dayjs/locale/vi";
import isBetween from "dayjs/plugin/isBetween";
import isSameOrAfter from "dayjs/plugin/isSameOrAfter";
import isSameOrBefore from "dayjs/plugin/isSameOrBefore";
import weekday from "dayjs/plugin/weekday";
import localeData from "dayjs/plugin/localeData";

dayjs.extend(isBetween);
dayjs.extend(isSameOrAfter);
dayjs.extend(isSameOrBefore);
dayjs.extend(weekday);
dayjs.extend(localeData);
dayjs.locale("vi");

export { dayjs };
export type { Dayjs };

export const DATE_FORMAT = "DD/MM/YYYY";
export const DATE_TIME_FORMAT = "DD/MM/YYYY HH:mm";
export const ISO_DATE = "YYYY-MM-DD";

/** "2026-08-18" → "18/08/2026" */
export function formatDate(iso?: string | null): string {
  if (!iso) return "—";
  const d = dayjs(iso);
  return d.isValid() ? d.format(DATE_FORMAT) : "—";
}

export function formatDateTime(iso?: string | null): string {
  if (!iso) return "—";
  const d = dayjs(iso);
  return d.isValid() ? d.format(DATE_TIME_FORMAT) : "—";
}

export function toIsoDate(d: Dayjs | Date | string): string {
  return dayjs(d).format(ISO_DATE);
}

export function todayIso(): string {
  return dayjs().format(ISO_DATE);
}

/** Số ngày từ hôm nay tới ngày đích (âm nếu đã qua). */
export function daysUntil(iso: string, from: Dayjs = dayjs()): number {
  return dayjs(iso).startOf("day").diff(from.startOf("day"), "day");
}

/** Danh sách ngày ISO trong khoảng [start, end]. */
export function eachDateBetween(startIso: string, endIso: string): string[] {
  const out: string[] = [];
  let cur = dayjs(startIso).startOf("day");
  const end = dayjs(endIso).startOf("day");
  // Chặn vòng lặp vô hạn nếu dữ liệu sai
  let guard = 0;
  while (cur.isSameOrBefore(end) && guard < 2000) {
    out.push(cur.format(ISO_DATE));
    cur = cur.add(1, "day");
    guard += 1;
  }
  return out;
}

/** Thứ trong tuần theo chuẩn Date.getDay(): 0 = CN. */
export function dayOfWeekOf(iso: string): number {
  return dayjs(iso).day();
}

/** Đầu/cuối tuần theo thói quen VN (tuần bắt đầu từ thứ hai). */
export function startOfWeekVN(d: Dayjs = dayjs()): Dayjs {
  const day = d.day(); // 0 = CN
  const diff = day === 0 ? -6 : 1 - day;
  return d.add(diff, "day").startOf("day");
}

export function endOfWeekVN(d: Dayjs = dayjs()): Dayjs {
  return startOfWeekVN(d).add(6, "day").endOf("day");
}

export function isPast(iso: string): boolean {
  return dayjs(iso).startOf("day").isBefore(dayjs().startOf("day"));
}

/** Nhãn "6 tháng gần nhất" dùng cho biểu đồ dashboard. */
export function lastNMonths(n: number): { key: string; label: string }[] {
  const out: { key: string; label: string }[] = [];
  for (let i = n - 1; i >= 0; i -= 1) {
    const d = dayjs().subtract(i, "month");
    out.push({ key: d.format("YYYY-MM"), label: `T${d.month() + 1}/${d.year()}` });
  }
  return out;
}
