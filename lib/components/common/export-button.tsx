"use client";

import { DownloadOutlined, FileExcelOutlined, FileTextOutlined } from "@ant-design/icons";
import { Button, Dropdown } from "antd";
import { useState } from "react";
import { MSG } from "@/lib/constants/messages";
import { useNotify } from "@/lib/hooks/use-notify";
import type { ReportRow } from "@/lib/services/report-service";
import { buildFilename, exportToCsv, exportToExcel } from "@/lib/utils/export";

interface ExportButtonProps {
  /** Tên báo cáo, dùng làm tên file và tên sheet */
  name: string;
  /** Hàm lấy dữ liệu — gọi lúc bấm nút để luôn lấy dữ liệu mới nhất */
  getRows: () => ReportRow[];
  type?: "default" | "primary" | "text" | "link";
  size?: "small" | "middle" | "large";
  label?: string;
  disabled?: boolean;
}

/** Nút xuất dữ liệu dùng chung: chọn Excel hoặc CSV. */
export function ExportButton({
  name,
  getRows,
  type = "default",
  size = "middle",
  label = "Xuất dữ liệu",
  disabled,
}: ExportButtonProps) {
  const notify = useNotify();
  const [loading, setLoading] = useState(false);

  const run = async (format: "xlsx" | "csv") => {
    setLoading(true);
    try {
      const rows = getRows();
      if (rows.length === 0) {
        notify.warning(MSG.exportEmpty);
        return;
      }
      const filename = buildFilename(name);
      if (format === "xlsx") {
        await exportToExcel([{ name, rows }], filename);
      } else {
        exportToCsv(rows, filename);
      }
      notify.success(`${MSG.exportSuccess}: ${filename}.${format}`);
    } catch (err) {
      notify.error(
        MSG.exportFailed,
        err instanceof Error ? err.message : MSG.unknownError,
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <Dropdown
      disabled={disabled}
      menu={{
        items: [
          {
            key: "xlsx",
            icon: <FileExcelOutlined />,
            label: "Xuất Excel (.xlsx)",
            onClick: () => void run("xlsx"),
          },
          {
            key: "csv",
            icon: <FileTextOutlined />,
            label: "Xuất CSV (.csv)",
            onClick: () => void run("csv"),
          },
        ],
      }}
    >
      <Button
        type={type}
        size={size}
        icon={<DownloadOutlined />}
        loading={loading}
        disabled={disabled}
      >
        {label}
      </Button>
    </Dropdown>
  );
}
