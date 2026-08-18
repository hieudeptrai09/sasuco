"use client";

import { Card, Progress, Statistic, Tooltip } from "antd";

interface StatCardProps {
  title: string;
  value: number | string;
  suffix?: string;
  prefix?: React.ReactNode;
  hint?: string;
  /** Dòng phụ nhỏ bên dưới, ví dụ "trên tổng 25" */
  footer?: React.ReactNode;
  accent?: string;
}

export function StatCard({
  title,
  value,
  suffix,
  prefix,
  hint,
  footer,
  accent = "#1668dc",
}: StatCardProps) {
  const body = (
    <Card className="h-full" styles={{ body: { padding: 18 } }}>
      <Statistic
        title={title}
        value={value}
        suffix={suffix}
        prefix={prefix}
        valueStyle={{ color: accent, fontSize: 26, fontWeight: 600 }}
      />
      {footer ? (
        <div className="mt-1 text-xs text-black/45">{footer}</div>
      ) : null}
    </Card>
  );

  return hint ? <Tooltip title={hint}>{body}</Tooltip> : body;
}

interface ProgressCardProps {
  title: string;
  percent: number;
  description?: React.ReactNode;
  strokeColor?: string;
}

export function ProgressCard({
  title,
  percent,
  description,
  strokeColor = "#26a65b",
}: ProgressCardProps) {
  return (
    <Card className="h-full" styles={{ body: { padding: 18 } }}>
      <div className="mb-2 text-sm text-black/45">{title}</div>
      <div className="flex items-center gap-4">
        <Progress
          type="circle"
          percent={Math.round(percent * 100)}
          size={92}
          strokeColor={strokeColor}
        />
        {description ? (
          <div className="min-w-0 text-sm text-black/65">{description}</div>
        ) : null}
      </div>
    </Card>
  );
}
