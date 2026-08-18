"use client";

import { App } from "antd";
import { useCallback, useMemo } from "react";
import { MSG } from "@/lib/constants/messages";

export interface Notify {
  /** Phản hồi ngắn: lưu xong, xoá xong… */
  success: (content: string) => void;
  info: (content: string) => void;
  /** Lỗi nghiệp vụ: một dòng dùng message, nhiều dòng dùng notification */
  error: (title: string, details?: string[] | string) => void;
  warning: (title: string, details?: string[] | string) => void;
  /** Hộp thoại xác nhận xoá, mặc định tiếng Việt */
  confirmDelete: (options?: {
    title?: string;
    content?: string;
    onOk: () => void | Promise<void>;
  }) => void;
  confirm: (options: {
    title: string;
    content?: React.ReactNode;
    okText?: string;
    onOk: () => void | Promise<void>;
  }) => void;
}

function renderDetails(details?: string[] | string) {
  if (!details) return undefined;
  const list = Array.isArray(details) ? details : [details];
  if (list.length === 1) return list[0];
  return (
    <ul className="m-0 list-disc pl-4">
      {list.map((d, i) => (
        <li key={i}>{d}</li>
      ))}
    </ul>
  );
}

/**
 * Bọc `App.useApp()` — bắt buộc dùng hook thay vì `message`/`notification`
 * tĩnh, vì bản tĩnh không thấy context của ConfigProvider (mất locale/theme).
 */
export function useNotify(): Notify {
  const { message, notification, modal } = App.useApp();

  const success = useCallback(
    (content: string) => {
      message.success(content);
    },
    [message],
  );

  const info = useCallback(
    (content: string) => {
      message.info(content);
    },
    [message],
  );

  const error = useCallback(
    (title: string, details?: string[] | string) => {
      const list = Array.isArray(details) ? details : details ? [details] : [];
      if (list.length === 0) {
        message.error(title);
        return;
      }
      notification.error({
        message: title,
        description: renderDetails(list),
        duration: 8,
        placement: "topRight",
      });
    },
    [message, notification],
  );

  const warning = useCallback(
    (title: string, details?: string[] | string) => {
      const list = Array.isArray(details) ? details : details ? [details] : [];
      if (list.length === 0) {
        message.warning(title);
        return;
      }
      notification.warning({
        message: title,
        description: renderDetails(list),
        duration: 8,
        placement: "topRight",
      });
    },
    [message, notification],
  );

  const confirm = useCallback<Notify["confirm"]>(
    ({ title, content, okText, onOk }) => {
      modal.confirm({
        title,
        content,
        okText: okText ?? MSG.yes,
        cancelText: MSG.no,
        onOk,
      });
    },
    [modal],
  );

  const confirmDelete = useCallback<Notify["confirmDelete"]>(
    (options) => {
      modal.confirm({
        title: options?.title ?? MSG.confirmDeleteTitle,
        content: options?.content ?? MSG.confirmDeleteContent,
        okText: "Xoá",
        okButtonProps: { danger: true },
        cancelText: MSG.no,
        onOk: options?.onOk,
      });
    },
    [modal],
  );

  return useMemo(
    () => ({ success, info, error, warning, confirm, confirmDelete }),
    [success, info, error, warning, confirm, confirmDelete],
  );
}
