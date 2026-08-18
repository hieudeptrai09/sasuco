import { MSG } from "@/lib/constants/messages";
import {
  activeStudentIds,
  attendancesRepo,
  sessionsRepo,
} from "@/lib/storage/db";
import type { Attendance, AttendanceStatus } from "@/lib/types";
import { fail, ok, type Result } from "@/lib/validation/result";

export interface AttendanceEntry {
  studentId: string;
  status: AttendanceStatus;
  note?: string;
}

/** Ghi điểm danh cho một buổi: ghi đè toàn bộ bản ghi của buổi đó. */
export function saveAttendance(
  sessionId: string,
  entries: AttendanceEntry[],
): Result<void> {
  const session = sessionsRepo.find(sessionId);
  if (!session) return fail(MSG.notFound);
  if (session.status === "cancelled") {
    return fail("Buổi học đã bị huỷ, không thể điểm danh.");
  }

  const others = attendancesRepo.all().filter((a) => a.sessionId !== sessionId);
  const existing = new Map(
    attendancesRepo
      .where((a) => a.sessionId === sessionId)
      .map((a) => [a.studentId, a] as const),
  );

  const ts = new Date().toISOString();
  const next: Attendance[] = entries.map((entry) => {
    const prev = existing.get(entry.studentId);
    if (prev) {
      return { ...prev, status: entry.status, note: entry.note, updatedAt: ts };
    }
    return {
      id: `${sessionId}_${entry.studentId}`,
      createdAt: ts,
      updatedAt: ts,
      sessionId,
      studentId: entry.studentId,
      status: entry.status,
      note: entry.note,
    };
  });

  attendancesRepo.bulkWrite([...others, ...next]);
  sessionsRepo.update(sessionId, { status: "completed" });
  return ok();
}

export function attendanceOfSession(sessionId: string): Attendance[] {
  return attendancesRepo.where((a) => a.sessionId === sessionId);
}

/** Danh sách điểm danh khởi tạo sẵn cho form: mặc định "có mặt". */
export function buildAttendanceSheet(sessionId: string): AttendanceEntry[] {
  const session = sessionsRepo.find(sessionId);
  if (!session) return [];

  const saved = new Map(
    attendanceOfSession(sessionId).map((a) => [a.studentId, a] as const),
  );

  return activeStudentIds(session.courseId).map((studentId) => {
    const prev = saved.get(studentId);
    return {
      studentId,
      status: prev?.status ?? ("present" as AttendanceStatus),
      note: prev?.note,
    };
  });
}

export interface AttendanceSummary {
  total: number;
  present: number;
  absent: number;
  late: number;
  excused: number;
  /** (có mặt + đi muộn) / tổng */
  rate: number;
}

const EMPTY_SUMMARY: AttendanceSummary = {
  total: 0,
  present: 0,
  absent: 0,
  late: 0,
  excused: 0,
  rate: 0,
};

export function summarize(records: Attendance[]): AttendanceSummary {
  if (records.length === 0) return EMPTY_SUMMARY;
  const s = { ...EMPTY_SUMMARY, total: records.length };
  for (const r of records) s[r.status] += 1;
  s.rate = (s.present + s.late) / s.total;
  return s;
}

/** Chuyên cần của một học viên trong một khoá. */
export function studentAttendanceInCourse(
  courseId: string,
  studentId: string,
): AttendanceSummary {
  const sessionIds = new Set(
    sessionsRepo.where((s) => s.courseId === courseId).map((s) => s.id),
  );
  return summarize(
    attendancesRepo.where(
      (a) => a.studentId === studentId && sessionIds.has(a.sessionId),
    ),
  );
}

/** Chuyên cần toàn khoá học. */
export function courseAttendance(courseId: string): AttendanceSummary {
  const sessionIds = new Set(
    sessionsRepo.where((s) => s.courseId === courseId).map((s) => s.id),
  );
  return summarize(attendancesRepo.where((a) => sessionIds.has(a.sessionId)));
}

/** Chuyên cần toàn trung tâm. */
export function overallAttendance(): AttendanceSummary {
  return summarize(attendancesRepo.all());
}
