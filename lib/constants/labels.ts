import type {
  AttendanceStatus,
  CourseStatus,
  DayOfWeek,
  EnrollmentStatus,
  SessionStatus,
} from "@/lib/types";

export const COURSE_STATUS_LABEL: Record<CourseStatus, string> = {
  draft: "Nháp",
  open: "Đang mở đăng ký",
  running: "Đang diễn ra",
  finished: "Đã kết thúc",
  cancelled: "Đã huỷ",
};

export const COURSE_STATUS_COLOR: Record<CourseStatus, string> = {
  draft: "default",
  open: "blue",
  running: "green",
  finished: "purple",
  cancelled: "red",
};

export const SESSION_STATUS_LABEL: Record<SessionStatus, string> = {
  scheduled: "Đã lên lịch",
  completed: "Đã hoàn thành",
  cancelled: "Đã huỷ",
};

export const SESSION_STATUS_COLOR: Record<SessionStatus, string> = {
  scheduled: "blue",
  completed: "green",
  cancelled: "red",
};

export const ENROLLMENT_STATUS_LABEL: Record<EnrollmentStatus, string> = {
  active: "Đang học",
  cancelled: "Đã huỷ",
  completed: "Đã hoàn thành",
};

export const ENROLLMENT_STATUS_COLOR: Record<EnrollmentStatus, string> = {
  active: "green",
  cancelled: "red",
  completed: "purple",
};

export const ATTENDANCE_STATUS_LABEL: Record<AttendanceStatus, string> = {
  present: "Có mặt",
  absent: "Vắng",
  late: "Đi muộn",
  excused: "Có phép",
};

export const ATTENDANCE_STATUS_COLOR: Record<AttendanceStatus, string> = {
  present: "green",
  absent: "red",
  late: "orange",
  excused: "blue",
};

/** Index = Date.getDay() */
export const WEEKDAY_LABEL: Record<DayOfWeek, string> = {
  0: "Chủ nhật",
  1: "Thứ hai",
  2: "Thứ ba",
  3: "Thứ tư",
  4: "Thứ năm",
  5: "Thứ sáu",
  6: "Thứ bảy",
};

export const WEEKDAY_SHORT: Record<DayOfWeek, string> = {
  0: "CN",
  1: "T2",
  2: "T3",
  3: "T4",
  4: "T5",
  5: "T6",
  6: "T7",
};

/** Thứ tự hiển thị theo thói quen Việt Nam: T2 → CN */
export const WEEKDAY_ORDER: DayOfWeek[] = [1, 2, 3, 4, 5, 6, 0];

export const WEEKDAY_OPTIONS = WEEKDAY_ORDER.map((d) => ({
  value: d,
  label: WEEKDAY_LABEL[d],
}));

export const ACTIVE_LABEL = {
  true: "Đang hoạt động",
  false: "Ngừng hoạt động",
} as const;
