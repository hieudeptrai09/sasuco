import type { Role } from "@/lib/types";

export const ROLES: Role[] = ["admin", "teacher", "student", "director"];

export const ROLE_LABEL: Record<Role, string> = {
  admin: "Quản trị viên",
  teacher: "Giảng viên",
  student: "Học viên",
  director: "Giám đốc",
};

export const ROLE_COLOR: Record<Role, string> = {
  admin: "geekblue",
  teacher: "green",
  student: "blue",
  director: "purple",
};

/** Trang chủ mặc định của từng vai trò */
export const ROLE_HOME: Record<Role, string> = {
  admin: "/admin",
  teacher: "/teacher",
  student: "/student",
  director: "/director",
};

export const ROLE_OPTIONS = ROLES.map((role) => ({
  value: role,
  label: ROLE_LABEL[role],
}));
