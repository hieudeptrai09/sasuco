"use client";

import { EditOutlined } from "@ant-design/icons";
import {
  Button,
  Card,
  Form,
  Input,
  Modal,
  Select,
  Space,
  Tooltip,
  Typography,
} from "antd";
import type { TableColumnsType } from "antd";
import { useMemo, useState } from "react";
import { ActiveSwitch } from "@/lib/components/admin/active-switch";
import { DataTable } from "@/lib/components/common/data-table";
import { ExportButton } from "@/lib/components/common/export-button";
import { PageHeader } from "@/lib/components/common/page-header";
import { ActiveTag } from "@/lib/components/common/status-tag";
import { COURSE_STATUS_LABEL } from "@/lib/constants/labels";
import { MSG, MSGF } from "@/lib/constants/messages";
import { useCollection } from "@/lib/hooks/use-collection";
import { useNotify } from "@/lib/hooks/use-notify";
import { buildTeacherReport } from "@/lib/services/report-service";
import {
  coursesRepo,
  sessionsRepo,
  teacherProfilesRepo,
  usersRepo,
} from "@/lib/storage/db";
import type { TeacherProfile, User } from "@/lib/types";
import { formatNumber } from "@/lib/utils/format";

interface TeacherRow {
  id: string;
  user: User;
  profile?: TeacherProfile;
  specialization: string;
  degree: string;
  bio: string;
  courseCount: number;
  sessionCount: number;
  /** Tên các khoá đang mở đăng ký hoặc đang diễn ra */
  busyCourseNames: string[];
}

interface TeacherFormValues {
  specialization: string;
  degree: string;
  bio?: string;
}

type StatusFilter = "all" | "active" | "inactive";

const STATUS_OPTIONS: { value: StatusFilter; label: string }[] = [
  { value: "all", label: "Tất cả trạng thái" },
  { value: "active", label: "Đang hoạt động" },
  { value: "inactive", label: "Ngừng hoạt động" },
];

