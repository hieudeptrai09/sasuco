"use client";

import { StyleProvider } from "@ant-design/cssinjs";
import { App as AntApp, ConfigProvider, theme } from "antd";
import viVN from "antd/locale/vi_VN";
import { AuthProvider } from "./auth-provider";
import "@/lib/utils/date"; // đăng ký locale "vi" cho dayjs

/** Bảng màu và bo góc dùng chung cho toàn hệ thống. */
const sasucoTheme = {
  algorithm: theme.defaultAlgorithm,
  token: {
    colorPrimary: "#1668dc",
    colorInfo: "#1668dc",
    colorSuccess: "#26a65b",
    colorWarning: "#e8963a",
    colorError: "#dc4446",
    borderRadius: 8,
    fontFamily:
      "var(--font-geist-sans), -apple-system, 'Segoe UI', Roboto, Arial, sans-serif",
  },
  components: {
    Layout: {
      headerBg: "#ffffff",
      siderBg: "#001529",
      bodyBg: "#f2f4f7",
    },
    Menu: {
      darkItemBg: "#001529",
      darkSubMenuItemBg: "#000c17",
    },
    Card: {
      headerFontSize: 16,
    },
    Table: {
      headerBg: "#fafafa",
    },
  },
};

/**
 * `StyleProvider layer` đẩy CSS của antd vào `@layer antd` (thứ tự layer khai
 * báo ở globals.css), nhờ đó Tailwind utilities vẫn override được style antd.
 */
export function AppProviders({ children }: { children: React.ReactNode }) {
  return (
    <StyleProvider layer>
      <ConfigProvider locale={viVN} theme={sasucoTheme}>
        <AntApp className="h-full">
          <AuthProvider>{children}</AuthProvider>
        </AntApp>
      </ConfigProvider>
    </StyleProvider>
  );
}
