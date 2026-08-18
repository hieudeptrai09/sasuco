"use client";

import { LockOutlined, UserOutlined } from "@ant-design/icons";
import { Button, Card, Divider, Form, Input, Typography } from "antd";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { MSG } from "@/lib/constants/messages";
import { ROLE_HOME } from "@/lib/constants/roles";
import { useNotify } from "@/lib/hooks/use-notify";
import { useAuth } from "@/lib/providers/auth-provider";
import { DEMO_ACCOUNTS } from "@/lib/storage/seed";

interface LoginForm {
  username: string;
  password: string;
}

export default function LoginPage() {
  const { login, status, role } = useAuth();
  const router = useRouter();
  const notify = useNotify();
  const [form] = Form.useForm<LoginForm>();
  const [submitting, setSubmitting] = useState(false);

  // Đã đăng nhập rồi thì không ở lại trang login
  useEffect(() => {
    if (status === "authenticated" && role) {
      router.replace(ROLE_HOME[role]);
    }
  }, [status, role, router]);

  const onFinish = (values: LoginForm) => {
    setSubmitting(true);
    const result = login(values.username, values.password);
    setSubmitting(false);

    if (!result.ok) {
      notify.error(MSG.loginFailed, result.errors);
      return;
    }
    notify.success(`${MSG.loginSuccess}. Xin chào ${result.data.fullName}!`);
    router.replace(ROLE_HOME[result.data.role]);
  };

  const fillDemo = (username: string, password: string) => {
    form.setFieldsValue({ username, password });
  };

  return (
    <div className="grid gap-6 lg:grid-cols-[1.1fr_1fr] lg:items-center">
      <div className="hidden text-white lg:block">
        <div className="mb-4 flex items-center gap-3">
          <span className="flex h-12 w-12 items-center justify-center rounded-xl bg-white/15 text-2xl font-bold backdrop-blur">
            S
          </span>
          <div>
            <div className="text-2xl font-bold">SASUCO</div>
            <div className="text-white/70">Trung tâm đào tạo</div>
          </div>
        </div>
        <Typography.Title level={2} className="!text-white">
          Hệ thống quản lí trung tâm
        </Typography.Title>
        <Typography.Paragraph className="!text-white/80 !text-base">
          Quản lí khoá học, lịch học, phòng học, giảng viên và học viên trên một
          nền tảng duy nhất. Tự động phát hiện xung đột lịch, kiểm soát sĩ số và
          theo dõi hoạt động của trung tâm theo thời gian thực.
        </Typography.Paragraph>
        <ul className="mt-6 space-y-2 text-white/80">
          <li>• Phân quyền theo 4 vai trò: quản trị, giảng viên, học viên, giám đốc</li>
          <li>• Chống trùng lịch phòng học, giảng viên và học viên</li>
          <li>• Thống kê hoạt động và xuất báo cáo Excel</li>
        </ul>
      </div>

      <Card className="shadow-2xl" styles={{ body: { padding: 28 } }}>
        <div className="mb-6 text-center lg:hidden">
          <div className="text-2xl font-bold text-[#1668dc]">SASUCO</div>
          <div className="text-black/45">Hệ thống quản lí trung tâm</div>
        </div>

        <Typography.Title level={4} className="!mb-1">
          Đăng nhập
        </Typography.Title>
        <Typography.Text type="secondary">
          Nhập tài khoản được trung tâm cấp để tiếp tục.
        </Typography.Text>

        <Form
          form={form}
          layout="vertical"
          onFinish={onFinish}
          autoComplete="off"
          requiredMark={false}
          className="mt-6"
          size="large"
        >
          <Form.Item
            name="username"
            label="Tên đăng nhập"
            rules={[{ required: true, message: "Vui lòng nhập tên đăng nhập." }]}
          >
            <Input prefix={<UserOutlined />} placeholder="Ví dụ: admin" />
          </Form.Item>

          <Form.Item
            name="password"
            label="Mật khẩu"
            rules={[{ required: true, message: "Vui lòng nhập mật khẩu." }]}
          >
            <Input.Password prefix={<LockOutlined />} placeholder="Mật khẩu" />
          </Form.Item>

          <Button
            type="primary"
            htmlType="submit"
            block
            size="large"
            loading={submitting}
          >
            Đăng nhập
          </Button>
        </Form>

        <div className="mt-4 text-center">
          <Typography.Text type="secondary">
            Chưa có tài khoản?{" "}
            <Link href="/register">Đăng ký làm học viên</Link>
          </Typography.Text>
        </div>

        <Divider plain className="!text-xs">
          Tài khoản dùng thử
        </Divider>

        <div className="grid grid-cols-2 gap-2">
          {DEMO_ACCOUNTS.map((acc) => (
            <button
              key={acc.username}
              type="button"
              onClick={() => fillDemo(acc.username, acc.password)}
              className="cursor-pointer rounded-lg border border-black/8 bg-black/2 px-3 py-2 text-left transition-colors hover:border-[#1668dc] hover:bg-[#1668dc]/6"
            >
              <div className="text-xs text-black/45">{acc.role}</div>
              <div className="font-mono text-sm font-medium">{acc.username}</div>
              <div className="font-mono text-xs text-black/45">
                {acc.password}
              </div>
            </button>
          ))}
        </div>
      </Card>
    </div>
  );
}
