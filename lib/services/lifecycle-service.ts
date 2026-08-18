import { MSGF } from "@/lib/constants/messages";
import {
  activeEnrollmentCount,
  coursesRepo,
  enrollmentsRepo,
  getMeta,
  sessionsRepo,
  setMeta,
} from "@/lib/storage/db";
import type { Course } from "@/lib/types";
import { dayjs, todayIso } from "@/lib/utils/date";
import { pushToMany } from "./notification-service";

export interface LifecycleReport {
  cancelled: Course[];
  started: Course[];
  finished: Course[];
}

export function isEmptyReport(r: LifecycleReport): boolean {
  return (
    r.cancelled.length === 0 && r.started.length === 0 && r.finished.length === 0
  );
}

/**
 * Không có backend nên vòng đời khoá học được tính ở client:
 * gọi sau khi đăng nhập và mỗi lần vào khu vực chính (có throttle).
 */
export function runLifecycleCheck(today = todayIso()): LifecycleReport {
  const report: LifecycleReport = { cancelled: [], started: [], finished: [] };

  for (const course of coursesRepo.all()) {
    if (course.status === "open" && course.startDate <= today) {
      const count = activeEnrollmentCount(course.id);

      if (count < course.minStudents) {
        const reason = MSGF.cancelledNotEnough(count, course.minStudents);
        const affected = enrollmentsRepo.where(
          (e) => e.courseId === course.id && e.status === "active",
        );

        coursesRepo.update(course.id, {
          status: "cancelled",
          cancelReason: reason,
        });
        enrollmentsRepo.updateWhere(
          (e) => e.courseId === course.id && e.status === "active",
          { status: "cancelled", cancelReason: reason },
        );
        sessionsRepo.updateWhere(
          (s) => s.courseId === course.id && s.status === "scheduled",
          { status: "cancelled", note: reason },
        );

        pushToMany(
          [...affected.map((e) => e.studentId), course.teacherId],
          `Khoá học "${course.name}" đã bị huỷ`,
          `${reason}. Học phí (nếu đã đóng) sẽ được hoàn lại theo quy định của trung tâm.`,
          "error",
        );

        report.cancelled.push({ ...course, status: "cancelled", cancelReason: reason });
        continue;
      }

      coursesRepo.update(course.id, { status: "running" });
      pushToMany(
        [
          ...enrollmentsRepo
            .where((e) => e.courseId === course.id && e.status === "active")
            .map((e) => e.studentId),
          course.teacherId,
        ],
        `Khoá học "${course.name}" đã khai giảng`,
        MSGF.courseStarted(course.name),
        "success",
      );
      report.started.push({ ...course, status: "running" });
      continue;
    }

    if (course.status === "running" && course.endDate < today) {
      coursesRepo.update(course.id, { status: "finished" });
      enrollmentsRepo.updateWhere(
        (e) => e.courseId === course.id && e.status === "active",
        { status: "completed" },
      );
      report.finished.push({ ...course, status: "finished" });
    }
  }

  setMeta({ lastLifecycleRun: new Date().toISOString() });
  return report;
}

/** Chạy tối đa 1 lần/giờ để không tốn công mỗi lần điều hướng. */
export function runLifecycleCheckThrottled(
  minIntervalMinutes = 60,
): LifecycleReport | null {
  const last = getMeta().lastLifecycleRun;
  if (last && dayjs().diff(dayjs(last), "minute") < minIntervalMinutes) {
    return null;
  }
  return runLifecycleCheck();
}
