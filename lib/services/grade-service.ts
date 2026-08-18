import { MSG } from "@/lib/constants/messages";
import { activeStudentIds, coursesRepo, gradesRepo } from "@/lib/storage/db";
import type { Grade } from "@/lib/types";
import { fail, ok, type Result } from "@/lib/validation/result";

export interface GradeEntry {
  studentId: string;
  midterm: number | null;
  final: number | null;
  comment?: string;
}

/** Điểm tổng = 40% giữa kỳ + 60% cuối kỳ; thiếu một cột thì lấy cột còn lại. */
export function computeTotal(
  midterm: number | null,
  final: number | null,
): number | null {
  if (midterm === null && final === null) return null;
  if (midterm === null) return final;
  if (final === null) return midterm;
  return Math.round((midterm * 0.4 + final * 0.6) * 10) / 10;
}

function inRange(v: number | null): boolean {
  return v === null || (v >= 0 && v <= 10);
}

export function saveGrades(
  courseId: string,
  entries: GradeEntry[],
): Result<void> {
  const course = coursesRepo.find(courseId);
  if (!course) return fail(MSG.notFound);

  for (const e of entries) {
    if (!inRange(e.midterm) || !inRange(e.final)) return fail(MSG.gradeRange);
  }

  const others = gradesRepo.all().filter((g) => g.courseId !== courseId);
  const existing = new Map(
    gradesRepo
      .where((g) => g.courseId === courseId)
      .map((g) => [g.studentId, g] as const),
  );

  const ts = new Date().toISOString();
  const next: Grade[] = entries.map((entry) => {
    const total = computeTotal(entry.midterm, entry.final);
    const prev = existing.get(entry.studentId);
    if (prev) {
      return { ...prev, ...entry, total, updatedAt: ts };
    }
    return {
      id: `${courseId}_${entry.studentId}`,
      createdAt: ts,
      updatedAt: ts,
      courseId,
      studentId: entry.studentId,
      midterm: entry.midterm,
      final: entry.final,
      total,
      comment: entry.comment,
    };
  });

  gradesRepo.bulkWrite([...others, ...next]);
  return ok();
}

/** Bảng điểm khởi tạo cho form nhập điểm. */
export function buildGradeSheet(courseId: string): GradeEntry[] {
  const saved = new Map(
    gradesRepo.where((g) => g.courseId === courseId).map((g) => [g.studentId, g] as const),
  );
  return activeStudentIds(courseId).map((studentId) => {
    const prev = saved.get(studentId);
    return {
      studentId,
      midterm: prev?.midterm ?? null,
      final: prev?.final ?? null,
      comment: prev?.comment,
    };
  });
}

export function gradesOfCourse(courseId: string): Grade[] {
  return gradesRepo.where((g) => g.courseId === courseId);
}

export function gradesOfStudent(studentId: string): Grade[] {
  return gradesRepo.where((g) => g.studentId === studentId);
}

export function gradeOf(courseId: string, studentId: string): Grade | undefined {
  return gradesRepo.findOne(
    (g) => g.courseId === courseId && g.studentId === studentId,
  );
}

/** Điểm trung bình của khoá, bỏ qua học viên chưa có điểm tổng. */
export function courseAverage(courseId: string): number | null {
  const scored = gradesOfCourse(courseId).filter((g) => g.total !== null);
  if (scored.length === 0) return null;
  const sum = scored.reduce((acc, g) => acc + (g.total ?? 0), 0);
  return Math.round((sum / scored.length) * 10) / 10;
}
