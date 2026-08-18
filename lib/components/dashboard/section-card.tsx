"use client";

import { Card } from "antd";

interface SectionCardProps {
  /** Tiêu đề mục — luôn bằng tiếng Việt */
  title: React.ReactNode;
  /** Dòng mô tả nhỏ dưới tiêu đề, ví dụ "6 tháng gần nhất" */
  subtitle?: React.ReactNode;
  extra?: React.ReactNode;
  className?: string;
  children: React.ReactNode;
}

/**
 * Khung thẻ có tiêu đề dùng chung cho các mục của bảng điều khiển,
 * để cả trang đọc như một bản báo cáo có đề mục rõ ràng.
 */
export function SectionCard({
  title,
  subtitle,
  extra,
  className,
  children,
}: SectionCardProps) {
  return (
    <Card
      variant="outlined"
      className={`h-full ${className ?? ""}`}
      title={
        <div className="py-1">
          <div className="text-base leading-snug font-semibold">{title}</div>
          {subtitle ? (
            <div className="text-xs leading-snug font-normal text-black/45">
              {subtitle}
            </div>
          ) : null}
        </div>
      }
      extra={extra}
      styles={{
        title: { whiteSpace: "normal", overflow: "visible" },
        body: { padding: 18 },
      }}
    >
      {children}
    </Card>
  );
}
