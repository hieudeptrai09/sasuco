"use client";

import { DeleteOutlined, EditOutlined, PlusOutlined } from "@ant-design/icons";
import {
  Button,
  Card,
  Form,
  Input,
  InputNumber,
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
import { ActiveTag } from "@/lib/components/common/status-tag";
import { MSG, MSGF } from "@/lib/constants/messages";
import { useCollection } from "@/lib/hooks/use-collection";
import { useNotify } from "@/lib/hooks/use-notify";
import { buildRoomReport } from "@/lib/services/report-service";
import { coursesRepo, roomsRepo, sessionsRepo } from "@/lib/storage/db";
import type { Room } from "@/lib/types";
import { formatNumber } from "@/lib/utils/format";

interface RoomFormValues {
  code: string;
  name: string;
  building?: string;
  capacity: number;
  note?: string;
  isActive: boolean;
}

type StatusFilter = "all" | "active" | "inactive";

const STATUS_OPTIONS: { value: StatusFilter; label: string }[] = [
  { value: "all", label: "Tất cả trạng thái" },
  { value: "active", label: "Đang hoạt động" },
  { value: "inactive", label: "Ngừng hoạt động" },
];

export default function AdminRoomsPage() {
  const notify = useNotify();
  const { data: rooms, loading } = useCollection(roomsRepo);
  const { data: sessions } = useCollection(sessionsRepo);
  const { data: courses } = useCollection(coursesRepo);

  const [form] = Form.useForm<RoomFormValues>();
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState<Room | null>(null);
  const [saving, setSaving] = useState(false);
  const [status, setStatus] = useState<StatusFilter>("all");

  /** roomId -> số buổi đã xếp (không tính buổi đã huỷ) */
  const scheduledCount = useMemo(() => {
    const map = new Map<string, number>();
    for (const s of sessions) {
      if (s.status === "cancelled") continue;
      map.set(s.roomId, (map.get(s.roomId) ?? 0) + 1);
    }
    return map;
  }, [sessions]);

  /** roomId -> tổng số buổi tham chiếu tới phòng (kể cả buổi đã huỷ) */
  const sessionRefCount = useMemo(() => {
    const map = new Map<string, number>();
    for (const s of sessions) {
      map.set(s.roomId, (map.get(s.roomId) ?? 0) + 1);
    }
    return map;
  }, [sessions]);

  /** roomId -> số khoá học đang lấy phòng này làm phòng mặc định */
  const courseRefCount = useMemo(() => {
    const map = new Map<string, number>();
    for (const c of courses) {
      map.set(c.defaultRoomId, (map.get(c.defaultRoomId) ?? 0) + 1);
    }
    return map;
  }, [courses]);

  const filtered = useMemo(() => {
    if (status === "all") return rooms;
    return rooms.filter((r) => (status === "active" ? r.isActive : !r.isActive));
  }, [rooms, status]);

  const openCreate = () => {
    setEditing(null);
    setOpen(true);
  };

  const openEdit = (room: Room) => {
    setEditing(room);
    setOpen(true);
  };

  const closeModal = () => {
    setOpen(false);
    setEditing(null);
  };

  const handleSubmit = async () => {
    let values: RoomFormValues;
    try {
      values = await form.validateFields();
    } catch {
      return;
    }

    const code = values.code.trim().toUpperCase();
    const duplicated = rooms.some(
      (r) => r.code.trim().toUpperCase() === code && r.id !== editing?.id,
    );
    if (duplicated) {
      notify.error("Mã phòng đã tồn tại", [
        `Đã có phòng học dùng mã "${code}". Vui lòng chọn mã khác.`,
      ]);
      return;
    }

    setSaving(true);
    try {
      const payload = {
        code,
        name: values.name.trim(),
        building: values.building?.trim() ?? "",
        capacity: values.capacity,
        note: values.note?.trim() ?? "",
        isActive: values.isActive,
      };

      if (editing) {
        roomsRepo.update(editing.id, payload);
        notify.success(MSG.updateSuccess);
      } else {
        roomsRepo.create(payload);
        notify.success(MSG.createSuccess);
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

  const handleToggleActive = (room: Room, next: boolean) => {
    try {
      roomsRepo.update(room.id, { isActive: next });
      notify.success(
        next
          ? `Đã mở hoạt động phòng ${room.code}.`
          : `Đã ngừng hoạt động phòng ${room.code}.`,
      );
    } catch (err) {
      notify.error(
        MSG.saveFailed,
        err instanceof Error ? err.message : MSG.unknownError,
      );
    }
  };

  const handleDelete = (room: Room) => {
    const sessionRefs = sessionRefCount.get(room.id) ?? 0;
    const courseRefs = courseRefCount.get(room.id) ?? 0;

    if (sessionRefs > 0 || courseRefs > 0) {
      const details: string[] = [];
      if (sessionRefs > 0) {
        details.push(`Phòng đang được xếp cho ${sessionRefs} buổi học.`);
      }
      if (courseRefs > 0) {
        details.push(`Phòng đang là phòng mặc định của ${courseRefs} khoá học.`);
      }
      details.push(
        "Hãy chuyển phòng sang trạng thái ngừng hoạt động thay vì xoá.",
      );
      notify.error(MSG.cannotDeleteReferenced, details);
      return;
    }

    notify.confirmDelete({
      title: `Xoá phòng học "${room.code} — ${room.name}"?`,
      content:
        "Phòng học chưa được xếp buổi nào nên có thể xoá vĩnh viễn. Hành động này không thể hoàn tác.",
      onOk: () => {
        try {
          roomsRepo.remove(room.id);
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

  const columns: TableColumnsType<Room> = [
    {
      title: "Mã phòng",
      dataIndex: "code",
      width: 120,
      sorter: (a, b) => a.code.localeCompare(b.code, "vi"),
      render: (code: string) => (
        <span className="font-mono font-medium">{code}</span>
      ),
    },
    {
      title: "Tên phòng",
      dataIndex: "name",
      sorter: (a, b) => a.name.localeCompare(b.name, "vi"),
      render: (name: string, room) => (
        <div className="min-w-0">
          <div className="font-medium">{name}</div>
          {room.note ? (
            <Typography.Text type="secondary" className="!text-xs">
              {room.note}
            </Typography.Text>
          ) : null}
        </div>
      ),
    },
    {
      title: "Toà nhà",
      dataIndex: "building",
      width: 150,
      render: (building?: string) => building?.trim() || "—",
    },
    {
      title: "Sức chứa",
      dataIndex: "capacity",
      width: 110,
      align: "right",
      sorter: (a, b) => a.capacity - b.capacity,
      render: (capacity: number) => `${formatNumber(capacity)} chỗ`,
    },
    {
      title: "Số buổi đã xếp",
      key: "sessions",
      width: 140,
      align: "right",
      sorter: (a, b) =>
        (scheduledCount.get(a.id) ?? 0) - (scheduledCount.get(b.id) ?? 0),
      render: (_, room) => formatNumber(scheduledCount.get(room.id) ?? 0),
    },
    {
      title: "Trạng thái",
      key: "status",
      width: 200,
      render: (_, room) => {
        const scheduled = scheduledCount.get(room.id) ?? 0;
        return (
          <Space size={8}>
            <ActiveSwitch
              active={room.isActive}
              name={`${room.code} — ${room.name}`}
              entityLabel="phòng học"
              warnings={
                scheduled > 0
                  ? [`Phòng đang được xếp ${scheduled} buổi học.`]
                  : undefined
              }
              onChange={(next) => handleToggleActive(room, next)}
            />
            <ActiveTag active={room.isActive} />
          </Space>
        );
      },
    },
    {
      title: "Thao tác",
      key: "actions",
      width: 110,
      fixed: "right",
      render: (_, room) => (
        <Space size={4}>
          <Tooltip title="Sửa phòng học">
            <Button
              type="text"
              icon={<EditOutlined />}
              aria-label={`Sửa phòng ${room.code}`}
              onClick={() => openEdit(room)}
            />
          </Tooltip>
          <Tooltip title="Xoá phòng học">
            <Button
              type="text"
              danger
              icon={<DeleteOutlined />}
              aria-label={`Xoá phòng ${room.code}`}
              onClick={() => handleDelete(room)}
            />
          </Tooltip>
        </Space>
      ),
    },
  ];

  const activeCount = rooms.filter((r) => r.isActive).length;

  return (
    <>
      <PageHeader
        title="Phòng học"
        subtitle={`Đang quản lí ${rooms.length} phòng học, trong đó ${activeCount} phòng đang hoạt động.`}
        extra={
          <>
            <ExportButton name="Danh sách phòng học" getRows={buildRoomReport} />
            <Button type="primary" icon={<PlusOutlined />} onClick={openCreate}>
              Thêm phòng học
            </Button>
          </>
        }
      />

      <Card variant="outlined" styles={{ body: { padding: 16 } }}>
        <DataTable<Room>
          data={filtered}
          loading={loading}
          columns={columns}
          searchable={(r) =>
            `${r.code} ${r.name} ${r.building ?? ""} ${r.note ?? ""}`
          }
          searchPlaceholder="Tìm theo mã, tên phòng hoặc toà nhà…"
          emptyText="Chưa có phòng học nào phù hợp. Bấm “Thêm phòng học” để tạo mới."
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
        open={open}
        title={editing ? `Sửa phòng học ${editing.code}` : "Thêm phòng học"}
        okText={editing ? "Lưu thay đổi" : "Tạo phòng học"}
        cancelText="Huỷ"
        confirmLoading={saving}
        onOk={handleSubmit}
        onCancel={closeModal}
        destroyOnHidden
        maskClosable={false}
        width={560}
      >
        <Form<RoomFormValues>
          form={form}
          layout="vertical"
          className="mt-4"
          initialValues={
            editing
              ? {
                  code: editing.code,
                  name: editing.name,
                  building: editing.building ?? "",
                  capacity: editing.capacity,
                  note: editing.note ?? "",
                  isActive: editing.isActive,
                }
              : { capacity: 30, isActive: true }
          }
        >
          <div className="grid gap-x-4 sm:grid-cols-2">
            <Form.Item
              name="code"
              label="Mã phòng"
              rules={[
                { required: true, message: MSGF.required("mã phòng") },
                {
                  pattern: /^[A-Za-z0-9._-]+$/,
                  message: "Mã phòng chỉ gồm chữ, số và các ký tự . _ -",
                },
              ]}
            >
              <Input placeholder="Ví dụ: P101" />
            </Form.Item>

            <Form.Item
              name="building"
              label="Toà nhà"
              rules={[{ max: 100, message: "Tên toà nhà tối đa 100 ký tự." }]}
            >
              <Input placeholder="Ví dụ: Toà A" />
            </Form.Item>
          </div>

          <Form.Item
            name="name"
            label="Tên phòng"
            rules={[
              { required: true, message: MSGF.required("tên phòng") },
              { min: 2, message: MSGF.minLength("Tên phòng", 2) },
            ]}
          >
            <Input placeholder="Ví dụ: Phòng lý thuyết 101" />
          </Form.Item>

          <Form.Item
            name="capacity"
            label="Sức chứa (số chỗ)"
            rules={[
              { required: true, message: MSGF.required("sức chứa") },
              {
                type: "number",
                min: 1,
                message: "Sức chứa phải là số lớn hơn 0.",
              },
            ]}
          >
            <InputNumber
              min={1}
              max={1000}
              precision={0}
              style={{ width: "100%" }}
              placeholder="Ví dụ: 30"
            />
          </Form.Item>

          <Form.Item name="note" label="Ghi chú">
            <Input.TextArea
              rows={2}
              maxLength={200}
              showCount
              placeholder="Thiết bị sẵn có, lưu ý khi sử dụng…"
            />
          </Form.Item>

          <Form.Item
            name="isActive"
            label="Trạng thái hoạt động"
            valuePropName="checked"
            extra="Phòng ngừng hoạt động sẽ không được chọn khi xếp lịch."
          >
            <Switch checkedChildren="Đang hoạt động" unCheckedChildren="Ngừng" />
          </Form.Item>
        </Form>
      </Modal>
    </>
  );
}
