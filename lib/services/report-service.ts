import {
  ATTENDANCE_STATUS_LABEL,
  COURSE_STATUS_LABEL,
  ENROLLMENT_STATUS_LABEL,
  SESSION_STATUS_LABEL,
  WEEKDAY_LABEL,
} from "@/lib/constants/labels";
import { ROLE_LABEL } from "@/lib/constants/roles";
import {
  activeEnrollmentCount,
  attendancesRepo,
  coursesRepo,
  enrollmentsRepo,
  gradesRepo,
  roomsRepo,
  sessionsRepo,
  studentProfilesRepo,
  teacherProfilesRepo,
  usersRepo,
} from "@/lib/storage/db";
import { formatDate } from "@/lib/utils/date";
import { courseAttendance, studentAttendanceInCourse } from "./attendance-service";

export type ReportRow = Record<string, unknown>;

const ACTIVE = (v: boolean) => (v ? "Đang hoạt động" : "Ngừng hoạt động");

function nameOf(userId: string): string {
  return usersRepo.find(userId)?.fullName ?? "(không rõ)";
}

function roomLabel(roomId: string): string {
  const room = roomsRepo.find(roomId);
  return room ? `${room.code} — ${room.name}` : "(không rõ)";
}

function courseLabel(courseId: string): string {
  const course = coursesRepo.find(courseId);
  return course ? `${course.code} — ${course.name}` : "(không rõ)";
}

function patternLabel(courseId: string): string {
  const course = coursesRepo.find(courseId);
  if (!course) return "";
  return course.weeklyPattern
    .map((s) => `${WEEKDAY_LABEL[s.dayOfWeek]} ${s.startTime}-${s.endTime}`)
    .join("; ");
}

/** 1. Danh sách học viên kèm khoá đang học */
export function buildStudentReport(): ReportRow[] {
  const profiles = new Map(
    studentProfilesRepo.all().map((p) => [p.userId, p] as const),
  );

  return usersRepo
    .where((u) => u.role === "student")
    .map((u) => {
      const profile = profiles.get(u.id);
      const enrollments = enrollmentsRepo.where(
        (e) => e.studentId === u.id && e.status !== "cancelled",
      );
      return {
        "Mã học viên": profile?.studentCode ?? "",
        "Họ và tên": u.fullName,
        "Tên đăng nhập": u.username,
        Email: u.email,
        "Số điện thoại": u.phone,
        "Ngày sinh": profile?.dateOfBirth ? formatDate(profile.dateOfBirth) : "",
        "Địa chỉ": profile?.address ?? "",
        "Số khoá đã tham gia": enrollments.length,
        "Khoá đang học": enrollments
          .filter((e) => e.status === "active")
          .map((e) => courseLabel(e.courseId))
          .join("; "),
        "Trạng thái": ACTIVE(u.isActive),
        "Ngày tạo": formatDate(u.createdAt),
      };
    });
}

/** 2. Danh sách giảng viên */
export function buildTeacherReport(): ReportRow[] {
  const profiles = new Map(
    teacherProfilesRepo.all().map((p) => [p.userId, p] as const),
  );

  return usersRepo
    .where((u) => u.role === "teacher")
    .map((u) => {
      const profile = profiles.get(u.id);
      const courses = coursesRepo.where((c) => c.teacherId === u.id);
      const sessions = sessionsRepo.count(
        (s) => s.teacherId === u.id && s.status !== "cancelled",
      );
      return {
        "Họ và tên": u.fullName,
        "Tên đăng nhập": u.username,
        Email: u.email,
        "Số điện thoại": u.phone,
        "Chuyên môn": profile?.specialization ?? "",
        "Học vị": profile?.degree ?? "",
        "Số khoá phụ trách": courses.length,
        "Số buổi đã xếp": sessions,
        "Trạng thái": ACTIVE(u.isActive),
      };
    });
}

/** 3. Danh sách phòng học */
export function buildRoomReport(): ReportRow[] {
  return roomsRepo.all().map((r) => ({
    "Mã phòng": r.code,
    "Tên phòng": r.name,
    "Toà nhà": r.building ?? "",
    "Sức chứa": r.capacity,
    "Số buổi đã xếp": sessionsRepo.count(
      (s) => s.roomId === r.id && s.status !== "cancelled",
    ),
    "Ghi chú": r.note ?? "",
    "Trạng thái": ACTIVE(r.isActive),
  }));
}

