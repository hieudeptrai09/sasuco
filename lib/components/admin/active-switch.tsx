"use client";

import { Switch } from "antd";
import { useNotify } from "@/lib/hooks/use-notify";

interface ActiveSwitchProps {
  /** Trạng thái hiện tại */
  active: boolean;
  /** Tên đối tượng, dùng trong câu hỏi xác nhận */
  name: string;
  /** Loại đối tượng: "phòng học", "tài khoản", "giảng viên"… */
  entityLabel: string;
  /** Cảnh báo thêm khi ngừng hoạt động (ví dụ: đang phụ trách khoá học) */
  warnings?: string[];
  disabled?: boolean;
  /** Lý do bị vô hiệu hoá — hiển thị khi người dùng vẫn bấm vào */
  disabledReason?: string;
  onChange: (next: boolean) => void;
}

/**
 * Công tắc bật/tắt trạng thái hoạt động, luôn hỏi xác nhận trước khi đổi.
 * Dùng chung cho phòng học, người dùng, giảng viên và học viên.
 */
export function ActiveSwitch({
  active,
  name,
  entityLabel,
  warnings,
  disabled,
  disabledReason,
  onChange,
}: ActiveSwitchProps) {
  const notify = useNotify();

  const handleChange = (next: boolean) => {
    if (next) {
      notify.confirm({
        title: `Mở hoạt động lại cho ${entityLabel} "${name}"?`,
        content: `${
          entityLabel.charAt(0).toUpperCase() + entityLabel.slice(1)
        } sẽ được sử dụng bình thường trở lại.`,
        okText: "Mở hoạt động",
        onOk: () => onChange(true),
      });
      return;
    }

    notify.confirm({
      title: `Ngừng hoạt động ${entityLabel} "${name}"?`,
      content: (
        <div className="space-y-2">
          <div>
            {`${entityLabel.charAt(0).toUpperCase()}${entityLabel.slice(
              1,
            )} sẽ không thể được chọn cho dữ liệu mới. Dữ liệu cũ vẫn được giữ nguyên.`}
          </div>
          {warnings && warnings.length > 0 ? (
            <div>
              <div className="font-medium text-[#d89614]">Lưu ý:</div>
              <ul className="m-0 list-disc pl-4">
                {warnings.map((w, i) => (
                  <li key={i}>{w}</li>
                ))}
              </ul>
            </div>
          ) : null}
        </div>
      ),
      okText: "Ngừng hoạt động",
      onOk: () => onChange(false),
    });
  };

  return (
    <span
      onClick={() => {
        if (disabled && disabledReason) notify.warning(disabledReason);
      }}
    >
      <Switch
        size="small"
        checked={active}
        disabled={disabled}
        onChange={handleChange}
        aria-label={`Trạng thái hoạt động của ${name}`}
      />
    </span>
  );
}
