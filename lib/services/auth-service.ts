import { MSG } from "@/lib/constants/messages";
import { KEYS } from "@/lib/constants/storage-keys";
import { safeGet, safeRemove, safeSet } from "@/lib/storage/local-storage";
import { studentProfilesRepo, usersRepo } from "@/lib/storage/db";
import type { AuthSession, Role, User } from "@/lib/types";
import { fail, ok, type Result } from "@/lib/validation/result";
import { nowIso } from "@/lib/utils/id";

/**
 * CẢNH BÁO BẢO MẬT — ĐÂY KHÔNG PHẢI BĂM MẬT KHẨU THẬT.
 *
 * Ứng dụng chạy hoàn toàn ở trình duyệt, dữ liệu nằm trong localStorage nên
 * người dùng luôn có thể đọc/sửa. Hàm này chỉ nhằm tránh lưu mật khẩu dạng
 * plain text. Với hệ thống thật, bắt buộc phải băm phía máy chủ (bcrypt/argon2).
 */
const SALT = "sasuco::v1::demo-only";

export function hashPassword(password: string): string {
  const input = SALT + password + SALT;
  let h1 = 0x811c9dc5;
  let h2 = 0x01000193;
  for (let i = 0; i < input.length; i += 1) {
    const c = input.charCodeAt(i);
    h1 = Math.imul(h1 ^ c, 0x01000193) >>> 0;
    h2 = Math.imul(h2 + c + i, 0x85ebca6b) >>> 0;
  }
  return `${h1.toString(16).padStart(8, "0")}${h2.toString(16).padStart(8, "0")}`;
}

export function verifyPassword(password: string, hash: string): boolean {
  return hashPassword(password) === hash;
}

// --- Phiên đăng nhập -------------------------------------------------------

export function getSession(): AuthSession | null {
  return safeGet<AuthSession | null>(KEYS.session, null);
}

export function setSession(session: AuthSession): void {
  safeSet(KEYS.session, session);
}

export function clearSession(): void {
  safeRemove(KEYS.session);
}

/** Lấy user của phiên hiện tại, kèm kiểm tra tài khoản còn hoạt động. */
export function getCurrentUser(): User | null {
  const session = getSession();
  if (!session) return null;
  const user = usersRepo.find(session.userId);
  if (!user || !user.isActive) return null;
  return user;
}

// --- Nghiệp vụ -------------------------------------------------------------

export function login(username: string, password: string): Result<User> {
  const uname = username.trim().toLowerCase();
  const user = usersRepo.findOne((u) => u.username.toLowerCase() === uname);

  if (!user || !verifyPassword(password, user.passwordHash)) {
    return fail(MSG.wrongCredentials);
  }
  if (!user.isActive) {
    return fail(MSG.accountLocked);
  }

  setSession({ userId: user.id, role: user.role, loginAt: nowIso() });
  return ok(user);
}

export function logout(): void {
  clearSession();
}

export interface RegisterInput {
  username: string;
  password: string;
  fullName: string;
  email: string;
  phone: string;
  dateOfBirth?: string;
  address?: string;
}

/** Đăng ký công khai — luôn tạo tài khoản vai trò "student". */
export function register(input: RegisterInput): Result<User> {
  const errors: string[] = [];
  const uname = input.username.trim().toLowerCase();

  if (usersRepo.findOne((u) => u.username.toLowerCase() === uname)) {
    errors.push(MSG.usernameTaken);
  }
  const email = input.email.trim().toLowerCase();
  if (email && usersRepo.findOne((u) => u.email.toLowerCase() === email)) {
    errors.push(MSG.emailTaken);
  }
  if (errors.length > 0) return fail(errors);

  const user = usersRepo.create({
    username: input.username.trim(),
    passwordHash: hashPassword(input.password),
    fullName: input.fullName.trim(),
    email: input.email.trim(),
    phone: input.phone.trim(),
    role: "student",
    isActive: true,
  });

  studentProfilesRepo.create({
    userId: user.id,
    dateOfBirth: input.dateOfBirth ?? "",
    address: input.address ?? "",
    studentCode: nextStudentCode(),
  });

  return ok(user);
}

export function nextStudentCode(): string {
  const count = studentProfilesRepo.count();
  return `HV${String(count + 1).padStart(4, "0")}`;
}

export function changePassword(
  userId: string,
  oldPassword: string,
  newPassword: string,
): Result<void> {
  const user = usersRepo.find(userId);
  if (!user) return fail(MSG.notFound);
  if (!verifyPassword(oldPassword, user.passwordHash)) {
    return fail(MSG.wrongOldPassword);
  }
  usersRepo.update(userId, { passwordHash: hashPassword(newPassword) });
  return ok();
}

/** Admin đặt lại mật khẩu, không cần mật khẩu cũ. */
export function resetPassword(userId: string, newPassword: string): Result<void> {
  const user = usersRepo.find(userId);
  if (!user) return fail(MSG.notFound);
  usersRepo.update(userId, { passwordHash: hashPassword(newPassword) });
  return ok();
}

export function isRoleAllowed(role: Role, allow: Role[]): boolean {
  return allow.includes(role);
}
