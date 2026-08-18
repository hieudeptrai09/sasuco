"use client";

import { Result, Skeleton } from "antd";
import { useRouter } from "next/navigation";
import { useEffect } from "react";
import { ROLE_HOME } from "@/lib/constants/roles";
import { useAuth } from "@/lib/providers/auth-provider";
import type { Role } from "@/lib/types";

/**
 * Bảo vệ route ở phía client.
 *
 * Không dùng `proxy.ts` được vì nó chỉ chạy trên server, mà phiên đăng nhập
 * lại nằm trong localStorage.
 */
export function RoleGuard({
  allow,
  children,
}: {
  allow: Role[];
  children: React.ReactNode;
}) {
  const { status, role } = useAuth();
  const router = useRouter();

  const allowed = role !== null && allow.includes(role);

  useEffect(() => {
    if (status === "unauthenticated") {
      router.replace("/login");
    }
  }, [status, router]);

  if (status === "loading") {
    return (
      <div className="p-6">
        <Skeleton active paragraph={{ rows: 6 }} />
      </div>
    );
  }

  if (status === "unauthenticated") {
    return (
      <div className="p-6">
        <Skeleton active paragraph={{ rows: 4 }} />
      </div>
    );
  }

  if (!allowed) {
    return (
      <Result
        status="403"
        title="403"
        subTitle="Bạn không có quyền truy cập trang này."
        extra={
          <a
            className="ant-btn ant-btn-primary"
            href={role ? ROLE_HOME[role] : "/login"}
          >
            Về trang chủ
          </a>
        }
      />
    );
  }

  return <>{children}</>;
}
