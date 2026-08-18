"use client";

import { AppShell } from "@/lib/components/layout/app-shell";
import { RoleGuard } from "@/lib/components/layout/role-guard";
import { ROLES } from "@/lib/constants/roles";

/**
 * Khu vực đăng nhập: chặn khách vãng lai ở đây, còn phân quyền theo vai trò
 * được từng nhánh con (admin/teacher/student/director) tự khai báo.
 */
export default function MainLayout({ children }: LayoutProps<"/">) {
  return (
    <RoleGuard allow={ROLES}>
      <AppShell>{children}</AppShell>
    </RoleGuard>
  );
}
