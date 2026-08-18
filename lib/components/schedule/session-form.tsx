"use client";

import { Col, DatePicker, Form, Input, Modal, Row, Select, TimePicker } from "antd";
import { useEffect, useState } from "react";
import { ConflictAlert } from "@/lib/components/schedule/conflict-alert";
import { SESSION_STATUS_LABEL } from "@/lib/constants/labels";
import { MSG, MSGF } from "@/lib/constants/messages";
import { useCollection } from "@/lib/hooks/use-collection";
import { useNotify } from "@/lib/hooks/use-notify";
import {
  createSession,
  updateSession,
  type SessionInput,
} from "@/lib/services/schedule-service";
import { coursesRepo, roomsRepo, usersRepo } from "@/lib/storage/db";
import type { ClassSession, SessionStatus } from "@/lib/types";
import { DATE_FORMAT, dayjs, toIsoDate, type Dayjs } from "@/lib/utils/date";
import { formatTime, parseTime, TIME_FORMAT } from "./time-value";

interface SessionFormValues {
  courseId: string;
  date: Dayjs;
  startTime: Dayjs;
  endTime: Dayjs;
  roomId: string;
  teacherId: string;
  topic?: string;
  note?: string;
  status?: SessionStatus;
}

interface SessionFormProps {
  open: boolean;
  /** Có buổi học = chế độ sửa */
  session?: ClassSession | null;
  /** Khoá học cố định (khi mở từ trang chi tiết khoá học) */
  fixedCourseId?: string;
  /** Ngày gợi ý sẵn khi tạo mới (khi bấm vào một cột ngày trên lưới tuần) */
  defaultDate?: string;
  onClose: () => void;
  onSaved?: () => void;
}

const STATUS_OPTIONS = (
  Object.keys(SESSION_STATUS_LABEL) as SessionStatus[]
).map((value) => ({ value, label: SESSION_STATUS_LABEL[value] }));

