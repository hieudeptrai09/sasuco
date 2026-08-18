"use client";

import { RoleGuard } from "@/lib/components/layout/role-guard";

export default function AdminLayout({ children }: LayoutProps<"/admin">) {
  return <RoleGuard allow={["admin"]}>{children}</RoleGuard>;
}
