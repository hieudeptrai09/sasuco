import { MSGF } from "@/lib/constants/messages";
import {
  activeStudentIds,
  coursesRepo,
  roomsRepo,
  sessionsRepo,
  usersRepo,
} from "@/lib/storage/db";
import type { ClassSession } from "@/lib/types";
import { formatDate } from "@/lib/utils/date";
import { timeRangesOverlap, toMinutes } from "@/lib/utils/time";

export interface SessionDraft {
  /** Có id nghĩa là đang sửa buổi học sẵn có — bỏ qua chính nó khi so sánh */
  id?: string;
  courseId: string;
  roomId: string;
  teacherId: string;
  /** "YYYY-MM-DD" */
  date: string;
  startTime: string;
  endTime: string;
}

export type ConflictKind =
  | "time"
  | "room"
  | "teacher"
  | "student"
  | "inactive"
  | "capacity";

export interface ScheduleConflict {
  kind: ConflictKind;
  /** Thông báo tiếng Việt hiển thị trực tiếp cho người dùng */
  message: string;
  conflictingSessionId?: string;
  entityName?: string;
}

function overlaps(draft: SessionDraft, session: ClassSession): boolean {
  if (session.date !== draft.date) return false;
  return timeRangesOverlap(
    draft.startTime,
    draft.endTime,
    session.startTime,
    session.endTime,
  );
}

/**
 * Tìm mọi xung đột của một buổi học dự kiến.
 *
 * @param draft buổi học cần kiểm tra
 * @param extraSessions các buổi học chưa lưu vào kho (dùng khi sinh lịch hàng
 *        loạt — các buổi trong cùng lô cũng phải kiểm tra lẫn nhau)
 */
export function findScheduleConflicts(
  draft: SessionDraft,
  extraSessions: ClassSession[] = [],
): ScheduleConflict[] {
  const conflicts: ScheduleConflict[] = [];

  // 1. Khung giờ hợp lệ
  const start = toMinutes(draft.startTime);
  const end = toMinutes(draft.endTime);
  if (Number.isNaN(start) || Number.isNaN(end) || end <= start) {
    conflicts.push({
      kind: "time",
      message: "Giờ kết thúc phải sau giờ bắt đầu.",
    });
    return conflicts; // các kiểm tra sau vô nghĩa nếu giờ đã sai
  }

  // 2. Phòng và giảng viên còn hoạt động
  const room = roomsRepo.find(draft.roomId);
  if (!room) {
    conflicts.push({ kind: "inactive", message: "Không tìm thấy phòng học." });
  } else if (!room.isActive) {
    conflicts.push({
      kind: "inactive",
      message: `Phòng ${room.code} đang ngừng hoạt động, không thể xếp lịch.`,
      entityName: room.code,
    });
  }

  const teacher = usersRepo.find(draft.teacherId);
  if (!teacher) {
    conflicts.push({ kind: "inactive", message: "Không tìm thấy giảng viên." });
  } else if (!teacher.isActive) {
    conflicts.push({
      kind: "inactive",
      message: `Giảng viên ${teacher.fullName} đang ngừng hoạt động, không thể xếp lịch.`,
      entityName: teacher.fullName,
    });
  }

  // 3. Sức chứa phòng so với sĩ số hiện tại
  const studentIds = activeStudentIds(draft.courseId);
  if (room && room.capacity < studentIds.length) {
    conflicts.push({
      kind: "capacity",
      message: MSGF.roomTooSmall(room.code, room.capacity, studentIds.length),
      entityName: room.code,
    });
  }

  // 4. Đối chiếu với các buổi học khác (đã lưu + cùng lô), bỏ qua buổi đã huỷ
  const candidates = [...sessionsRepo.all(), ...extraSessions].filter(
    (s) => s.status !== "cancelled" && s.id !== draft.id,
  );

  const studentSet = new Set(studentIds);
  const clashingStudents = new Set<string>();

  for (const other of candidates) {
    if (!overlaps(draft, other)) continue;

    // 4a. Trùng phòng
    if (other.roomId === draft.roomId) {
      conflicts.push({
        kind: "room",
        message: MSGF.roomConflict(
          roomsRepo.find(other.roomId)?.code ?? "?",
          coursesRepo.find(other.courseId)?.name ?? "?",
          other.startTime,
          other.endTime,
          formatDate(other.date),
        ),
        conflictingSessionId: other.id,
      });
    }

    // 4b. Trùng giảng viên
    if (other.teacherId === draft.teacherId) {
      conflicts.push({
        kind: "teacher",
        message: MSGF.teacherConflict(
          usersRepo.find(other.teacherId)?.fullName ?? "?",
          coursesRepo.find(other.courseId)?.name ?? "?",
          other.startTime,
          other.endTime,
          formatDate(other.date),
        ),
        conflictingSessionId: other.id,
      });
    }

    // 4c. Trùng học viên (chỉ xét buổi của khoá khác)
    if (other.courseId !== draft.courseId && studentSet.size > 0) {
      for (const sid of activeStudentIds(other.courseId)) {
        if (studentSet.has(sid)) clashingStudents.add(sid);
      }
    }
  }

  if (clashingStudents.size > 0) {
    const names = [...clashingStudents]
      .slice(0, 3)
      .map((id) => usersRepo.find(id)?.fullName ?? "?");
    conflicts.push({
      kind: "student",
      message: MSGF.studentConflict(clashingStudents.size, names),
    });
  }

  return conflicts;
}

/** Gộp các thông báo trùng lặp (hay gặp khi sinh lịch cả khoá). */
export function dedupeConflicts(
  conflicts: ScheduleConflict[],
): ScheduleConflict[] {
  const seen = new Set<string>();
  return conflicts.filter((c) => {
    if (seen.has(c.message)) return false;
    seen.add(c.message);
    return true;
  });
}
