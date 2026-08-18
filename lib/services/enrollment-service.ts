import { MSG } from "@/lib/constants/messages";
import {
  activeEnrollmentCount,
  coursesRepo,
  enrollmentsRepo,
  gradesRepo,
  usersRepo,
} from "@/lib/storage/db";
import type { Course, Enrollment } from "@/lib/types";
import { nowIso } from "@/lib/utils/id";
import { fail, ok, type Result } from "@/lib/validation/result";
import { canCancelEnrollment, canEnroll } from "@/lib/validation/rules";
import { pushNotification } from "./notification-service";

export function enroll(courseId: string, studentId: string): Result<Enrollment> {
  const check = canEnroll(courseId, studentId);
  if (!check.ok) return check;

  const existing = enrollmentsRepo.findOne(
    (e) =>
      e.courseId === courseId &&
      e.studentId === studentId &&
      e.status === "cancelled",
  );

  // Đăng ký lại sau khi đã huỷ → tái sử dụng bản ghi cũ
  const enrollment = existing
    ? enrollmentsRepo.update(existing.id, {
        status: "active",
        enrolledAt: nowIso(),
        cancelReason: undefined,
      })
    : enrollmentsRepo.create({
        courseId,
        studentId,
        status: "active",
        enrolledAt: nowIso(),
      });

  const course = coursesRepo.find(courseId);
  if (course) {
    pushNotification(
      studentId,
      "Đăng ký khoá học thành công",
      `Bạn đã đăng ký khoá "${course.name}". Khai giảng ngày ${course.startDate}.`,
      "success",
      "/student/my-courses",
    );
  }

  return ok(enrollment);
}

export interface CancelResult {
  enrollment: Enrollment;
  /** Khoá tụt xuống dưới sĩ số tối thiểu sau khi huỷ */
  belowMin: boolean;
  course: Course | undefined;
  remaining: number;
}

export function cancelEnrollment(
  courseId: string,
  studentId: string,
  reason?: string,
): Result<CancelResult> {
  const check = canCancelEnrollment(courseId, studentId);
  if (!check.ok) return check;

  const enrollment = enrollmentsRepo.findOne(
    (e) =>
      e.courseId === courseId && e.studentId === studentId && e.status === "active",
  );
  if (!enrollment) return fail(MSG.notFound);

  const updated = enrollmentsRepo.update(enrollment.id, {
    status: "cancelled",
    cancelReason: reason,
  });

  const course = coursesRepo.find(courseId);
  const remaining = activeEnrollmentCount(courseId);

  return ok({
    enrollment: updated,
    course,
    remaining,
    belowMin: course ? remaining < course.minStudents : false,
  });
}

/** Admin thêm học viên trực tiếp vào khoá (bỏ qua trạng thái "open"). */
export function forceEnroll(
  courseId: string,
  studentId: string,
): Result<Enrollment> {
  const course = coursesRepo.find(courseId);
  if (!course) return fail(MSG.notFound);
  if (course.status === "cancelled" || course.status === "finished") {
    return fail(MSG.courseNotEditable);
  }

  const student = usersRepo.find(studentId);
  if (!student || student.role !== "student") return fail(MSG.notFound);
  if (!student.isActive) return fail(MSG.studentInactive);

  const dup = enrollmentsRepo.findOne(
    (e) =>
      e.courseId === courseId && e.studentId === studentId && e.status !== "cancelled",
  );
  if (dup) return fail("Học viên này đã có trong khoá học.");

  const current = activeEnrollmentCount(courseId);
  if (current >= course.maxStudents) {
    return fail(`Khoá học đã đủ ${current}/${course.maxStudents} học viên.`);
  }

  return ok(
    enrollmentsRepo.create({
      courseId,
      studentId,
      status: "active",
      enrolledAt: nowIso(),
    }),
  );
}

/** Admin gỡ học viên khỏi khoá. */
export function removeFromCourse(
  courseId: string,
  studentId: string,
  reason = "Quản trị viên gỡ khỏi khoá học",
): Result<void> {
  const enrollment = enrollmentsRepo.findOne(
    (e) =>
      e.courseId === courseId && e.studentId === studentId && e.status === "active",
  );
  if (!enrollment) return fail(MSG.notFound);

  enrollmentsRepo.update(enrollment.id, { status: "cancelled", cancelReason: reason });
  gradesRepo.removeWhere(
    (g) => g.courseId === courseId && g.studentId === studentId,
  );

  pushNotification(
    studentId,
    "Bạn đã bị gỡ khỏi khoá học",
    reason,
    "warning",
  );

  return ok();
}

// --- Truy vấn --------------------------------------------------------------

export function enrollmentsOfCourse(courseId: string): Enrollment[] {
  return enrollmentsRepo.where((e) => e.courseId === courseId);
}

export function activeEnrollmentsOfCourse(courseId: string): Enrollment[] {
  return enrollmentsRepo.where(
    (e) => e.courseId === courseId && e.status === "active",
  );
}

export function enrollmentsOfStudent(studentId: string): Enrollment[] {
  return enrollmentsRepo
    .where((e) => e.studentId === studentId)
    .sort((a, b) => b.enrolledAt.localeCompare(a.enrolledAt));
}

export function coursesOfStudent(studentId: string): Course[] {
  const ids = enrollmentsRepo
    .where((e) => e.studentId === studentId && e.status !== "cancelled")
    .map((e) => e.courseId);
  return coursesRepo.where((c) => ids.includes(c.id));
}
