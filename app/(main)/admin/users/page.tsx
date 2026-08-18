"use client";

import {
  DeleteOutlined,
  EditOutlined,
  KeyOutlined,
  PlusOutlined,
} from "@ant-design/icons";
import {
  Alert,
  Button,
  Card,
  DatePicker,
  Form,
  Input,
  Modal,
  Select,
  Space,
  Switch,
  Tooltip,
  Typography,
} from "antd";
import type { TableColumnsType } from "antd";
import { useMemo, useState } from "react";
import { ActiveSwitch } from "@/lib/components/admin/active-switch";
import { DataTable } from "@/lib/components/common/data-table";
import { ExportButton } from "@/lib/components/common/export-button";
import { PageHeader } from "@/lib/components/common/page-header";
import { ActiveTag, RoleTag } from "@/lib/components/common/status-tag";
import { MSG, MSGF } from "@/lib/constants/messages";
import { ROLE_LABEL, ROLE_OPTIONS } from "@/lib/constants/roles";
import { useCollection } from "@/lib/hooks/use-collection";
import { useNotify } from "@/lib/hooks/use-notify";
import { useAuth } from "@/lib/providers/auth-provider";
import {
  hashPassword,
  nextStudentCode,
  resetPassword,
} from "@/lib/services/auth-service";
import { buildUserReport } from "@/lib/services/report-service";
import {
  attendancesRepo,
  coursesRepo,
  enrollmentsRepo,
  gradesRepo,
  notificationsRepo,
  sessionsRepo,
  studentProfilesRepo,
  teacherProfilesRepo,
  usersRepo,
} from "@/lib/storage/db";
import type { Role, User } from "@/lib/types";
import { DATE_FORMAT, dayjs, toIsoDate, type Dayjs } from "@/lib/utils/date";

interface UserFormValues {
  username: string;
  password?: string;
  fullName: string;
  email: string;
  phone: string;
  role: Role;
  isActive: boolean;
  /** Giảng viên */
  specialization?: string;
  degree?: string;
  bio?: string;
  /** Học viên */
  dateOfBirth?: Dayjs | null;
  address?: string;
}

interface ResetPasswordValues {
  newPassword: string;
  confirmPassword: string;
}

type StatusFilter = "all" | "active" | "inactive";

const STATUS_OPTIONS: { value: StatusFilter; label: string }[] = [
  { value: "all", label: "Tất cả trạng thái" },
  { value: "active", label: "Đang hoạt động" },
  { value: "inactive", label: "Đã khoá" },
];

const ROLE_FILTER_OPTIONS = [
  { value: "all", label: "Tất cả vai trò" },
  ...ROLE_OPTIONS,
];

const SELF_ACTION_WARNING =
  "Bạn không thể tự khoá hoặc xoá tài khoản đang đăng nhập. Hãy nhờ một quản trị viên khác thực hiện.";

