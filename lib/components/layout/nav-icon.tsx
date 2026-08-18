"use client";

import {
  AppstoreOutlined,
  BellOutlined,
  BookOutlined,
  CalendarOutlined,
  DashboardOutlined,
  ExportOutlined,
  FileTextOutlined,
  HomeOutlined,
  SearchOutlined,
  SolutionOutlined,
  TeamOutlined,
  TrophyOutlined,
  UserOutlined,
} from "@ant-design/icons";

const ICONS: Record<string, React.ReactNode> = {
  dashboard: <DashboardOutlined />,
  book: <BookOutlined />,
  calendar: <CalendarOutlined />,
  teacher: <SolutionOutlined />,
  student: <TeamOutlined />,
  room: <HomeOutlined />,
  user: <UserOutlined />,
  export: <ExportOutlined />,
  report: <FileTextOutlined />,
  bell: <BellOutlined />,
  search: <SearchOutlined />,
  trophy: <TrophyOutlined />,
};

export function NavIcon({ name }: { name: string }) {
  return <>{ICONS[name] ?? <AppstoreOutlined />}</>;
}

export function navIconOf(name: string): React.ReactNode {
  return ICONS[name] ?? <AppstoreOutlined />;
}
