import { KEYS } from "@/lib/constants/storage-keys";
import type {
  AppNotification,
  Attendance,
  ClassSession,
  Course,
  DbMeta,
  Enrollment,
  Grade,
  Room,
  StudentProfile,
  TeacherProfile,
  User,
} from "@/lib/types";
import { safeGet, safeSet } from "./local-storage";
import { createRepository } from "./repository";

export const usersRepo = createRepository<User>(KEYS.users);
export const teacherProfilesRepo = createRepository<TeacherProfile>(
  KEYS.teacherProfiles,
);
export const studentProfilesRepo = createRepository<StudentProfile>(
  KEYS.studentProfiles,
);
export const roomsRepo = createRepository<Room>(KEYS.rooms);
export const coursesRepo = createRepository<Course>(KEYS.courses);
export const sessionsRepo = createRepository<ClassSession>(KEYS.sessions);
export const enrollmentsRepo = createRepository<Enrollment>(KEYS.enrollments);
export const attendancesRepo = createRepository<Attendance>(KEYS.attendances);
export const gradesRepo = createRepository<Grade>(KEYS.grades);
export const notificationsRepo = createRepository<AppNotification>(
  KEYS.notifications,
);

const DEFAULT_META: DbMeta = { seeded: false };

export function getMeta(): DbMeta {
  return safeGet<DbMeta>(KEYS.meta, DEFAULT_META);
}

export function setMeta(patch: Partial<DbMeta>): DbMeta {
  const next = { ...getMeta(), ...patch };
  safeSet(KEYS.meta, next);
  return next;
}

/** Tiện ích tra cứu dùng chung ở nhiều service. */
export function userName(userId: string): string {
  return usersRepo.find(userId)?.fullName ?? "(không rõ)";
}

export function roomName(roomId: string): string {
  const room = roomsRepo.find(roomId);
  return room ? `${room.code} — ${room.name}` : "(không rõ)";
}

export function courseName(courseId: string): string {
  return coursesRepo.find(courseId)?.name ?? "(không rõ)";
}

/** Số học viên đang theo học của một khoá. */
export function activeEnrollmentCount(courseId: string): number {
  return enrollmentsRepo.count(
    (e) => e.courseId === courseId && e.status === "active",
  );
}

export function activeStudentIds(courseId: string): string[] {
  return enrollmentsRepo
    .where((e) => e.courseId === courseId && e.status === "active")
    .map((e) => e.studentId);
}