export default function AdminUsersPage() {
  const notify = useNotify();
  const { user: currentUser } = useAuth();
  const { data: users, loading } = useCollection(usersRepo);
  const { data: teacherProfiles } = useCollection(teacherProfilesRepo);
  const { data: studentProfiles } = useCollection(studentProfilesRepo);

  const [form] = Form.useForm<UserFormValues>();
  const [passwordForm] = Form.useForm<ResetPasswordValues>();

  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState<User | null>(null);
  const [saving, setSaving] = useState(false);

  const [resetTarget, setResetTarget] = useState<User | null>(null);
  const [resetting, setResetting] = useState(false);

  const [roleFilter, setRoleFilter] = useState<Role | "all">("all");
  const [statusFilter, setStatusFilter] = useState<StatusFilter>("all");

  // Vai trò đang chọn trong form quyết định các trường hồ sơ đi kèm.
  const watchedRole = Form.useWatch("role", form);
  const formRole: Role | undefined = editing?.role ?? watchedRole;

  const filtered = useMemo(
    () =>
      users.filter((u) => {
        if (roleFilter !== "all" && u.role !== roleFilter) return false;
        if (statusFilter === "active" && !u.isActive) return false;
        if (statusFilter === "inactive" && u.isActive) return false;
        return true;
      }),
    [users, roleFilter, statusFilter],
  );

  const isSelf = (user: User) => user.id === currentUser?.id;

  /** Giá trị khởi tạo của form — chỉ tính khi mở modal, không đọc kho lúc render đầu. */
  const editInitialValues = useMemo<Partial<UserFormValues>>(() => {
    if (!editing) return { role: "student", isActive: true };
    const teacher = teacherProfiles.find((p) => p.userId === editing.id);
    const student = studentProfiles.find((p) => p.userId === editing.id);
    return {
      username: editing.username,
      fullName: editing.fullName,
      email: editing.email,
      phone: editing.phone,
      role: editing.role,
      isActive: editing.isActive,
      specialization: teacher?.specialization ?? "",
      degree: teacher?.degree ?? "",
      bio: teacher?.bio ?? "",
      address: student?.address ?? "",
      dateOfBirth: student?.dateOfBirth ? dayjs(student.dateOfBirth) : null,
    };
  }, [editing, teacherProfiles, studentProfiles]);

  const openCreate = () => {
    setEditing(null);
    setOpen(true);
  };

  const openEdit = (user: User) => {
    setEditing(user);
    setOpen(true);
  };

  const closeModal = () => {
    setOpen(false);
    setEditing(null);
  };

  /** Tạo/cập nhật hồ sơ đi kèm theo vai trò. */
  const syncProfile = (userId: string, role: Role, values: UserFormValues) => {
    if (role === "teacher") {
      const profile = teacherProfilesRepo.findOne((p) => p.userId === userId);
      const payload = {
        userId,
        specialization: values.specialization?.trim() ?? "",
        degree: values.degree?.trim() ?? "",
        bio: values.bio?.trim() ?? "",
      };
      if (profile) {
        teacherProfilesRepo.update(profile.id, payload);
      } else {
        teacherProfilesRepo.create(payload);
      }
      return;
    }

    if (role === "student") {
      const profile = studentProfilesRepo.findOne((p) => p.userId === userId);
      const payload = {
        userId,
        dateOfBirth: values.dateOfBirth ? toIsoDate(values.dateOfBirth) : "",
        address: values.address?.trim() ?? "",
      };
      if (profile) {
        studentProfilesRepo.update(profile.id, payload);
      } else {
        studentProfilesRepo.create({
          ...payload,
          studentCode: nextStudentCode(),
        });
      }
    }
  };

  const handleSubmit = async () => {
    let values: UserFormValues;
    try {
      values = await form.validateFields();
    } catch {
      return;
    }

    const username = values.username.trim();
    const email = values.email.trim();
    const errors: string[] = [];

    if (
      users.some(
        (u) =>
          u.username.toLowerCase() === username.toLowerCase() &&
          u.id !== editing?.id,
      )
    ) {
      errors.push(MSG.usernameTaken);
    }
    if (
      email &&
      users.some(
        (u) =>
          u.email.toLowerCase() === email.toLowerCase() && u.id !== editing?.id,
      )
    ) {
      errors.push(MSG.emailTaken);
    }
    if (errors.length > 0) {
      notify.error(MSG.saveFailed, errors);
      return;
    }

    setSaving(true);
    try {
      if (editing) {
        usersRepo.update(editing.id, {
          username,
          fullName: values.fullName.trim(),
          email,
          phone: values.phone.trim(),
        });
        syncProfile(editing.id, editing.role, values);
        notify.success(MSG.updateSuccess);
      } else {
        const created = usersRepo.create({
          username,
          passwordHash: hashPassword(values.password ?? ""),
          fullName: values.fullName.trim(),
          email,
          phone: values.phone.trim(),
          role: values.role,
          isActive: values.isActive,
        });
        syncProfile(created.id, values.role, values);
        notify.success(
          `${MSG.createSuccess}: tài khoản ${ROLE_LABEL[
            values.role
          ].toLowerCase()} "${created.username}".`,
        );
      }
      closeModal();
    } catch (err) {
      notify.error(
        MSG.saveFailed,
        err instanceof Error ? err.message : MSG.unknownError,
      );
    } finally {
      setSaving(false);
    }
  };

  const handleToggleActive = (user: User, next: boolean) => {
    if (!next && isSelf(user)) {
      notify.warning("Không thể khoá tài khoản của chính bạn", [
        SELF_ACTION_WARNING,
      ]);
      return;
    }
    try {
      usersRepo.update(user.id, { isActive: next });
      notify.success(
        next
          ? `Đã mở khoá tài khoản "${user.username}".`
          : `Đã khoá tài khoản "${user.username}".`,
      );
    } catch (err) {
      notify.error(
        MSG.saveFailed,
        err instanceof Error ? err.message : MSG.unknownError,
      );
    }
  };

  /** Các ràng buộc khiến tài khoản không thể xoá cứng. */
  const referencesOf = (user: User): string[] => {
    const refs: string[] = [];
    if (user.role === "teacher") {
      const courses = coursesRepo.count((c) => c.teacherId === user.id);
      const sessions = sessionsRepo.count((s) => s.teacherId === user.id);
      if (courses > 0) refs.push(`Đang phụ trách ${courses} khoá học.`);
      if (sessions > 0) refs.push(`Đã được xếp ${sessions} buổi dạy.`);
    }
    if (user.role === "student") {
      const enrollments = enrollmentsRepo.count((e) => e.studentId === user.id);
      const grades = gradesRepo.count((g) => g.studentId === user.id);
      const attendances = attendancesRepo.count((a) => a.studentId === user.id);
      if (enrollments > 0) refs.push(`Có ${enrollments} lượt đăng ký khoá học.`);
      if (grades > 0) refs.push(`Có ${grades} bản ghi điểm.`);
      if (attendances > 0) refs.push(`Có ${attendances} lượt điểm danh.`);
    }
    return refs;
  };

  const handleDelete = (user: User) => {
    if (isSelf(user)) {
      notify.warning("Không thể xoá tài khoản của chính bạn", [
        SELF_ACTION_WARNING,
      ]);
      return;
    }

    const refs = referencesOf(user);
    if (refs.length > 0) {
      notify.error(MSG.cannotDeleteReferenced, [
        ...refs,
        "Hãy khoá tài khoản thay vì xoá để giữ nguyên dữ liệu lịch sử.",
      ]);
      return;
    }

    notify.confirmDelete({
      title: `Xoá tài khoản "${user.username}"?`,
      content: `Tài khoản của ${user.fullName} và hồ sơ đi kèm sẽ bị xoá vĩnh viễn. Hành động này không thể hoàn tác.`,
      onOk: () => {
        try {
          teacherProfilesRepo.removeWhere((p) => p.userId === user.id);
          studentProfilesRepo.removeWhere((p) => p.userId === user.id);
          notificationsRepo.removeWhere((n) => n.userId === user.id);
          usersRepo.remove(user.id);
          notify.success(MSG.deleteSuccess);
        } catch (err) {
          notify.error(
            MSG.deleteFailed,
            err instanceof Error ? err.message : MSG.unknownError,
          );
        }
      },
    });
  };

  const handleResetPassword = async () => {
    if (!resetTarget) return;
    let values: ResetPasswordValues;
    try {
      values = await passwordForm.validateFields();
    } catch {
      return;
    }

    setResetting(true);
    try {
      const result = resetPassword(resetTarget.id, values.newPassword);
      if (!result.ok) {
        notify.error(MSG.saveFailed, result.errors);
        return;
      }
      notify.success(
        `Đã đặt lại mật khẩu cho tài khoản "${resetTarget.username}".`,
      );
      setResetTarget(null);
    } finally {
      setResetting(false);
    }
  };

  const columns: TableColumnsType<User> = [
    {
      title: "Tên đăng nhập",
      dataIndex: "username",
      width: 160,
      sorter: (a, b) => a.username.localeCompare(b.username, "vi"),
      render: (username: string, user) => (
        <span className="font-mono font-medium">
          {username}
          {isSelf(user) ? (
            <Typography.Text type="secondary" className="!ml-1 !text-xs">
              (bạn)
            </Typography.Text>
          ) : null}
        </span>
      ),
    },
    {
      title: "Họ và tên",
      dataIndex: "fullName",
      sorter: (a, b) => a.fullName.localeCompare(b.fullName, "vi"),
      render: (fullName: string) => <span className="font-medium">{fullName}</span>,
    },
    {
      title: "Vai trò",
      dataIndex: "role",
      width: 150,
      render: (role: Role) => <RoleTag role={role} />,
    },
    {
      title: "Email",
      dataIndex: "email",
      width: 220,
      render: (email: string) => email?.trim() || "—",
    },
    {
      title: "Số điện thoại",
      dataIndex: "phone",
      width: 140,
      render: (phone: string) => phone?.trim() || "—",
    },
    {
      title: "Trạng thái",
      key: "status",
      width: 200,
      render: (_, user) => (
        <Space size={8}>
          <ActiveSwitch
            active={user.isActive}
            name={user.username}
            entityLabel="tài khoản"
            disabled={isSelf(user) && user.isActive}
            disabledReason={SELF_ACTION_WARNING}
            warnings={[
              "Người dùng sẽ bị đăng xuất và không thể đăng nhập lại cho tới khi được mở khoá.",
            ]}
            onChange={(next) => handleToggleActive(user, next)}
          />
          <ActiveTag active={user.isActive} />
        </Space>
      ),
    },
    {
      title: "Thao tác",
      key: "actions",
      width: 150,
      fixed: "right",
      render: (_, user) => (
        <Space size={4}>
          <Tooltip title="Sửa thông tin">
            <Button
              type="text"
              icon={<EditOutlined />}
              aria-label={`Sửa tài khoản ${user.username}`}
              onClick={() => openEdit(user)}
            />
          </Tooltip>
          <Tooltip title="Đặt lại mật khẩu">
            <Button
              type="text"
              icon={<KeyOutlined />}
              aria-label={`Đặt lại mật khẩu cho ${user.username}`}
              onClick={() => setResetTarget(user)}
            />
          </Tooltip>
          <Tooltip
            title={isSelf(user) ? SELF_ACTION_WARNING : "Xoá tài khoản"}
          >
            <Button
              type="text"
              danger
              icon={<DeleteOutlined />}
              aria-label={`Xoá tài khoản ${user.username}`}
              onClick={() => handleDelete(user)}
            />
          </Tooltip>
        </Space>
      ),
    },
  ];

  const lockedCount = users.filter((u) => !u.isActive).length;

  return (
    <>
      <PageHeader
        title="Người dùng"
        subtitle={`Tổng cộng ${users.length} tài khoản, trong đó ${lockedCount} tài khoản đang bị khoá.`}
        extra={
          <>
            <ExportButton name="Danh sách tài khoản" getRows={buildUserReport} />
            <Button type="primary" icon={<PlusOutlined />} onClick={openCreate}>
              Thêm người dùng
            </Button>
          </>
        }
      />

      <Card variant="outlined" styles={{ body: { padding: 16 } }}>
        <DataTable<User>
          data={filtered}
          loading={loading}
          columns={columns}
          searchable={(u) => `${u.username} ${u.fullName} ${u.email} ${u.phone}`}
          searchPlaceholder="Tìm theo tên đăng nhập, họ tên, email…"
          emptyText="Không có tài khoản nào phù hợp với bộ lọc."
          toolbar={
            <>
              <Select<Role | "all">
                value={roleFilter}
                onChange={setRoleFilter}
                options={ROLE_FILTER_OPTIONS}
                style={{ width: 180 }}
                aria-label="Lọc theo vai trò"
              />
              <Select<StatusFilter>
                value={statusFilter}
                onChange={setStatusFilter}
                options={STATUS_OPTIONS}
                style={{ width: 180 }}
                aria-label="Lọc theo trạng thái"
              />
            </>
          }
        />
      </Card>

      <Modal
        open={open}
        title={
          editing ? `Sửa tài khoản ${editing.username}` : "Thêm người dùng mới"
        }
        okText={editing ? "Lưu thay đổi" : "Tạo tài khoản"}
        cancelText="Huỷ"
        confirmLoading={saving}
        onOk={handleSubmit}
        onCancel={closeModal}
        destroyOnHidden
        maskClosable={false}
        width={640}
      >
        <Form<UserFormValues>
          form={form}
          layout="vertical"
          className="mt-4"
          initialValues={editInitialValues}
        >
          <div className="grid gap-x-4 sm:grid-cols-2">
            <Form.Item
              name="username"
              label="Tên đăng nhập"
              rules={[
                { required: true, message: MSGF.required("tên đăng nhập") },
                { min: 3, message: MSGF.minLength("Tên đăng nhập", 3) },
                {
                  pattern: /^[a-zA-Z0-9._-]+$/,
                  message:
                    "Tên đăng nhập chỉ gồm chữ không dấu, số và các ký tự . _ -",
                },
              ]}
            >
              <Input placeholder="Ví dụ: gv.an" />
            </Form.Item>

            <Form.Item
              name="role"
              label="Vai trò"
              rules={[{ required: true, message: MSGF.requiredSelect("vai trò") }]}
              extra={
                editing
                  ? "Không thể đổi vai trò của tài khoản đã tạo."
                  : undefined
              }
            >
              <Select
                options={ROLE_OPTIONS}
                disabled={!!editing}
                placeholder="Chọn vai trò"
              />
            </Form.Item>
          </div>

          {!editing && (
            <Form.Item
              name="password"
              label="Mật khẩu"
              rules={[
                { required: true, message: MSGF.required("mật khẩu") },
                { min: 6, message: MSGF.minLength("Mật khẩu", 6) },
              ]}
            >
              <Input.Password placeholder="Tối thiểu 6 ký tự" />
            </Form.Item>
          )}

          <Form.Item
            name="fullName"
            label="Họ và tên"
            rules={[
              { required: true, message: MSGF.required("họ và tên") },
              { min: 2, message: MSGF.minLength("Họ và tên", 2) },
            ]}
          >
            <Input placeholder="Ví dụ: Nguyễn Văn An" />
          </Form.Item>

          <div className="grid gap-x-4 sm:grid-cols-2">
            <Form.Item
              name="email"
              label="Email"
              rules={[
                { required: true, message: MSGF.required("email") },
                { type: "email", message: "Email không đúng định dạng." },
              ]}
            >
              <Input placeholder="ten@sasuco.edu.vn" />
            </Form.Item>

            <Form.Item
              name="phone"
              label="Số điện thoại"
              rules={[
                { required: true, message: MSGF.required("số điện thoại") },
                {
                  pattern: /^0\d{8,10}$/,
                  message: "Số điện thoại phải bắt đầu bằng 0 và có 9–11 chữ số.",
                },
              ]}
            >
              <Input placeholder="Ví dụ: 0901234567" />
            </Form.Item>
          </div>

          {formRole === "teacher" && (
            <>
              <div className="grid gap-x-4 sm:grid-cols-2">
                <Form.Item
                  name="specialization"
                  label="Chuyên môn"
                  rules={[
                    { required: true, message: MSGF.required("chuyên môn") },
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
              </div>
              <Form.Item name="bio" label="Giới thiệu">
                <Input.TextArea
                  rows={3}
                  maxLength={500}
                  showCount
                  placeholder="Kinh nghiệm giảng dạy, thành tích…"
                />
              </Form.Item>
            </>
          )}

          {formRole === "student" && (
            <div className="grid gap-x-4 sm:grid-cols-2">
              <Form.Item name="dateOfBirth" label="Ngày sinh">
                <DatePicker
                  format={DATE_FORMAT}
                  style={{ width: "100%" }}
                  placeholder="Chọn ngày sinh"
                  maxDate={dayjs()}
                />
              </Form.Item>
              <Form.Item name="address" label="Địa chỉ">
                <Input placeholder="Ví dụ: 12 Trần Hưng Đạo, Hà Nội" />
              </Form.Item>
            </div>
          )}

          {!editing && (
            <Form.Item
              name="isActive"
              label="Trạng thái tài khoản"
              valuePropName="checked"
              extra="Tài khoản bị khoá sẽ không thể đăng nhập."
            >
              <Switch checkedChildren="Hoạt động" unCheckedChildren="Khoá" />
            </Form.Item>
          )}
        </Form>
      </Modal>

      <Modal
        open={resetTarget !== null}
        title={
          resetTarget
            ? `Đặt lại mật khẩu cho "${resetTarget.username}"`
            : "Đặt lại mật khẩu"
        }
        okText="Đặt lại mật khẩu"
        cancelText="Huỷ"
        confirmLoading={resetting}
        onOk={handleResetPassword}
        onCancel={() => setResetTarget(null)}
        destroyOnHidden
        maskClosable={false}
        width={480}
      >
        <Alert
          type="warning"
          showIcon
          className="mt-4"
          message="Mật khẩu cũ sẽ bị thay thế ngay lập tức"
          description={
            resetTarget
              ? `Hãy thông báo mật khẩu mới cho ${resetTarget.fullName} và nhắc người dùng đổi lại sau khi đăng nhập.`
              : undefined
          }
        />
        <Form<ResetPasswordValues>
          form={passwordForm}
          layout="vertical"
          className="mt-4"
        >
          <Form.Item
            name="newPassword"
            label="Mật khẩu mới"
            rules={[
              { required: true, message: MSGF.required("mật khẩu mới") },
              { min: 6, message: MSGF.minLength("Mật khẩu", 6) },
            ]}
          >
            <Input.Password placeholder="Tối thiểu 6 ký tự" />
          </Form.Item>
          <Form.Item
            name="confirmPassword"
            label="Xác nhận mật khẩu mới"
            dependencies={["newPassword"]}
            rules={[
              { required: true, message: MSGF.required("mật khẩu xác nhận") },
              ({ getFieldValue }) => ({
                validator(_, value) {
                  if (!value || getFieldValue("newPassword") === value) {
                    return Promise.resolve();
                  }
                  return Promise.reject(new Error(MSG.passwordMismatch));
                },
              }),
            ]}
          >
            <Input.Password placeholder="Nhập lại mật khẩu mới" />
          </Form.Item>
        </Form>
      </Modal>
    </>
  );
}
