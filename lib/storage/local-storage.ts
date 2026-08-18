import { DB_CHANGE_EVENT } from "@/lib/constants/storage-keys";
import { MSG } from "@/lib/constants/messages";

export class StorageQuotaError extends Error {
  constructor() {
    super(MSG.storageQuota);
    this.name = "StorageQuotaError";
  }
}

export function isBrowser(): boolean {
  return typeof window !== "undefined" && typeof localStorage !== "undefined";
}

/** Đọc JSON an toàn: SSR trả fallback, dữ liệu hỏng cũng trả fallback. */
export function safeGet<T>(key: string, fallback: T): T {
  if (!isBrowser()) return fallback;
  try {
    const raw = localStorage.getItem(key);
    if (raw === null) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    // Dữ liệu hỏng — bỏ qua, dùng fallback thay vì làm sập ứng dụng
    console.warn(`[sasuco] Dữ liệu hỏng ở key "${key}", đã bỏ qua.`);
    return fallback;
  }
}

/** Ghi JSON. Ném StorageQuotaError khi hết dung lượng. */
export function safeSet<T>(key: string, value: T): void {
  if (!isBrowser()) return;
  try {
    localStorage.setItem(key, JSON.stringify(value));
    notifyChange(key);
  } catch (err) {
    if (
      err instanceof DOMException &&
      (err.name === "QuotaExceededError" ||
        err.name === "NS_ERROR_DOM_QUOTA_REACHED")
    ) {
      throw new StorageQuotaError();
    }
    throw err;
  }
}

export function safeRemove(key: string): void {
  if (!isBrowser()) return;
  localStorage.removeItem(key);
  notifyChange(key);
}

/** Báo cho các hook trong cùng tab biết dữ liệu đã đổi. */
export function notifyChange(key: string): void {
  if (!isBrowser()) return;
  window.dispatchEvent(new CustomEvent(DB_CHANGE_EVENT, { detail: key }));
}

/**
 * Lắng nghe thay đổi của một key: gộp cả thay đổi trong tab hiện tại
 * (CustomEvent) lẫn từ tab khác (sự kiện `storage`).
 */
export function onChange(key: string, cb: () => void): () => void {
  if (!isBrowser()) return () => {};

  const onCustom = (e: Event) => {
    const detail = (e as CustomEvent<string>).detail;
    if (detail === key) cb();
  };
  const onStorage = (e: StorageEvent) => {
    if (e.key === key || e.key === null) cb();
  };

  window.addEventListener(DB_CHANGE_EVENT, onCustom);
  window.addEventListener("storage", onStorage);
  return () => {
    window.removeEventListener(DB_CHANGE_EVENT, onCustom);
    window.removeEventListener("storage", onStorage);
  };
}

/** Xoá toàn bộ dữ liệu SASUCO (dùng cho nút "Đặt lại dữ liệu"). */
export function clearAllSasucoData(): void {
  if (!isBrowser()) return;
  const keys: string[] = [];
  for (let i = 0; i < localStorage.length; i += 1) {
    const k = localStorage.key(i);
    if (k && k.startsWith("sasuco:")) keys.push(k);
  }
  keys.forEach((k) => localStorage.removeItem(k));
  notifyChange("*");
}
