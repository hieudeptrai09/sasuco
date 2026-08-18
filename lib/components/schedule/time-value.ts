import { dayjs, type Dayjs } from "@/lib/utils/date";

/** Định dạng giờ dùng thống nhất cho mọi TimePicker của phần lịch học. */
export const TIME_FORMAT = "HH:mm";

/**
 * "08:30" → Dayjs.
 *
 * Không dùng `dayjs(value, TIME_FORMAT)` vì plugin `customParseFormat` chưa
 * được nạp trong `lib/utils/date.ts`; ở đây tự tách giờ/phút cho chắc.
 */
export function parseTime(value?: string | null): Dayjs | null {
  if (!value) return null;
  const [h, m] = value.split(":").map(Number);
  if (!Number.isFinite(h) || !Number.isFinite(m)) return null;
  return dayjs().hour(h).minute(m).second(0).millisecond(0);
}

/** Dayjs → "08:30" */
export function formatTime(value?: Dayjs | null): string {
  return value ? value.format(TIME_FORMAT) : "";
}
