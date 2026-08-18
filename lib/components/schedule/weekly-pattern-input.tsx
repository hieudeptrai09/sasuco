"use client";

import { DeleteOutlined, PlusOutlined } from "@ant-design/icons";
import { Button, Select, TimePicker, Typography } from "antd";
import { WEEKDAY_OPTIONS } from "@/lib/constants/labels";
import type { DayOfWeek, WeeklySlot } from "@/lib/types";
import { formatTime, parseTime, TIME_FORMAT } from "./time-value";

interface WeeklyPatternInputProps {
  /** Do Form.Item truyền vào */
  value?: WeeklySlot[];
  onChange?: (value: WeeklySlot[]) => void;
  disabled?: boolean;
}

const EMPTY_SLOT: WeeklySlot = {
  dayOfWeek: 1,
  startTime: "",
  endTime: "",
};

/**
 * Bộ nhập mẫu lịch tuần: mỗi dòng là một buổi học cố định trong tuần
 * (thứ + giờ bắt đầu + giờ kết thúc). Giờ lưu dưới dạng chuỗi "HH:mm".
 */
export function WeeklyPatternInput({
  value = [],
  onChange,
  disabled,
}: WeeklyPatternInputProps) {
  const patch = (index: number, part: Partial<WeeklySlot>) => {
    onChange?.(value.map((slot, i) => (i === index ? { ...slot, ...part } : slot)));
  };

  const addRow = () => {
    onChange?.([...value, { ...EMPTY_SLOT }]);
  };

  const removeRow = (index: number) => {
    onChange?.(value.filter((_, i) => i !== index));
  };

  return (
    <div className="space-y-2">
      {value.length === 0 ? (
        <Typography.Text type="secondary" className="block text-sm">
          Chưa có buổi học nào trong tuần. Bấm “Thêm buổi trong tuần” để bắt đầu.
        </Typography.Text>
      ) : null}

      {value.map((slot, index) => (
        <div
          key={index}
          className="flex flex-wrap items-center gap-2 rounded-lg border border-black/8 p-2"
        >
          <Select<DayOfWeek>
            className="min-w-[140px] flex-1"
            disabled={disabled}
            placeholder="Chọn thứ"
            options={WEEKDAY_OPTIONS}
            value={slot.dayOfWeek}
            onChange={(dayOfWeek) => patch(index, { dayOfWeek })}
          />
          <TimePicker
            className="w-[110px]"
            disabled={disabled}
            format={TIME_FORMAT}
            minuteStep={5}
            needConfirm={false}
            placeholder="Bắt đầu"
            value={parseTime(slot.startTime)}
            onChange={(time) => patch(index, { startTime: formatTime(time) })}
          />
          <span className="text-black/45">–</span>
          <TimePicker
            className="w-[110px]"
            disabled={disabled}
            format={TIME_FORMAT}
            minuteStep={5}
            needConfirm={false}
            placeholder="Kết thúc"
            value={parseTime(slot.endTime)}
            onChange={(time) => patch(index, { endTime: formatTime(time) })}
          />
          <Button
            type="text"
            danger
            disabled={disabled}
            aria-label="Xoá buổi học trong tuần"
            icon={<DeleteOutlined />}
            onClick={() => removeRow(index)}
          />
        </div>
      ))}

      <Button
        type="dashed"
        block
        disabled={disabled}
        icon={<PlusOutlined />}
        onClick={addRow}
      >
        Thêm buổi trong tuần
      </Button>
    </div>
  );
}
