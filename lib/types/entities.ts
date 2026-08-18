/**
 * Toàn bộ entity của hệ thống SASUCO.
 * Dữ liệu lưu dạng normalized: mỗi collection một key localStorage.
 */

export type Role = "admin" | "teacher" | "student" | "director";

export interface BaseEntity {
  id: string;
  createdAt: string;
  updatedAt: string;
}

export interface User extends BaseEntity {
  username: string;
  passwordHash: string;
  fullName: string;
  email: string;
  phone: string;
  role: Role;
  isActive: boolean;
}

export interface TeacherProfile extends BaseEntity {
  userId: string;
  specialization: string;
  degree: string;
  bio?: string;
}

export interface StudentProfile extends BaseEntity {
  userId: string;
  dateOfBirth: string;
  address: string;
  studentCode: string;
}

export interface Room extends BaseEntity {
  code: string;
  name: string;
  capacity: number;
  building?: string;
  isActive: boolean;
  note?: string;
}

export type CourseStatus =
  | "draft"
  | "open"
  | "running"
  | "finished"
  | "cancelled";

/** 0 = Chủ nhật … 6 = Thứ bảy (khớp với Date.getDay) */
export type DayOfWeek = 0 | 1 | 2 | 3 | 4 | 5 | 6;

export interface WeeklySlot {
  dayOfWeek: DayOfWeek;
  /** "HH:mm" */
  startTime: string;
  /** "HH:mm" */
  endTime: string;
}

export interface Course extends BaseEntity {
  code: string;
  name: string;
  description: string;
  /** = User.id của giảng viên */
  teacherId: string;
  defaultRoomId: string;
  minStudents: number;
  maxStudents: number;
  /** ISO date "YYYY-MM-DD" */
  startDate: string;
  endDate: string;
  fee: number;
  weeklyPattern: WeeklySlot[];
  status: CourseStatus;
  cancelReason?: string;
}

export type SessionStatus = "scheduled" | "completed" | "cancelled";

export interface ClassSession extends BaseEntity {
  courseId: string;
  roomId: string;
  teacherId: string;
  /** ISO date "YYYY-MM-DD" */
  date: string;
  startTime: string;
  endTime: string;
  topic?: string;
  status: SessionStatus;
  note?: string;
}

export type EnrollmentStatus = "active" | "cancelled" | "completed";

export interface Enrollment extends BaseEntity {
  courseId: string;
  /** = User.id của học viên */
  studentId: string;
  status: EnrollmentStatus;
  enrolledAt: string;
  cancelReason?: string;
}

export type AttendanceStatus = "present" | "absent" | "late" | "excused";

export interface Attendance extends BaseEntity {
  sessionId: string;
  studentId: string;
  status: AttendanceStatus;
  note?: string;
}

export interface Grade extends BaseEntity {
  courseId: string;
  studentId: string;
  /** Thang điểm 10 */
  midterm: number | null;
  final: number | null;
  total: number | null;
  comment?: string;
}

export type NotificationType = "info" | "success" | "warning" | "error";

export interface AppNotification extends BaseEntity {
  userId: string;
  title: string;
  content: string;
  type: NotificationType;
  isRead: boolean;
  link?: string;
}

/** Phiên đăng nhập lưu riêng, không nằm trong collection nào */
export interface AuthSession {
  userId: string;
  role: Role;
  loginAt: string;
}

export interface DbMeta {
  seeded: boolean;
  seededAt?: string;
  lastLifecycleRun?: string;
}
