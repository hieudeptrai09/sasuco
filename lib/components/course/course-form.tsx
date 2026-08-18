"use client";

import {
  Col,
  DatePicker,
  Form,
  Input,
  InputNumber,
  Modal,
  Row,
  Select,
} from "antd";
import { useEffect, useState } from "react";
import { WeeklyPatternInput } from "@/lib/components/schedule/weekly-pattern-input";
import { COURSE_STATUS_LABEL } from "@/lib/constants/labels";
import { MSG, MSGF } from "@/lib/constants/messages";
import { useCollection } from "@/lib/hooks/use-collection";
import { useNotify } from "@/lib/hooks/use-notify";
import {
  createCourse,
  updateCourse,
  type CourseInput,
} from "@/lib/services/course-service";
import { roomsRepo, usersRepo } from "@/lib/storage/db";
import type { Course, CourseStatus, WeeklySlot } from "@/lib/types";
import { DATE_FORMAT, dayjs, toIsoDate, type Dayjs } from "@/lib/utils/date";

const { RangePicker } = DatePicker;

interface CourseFormValues {
  code: string;
  name: string;
  description?: string;
  teacherId: string;
  defaultRoomId: string;
  minStudents: number;
  maxStudents: number;
  dateRange: [Dayjs, Dayjs];
  fee: number;
  status: CourseStatus;
  weeklyPattern: WeeklySlot[];
}

interface CourseFormProps {
  open: boolean;
  /** Có khoá học = chế độ sửa, không có = tạo mới */
  course?: Course | null;
  onClose: () => void;
  onSaved?: (course: Course) => void;
}

const STATUS_OPTIONS = (Object.keys(COURSE_STATUS_LABEL) as CourseStatus[]).map(
  (value) => ({ value, label: COURSE_STATUS_LABEL[value] }),
);

const DEFAULT_VALUES: Partial<CourseFormValues> = {
  minStudents: 5,
  maxStudents: 20,
  fee: 0,
  status: "draft",
  weeklyPattern: [],
};

