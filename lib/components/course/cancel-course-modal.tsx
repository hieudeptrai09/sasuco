"use client";

import { Alert, Form, Input, Modal } from "antd";
import { useEffect, useState } from "react";
import { MSGF } from "@/lib/constants/messages";
import { useNotify } from "@/lib/hooks/use-notify";
import { cancelCourse } from "@/lib/services/course-service";
import type { Course } from "@/lib/types";

interface CancelCourseModalProps {
  open: boolean;
  course: Course | null;
  onClose: () => void;
  onCancelled?: () => void;
}

interface CancelFormValues {
  reason: string;
}

/** Hỏi lí do rồi huỷ khoá học (huỷ luôn đăng ký và các buổi chưa diễn ra). */
export function CancelCourseModal({
  open,
  course,
  onClose,
  onCancelled,
}: CancelCourseModalProps) {
  const notify = useNotify();
  const [form] = Form.useForm<CancelFormValues>();
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (open) form.resetFields();
  }, [open, form]);

  const handleOk = async () => {
    if (!course) return;
    let values: CancelFormValues;
    try {
      values = await form.validateFields();
    } catch {
      return;
    }

    setSubmitting(true);
    const result = cancelCourse(course.id, values.reason.trim());
    setSubmitting(false);

    if (!result.ok) {
      notify.error("Không thể huỷ khoá học", result.errors);
      return;
    }

    notify.success(`Đã huỷ khoá học "${course.name}"`);
    onCancelled?.();
    onClose();
  };

  return (
    <Modal
      open={open}
      title={course ? `Huỷ khoá học: ${course.name}` : "Huỷ khoá học"}
      okText="Huỷ khoá học"
      okButtonProps={{ danger: true }}
      cancelText="Đóng"
      destroyOnHidden
      confirmLoading={submitting}
      onOk={handleOk}
      onCancel={onClose}
    >
      <div className="mt-4 space-y-3">
        <Alert
          type="warning"
          showIcon
          title="Hành động này không thể hoàn tác"
          description="Toàn bộ đăng ký của học viên và các buổi học chưa diễn ra sẽ bị huỷ theo. Học viên và giảng viên sẽ nhận được thông báo."
        />
        <Form<CancelFormValues> form={form} layout="vertical" requiredMark={false}>
          <Form.Item
            name="reason"
            label="Lí do huỷ"
            rules={[
              { required: true, message: MSGF.required("lí do huỷ") },
              { min: 5, message: MSGF.minLength("Lí do huỷ", 5) },
            ]}
          >
            <Input.TextArea
              rows={3}
              placeholder="Ví dụ: Không đủ số học viên tối thiểu."
            />
          </Form.Item>
        </Form>
      </div>
    </Modal>
  );
}