/** Modal thêm mới / chỉnh sửa một buổi học đơn lẻ. */
export function SessionForm({
  open,
  session,
  fixedCourseId,
  defaultDate,
  onClose,
  onSaved,
}: SessionFormProps) {
  const notify = useNotify();
  const [form] = Form.useForm<SessionFormValues>();
  const [submitting, setSubmitting] = useState(false);
  const [conflicts, setConflicts] = useState<string[]>([]);

  const { data: courses } = useCollection(coursesRepo);
  const { data: users } = useCollection(usersRepo);
  const { data: rooms } = useCollection(roomsRepo);

  const courseOptions = courses
    .filter((c) => c.status !== "cancelled" && c.status !== "finished")
    .map((c) => ({ value: c.id, label: `${c.code} — ${c.name}` }));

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
    setConflicts([]);
    if (session) {
      form.setFieldsValue({
        courseId: session.courseId,
        date: dayjs(session.date),
        startTime: parseTime(session.startTime) ?? undefined,
        endTime: parseTime(session.endTime) ?? undefined,
        roomId: session.roomId,
        teacherId: session.teacherId,
        topic: session.topic,
        note: session.note,
        status: session.status,
      });
      return;
    }

    form.resetFields();
    const initial: Partial<SessionFormValues> = {
      date: defaultDate ? dayjs(defaultDate) : dayjs(),
    };
    if (fixedCourseId) {
      initial.courseId = fixedCourseId;
      const course = courses.find((c) => c.id === fixedCourseId);
      if (course) {
        initial.roomId = course.defaultRoomId;
        initial.teacherId = course.teacherId;
        const slot = course.weeklyPattern[0];
        if (slot) {
          initial.startTime = parseTime(slot.startTime) ?? undefined;
          initial.endTime = parseTime(slot.endTime) ?? undefined;
        }
      }
    }
    form.setFieldsValue(initial);
    // `courses` cố tình không đưa vào deps: chỉ cần giá trị tại lúc mở modal
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, session, fixedCourseId, defaultDate, form]);

  /** Chọn khoá học khác thì lấy luôn phòng + giảng viên mặc định của khoá đó. */
  const handleCourseChange = (courseId: string) => {
    const course = courses.find((c) => c.id === courseId);
    if (!course) return;
    form.setFieldsValue({
      roomId: course.defaultRoomId,
      teacherId: course.teacherId,
    });
  };

  const handleSubmit = async () => {
    let values: SessionFormValues;
    try {
      values = await form.validateFields();
    } catch {
      return;
    }

    const input: SessionInput = {
      courseId: values.courseId,
      roomId: values.roomId,
      teacherId: values.teacherId,
      date: toIsoDate(values.date),
      startTime: formatTime(values.startTime),
      endTime: formatTime(values.endTime),
      topic: values.topic?.trim() || undefined,
      note: values.note?.trim() || undefined,
    };

    setSubmitting(true);
    const result = session
      ? updateSession(session.id, { ...input, status: values.status })
      : createSession(input);
    setSubmitting(false);

    if (!result.ok) {
      setConflicts(result.errors);
      return;
    }

    setConflicts([]);
    notify.success(session ? MSG.updateSuccess : MSG.createSuccess);
    onSaved?.();
    onClose();
  };

  return (
    <Modal
      open={open}
      title={session ? "Sửa buổi học" : "Thêm buổi học"}
      okText={session ? "Lưu thay đổi" : "Tạo buổi học"}
      cancelText="Huỷ"
      width={680}
      destroyOnHidden
      confirmLoading={submitting}
      onOk={handleSubmit}
      onCancel={onClose}
    >
      <div className="mt-4 space-y-3">
        <ConflictAlert errors={conflicts} />

        <Form<SessionFormValues> form={form} layout="vertical" requiredMark={false}>
          <Form.Item
            name="courseId"
            label="Khoá học"
            rules={[{ required: true, message: MSGF.requiredSelect("khoá học") }]}
          >
            <Select
              showSearch={{ optionFilterProp: "label" }}
              placeholder="Chọn khoá học"
              options={courseOptions}
              disabled={Boolean(fixedCourseId) || Boolean(session)}
              onChange={handleCourseChange}
              notFoundContent="Chưa có khoá học nào"
            />
          </Form.Item>

          <Row gutter={16}>
            <Col xs={24} md={8}>
              <Form.Item
                name="date"
                label="Ngày học"
                rules={[{ required: true, message: MSGF.requiredSelect("ngày học") }]}
              >
                <DatePicker className="!w-full" format={DATE_FORMAT} />
              </Form.Item>
            </Col>
            <Col xs={12} md={8}>
              <Form.Item
                name="startTime"
                label="Giờ bắt đầu"
                rules={[
                  { required: true, message: MSGF.requiredSelect("giờ bắt đầu") },
                ]}
              >
                <TimePicker
                  className="!w-full"
                  format={TIME_FORMAT}
                  minuteStep={5}
                  needConfirm={false}
                />
              </Form.Item>
            </Col>
            <Col xs={12} md={8}>
              <Form.Item
                name="endTime"
                label="Giờ kết thúc"
                rules={[
                  { required: true, message: MSGF.requiredSelect("giờ kết thúc") },
                ]}
              >
                <TimePicker
                  className="!w-full"
                  format={TIME_FORMAT}
                  minuteStep={5}
                  needConfirm={false}
                />
              </Form.Item>
            </Col>
          </Row>

          <Row gutter={16}>
            <Col xs={24} md={12}>
              <Form.Item
                name="roomId"
                label="Phòng học"
                rules={[{ required: true, message: MSGF.requiredSelect("phòng học") }]}
              >
                <Select
                  showSearch={{ optionFilterProp: "label" }}
                  placeholder="Chọn phòng học"
                  options={roomOptions}
                />
              </Form.Item>
            </Col>
            <Col xs={24} md={12}>
              <Form.Item
                name="teacherId"
                label="Giảng viên"
                rules={[{ required: true, message: MSGF.requiredSelect("giảng viên") }]}
              >
                <Select
                  showSearch={{ optionFilterProp: "label" }}
                  placeholder="Chọn giảng viên"
                  options={teacherOptions}
                />
              </Form.Item>
            </Col>
          </Row>

          <Form.Item name="topic" label="Chủ đề buổi học">
            <Input placeholder="Ví dụ: Thì hiện tại hoàn thành" />
          </Form.Item>

          {session ? (
            <Form.Item name="status" label="Trạng thái">
              <Select options={STATUS_OPTIONS} />
            </Form.Item>
          ) : null}

          <Form.Item name="note" label="Ghi chú">
            <Input.TextArea rows={2} placeholder="Ghi chú thêm (nếu có)" />
          </Form.Item>
        </Form>
      </div>
    </Modal>
  );
}
