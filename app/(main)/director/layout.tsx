"use client";

import { RoleGuard } from "@/lib/components/layout/role-guard";

export default function DirectorLayout({ children }: LayoutProps<"/director">) {
  return <RoleGuard allow={["director"]}>{children}</RoleGuard>;
}
