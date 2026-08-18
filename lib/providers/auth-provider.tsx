"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react";
import type { Role, User } from "@/lib/types";
import {
  getCurrentUser,
  login as loginService,
  logout as logoutService,
} from "@/lib/services/auth-service";
import { usersRepo } from "@/lib/storage/db";
import { seedDatabase } from "@/lib/storage/seed";
import { runLifecycleCheckThrottled } from "@/lib/services/lifecycle-service";
import type { Result } from "@/lib/validation/result";

export type AuthStatus = "loading" | "authenticated" | "unauthenticated";

interface AuthContextValue {
  user: User | null;
  role: Role | null;
  status: AuthStatus;
  login: (username: string, password: string) => Result<User>;
  logout: () => void;
  /** Nạp lại user từ kho (sau khi sửa hồ sơ) */
  refresh: () => void;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  // Bắt đầu ở "loading" để lần render đầu trên server và client giống hệt nhau.
  const [user, setUser] = useState<User | null>(null);
  const [status, setStatus] = useState<AuthStatus>("loading");

  const refresh = useCallback(() => {
    const current = getCurrentUser();
    setUser(current);
    setStatus(current ? "authenticated" : "unauthenticated");
  }, []);

  useEffect(() => {
    // Seed chạy trước khi đọc phiên, để lần chạy đầu đã có tài khoản demo.
    seedDatabase();
    refresh();
  }, [refresh]);

  // Tài khoản bị admin khoá trong lúc đang đăng nhập → tự đăng xuất.
  useEffect(() => {
    return usersRepo.subscribe(() => {
      const current = getCurrentUser();
      setUser(current);
      setStatus(current ? "authenticated" : "unauthenticated");
    });
  }, []);

  // Vòng đời khoá học chạy ở client vì không có backend (throttle 1 lần/giờ).
  useEffect(() => {
    if (status !== "authenticated") return;
    runLifecycleCheckThrottled();
  }, [status]);

  const login = useCallback((username: string, password: string) => {
    const result = loginService(username, password);
    if (result.ok) {
      setUser(result.data);
      setStatus("authenticated");
    }
    return result;
  }, []);

  const logout = useCallback(() => {
    logoutService();
    setUser(null);
    setStatus("unauthenticated");
  }, []);

  const value = useMemo<AuthContextValue>(
    () => ({ user, role: user?.role ?? null, status, login, logout, refresh }),
    [user, status, login, logout, refresh],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error("useAuth phải được dùng bên trong <AuthProvider>.");
  }
  return ctx;
}