export default function AdminTeachersPage() {
  const notify = useNotify();
  const { data: users, loading } = useCollection(usersRepo);
  const { data: profiles } = useCollection(teacherProfilesRepo);
  const { data: courses } = useCollection(coursesRepo);
  const { data: sessions } = useCollection(sessionsRepo);

  const [form] = Form.useForm<TeacherFormValues>();
  const [editing, setEditing] = useState<TeacherRow | null>(null);
  const [saving, setSaving] = useState(false);
  const [status, setStatus] = useState<StatusFilter>("all");

  const rows = useMemo<TeacherRow[]>(() => {
    const profileByUser = new Map(profiles.map((p) => [p.userId, p] as const));

    const courseByTeacher = new Map<string, typeof courses>();
    for (const c of courses) {
      const list = courseByTeacher.get(c.teacherId);
      if (list) list.push(c);
      else courseByTeacher.set(c.teacherId, [c]);
    }

    const sessionCountByTeacher = new Map<string, number>();
    for (const s of sessions) {
      if (s.status === "cancelled") continue;
      sessionCountByTeacher.set(
        s.teacherId,
        (sessionCountByTeacher.get(s.teacherId) ?? 0) + 1,
      );
    }

    return users
      .filter((u) => u.role === "teacher")
      .map((user) => {
        const profile = profileByUser.get(user.id);
        const teacherCourses = courseByTeacher.get(user.id) ?? [];
        return {
          id: user.id,
          user,
          profile,
          specialization: profile?.specialization ?? "",
          degree: profile?.degree ?? "",
          bio: profile?.bio ?? "",
          courseCount: teacherCourses.length,
          sessionCount: sessionCountByTeacher.get(user.id) ?? 0,
          busyCourseNames: teacherCourses
            .filter((c) => c.status === "open" || c.status === "running")
            .map((c) => `${c.name} (${COURSE_STATUS_LABEL[c.status]})`),
        };
      });
  }, [users, profiles, courses, sessions]);

  const filtered = useMemo(() => {
    if (status === "all") return rows;
    return rows.filter((r) =>
      status === "active" ? r.user.isActive : !r.user.isActive,
    );
  }, [rows, status]);

  const handleSubmit = async () => {
    if (!editing) return;
    let values: TeacherFormValues;
    try {
      values = await form.validateFields();
    } catch {
      return;
    }

    setSaving(true);
    try {
      const payload = {
        userId: editing.user.id,
        specialization: values.specialization.trim(),
        degree: values.degree.trim(),
        bio: values.bio?.trim() ?? "",
      };
      if (editing.profile) {
        teacherProfilesRepo.update(editing.profile.id, payload);
      } else {
        // Tài khoản giảng viên chưa có hồ sơ (dữ liệu cũ) — tạo mới.
        teacherProfilesRepo.create(payload);
      }
      notify.success(MSG.updateSuccess);
      setEditing(null);
    } catch (err) {
      notify.error(
        MSG.saveFailed,
        err instanceof Error ? err.message : MSG.unknownError,
      );
    } finally {
      setSaving(false);
    }
  };

  const handleToggleActive = (row: TeacherRow, next: boolean) => {
    try {
      usersRepo.update(row.user.id, { isActive: next });
      notify.success(
        next
          ? `Đã mở hoạt động cho giảng viên ${row.user.fullName}.`
          : `Đã ngừng hoạt động giảng viên ${row.user.fullName}.`,
      );
    } catch (err) {
      notify.error(
        MSG.saveFailed,
        err instanceof Error ? err.message : MSG.unknownError,
      );
    }
  };

  const columns: TableColumnsType<TeacherRow> = [
    {
      title: "Họ và tên",
      key: "fullName",
      sorter: (a, b) => a.user.fullName.localeCompare(b.user.fullName, "vi"),
      render: (_, row) => (
        <div className="min-w-0">
          <div className="font-medium">{row.user.fullName}</div>
          <Typography.Text type="secondary" className="!text-xs">
            {row.user.username} · {row.user.email || "chưa có email"}
          </Typography.Text>
        </div>
      ),
    },
    {
      title: "Chuyên môn",
      dataIndex: "specialization",
      width: 200,
      sorter: (a, b) => a.specialization.localeCompare(b.specialization, "vi"),
      render: (value: string) => value.trim() || "—",
    },
    {
      title: "Học vị",
      dataIndex: "degree",
      width: 200,
      render: (value: string) => value.trim() || "—",
    },
    {
      title: "Số khoá phụ trách",
      dataIndex: "courseCount",
      width: 160,
      align: "right",
      sorter: (a, b) => a.courseCount - b.courseCount,
      render: (value: number) => formatNumber(value),
    },
    {
      title: "Số buổi đã xếp",
      dataIndex: "sessionCount",
      width: 150,
      align: "right",
      sorter: (a, b) => a.sessionCount - b.sessionCount,
      render: (value: number) => formatNumber(value),
    },
    {
      title: "Trạng thái",
      key: "status",
      width: 200,
      render: (_, row) => (
        <Space size={8}>
          <ActiveSwitch
            active={row.user.isActive}
            name={row.user.fullName}
            entityLabel="giảng viên"
            warnings={
              row.busyCourseNames.length > 0
                ? [
                    `Giảng viên đang phụ trách ${row.busyCourseNames.length} khoá học chưa kết thúc:`,
                    ...row.busyCourseNames,
                    "Hãy phân công giảng viên khác cho các khoá này trước khi ngừng hoạt động.",
                  ]
                : undefined
            }
            onChange={(next) => handleToggleActive(row, next)}
          />
          <ActiveTag active={row.user.isActive} />
        </Space>
      ),
    },
    {
      title: "Thao tác",
      key: "actions",
      width: 90,
      fixed: "right",
      render: (_, row) => (
        <Tooltip title="Sửa hồ sơ giảng viên">
          <Button
            type="text"
            icon={<EditOutlined />}
            aria-label={`Sửa hồ sơ của ${row.user.fullName}`}
            onClick={() => setEditing(row)}
          />
        </Tooltip>
      ),
    },
  ];

  const activeCount = rows.filter((r) => r.user.isActive).length;

  return (
    <>
      <PageHeader
        title="Giảng viên"
        subtitle={`Trung tâm có ${rows.length} giảng viên, trong đó ${activeCount} người đang hoạt động.`}
        extra={
          <ExportButton name="Danh sách giảng viên" getRows={buildTeacherReport} />
        }
      />

      <Card variant="outlined" styles={{ body: { padding: 16 } }}>
        <DataTable<TeacherRow>
          data={filtered}
          loading={loading}
          columns={columns}
          searchable={(r) =>
            `${r.user.fullName} ${r.user.username} ${r.user.email} ${r.specialization} ${r.degree}`
          }
          searchPlaceholder="Tìm theo họ tên, chuyên môn hoặc học vị…"
          emptyText="Chưa có giảng viên nào. Hãy tạo tài khoản vai trò “Giảng viên” ở trang Người dùng."
          toolbar={
            <Select<StatusFilter>
              value={status}
              onChange={setStatus}
              options={STATUS_OPTIONS}
              style={{ width: 200 }}
              aria-label="Lọc theo trạng thái"
            />
          }
        />
      </Card>

      <Modal
        open={editing !== null}
        title={
          editing
            ? `Hồ sơ giảng viên — ${editing.user.fullName}`
            : "Hồ sơ giảng viên"
        }
        okText="Lưu thay đổi"
        cancelText="Huỷ"
        confirmLoading={saving}
        onOk={handleSubmit}
        onCancel={() => setEditing(null)}
        destroyOnHidden
        maskClosable={false}
        width={560}
      >
        <Form<TeacherFormValues>
          form={form}
          layout="vertical"
          className="mt-4"
          initialValues={{
            specialization: editing?.specialization ?? "",
            degree: editing?.degree ?? "",
            bio: editing?.bio ?? "",
          }}
        >
          <Form.Item
            name="specialization"
            label="Chuyên môn"
            rules={[
              { required: true, message: MSGF.required("chuyên môn") },
              { min: 2, message: MSGF.minLength("Chuyên môn", 2) },
            ]}
          >
            <Input placeholder="Ví dụ: Luyện thi IELTS" />
          </Form.Item>

          <Form.Item
            name="degree"
            label="Học vị"
            rules={[{ required: true, message: MSGF.required("học vị") }]}
          >
            <Input placeholder="Ví dụ: Thạc sĩ Giáo dục" />
          </Form.Item>

          <Form.Item name="bio" label="Giới thiệu">
            <Input.TextArea
              rows={4}
              maxLength={500}
              showCount
              placeholder="Kinh nghiệm giảng dạy, thành tích, phong cách dạy…"
            />
          </Form.Item>
        </Form>
      </Modal>
    </>
  );
}