/** Modal tạo mới / chỉnh sửa khoá học. */
export function CourseForm({ open, course, onClose, onSaved }: CourseFormProps) {
  const notify = useNotify();
  const [form] = Form.useForm<CourseFormValues>();
  const [submitting, setSubmitting] = useState(false);

  const { data: users } = useCollection(usersRepo);
  const { data: rooms } = useCollection(roomsRepo);

  const teacherOptions = users
    .filter((u) => u.role === "teacher")
    .map((u) => ({
      value: u.id,
      label: u.isActive ? u.fullName : `${u.fullName} (ngừng hoạt động)`,
      disabled: !u.isActive,
    }));

  const roomOptions = rooms.map((r) => ({
    value: r.id,
    label: r.isActive
      ? `${r.code} — ${r.name} (${r.capacity} chỗ)`
      : `${r.code} — ${r.name} (ngừng hoạt động)`,
    disabled: !r.isActive,
  }));

  useEffect(() => {
    if (!open) return;
    if (course) {
      form.setFieldsValue({
        code: course.code,
        name: course.name,
        description: course.description,
        teacherId: course.teacherId,
        defaultRoomId: course.defaultRoomId,
        minStudents: course.minStudents,
        maxStudents: course.maxStudents,
        dateRange: [dayjs(course.startDate), dayjs(course.endDate)],
        fee: course.fee,
        status: course.status,
        weeklyPattern: course.weeklyPattern.map((s) => ({ ...s })),
      });
    } else {
      form.resetFields();
      form.setFieldsValue(DEFAULT_VALUES);
    }
  }, [open, course, form]);

  const handleSubmit = async () => {
    let values: CourseFormValues;
    try {
      values = await form.validateFields();
    } catch {
      return; // antd đã hiển thị lỗi ngay tại từng ô nhập
    }

    const [start, end] = values.dateRange;
    const input: CourseInput = {
      code: values.code.trim(),
      name: values.name.trim(),
      description: values.description?.trim() ?? "",
      teacherId: values.teacherId,
      defaultRoomId: values.defaultRoomId,
      minStudents: values.minStudents,
      maxStudents: values.maxStudents,
      startDate: toIsoDate(start),
      endDate: toIsoDate(end),
      fee: values.fee,
      weeklyPattern: values.weeklyPattern,
      status: values.status,
    };

    setSubmitting(true);
    const result = course ? updateCourse(course.id, input) : createCourse(input);
    setSubmitting(false);

    if (!result.ok) {
      notify.error(MSG.saveFailed, result.errors);
      return;
    }

    notify.success(course ? MSG.updateSuccess : MSG.createSuccess);
    onSaved?.(result.data);
    onClose();
  };

  return (
    <Modal
      open={open}
      title={course ? `Sửa khoá học: ${course.name}` : "Thêm khoá học"}
      okText={course ? "Lưu thay đổi" : "Tạo khoá học"}
      cancelText="Huỷ"
      width={760}
      destroyOnHidden
      confirmLoading={submitting}
      onOk={handleSubmit}
      onCancel={onClose}
    >
      <Form<CourseFormValues>
        form={form}
        layout="vertical"
        requiredMark={false}
        className="mt-4"
        initialValues={DEFAULT_VALUES}
      >
        <Row gutter={16}>
          <Col xs={24} md={8}>
            <Form.Item
              name="code"
              label="Mã khoá học"
              rules={[{ required: true, message: MSGF.required("mã khoá học") }]}
            >
              <Input placeholder="Ví dụ: TA-B1-01" />
            </Form.Item>
          </Col>
          <Col xs={24} md={16}>
            <Form.Item
              name="name"
              label="Tên khoá học"
              rules={[
                { required: true, message: MSGF.required("tên khoá học") },
                { min: 3, message: MSGF.minLength("Tên khoá học", 3) },
              ]}
            >
              <Input placeholder="Ví dụ: Tiếng Anh giao tiếp B1" />
            </Form.Item>
          </Col>
        </Row>

        <Form.Item name="description" label="Mô tả">
          <Input.TextArea
            rows={2}
            placeholder="Nội dung, đối tượng học viên, yêu cầu đầu vào…"
          />
        </Form.Item>

        <Row gutter={16}>
          <Col xs={24} md={12}>
            <Form.Item
              name="teacherId"
              label="Giảng viên phụ trách"
              rules={[
                { required: true, message: MSGF.requiredSelect("giảng viên") },
              ]}
            >
              <Select
                showSearch={{ optionFilterProp: "label" }}
                placeholder="Chọn giảng viên"
                options={teacherOptions}
                notFoundContent="Chưa có giảng viên nào"
              />
            </Form.Item>
          </Col>
          <Col xs={24} md={12}>
            <Form.Item
              name="defaultRoomId"
              label="Phòng học mặc định"
              rules={[
                { required: true, message: MSGF.requiredSelect("phòng học") },
              ]}
            >
              <Select
                showSearch={{ optionFilterProp: "label" }}
                placeholder="Chọn phòng học"
                options={roomOptions}
                notFoundContent="Chưa có phòng học nào"
              />
            </Form.Item>
          </Col>
        </Row>

        <Row gutter={16}>
          <Col xs={12} md={6}>
            <Form.Item
              name="minStudents"
              label="Sĩ số tối thiểu"
              rules={[
                { required: true, message: MSGF.required("sĩ số tối thiểu") },
              ]}
            >
              <InputNumber min={1} max={500} className="!w-full" />
            </Form.Item>
          </Col>
          <Col xs={12} md={6}>
            <Form.Item
              name="maxStudents"
              label="Sĩ số tối đa"
              rules={[
                { required: true, message: MSGF.required("sĩ số tối đa") },
              ]}
            >
              <InputNumber min={1} max={500} className="!w-full" />
            </Form.Item>
          </Col>
          <Col xs={24} md={12}>
            <Form.Item
              name="dateRange"
              label="Khoảng thời gian học"
              rules={[
                {
                  required: true,
                  message: MSGF.requiredSelect("khoảng thời gian"),
                },
              ]}
            >
              <RangePicker
                className="!w-full"
                format={DATE_FORMAT}
                placeholder={["Ngày khai giảng", "Ngày kết thúc"]}
              />
            </Form.Item>
          </Col>
        </Row>

        <Row gutter={16}>
          <Col xs={24} md={12}>
            <Form.Item
              name="fee"
              label="Học phí (VNĐ)"
              rules={[{ required: true, message: MSGF.required("học phí") }]}
            >
              <InputNumber min={0} step={100000} className="!w-full" />
            </Form.Item>
          </Col>
          <Col xs={24} md={12}>
            <Form.Item
              name="status"
              label="Trạng thái"
              rules={[
                { required: true, message: MSGF.requiredSelect("trạng thái") },
              ]}
            >
              <Select options={STATUS_OPTIONS} />
            </Form.Item>
          </Col>
        </Row>

        <Form.Item
          name="weeklyPattern"
          label="Mẫu lịch tuần"
          tooltip="Các buổi học lặp lại hằng tuần, dùng để sinh lịch tự động."
          rules={[
            {
              validator: (_, value: WeeklySlot[] | undefined) => {
                if (!value || value.length === 0) {
                  return Promise.reject(new Error(MSG.emptyWeeklyPattern));
                }
                if (value.some((s) => !s.startTime || !s.endTime)) {
                  return Promise.reject(
                    new Error("Vui lòng nhập đủ giờ bắt đầu và giờ kết thúc."),
                  );
                }
                if (value.some((s) => s.startTime >= s.endTime)) {
                  return Promise.reject(new Error(MSG.invalidTimeRange));
                }
                return Promise.resolve();
              },
            },
          ]}
        >
          <WeeklyPatternInput />
        </Form.Item>
      </Form>
    </Modal>
  );
}
