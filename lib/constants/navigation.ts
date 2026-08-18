import type { Role } from "@/lib/types";

export interface NavItem {
  key: string;
  /** Đường dẫn dùng cho Link và để tô sáng menu */
  href: string;
  label: string;
  /** Tên icon trong lib/components/layout/nav-icon.tsx */
  icon: string;
}

export interface NavGroup {
  key: string;
  label: string;
  items: NavItem[];
}

const ADMIN_NAV: NavGroup[] = [
  {
    key: "admin-main",
    label: "Điều hành",
    items: [
      { key: "admin-home", href: "/admin", label: "Tổng quan", icon: "dashboard" },
      {
        key: "admin-courses",
        href: "/admin/courses",
        label: "Khoá học",
        icon: "book",
      },
      {
        key: "admin-schedule",
        href: "/admin/schedule",
        label: "Lịch học",
        icon: "calendar",
      },
    ],
  },
  {
    key: "admin-catalog",
    label: "Danh mục",
    items: [
      {
        key: "admin-teachers",
        href: "/admin/teachers",
        label: "Giảng viên",
        icon: "teacher",
      },
      {
        key: "admin-students",
        href: "/admin/students",
        label: "Học viên",
        icon: "student",
      },
      { key: "admin-rooms", href: "/admin/rooms", label: "Phòng học", icon: "room" },
      { key: "admin-users", href: "/admin/users", label: "Người dùng", icon: "user" },
    ],
  },
  {
    key: "admin-data",
    label: "Dữ liệu",
    items: [
      {
        key: "admin-export",
        href: "/admin/export",
        label: "Xuất dữ liệu",
        icon: "export",
      },
    ],
  },
];

const TEACHER_NAV: NavGroup[] = [
  {
    key: "teacher-main",
    label: "Giảng dạy",
    items: [
      {
        key: "teacher-home",
        href: "/teacher",
        label: "Lịch dạy của tôi",
        icon: "calendar",
      },
      {
        key: "teacher-courses",
        href: "/teacher/courses",
        label: "Khoá học phụ trách",
        icon: "book",
      },
    ],
  },
];

const STUDENT_NAV: NavGroup[] = [
  {
    key: "student-main",
    label: "Học tập",
    items: [
      {
        key: "student-home",
        href: "/student",
        label: "Lịch học của tôi",
        icon: "calendar",
      },
      {
        key: "student-courses",
        href: "/student/courses",
        label: "Đăng ký khoá học",
        icon: "search",
      },
      {
        key: "student-my-courses",
        href: "/student/my-courses",
        label: "Khoá học của tôi",
        icon: "book",
      },
      {
        key: "student-results",
        href: "/student/results",
        label: "Kết quả học tập",
        icon: "trophy",
      },
    ],
  },
];

const DIRECTOR_NAV: NavGroup[] = [
  {
    key: "director-main",
    label: "Điều hành",
    items: [
      {
        key: "director-home",
        href: "/director",
        label: "Bảng điều khiển",
        icon: "dashboard",
      },
      {
        key: "director-reports",
        href: "/director/reports",
        label: "Báo cáo",
        icon: "report",
      },
    ],
  },
];

/** Mục chung cho mọi vai trò, đặt ở cuối sider. */
const COMMON_NAV: NavGroup = {
  key: "common",
  label: "Cá nhân",
  items: [
    {
      key: "notifications",
      href: "/notifications",
      label: "Thông báo",
      icon: "bell",
    },
    { key: "profile", href: "/profile", label: "Tài khoản của tôi", icon: "user" },
  ],
};

export const NAV_BY_ROLE: Record<Role, NavGroup[]> = {
  admin: [...ADMIN_NAV, COMMON_NAV],
  teacher: [...TEACHER_NAV, COMMON_NAV],
  student: [...STUDENT_NAV, COMMON_NAV],
  director: [...DIRECTOR_NAV, COMMON_NAV],
};

/** Nhãn tiếng Việt của từng route, dùng cho tiêu đề trang và breadcrumb. */
export const ROUTE_LABEL: Record<string, string> = {
  "/admin": "Tổng quan",
  "/admin/courses": "Khoá học",
  "/admin/schedule": "Lịch học",
  "/admin/teachers": "Giảng viên",
  "/admin/students": "Học viên",
  "/admin/rooms": "Phòng học",
  "/admin/users": "Người dùng",
  "/admin/export": "Xuất dữ liệu",
  "/teacher": "Lịch dạy của tôi",
  "/teacher/courses": "Khoá học phụ trách",
  "/teacher/attendance": "Điểm danh",
  "/teacher/grades": "Nhập điểm",
  "/student": "Lịch học của tôi",
  "/student/courses": "Đăng ký khoá học",
  "/student/my-courses": "Khoá học của tôi",
  "/student/results": "Kết quả học tập",
  "/director": "Bảng điều khiển",
  "/director/reports": "Báo cáo",
  "/notifications": "Thông báo",
  "/profile": "Tài khoản của tôi",
};

/** Tìm mục menu khớp nhất với đường dẫn hiện tại (ưu tiên khớp dài nhất). */
export function findActiveKey(pathname: string, groups: NavGroup[]): string {
  let best = "";
  let bestKey = "";
  for (const group of groups) {
    for (const item of group.items) {
      if (
        (pathname === item.href || pathname.startsWith(`${item.href}/`)) &&
        item.href.length > best.length
      ) {
        best = item.href;
        bestKey = item.key;
      }
    }
  }
  return bestKey;
}
