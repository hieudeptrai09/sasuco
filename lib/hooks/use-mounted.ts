"use client";

import { useEffect, useState } from "react";

/**
 * Trả về false ở lần render đầu (kể cả trên server) và true sau khi đã mount.
 * Dùng để tránh hydration mismatch khi nội dung phụ thuộc localStorage.
 */
export function useMounted(): boolean {
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);
  return mounted;
}