/** 4. Danh sách khoá học kèm sĩ số và doanh thu */
export function buildCourseReport(): ReportRow[] {
  return coursesRepo.all().map((c) => {
    const enrolled = activeEnrollmentCount(c.id);
    const paying = enrollmentsRepo.count(
      (e) => e.courseId === c.id && e.status !== "cancelled",
    );
    return {
      "Mã khoá": c.code,
      "Tên khoá học": c.name,
      "Giảng viên": nameOf(c.teacherId),
      "Phòng mặc định": roomLabel(c.defaultRoomId),
      "Ngày khai giảng": formatDate(c.startDate),
      "Ngày kết thúc": formatDate(c.endDate),
      "Lịch hằng tuần": patternLabel(c.id),
      "Sĩ số tối thiểu": c.minStudents,
      "Sĩ số tối đa": c.maxStudents,
      "Đang theo học": enrolled,
      "Tỉ lệ lấp đầy": c.maxStudents
        ? `${Math.round((enrolled / c.maxStudents) * 100)}%`
        : "",
      "Học phí (VND)": c.fee,
      "Doanh thu ước tính (VND)": paying * c.fee,
      "Số buổi học": sessionsRepo.count((s) => s.courseId === c.id),
      "Trạng thái": COURSE_STATUS_LABEL[c.status],
      "Lý do huỷ": c.cancelReason ?? "",
    };
  });
}

/** 5. Đăng ký theo khoá học */
export function buildEnrollmentReport(courseId?: string): ReportRow[] {
  const list = courseId
    ? enrollmentsRepo.where((e) => e.courseId === courseId)
    : enrollmentsRepo.all();

  return list.map((e) => ({
    "Khoá học": courseLabel(e.courseId),
    "Học viên": nameOf(e.studentId),
    "Ngày đăng ký": formatDate(e.enrolledAt),
    "Trạng thái": ENROLLMENT_STATUS_LABEL[e.status],
    "Lý do huỷ": e.cancelReason ?? "",
  }));
}

/** 6. Lịch học theo khoảng thời gian */
export function buildScheduleReport(from?: string, to?: string): ReportRow[] {
  return sessionsRepo
    .where((s) => (!from || s.date >= from) && (!to || s.date <= to))
    .sort((a, b) => a.date.localeCompare(b.date) || a.startTime.localeCompare(b.startTime))
    .map((s) => ({
      Ngày: formatDate(s.date),
      Thứ: WEEKDAY_LABEL[new Date(s.date).getDay() as 0 | 1 | 2 | 3 | 4 | 5 | 6],
      "Giờ bắt đầu": s.startTime,
      "Giờ kết thúc": s.endTime,
      "Khoá học": courseLabel(s.courseId),
      "Giảng viên": nameOf(s.teacherId),
      "Phòng học": roomLabel(s.roomId),
      "Nội dung": s.topic ?? "",
      "Trạng thái": SESSION_STATUS_LABEL[s.status],
      "Ghi chú": s.note ?? "",
    }));
}

/** 7. Bảng điểm theo khoá */
export function buildGradeReport(courseId?: string): ReportRow[] {
  const list = courseId
    ? gradesRepo.where((g) => g.courseId === courseId)
    : gradesRepo.all();

  return list.map((g) => {
    const attendance = studentAttendanceInCourse(g.courseId, g.studentId);
    return {
      "Khoá học": courseLabel(g.courseId),
      "Học viên": nameOf(g.studentId),
      "Điểm giữa kỳ": g.midterm ?? "",
      "Điểm cuối kỳ": g.final ?? "",
      "Điểm tổng kết": g.total ?? "",
      "Xếp loại": classify(g.total),
      "Chuyên cần": attendance.total
        ? `${Math.round(attendance.rate * 100)}%`
        : "",
      "Nhận xét": g.comment ?? "",
    };
  });
}

function classify(total: number | null): string {
  if (total === null) return "";
  if (total < 5) return "Yếu";
  if (total < 6.5) return "Trung bình";
  if (total < 8) return "Khá";
  if (total < 9) return "Giỏi";
  return "Xuất sắc";
}

