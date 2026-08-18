/** Tiện ích thao tác giờ dạng "HH:mm". */

export function toMinutes(time: string): number {
  const [h, m] = time.split(":").map(Number);
  if (Number.isNaN(h) || Number.isNaN(m)) return NaN;
  return h * 60 + m;
}

export function fromMinutes(total: number): string {
  const h = Math.floor(total / 60);
  const m = total % 60;
  return `${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")}`;
}

export function isValidTime(time: string): boolean {
  return /^([01]\d|2[0-3]):([0-5]\d)$/.test(time);
}

/** Hai khoảng thời gian có giao nhau không (chạm biên KHÔNG tính là giao). */
export function timeRangesOverlap(
  aStart: string,
  aEnd: string,
  bStart: string,
  bEnd: string,
): boolean {
  const as = toMinutes(aStart);
  const ae = toMinutes(aEnd);
  const bs = toMinutes(bStart);
  const be = toMinutes(bEnd);
  return as < be && bs < ae;
}

/** Số giờ của một khoảng, làm tròn 2 chữ số. */
export function durationHours(start: string, end: string): number {
  const d = toMinutes(end) - toMinutes(start);
  return Math.round((d / 60) * 100) / 100;
}

export function formatTimeRange(start: string, end: string): string {
  return `${start} – ${end}`;
}
