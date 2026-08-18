import { MSG } from "@/lib/constants/messages";
import { coursesRepo, sessionsRepo } from "@/lib/storage/db";
import type { ClassSession, Course, DayOfWeek } from "@/lib/types";
import { dayOfWeekOf, eachDateBetween } from "@/lib/utils/date";
import { generateId, nowIso } from "@/lib/utils/id";
import {
  dedupeConflicts,
  findScheduleConflicts,
  type ScheduleConflict,
  type SessionDraft,
} from "@/lib/validation/conflict";
import { fail, ok, type Result } from "@/lib/validation/result";

/** Sinh danh sách buổi học từ mẫu lịch tuần của khoá. */
export function generateSessionDrafts(course: Course): SessionDraft[] {
  const drafts: SessionDraft[] = [];
  const byDay = new Map<DayOfWeek, typeof course.weeklyPattern>();
  for (const slot of course.weeklyPattern) {
    const list = byDay.get(slot.dayOfWeek) ?? [];
    list.push(slot);
    byDay.set(slot.dayOfWeek, list);
  }

  for (const date of eachDateBetween(course.startDate, course.endDate)) {
    const slots = byDay.get(dayOfWeekOf(date) as DayOfWeek);
    if (!slots) continue;
    for (const slot of slots) {
      drafts.push({
        courseId: course.id,
        roomId: course.defaultRoomId,
        teacherId: course.teacherId,
        date,
        startTime: slot.startTime,
        endTime: slot.endTime,
      });
    }
  }

  return drafts.sort(
    (a, b) => a.date.localeCompare(b.date) || a.startTime.localeCompare(b.startTime),
  );
}

function draftToSession(draft: SessionDraft): ClassSession {
  const ts = nowIso();
  return {
    id: generateId(),
    createdAt: ts,
    updatedAt: ts,
    courseId: draft.courseId,
    roomId: draft.roomId,
    teacherId: draft.teacherId,
    date: draft.date,
    startTime: draft.startTime,
    endTime: draft.endTime,
    status: "scheduled",
  };
}

export interface ScheduleGenerationResult {
  created: ClassSession[];
  /** Các buổi bị bỏ qua vì xung đột, kèm lý do */
  skipped: { draft: SessionDraft; conflicts: ScheduleConflict[] }[];
}

/**
 * Sinh lịch cho cả khoá học.
 *
 * Mặc định là "tất cả hoặc không có gì": nếu bất kỳ buổi nào xung đột thì
 * KHÔNG ghi gì cả, trả về danh sách xung đột để UI hiển thị.
 * Với `skipConflicting = true`, các buổi sạch vẫn được tạo.
 */
export function createCourseSchedule(
  courseId: string,
  options: { skipConflicting?: boolean; replaceExisting?: boolean } = {},
): Result<ScheduleGenerationResult> {
  const course = coursesRepo.find(courseId);
  if (!course) return fail(MSG.notFound);

  if (options.replaceExisting) {
    // Chỉ xoá các buổi chưa diễn ra để không mất dữ liệu điểm danh
    sessionsRepo.removeWhere(
      (s) => s.courseId === courseId && s.status === "scheduled",
    );
  }

  const drafts = generateSessionDrafts(course);
  if (drafts.length === 0) return fail(MSG.noSessionGenerated);

  const accepted: ClassSession[] = [];
  const skipped: ScheduleGenerationResult["skipped"] = [];

  for (const draft of drafts) {
    // `accepted` truyền vào để các buổi trong cùng lô cũng kiểm tra lẫn nhau
    const conflicts = findScheduleConflicts(draft, accepted);
    if (conflicts.length > 0) {
      skipped.push({ draft, conflicts });
      continue;
    }
    accepted.push(draftToSession(draft));
  }

  if (skipped.length > 0 && !options.skipConflicting) {
    // Không ghi gì cả — trả lỗi để admin sửa mẫu lịch rồi thử lại
    return fail(dedupeConflicts(skipped.flatMap((s) => s.conflicts)).map((c) => c.message));
  }

  if (accepted.length > 0) {
    sessionsRepo.bulkWrite([...sessionsRepo.all(), ...accepted]);
  }

  return ok({ created: accepted, skipped });
}

export interface SessionInput {
  courseId: string;
  roomId: string;
  teacherId: string;
  date: string;
  startTime: string;
  endTime: string;
  topic?: string;
  note?: string;
}

export function createSession(input: SessionInput): Result<ClassSession> {
  const conflicts = findScheduleConflicts(input);
  if (conflicts.length > 0) {
    return fail(dedupeConflicts(conflicts).map((c) => c.message));
  }
  const created = sessionsRepo.create({ ...input, status: "scheduled" });
  return ok(created);
}

export function updateSession(
  id: string,
  input: Partial<SessionInput> & { status?: ClassSession["status"] },
): Result<ClassSession> {
  const existing = sessionsRepo.find(id);
  if (!existing) return fail(MSG.notFound);

  const merged = { ...existing, ...input };
  // Buổi đã huỷ thì không cần kiểm tra xung đột
  if (merged.status !== "cancelled") {
    const conflicts = findScheduleConflicts({ ...merged, id });
    if (conflicts.length > 0) {
      return fail(dedupeConflicts(conflicts).map((c) => c.message));
    }
  }

  return ok(sessionsRepo.update(id, input));
}

export function cancelSession(id: string, note?: string): Result<ClassSession> {
  const existing = sessionsRepo.find(id);
  if (!existing) return fail(MSG.notFound);
  return ok(sessionsRepo.update(id, { status: "cancelled", note }));
}

export function removeSession(id: string): void {
  sessionsRepo.remove(id);
}

// --- Truy vấn tiện dụng ----------------------------------------------------

export function sessionsOfCourse(courseId: string): ClassSession[] {
  return sessionsRepo
    .where((s) => s.courseId === courseId)
    .sort(byDateTime);
}

export function sessionsOfTeacher(teacherId: string): ClassSession[] {
  return sessionsRepo.where((s) => s.teacherId === teacherId).sort(byDateTime);
}

export function sessionsInRange(from: string, to: string): ClassSession[] {
  return sessionsRepo
    .where((s) => s.date >= from && s.date <= to)
    .sort(byDateTime);
}

export function byDateTime(a: ClassSession, b: ClassSession): number {
  return a.date.localeCompare(b.date) || a.startTime.localeCompare(b.startTime);
}
