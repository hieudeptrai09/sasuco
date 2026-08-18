"use client";

import { Empty, Tooltip } from "antd";
import { useMemo } from "react";

export interface BarDatum {
  label: string;
  value: number;
  /** Nội dung tooltip; mặc định là "label: value" */
  hint?: string;
}

interface BarChartProps {
  data: BarDatum[];
  height?: number;
  color?: string;
  /** Hàm định dạng giá trị hiển thị trên đầu cột */
  formatValue?: (value: number) => string;
  emptyText?: string;
}

/**
 * Biểu đồ cột thuần CSS — không kéo theo thư viện đồ hoạ nào.
 * Đủ dùng cho quy mô dashboard của trung tâm và giữ bundle nhẹ.
 */
export function BarChart({
  data,
  height = 200,
  color = "#1668dc",
  formatValue = (v) => String(v),
  emptyText = "Chưa có dữ liệu",
}: BarChartProps) {
  const max = useMemo(
    () => Math.max(1, ...data.map((d) => d.value)),
    [data],
  );

  if (data.length === 0 || data.every((d) => d.value === 0)) {
    return <Empty description={emptyText} />;
  }

  return (
    <div className="w-full overflow-x-auto sasuco-scroll">
      <div
        className="flex min-w-full items-end gap-2 sm:gap-3"
        style={{ height }}
      >
        {data.map((d) => {
          const ratio = d.value / max;
          return (
            <Tooltip key={d.label} title={d.hint ?? `${d.label}: ${formatValue(d.value)}`}>
              <div className="flex min-w-9 flex-1 flex-col items-center justify-end gap-1">
                <span className="text-xs font-medium text-black/65">
                  {d.value > 0 ? formatValue(d.value) : ""}
                </span>
                <div
                  className="w-full rounded-t-md transition-[height] duration-500"
                  style={{
                    height: `${Math.max(ratio * (height - 44), d.value > 0 ? 4 : 0)}px`,
                    background: `linear-gradient(180deg, ${color} 0%, ${color}b3 100%)`,
                  }}
                />
                <span className="whitespace-nowrap text-xs text-black/45">
                  {d.label}
                </span>
              </div>
            </Tooltip>
          );
        })}
      </div>
    </div>
  );
}

interface HBarProps {
  items: { label: string; value: number; max?: number; hint?: string }[];
  color?: string;
  formatValue?: (value: number) => string;
  emptyText?: string;
}

/** Biểu đồ thanh ngang — hợp với danh sách xếp hạng có nhãn dài. */
export function HorizontalBars({
  items,
  color = "#1668dc",
  formatValue = (v) => String(v),
  emptyText = "Chưa có dữ liệu",
}: HBarProps) {
  const max = Math.max(1, ...items.map((i) => i.max ?? i.value));

  if (items.length === 0) return <Empty description={emptyText} />;

  return (
    <div className="space-y-3">
      {items.map((item) => (
        <div key={item.label}>
          <div className="mb-1 flex items-center justify-between gap-2 text-sm">
            <span className="truncate text-black/85">{item.label}</span>
            <span className="shrink-0 font-medium text-black/65">
              {formatValue(item.value)}
            </span>
          </div>
          <Tooltip title={item.hint}>
            <div className="h-2 w-full overflow-hidden rounded-full bg-black/6">
              <div
                className="h-full rounded-full transition-[width] duration-500"
                style={{
                  width: `${Math.min((item.value / (item.max ?? max)) * 100, 100)}%`,
                  background: color,
                }}
              />
            </div>
          </Tooltip>
        </div>
      ))}
    </div>
  );
}
