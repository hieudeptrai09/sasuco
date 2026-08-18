import { MSG } from "@/lib/constants/messages";
import {
  activeEnrollmentCount,
  coursesRepo,
  enrollmentsRepo,
  gradesRepo,
  sessionsRepo,
  usersRepo,
} from "@/lib/storage/db";
import type { Course, CourseStatus, WeeklySlot } from "@/lib/types";
import { daysUntil } from "@/lib/utils/date";
import { fail, ok, type Result } from "@/lib/validation/result";
import { validateCourse } from "@/lib/validation/rules";
import { pushToMany } from "./notification-service";

export interface CourseInput {
  code: string;
  name: string;
  description: string;
  teacherId: string;
  defaultRoomId: string;
  minStudents: number;
  maxStudents: number;
  startDate: string;
  endDate: string;
  fee: number;
  weeklyPattern: WeeklySlot[];
  status: CourseStatus;
}

export function createCourse(input: CourseInput): Result<Course> {
  const check = validateCourse(input);
  if (!check.ok) return check;

  const teacher = usersRepo.find(input.teacherId);
  if (!teacher || !teacher.isActive) return fail(MSG.teacherInactive);

  return ok(coursesRepo.create({ ...input, code: input.code.trim() }));
}

export function updateCourse(id: string, input: CourseInput): Result<Course> {
  const course = coursesRepo.find(id);
  if (!course) return fail(MSG.notFound);
  if (course.status === "finished" || course.status === "cancelled") {
    return fail(MSG.courseNotEditable);
  }

  const check = validateCourse(input, id);
  if (!check.ok) return check;

  const teacher = usersRepo.find(input.teacherId);
  if (!teacher || !teacher.isActive) return fail(MSG.teacherInactive);

  // Sĩ số tối đa mới không được nhỏ hơn số học viên đang theo học
  const current = activeEnrollmentCount(id);
  if (input.maxStudents < current) {
    return fail(
      `Sĩ số tối đa (${input.maxStudents}) nhỏ hơn số học viên đang theo học (${current}).`,
    );
  }

  return ok(coursesRepo.update(id, { ...input, code: input.code.trim() }));
}

/** Gán giảng viên khác cho khoá — cập nhật cả các buổi chưa diễn ra. */
export function assignTeacher(courseId: string, teacherId: string): Result<Course> {
  const course = coursesRepo.find(courseId);
  if (!course) return fail(MSG.notFound);

  const teacher = usersRepo.find(teacherId);
  if (!teacher || teacher.role !== "teacher") return fail(MSG.notFound);
  if (!teacher.isActive) return fail(MSG.teacherInactive);

  const updated = coursesRepo.update(courseId, { teacherId });
  sessionsRepo.updateWhere(
    (s) => s.courseId === courseId && s.status === "scheduled",
    { teacherId },
  );
  return ok(updated);
}

export function changeStatus(
  courseId: string,
  status: CourseStatus,
): Result<Course> {
  const course = coursesRepo.find(courseId);
  if (!course) return fail(MSG.notFound);
  return ok(coursesRepo.update(courseId, { status }));
}

/** Huỷ khoá học: huỷ luôn đăng ký, buổi học và thông báo cho người liên quan. */
export function cancelCourse(courseId: string, reason: string): Result<Course> {
  const course = coursesRepo.find(courseId);
  if (!course) return fail(MSG.notFound);
  if (course.status === "cancelled") return fail("Khoá học đã bị huỷ trước đó.");

  const updated = coursesRepo.update(courseId, {
    status: "cancelled",
    cancelReason: reason,
  });

  const affected = enrollmentsRepo.where(
    (e) => e.courseId === courseId && e.status === "active",
  );
  enrollmentsRepo.updateWhere(
    (e) => e.courseId === courseId && e.status === "active",
    { status: "cancelled", cancelReason: reason },
  );
  sessionsRepo.updateWhere(
    (s) => s.courseId === courseId && s.status === "scheduled",
    { status: "cancelled", note: reason },
  );

  pushToMany(
    [...affected.map((e) => e.studentId), course.teacherId],
    `Khoá học "${course.name}" đã bị huỷ`,
    reason,
    "warning",
  );

  return ok(updated);
}

/** Chỉ cho xoá cứng khi khoá chưa phát sinh dữ liệu liên quan. */
export function canDeleteCourse(courseId: string): Result<void> {
  const hasEnrollment = enrollmentsRepo.count((e) => e.courseId === courseId) > 0;
  const hasSession = sessionsRepo.count((s) => s.courseId === courseId) > 0;
  const hasGrade = gradesRepo.count((g) => g.courseId === courseId) > 0;

  if (hasEnrollment || hasSession || hasGrade) {
    return fail(MSG.cannotDeleteReferenced);
  }
  return ok();
}

export function deleteCourse(courseId: string): Result<void> {
  const check = canDeleteCourse(courseId);
  if (!check.ok) return check;
  coursesRepo.remove(courseId);
  return ok();
}

// --- Truy vấn --------------------------------------------------------------

export interface CourseWithStats extends Course {
  enrolledCount: number;
  teacherName: string;
  fillRate: number;
  isBelowMin: boolean;
  daysToStart: number;
}

export function withStats(course: Course): CourseWithStats {
  const enrolledCount = activeEnrollmentCount(course.id);
  return {
    ...course,
    enrolledCount,
    teacherName: usersRepo.find(course.teacherId)?.fullName ?? "(chưa gán)",
    fillRate: course.maxStudents > 0 ? enrolledCount / course.maxStudents : 0,
    isBelowMin: enrolledCount < course.minStudents,
    daysToStart: daysUntil(course.startDate),
  };
}

export function listCoursesWithStats(): CourseWithStats[] {
  return coursesRepo.all().map(withStats);
}

/** Khoá "open" sắp khai giảng (<= ngày ngưỡng) mà chưa đủ sĩ số tối thiểu. */
export function coursesAtRisk(withinDays = 7): CourseWithStats[] {
  return listCoursesWithStats().filter(
    (c) =>
      c.status === "open" &&
      c.isBelowMin &&
      c.daysToStart >= 0 &&
      c.daysToStart <= withinDays,
  );
}
