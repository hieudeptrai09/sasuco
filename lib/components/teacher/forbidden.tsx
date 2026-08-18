"use client";

import { Button, Result } from "antd";
import Link from "next/link";

interface ForbiddenProps {
  /** Lý do cụ thể, ví dụ "Buổi học này không thuộc lịch dạy của bạn." */
  description?: string;
}

/**
 * Màn hình 403 dùng chung cho khu vực giảng viên: chặn khi giảng viên mở
 * nhầm buổi học / khoá học của người khác (hoặc dữ liệu không tồn tại).
 */
export function TeacherForbidden({ description }: ForbiddenProps) {
  return (
    <Result
      status="403"
      title="Không có quyền truy cập"
      subTitle={
        description ??
        "Nội dung này không thuộc phạm vi giảng dạy của bạn hoặc không còn tồn tại."
      }
      extra={
        <Link href="/teacher">
          <Button type="primary">Về lịch dạy của tôi</Button>
        </Link>
      }
    />
  );
}
