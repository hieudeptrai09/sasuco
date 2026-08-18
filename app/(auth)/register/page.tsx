"use client";

import {
  HomeOutlined,
  LockOutlined,
  MailOutlined,
  PhoneOutlined,
  UserOutlined,
} from "@ant-design/icons";
import { Button, Card, DatePicker, Form, Input, Typography } from "antd";
import type { Dayjs } from "dayjs";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { MSG } from "@/lib/constants/messages";
import { useNotify } from "@/lib/hooks/use-notify";
import { register } from "@/lib/services/auth-service";
import { DATE_FORMAT, ISO_DATE } from "@/lib/utils/date";

interface RegisterForm {
  username: string;
  password: string;
  confirmPassword: string;
  fullName: string;
  email: string;
  phone: string;
  dateOfBirth?: Dayjs;
  address?: string;
}

export default function RegisterPage() {
  const router = useRouter();
  const notify = useNotify();
  const [submitting, setSubmitting] = useState(false);

  const onFinish = (values: RegisterForm) => {
    setSubmitting(true);
    const result = register({
      username: values.username,
      password: values.password,
      fullName: values.fullName,
      email: values.email,
      phone: values.phone,
      dateOfBirth: values.dateOfBirth?.format(ISO_DATE),
      address: values.address,
    });
    setSubmitting(false);

    if (!result.ok) {
      notify.error("Không thể tạo tài khoản", result.errors);
      return;
    }
    notify.success(MSG.registerSuccess);
    router.replace("/login");
  };

  return (
    <div className="mx-auto max-w-2xl">
      <Card className="shadow-2xl" styles={{ body: { padding: 28 } }}>
        <div className="mb-6 text-center">
          <div className="text-2xl font-bold text-[#1668dc]">SASUCO</div>
          <Typography.Title level={4} className="!mb-1 !mt-3">
            Đăng ký tài khoản học viên
          </Typography.Title>
          <Typography.Text type="secondary">
            Sau khi đăng ký, bạn có thể đăng nhập và ghi danh các khoá học đang
            mở.
          </Typography.Text>
        </div>

        <Form
          layout="vertical"
          onFinish={onFinish}
          autoComplete="off"
          requiredMark={false}
          scrollToFirstError
        >
          <div className="grid gap-x-4 sm:grid-cols-2">
            <Form.Item
              name="fullName"
              label="Họ và tên"
              rules={[
                { required: true, message: "Vui lòng nhập họ và tên." },
                { min: 2, message: "Họ và tên phải có ít nhất 2 ký tự." },
              ]}
            >
              <Input prefix={<UserOutlined />} placeholder="Nguyễn Văn A" />
            </Form.Item>

            <Form.Item
              name="username"
              label="Tên đăng nhập"
              rules={[
                { required: true, message: "Vui lòng nhập tên đăng nhập." },
                { min: 4, message: "Tên đăng nhập phải có ít nhất 4 ký tự." },
                {
                  pattern: /^[a-zA-Z0-9._-]+$/,
                  message:
                    "Chỉ dùng chữ không dấu, số và các ký tự . _ - (không có khoảng trắng).",
                },
              ]}
            >
              <Input placeholder="nguyenvana" />
            </Form.Item>

            <Form.Item
              name="email"
              label="Email"
              rules={[
                { required: true, message: "Vui lòng nhập email." },
                { type: "email", message: "Email không hợp lệ." },
              ]}
            >
              <Input prefix={<MailOutlined />} placeholder="email@example.com" />
            </Form.Item>

            <Form.Item
              name="phone"
              label="Số điện thoại"
              rules={[
                { required: true, message: "Vui lòng nhập số điện thoại." },
                {
                  pattern: /^0[0-9]{9}$/,
                  message: "Số điện thoại gồm 10 chữ số và bắt đầu bằng 0.",
                },
              ]}
            >
              <Input prefix={<PhoneOutlined />} placeholder="0901234567" />
            </Form.Item>

            <Form.Item
              name="password"
              label="Mật khẩu"
              rules={[
                { required: true, message: "Vui lòng nhập mật khẩu." },
                { min: 6, message: "Mật khẩu phải có ít nhất 6 ký tự." },
              ]}
            >
              <Input.Password prefix={<LockOutlined />} placeholder="Mật khẩu" />
            </Form.Item>

            <Form.Item
              name="confirmPassword"
              label="Xác nhận mật khẩu"
              dependencies={["password"]}
              rules={[
                { required: true, message: "Vui lòng xác nhận mật khẩu." },
                ({ getFieldValue }) => ({
                  validator(_, value) {
                    if (!value || getFieldValue("password") === value) {
                      return Promise.resolve();
                    }
                    return Promise.reject(new Error(MSG.passwordMismatch));
                  },
                }),
              ]}
            >
              <Input.Password
                prefix={<LockOutlined />}
                placeholder="Nhập lại mật khẩu"
              />
            </Form.Item>

            <Form.Item name="dateOfBirth" label="Ngày sinh">
              <DatePicker
                className="w-full"
                format={DATE_FORMAT}
                placeholder="Chọn ngày sinh"
                maxDate={undefined}
              />
            </Form.Item>

            <Form.Item name="address" label="Địa chỉ">
              <Input prefix={<HomeOutlined />} placeholder="Số nhà, đường, quận" />
            </Form.Item>
          </div>

          <Button
            type="primary"
            htmlType="submit"
            block
            size="large"
            loading={submitting}
          >
            Đăng ký
          </Button>
        </Form>

        <div className="mt-4 text-center">
          <Typography.Text type="secondary">
            Đã có tài khoản? <Link href="/login">Đăng nhập</Link>
          </Typography.Text>
        </div>
      </Card>
    </div>
  );
}
