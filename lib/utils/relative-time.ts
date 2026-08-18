/**
 * Thời gian tương đối ("2 giờ trước") cho trang thông báo.
 *
 * `lib/utils/date.ts` là module dùng chung và không được sửa, nên plugin
 * `relativeTime` được đăng ký thêm ở đây trên chính instance dayjs đã cấu hình
 * sẵn locale "vi".
 */
import relativeTime from "dayjs/plugin/relativeTime";
import { dayjs } from "./date";

dayjs.extend(relativeTime);

/** "2026-08-18T09:00:00.000Z" → "2 giờ trước" */
export function fromNow(iso?: string | null): string {
  if (!iso) return "—";
  const d = dayjs(iso);
  return d.isValid() ? d.fromNow() : "—";
}
