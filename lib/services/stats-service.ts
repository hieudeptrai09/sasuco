import {
  activeEnrollmentCount,
  attendancesRepo,
  coursesRepo,
  enrollmentsRepo,
  gradesRepo,
  roomsRepo,
  sessionsRepo,
  usersRepo,
} from "@/lib/storage/db";
import type { Course, Room } from "@/lib/types";
import { dayjs, endOfWeekVN, lastNMonths, startOfWeekVN } from "@/lib/utils/date";
import { durationHours } from "@/lib/utils/time";
import { overallAttendance, type AttendanceSummary } from "./attendance-service";
import { coursesAtRisk, withStats, type CourseWithStats } from "./course-service";

export interface OverviewStats {
  activeStudents: number;
  totalStudents: number;
  activeTeachers: number;
  totalTeachers: number;
  runningCourses: number;
  openCourses: number;
  finishedCourses: number;
  cancelledCourses: number;
  totalCourses: number;
  activeRooms: number;
  totalRooms: number;
  /** Doanh thu ước tính = tổng (học phí × số học viên đang/đã học) */
  estimatedRevenue: number;
  totalEnrollments: number;
  sessionsThisWeek: number;
}

export function getOverviewStats(): OverviewStats {
  const users = usersRepo.all();
  const courses = coursesRepo.all();
  const rooms = roomsRepo.all();

  const students = users.filter((u) => u.role === "student");
  const teachers = users.filter((u) => u.role === "teacher");

  const weekStart = startOfWeekVN().format("YYYY-MM-DD");
  const weekEnd = endOfWeekVN().format("YYYY-MM-DD");

  let estimatedRevenue = 0;
  for (const course of courses) {
    if (course.status === "cancelled" || course.status === "draft") continue;
    const paying = enrollmentsRepo.count(
      (e) => e.courseId === course.id && e.status !== "cancelled",
    );
    estimatedRevenue += paying * course.fee;
  }

  return {
    activeStudents: students.filter((u) => u.isActive).length,
    totalStudents: students.length,
    activeTeachers: teachers.filter((u) => u.isActive).length,
    totalTeachers: teachers.length,
    runningCourses: courses.filter((c) => c.status === "running").length,
    openCourses: courses.filter((c) => c.status === "open").length,
    finishedCourses: courses.filter((c) => c.status === "finished").length,
    cancelledCourses: courses.filter((c) => c.status === "cancelled").length,
    totalCourses: courses.length,
    activeRooms: rooms.filter((r) => r.isActive).length,
    totalRooms: rooms.length,
    estimatedRevenue,
    totalEnrollments: enrollmentsRepo.count((e) => e.status !== "cancelled"),
    sessionsThisWeek: sessionsRepo.count(
      (s) => s.date >= weekStart && s.date <= weekEnd && s.status !== "cancelled",
    ),
  };
}

/** Tỉ lệ lấp đầy của các khoá đang mở/đang chạy. */
export function getFillRates(): CourseWithStats[] {
  return coursesRepo
    .where((c) => c.status === "open" || c.status === "running")
    .map(withStats)
    .sort((a, b) => b.fillRate - a.fillRate);
}

export interface MonthlyPoint {
  key: string;
  label: string;
  value: number;
}

/** Số lượt đăng ký mới theo N tháng gần nhất. */
export function getEnrollmentTrend(months = 6): MonthlyPoint[] {
  const buckets = new Map(lastNMonths(months).map((m) => [m.key, 0]));

  for (const e of enrollmentsRepo.all()) {
    const key = dayjs(e.enrolledAt).format("YYYY-MM");
    if (buckets.has(key)) {
      buckets.set(key, (buckets.get(key) ?? 0) + 1);
    }
  }

  return lastNMonths(months).map((m) => ({
    key: m.key,
    label: m.label,
    value: buckets.get(m.key) ?? 0,
  }));
}

/** Doanh thu ước tính theo N tháng gần nhất, tính theo ngày đăng ký. */
export function getRevenueTrend(months = 6): MonthlyPoint[] {
  const buckets = new Map(lastNMonths(months).map((m) => [m.key, 0]));
  const feeOf = new Map(coursesRepo.all().map((c) => [c.id, c.fee] as const));

  for (const e of enrollmentsRepo.all()) {
    if (e.status === "cancelled") continue;
    const key = dayjs(e.enrolledAt).format("YYYY-MM");
    if (buckets.has(key)) {
      buckets.set(key, (buckets.get(key) ?? 0) + (feeOf.get(e.courseId) ?? 0));
    }
  }

  return lastNMonths(months).map((m) => ({
    key: m.key,
    label: m.label,
    value: buckets.get(m.key) ?? 0,
  }));
}

export function getOverallAttendance(): AttendanceSummary {
  return overallAttendance();
}

export interface TopCourse {
  course: Course;
  enrolled: number;
  fillRate: number;
}

