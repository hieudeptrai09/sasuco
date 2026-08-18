"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import type { BaseEntity } from "@/lib/types";
import type { Repository } from "@/lib/storage/repository";

/**
 * Đọc một collection và tự re-render khi dữ liệu đổi (kể cả từ tab khác).
 *
 * Luôn trả mảng rỗng ở lần render đầu rồi mới nạp trong useEffect, nên
 * server và client render giống nhau — không có hydration mismatch.
 */
export function useCollection<T extends BaseEntity>(
  repo: Repository<T>,
): { data: T[]; loading: boolean; reload: () => void } {
  const [data, setData] = useState<T[]>([]);
  const [loading, setLoading] = useState(true);

  const reload = useCallback(() => {
    setData(repo.all());
    setLoading(false);
  }, [repo]);

  useEffect(() => {
    reload();
    return repo.subscribe(reload);
  }, [repo, reload]);

  return { data, loading, reload };
}

/**
 * Bản tổng quát hơn: chạy một hàm truy vấn bất kỳ trên nhiều repo và
 * tính lại mỗi khi một trong các repo đó thay đổi.
 */
export function useQuery<T>(
  compute: () => T,
  repos: Repository<BaseEntity>[],
  initial: T,
): { data: T; loading: boolean; reload: () => void } {
  const [data, setData] = useState<T>(initial);
  const [loading, setLoading] = useState(true);

  // `compute` thường là arrow function tạo mới mỗi render nên không đưa vào deps;
  // ref giữ bản mới nhất để lần chạy sau luôn dùng logic hiện tại.
  const computeRef = useRef(compute);
  computeRef.current = compute;

  const reload = useCallback(() => {
    setData(computeRef.current());
    setLoading(false);
  }, []);

  useEffect(() => {
    reload();
    const unsubs = repos.map((r) => r.subscribe(reload));
    return () => unsubs.forEach((u) => u());
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [reload, ...repos.map((r) => r.key)]);

  return { data, loading, reload };
}
