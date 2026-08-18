"use client";

import { Spin } from "antd";
import { useRouter } from "next/navigation";
import { useEffect } from "react";
import { ROLE_HOME } from "@/lib/constants/roles";
import { useAuth } from "@/lib/providers/auth-provider";

/** Trang gốc chỉ điều hướng theo vai trò đang đăng nhập. */
export default function HomePage() {
  const { status, role } = useAuth();
  const router = useRouter();

  useEffect(() => {
    if (status === "loading") return;
    router.replace(role ? ROLE_HOME[role] : "/login");
  }, [status, role, router]);

  return (
    <div className="flex min-h-screen items-center justify-center">
      <Spin size="large" tip="Đang tải hệ thống SASUCO…">
        <div className="h-24 w-64" />
      </Spin>
    </div>
  );
}