/** Các khoá đông học viên nhất. */
export function getTopCourses(limit = 5): TopCourse[] {
  return coursesRepo
    .where((c) => c.status !== "draft")
    .map((course) => {
      const enrolled = activeEnrollmentCount(course.id);
      return {
        course,
        enrolled,
        fillRate: course.maxStudents > 0 ? enrolled / course.maxStudents : 0,
      };
    })
    .sort((a, b) => b.enrolled - a.enrolled)
    .slice(0, limit);
}

export interface TeacherWorkload {
  teacherId: string;
  teacherName: string;
  sessionCount: number;
  courseCount: number;
  totalHours: number;
}

/** Giảng viên theo số buổi dạy (không tính buổi đã huỷ). */
export function getTeacherWorkload(limit = 5): TeacherWorkload[] {
  const map = new Map<string, TeacherWorkload>();

  for (const teacher of usersRepo.where((u) => u.role === "teacher")) {
    map.set(teacher.id, {
      teacherId: teacher.id,
      teacherName: teacher.fullName,
      sessionCount: 0,
      courseCount: 0,
      totalHours: 0,
    });
  }

  for (const session of sessionsRepo.all()) {
    if (session.status === "cancelled") continue;
    const entry = map.get(session.teacherId);
    if (!entry) continue;
    entry.sessionCount += 1;
    entry.totalHours += durationHours(session.startTime, session.endTime);
  }

  for (const course of coursesRepo.all()) {
    if (course.status === "cancelled") continue;
    const entry = map.get(course.teacherId);
    if (entry) entry.courseCount += 1;
  }

  return [...map.values()]
    .map((t) => ({ ...t, totalHours: Math.round(t.totalHours * 10) / 10 }))
    .sort((a, b) => b.sessionCount - a.sessionCount)
    .slice(0, limit);
}

export interface RoomUsage {
  room: Room;
  sessionCount: number;
  hoursThisWeek: number;
  /** Tỉ lệ so với 40 giờ hoạt động/tuần */
  utilization: number;
}

const WEEKLY_CAPACITY_HOURS = 40;

/** Công suất sử dụng phòng học trong tuần hiện tại. */
export function getRoomUsage(): RoomUsage[] {
  const weekStart = startOfWeekVN().format("YYYY-MM-DD");
  const weekEnd = endOfWeekVN().format("YYYY-MM-DD");

  return roomsRepo
    .all()
    .map((room) => {
      const sessions = sessionsRepo.where(
        (s) =>
          s.roomId === room.id &&
          s.status !== "cancelled" &&
          s.date >= weekStart &&
          s.date <= weekEnd,
      );
      const hours = sessions.reduce(
        (sum, s) => sum + durationHours(s.startTime, s.endTime),
        0,
      );
      return {
        room,
        sessionCount: sessions.length,
        hoursThisWeek: Math.round(hours * 10) / 10,
        utilization: Math.min(hours / WEEKLY_CAPACITY_HOURS, 1),
      };
    })
    .sort((a, b) => b.hoursThisWeek - a.hoursThisWeek);
}

/** Khoá học có nguy cơ bị huỷ vì thiếu sĩ số tối thiểu. */
export function getAtRiskCourses(withinDays = 14): CourseWithStats[] {
  return coursesAtRisk(withinDays);
}

export interface GradeDistribution {
  label: string;
  value: number;
}

/** Phân bố điểm tổng kết toàn trung tâm. */
export function getGradeDistribution(): GradeDistribution[] {
  const buckets: GradeDistribution[] = [
    { label: "Yếu (< 5)", value: 0 },
    { label: "Trung bình (5–6.5)", value: 0 },
    { label: "Khá (6.5–8)", value: 0 },
    { label: "Giỏi (8–9)", value: 0 },
    { label: "Xuất sắc (>= 9)", value: 0 },
  ];

  for (const g of gradesRepo.all()) {
    if (g.total === null) continue;
    if (g.total < 5) buckets[0].value += 1;
    else if (g.total < 6.5) buckets[1].value += 1;
    else if (g.total < 8) buckets[2].value += 1;
    else if (g.total < 9) buckets[3].value += 1;
    else buckets[4].value += 1;
  }

  return buckets;
}

/** Số buổi học mỗi ngày trong tuần hiện tại (dùng cho biểu đồ cột). */
export function getWeeklySessionLoad(): MonthlyPoint[] {
  const start = startOfWeekVN();
  const out: MonthlyPoint[] = [];
  const labels = ["T2", "T3", "T4", "T5", "T6", "T7", "CN"];

  for (let i = 0; i < 7; i += 1) {
    const date = start.add(i, "day").format("YYYY-MM-DD");
    out.push({
      key: date,
      label: labels[i],
      value: sessionsRepo.count(
        (s) => s.date === date && s.status !== "cancelled",
      ),
    });
  }
  return out;
}

/** Tổng số bản ghi điểm danh, dùng để biết dashboard có dữ liệu hay chưa. */
export function hasAttendanceData(): boolean {
  return attendancesRepo.count() > 0;
}
