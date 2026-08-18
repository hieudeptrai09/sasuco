"use client";

import { Button, Result } from "antd";
import { useEffect } from "react";

export default function MainError({
  error,
  retry,
}: {
  error: Error & { digest?: string };
  retry: () => void;
}) {
  useEffect(() => {
    console.error("[sasuco]", error);
  }, [error]);

  return (
    <Result
      status="error"
      title="Đã xảy ra lỗi"
      subTitle={
        error.message ||
        "Hệ thống gặp sự cố khi hiển thị trang này. Vui lòng thử lại."
      }
      extra={[
        <Button type="primary" key="retry" onClick={() => retry()}>
          Thử lại
        </Button>,
        <Button key="home" href="/">
          Về trang chủ
        </Button>,
      ]}
    />
  );
}
