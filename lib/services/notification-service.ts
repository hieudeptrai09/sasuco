import { notificationsRepo } from "@/lib/storage/db";
import type { AppNotification, NotificationType } from "@/lib/types";

export function pushNotification(
  userId: string,
  title: string,
  content: string,
  type: NotificationType = "info",
  link?: string,
): AppNotification {
  return notificationsRepo.create({
    userId,
    title,
    content,
    type,
    isRead: false,
    link,
  });
}

export function pushToMany(
  userIds: string[],
  title: string,
  content: string,
  type: NotificationType = "info",
  link?: string,
): void {
  if (userIds.length === 0) return;
  notificationsRepo.createMany(
    userIds.map((userId) => ({
      userId,
      title,
      content,
      type,
      isRead: false,
      link,
    })),
  );
}

export function listFor(userId: string): AppNotification[] {
  return notificationsRepo
    .where((n) => n.userId === userId)
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
}

export function unreadCount(userId: string): number {
  return notificationsRepo.count((n) => n.userId === userId && !n.isRead);
}

export function markRead(id: string): void {
  notificationsRepo.update(id, { isRead: true });
}

export function markAllRead(userId: string): void {
  notificationsRepo.updateWhere(
    (n) => n.userId === userId && !n.isRead,
    { isRead: true },
  );
}

export function removeNotification(id: string): void {
  notificationsRepo.remove(id);
}

export function clearAllFor(userId: string): void {
  notificationsRepo.removeWhere((n) => n.userId === userId);
}
