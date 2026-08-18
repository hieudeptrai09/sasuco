import { COURSE_STATUS_LABEL } from "@/lib/constants/labels";
import { MSG, MSGF } from "@/lib/constants/messages";
import {
  activeEnrollmentCount,
  coursesRepo,
  enrollmentsRepo,
  sessionsRepo,
  usersRepo,
} from "@/lib/storage/db";
import type { Course } from "@/lib/types";
import { fail, ok, type Result } from "@/lib/validation/result";
import { timeRangesOverlap } from "@/lib/utils/time";

/** Học viên có được đăng ký khoá này không. */
export function canEnroll(courseId: string, studentId: string): Result<void> {
  const course = coursesRepo.find(courseId);
  if (!course) return fail(MSG.notFound);

  if (course.status !== "open") {
    return fail(MSGF.courseNotOpen(COURSE_STATUS_LABEL[course.status]));
  }

  const student = usersRepo.find(studentId);
  if (!student) return fail(MSG.notFound);
  if (!student.isActive) return fail(MSG.accountLocked);

  const existing = enrollmentsRepo.findOne(
    (e) =>
      e.courseId === courseId &&
      e.studentId === studentId &&
      e.status !== "cancelled",
  );
  if (existing) return fail(MSGF.alreadyEnrolled(course.name));

  const current = activeEnrollmentCount(courseId);
  if (current >= course.maxStudents) {
    return fail(MSGF.courseFull(current, course.maxStudents));
  }

  const clash = findCourseScheduleClash(course, studentId);
  if (clash) return fail(MSGF.scheduleOverlapWithOwn(clash.name));

  return ok();
}

/**
 * Lịch của `course` có đè lên khoá nào học viên đang theo học không.
 * So sánh theo buổi học thực tế đã xếp; nếu khoá chưa có buổi nào thì so
 * theo mẫu lịch tuần.
 */
export function findCourseScheduleClash(
  course: Course,
  studentId: string,
): Course | null {
  const myCourseIds = enrollmentsRepo
    .where((e) => e.studentId === studentId && e.status === "active")
    .map((e) => e.courseId);
  if (myCourseIds.length === 0) return null;

  const newSessions = sessionsRepo.where(
    (s) => s.courseId === course.id && s.status !== "cancelled",
  );

  for (const otherId of myCourseIds) {
    const other = coursesRepo.find(otherId);
    if (!other || other.status === "cancelled" || other.status === "finished") {
      continue;
    }

    // So theo buổi học cụ thể khi cả hai khoá đã có lịch
    const otherSessions = sessionsRepo.where(
      (s) => s.courseId === otherId && s.status !== "cancelled",
    );
    if (newSessions.length > 0 && otherSessions.length > 0) {
      const byDate = new Map<string, typeof otherSessions>();
      for (const s of otherSessions) {
        const list = byDate.get(s.date) ?? [];
        list.push(s);
        byDate.set(s.date, list);
      }
      const hit = newSessions.some((ns) =>
        (byDate.get(ns.date) ?? []).some((os) =>
          timeRangesOverlap(ns.startTime, ns.endTime, os.startTime, os.endTime),
        ),
      );
      if (hit) return other;
      continue;
    }

    // Chưa có lịch cụ thể → so mẫu tuần, và chỉ khi hai khoá có giao khoảng ngày
    if (!dateRangesOverlap(course, other)) continue;
    const hit = course.weeklyPattern.some((a) =>
      other.weeklyPattern.some(
        (b) =>
          a.dayOfWeek === b.dayOfWeek &&
          timeRangesOverlap(a.startTime, a.endTime, b.startTime, b.endTime),
      ),
    );
    if (hit) return other;
  }

  return null;
}

function dateRangesOverlap(a: Course, b: Course): boolean {
  return a.startDate <= b.endDate && b.startDate <= a.endDate;
}

/** Học viên có được tự huỷ đăng ký không. */
export function canCancelEnrollment(
  courseId: string,
  studentId: string,
): Result<void> {
  const course = coursesRepo.find(courseId);
  if (!course) return fail(MSG.notFound);

  const enrollment = enrollmentsRepo.findOne(
    (e) =>
      e.courseId === courseId && e.studentId === studentId && e.status === "active",
  );
  if (!enrollment) return fail("Bạn chưa đăng ký khoá học này.");

  if (course.status === "running") {
    return fail(
      "Khoá học đã khai giảng, vui lòng liên hệ trung tâm để huỷ đăng ký.",
    );
  }
  if (course.status === "finished") {
    return fail("Khoá học đã kết thúc, không thể huỷ đăng ký.");
  }

  return ok();
}

/** Kiểm tra dữ liệu khoá học trước khi lưu. */
export function validateCourse(
  data: Pick<
    Course,
    "code" | "minStudents" | "maxStudents" | "startDate" | "endDate" | "weeklyPattern"
  >,
  editingId?: string,
): Result<void> {
  const errors: string[] = [];

  const dup = coursesRepo.findOne(
    (c) => c.code.toLowerCase() === data.code.trim().toLowerCase(),
  );
  if (dup && dup.id !== editingId) errors.push(MSG.courseCodeTaken);

  if (data.minStudents > data.maxStudents) errors.push(MSG.invalidMinMax);
  if (data.startDate >= data.endDate) errors.push(MSG.invalidDateRange);
  if (data.weeklyPattern.length === 0) errors.push(MSG.emptyWeeklyPattern);

  for (const slot of data.weeklyPattern) {
    if (slot.startTime >= slot.endTime) {
      errors.push(MSG.invalidTimeRange);
      break;
    }
  }

  return errors.length > 0 ? fail(errors) : ok();
}

/** Khoá học sắp khai giảng mà chưa đủ sĩ số tối thiểu. */
export interface AtRiskInfo {
  course: Course;
  current: number;
  missing: number;
  daysLeft: number;
}
