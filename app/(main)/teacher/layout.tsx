"use client";

import { RoleGuard } from "@/lib/components/layout/role-guard";

export default function TeacherLayout({ children }: LayoutProps<"/teacher">) {
  return <RoleGuard allow={["teacher"]}>{children}</RoleGuard>;
}
