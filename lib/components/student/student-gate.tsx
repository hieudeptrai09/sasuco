"use client";

import { Skeleton } from "antd";
import { useAuth } from "@/lib/providers/auth-provider";
import type { User } from "@/lib/types";

/**
 * Chờ phiên đăng nhập được nạp xong rồi mới dựng nội dung.
 *
 * Quan trọng: nội dung bên trong chỉ được mount SAU khi đã biết học viên là
 * ai, nhờ vậy các `useQuery` bên trong luôn chạy với đúng `studentId` ngay từ
 * lần tính đầu tiên (useQuery chỉ tính lại khi repo đổi, không theo prop).
 * Lần render đầu ở server và client đều là Skeleton nên không lệch hydration.
 */
export function StudentGate({
  children,
}: {
  children: (student: User) => React.ReactNode;
}) {
  const { user, status } = useAuth();

  if (status !== "authenticated" || !user) {
    return <Skeleton active paragraph={{ rows: 6 }} />;
  }

  return <>{children(user)}</>;
}
