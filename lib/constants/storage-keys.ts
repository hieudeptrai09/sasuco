/** Tăng DB_VERSION sẽ đổi toàn bộ key → dữ liệu cũ bị bỏ qua và seed lại sạch. */
export const DB_VERSION = 1;

const P = `sasuco:v${DB_VERSION}:`;

export const KEYS = {
  users: P + "users",
  teacherProfiles: P + "teacher_profiles",
  studentProfiles: P + "student_profiles",
  rooms: P + "rooms",
  courses: P + "courses",
  sessions: P + "sessions",
  enrollments: P + "enrollments",
  attendances: P + "attendances",
  grades: P + "grades",
  notifications: P + "notifications",
  meta: P + "meta",
  /** Phiên đăng nhập — không gắn version để không bị mất khi migrate */
  session: "sasuco:session",
} as const;

export const DB_CHANGE_EVENT = "sasuco:db-change";
