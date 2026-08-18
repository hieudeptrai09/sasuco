"use client";

import {
  BellOutlined,
  LogoutOutlined,
  MenuFoldOutlined,
  MenuUnfoldOutlined,
  UserOutlined,
} from "@ant-design/icons";
import { Avatar, Badge, Button, Dropdown, Layout, Menu } from "antd";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useMemo, useState } from "react";
import { findActiveKey, NAV_BY_ROLE } from "@/lib/constants/navigation";
import { ROLE_LABEL } from "@/lib/constants/roles";
import { useNotify } from "@/lib/hooks/use-notify";
import { useAuth } from "@/lib/providers/auth-provider";
import { unreadCount } from "@/lib/services/notification-service";
import { notificationsRepo } from "@/lib/storage/db";
import { initialsOf } from "@/lib/utils/format";
import { navIconOf } from "./nav-icon";

const { Header, Sider, Content } = Layout;

export function AppShell({ children }: { children: React.ReactNode }) {
  const { user, role, logout } = useAuth();
  const pathname = usePathname();
  const router = useRouter();
  const notify = useNotify();
  const [collapsed, setCollapsed] = useState(false);
  const [unread, setUnread] = useState(0);

  const groups = useMemo(() => (role ? NAV_BY_ROLE[role] : []), [role]);

  const menuItems = useMemo(
    () =>
      groups.map((group) => ({
        key: group.key,
        label: group.label,
        type: "group" as const,
        children: group.items.map((item) => ({
          key: item.key,
          icon: navIconOf(item.icon),
          label: <Link href={item.href}>{item.label}</Link>,
        })),
      })),
    [groups],
  );

  const activeKey = useMemo(
    () => findActiveKey(pathname, groups),
    [pathname, groups],
  );

  // Đếm thông báo chưa đọc, cập nhật khi kho thông báo thay đổi
  useEffect(() => {
    if (!user) return;
    const refresh = () => setUnread(unreadCount(user.id));
    refresh();
    return notificationsRepo.subscribe(refresh);
  }, [user]);

  const handleLogout = () => {
    notify.confirm({
      title: "Đăng xuất khỏi hệ thống?",
      content: "Bạn sẽ cần đăng nhập lại để tiếp tục sử dụng.",
      okText: "Đăng xuất",
      onOk: () => {
        logout();
        router.replace("/login");
      },
    });
  };

  return (
    <Layout className="min-h-screen">
      <Sider
        theme="dark"
        collapsible
        collapsed={collapsed}
        onCollapse={setCollapsed}
        trigger={null}
        width={248}
        breakpoint="lg"
        collapsedWidth={64}
        className="!fixed left-0 top-0 bottom-0 z-20 overflow-auto sasuco-scroll"
      >
        <Link
          href="/"
          className="flex h-16 items-center gap-2 px-4 text-white hover:text-white"
        >
          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-[#1668dc] font-bold">
            S
          </span>
          {!collapsed && (
            <span className="flex flex-col leading-tight">
              <span className="text-base font-semibold">SASUCO</span>
              <span className="text-[11px] text-white/60">
                Quản lí trung tâm
              </span>
            </span>
          )}
        </Link>

        <Menu
          theme="dark"
          mode="inline"
          selectedKeys={activeKey ? [activeKey] : []}
          items={menuItems}
        />
      </Sider>

      <Layout
        style={{ marginInlineStart: collapsed ? 64 : 248 }}
        className="transition-[margin] duration-200"
      >
        <Header className="sticky top-0 z-10 flex items-center justify-between gap-3 border-b border-black/6 !px-4">
          <Button
            type="text"
            aria-label={collapsed ? "Mở rộng menu" : "Thu gọn menu"}
            icon={collapsed ? <MenuUnfoldOutlined /> : <MenuFoldOutlined />}
            onClick={() => setCollapsed((v) => !v)}
          />

          <div className="flex items-center gap-3">
            <Link href="/notifications" aria-label="Thông báo">
              <Badge count={unread} size="small">
                <Button type="text" icon={<BellOutlined />} />
              </Badge>
            </Link>

            <Dropdown
              menu={{
                items: [
                  {
                    key: "profile",
                    icon: <UserOutlined />,
                    label: <Link href="/profile">Tài khoản của tôi</Link>,
                  },
                  { type: "divider" },
                  {
                    key: "logout",
                    icon: <LogoutOutlined />,
                    label: "Đăng xuất",
                    danger: true,
                    onClick: handleLogout,
                  },
                ],
              }}
              placement="bottomRight"
            >
              <button
                type="button"
                className="flex cursor-pointer items-center gap-2 rounded-lg border-0 bg-transparent px-2 py-1 hover:bg-black/4"
              >
                <Avatar style={{ backgroundColor: "#1668dc" }} size="small">
                  {user ? initialsOf(user.fullName) : "?"}
                </Avatar>
                <span className="hidden text-left leading-tight sm:flex sm:flex-col">
                  <span className="text-sm font-medium">{user?.fullName}</span>
                  {role && (
                    <span className="text-[11px] text-black/45">
                      {ROLE_LABEL[role]}
                    </span>
                  )}
                </span>
              </button>
            </Dropdown>
          </div>
        </Header>

        <Content className="p-4 md:p-6">
          <div className="mx-auto w-full max-w-[1400px]">{children}</div>
        </Content>
      </Layout>
    </Layout>
  );
}
