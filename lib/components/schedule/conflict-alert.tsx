"use client";

import { Alert, List } from "antd";
import { MSG } from "@/lib/constants/messages";

interface ConflictAlertProps {
  /** Danh sách thông báo xung đột (đã là tiếng Việt từ tầng service) */
  errors: string[];
  title?: string;
  /** Nút hành động phụ, ví dụ "Bỏ qua các buổi xung đột" */
  action?: React.ReactNode;
  className?: string;
}

/** Hiển thị các xung đột lịch học dưới dạng cảnh báo đỏ kèm danh sách. */
export function ConflictAlert({
  errors,
  title = MSG.scheduleConflictTitle,
  action,
  className,
}: ConflictAlertProps) {
  if (errors.length === 0) return null;

  return (
    <Alert
      type="error"
      showIcon
      className={className}
      title={title}
      action={action}
      description={
        <List
          size="small"
          split={false}
          dataSource={errors}
          renderItem={(item) => (
            <List.Item className="!border-0 !px-0 !py-0.5">
              <span className="text-sm">• {item}</span>
            </List.Item>
          )}
        />
      }
    />
  );
}
