"use client";

import { RoleGuard } from "@/lib/components/layout/role-guard";

export default function StudentLayout({ children }: LayoutProps<"/student">) {
  return <RoleGuard allow={["student"]}>{children}</RoleGuard>;
}