/** 8. Báo cáo chuyên cần theo khoá */
export function buildAttendanceReport(courseId?: string): ReportRow[] {
  const courses = courseId
    ? coursesRepo.where((c) => c.id === courseId)
    : coursesRepo.all();

  const rows: ReportRow[] = [];

  for (const course of courses) {
    const sessionIds = new Set(
      sessionsRepo.where((s) => s.courseId === course.id).map((s) => s.id),
    );
    if (sessionIds.size === 0) continue;

    const studentIds = [
      ...new Set(
        enrollmentsRepo
          .where((e) => e.courseId === course.id && e.status !== "cancelled")
          .map((e) => e.studentId),
      ),
    ];

    for (const studentId of studentIds) {
      const records = attendancesRepo.where(
        (a) => a.studentId === studentId && sessionIds.has(a.sessionId),
      );
      if (records.length === 0) continue;

      const count = (status: keyof typeof ATTENDANCE_STATUS_LABEL) =>
        records.filter((r) => r.status === status).length;

      rows.push({
        "Khoá học": courseLabel(course.id),
        "Học viên": nameOf(studentId),
        "Tổng số buổi": records.length,
        "Có mặt": count("present"),
        "Đi muộn": count("late"),
        "Vắng": count("absent"),
        "Có phép": count("excused"),
        "Tỉ lệ chuyên cần": `${Math.round(
          ((count("present") + count("late")) / records.length) * 100,
        )}%`,
      });
    }
  }

  return rows;
}

/** 9. Tổng hợp chuyên cần theo khoá (một dòng mỗi khoá) */
export function buildCourseAttendanceSummary(): ReportRow[] {
  return coursesRepo
    .all()
    .map((c) => {
      const s = courseAttendance(c.id);
      return {
        "Khoá học": courseLabel(c.id),
        "Giảng viên": nameOf(c.teacherId),
        "Số lượt điểm danh": s.total,
        "Có mặt": s.present,
        "Đi muộn": s.late,
        "Vắng": s.absent,
        "Có phép": s.excused,
        "Tỉ lệ chuyên cần": s.total ? `${Math.round(s.rate * 100)}%` : "",
      };
    })
    .filter((row) => (row["Số lượt điểm danh"] as number) > 0);
}

/** 10. Danh sách tài khoản người dùng */
export function buildUserReport(): ReportRow[] {
  return usersRepo.all().map((u) => ({
    "Tên đăng nhập": u.username,
    "Họ và tên": u.fullName,
    "Vai trò": ROLE_LABEL[u.role],
    Email: u.email,
    "Số điện thoại": u.phone,
    "Trạng thái": ACTIVE(u.isActive),
    "Ngày tạo": formatDate(u.createdAt),
  }));
}

export interface ReportDefinition {
  key: string;
  name: string;
  description: string;
  build: () => ReportRow[];
}

/** Danh mục báo cáo dùng chung cho trang xuất dữ liệu của admin và giám đốc. */
export const REPORTS: ReportDefinition[] = [
  {
    key: "students",
    name: "Danh sách học viên",
    description: "Thông tin học viên kèm các khoá đang theo học.",
    build: buildStudentReport,
  },
  {
    key: "teachers",
    name: "Danh sách giảng viên",
    description: "Hồ sơ giảng viên, chuyên môn và khối lượng giảng dạy.",
    build: buildTeacherReport,
  },
  {
    key: "rooms",
    name: "Danh sách phòng học",
    description: "Phòng học, sức chứa và số buổi đã được xếp.",
    build: buildRoomReport,
  },
  {
    key: "courses",
    name: "Danh sách khoá học",
    description: "Sĩ số, trạng thái, học phí và doanh thu ước tính.",
    build: buildCourseReport,
  },
  {
    key: "enrollments",
    name: "Đăng ký theo khoá học",
    description: "Toàn bộ lượt đăng ký của học viên.",
    build: () => buildEnrollmentReport(),
  },
  {
    key: "schedule",
    name: "Lịch học",
    description: "Toàn bộ buổi học đã xếp, kèm phòng và giảng viên.",
    build: () => buildScheduleReport(),
  },
  {
    key: "grades",
    name: "Bảng điểm",
    description: "Điểm giữa kỳ, cuối kỳ, tổng kết và xếp loại.",
    build: () => buildGradeReport(),
  },
  {
    key: "attendance",
    name: "Chuyên cần theo học viên",
    description: "Thống kê điểm danh của từng học viên trong từng khoá.",
    build: () => buildAttendanceReport(),
  },
  {
    key: "attendance-summary",
    name: "Chuyên cần theo khoá học",
    description: "Tổng hợp tỉ lệ chuyên cần của mỗi khoá học.",
    build: buildCourseAttendanceSummary,
  },
  {
    key: "users",
    name: "Danh sách tài khoản",
    description: "Toàn bộ tài khoản hệ thống và vai trò.",
    build: buildUserReport,
  },
];

/** Gộp mọi báo cáo thành các sheet cho một file .xlsx duy nhất. */
export function buildAllSheets() {
  return REPORTS.map((r) => ({ name: r.name, rows: r.build() }));
}
