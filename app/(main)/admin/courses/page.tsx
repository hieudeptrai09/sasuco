"use client";

import {
  DeleteOutlined,
  EditOutlined,
  EyeOutlined,
  PlusOutlined,
  StopOutlined,
} from "@ant-design/icons";
import { Alert, Button, Progress, Select, Space, Tag, Tooltip } from "antd";
import type { ColumnsType } from "antd/es/table";
import Link from "next/link";
import { useMemo, useState } from "react";
import { CancelCourseModal } from "@/lib/components/course/cancel-course-modal";
import { CourseForm } from "@/lib/components/course/course-form";
import { DataTable } from "@/lib/components/common/data-table";
import { ExportButton } from "@/lib/components/common/export-button";
import { PageHeader } from "@/lib/components/common/page-header";
import { CourseStatusTag } from "@/lib/components/common/status-tag";
import { COURSE_STATUS_LABEL } from "@/lib/constants/labels";
import { MSG, MSGF } from "@/lib/constants/messages";
import { useQuery } from "@/lib/hooks/use-collection";
import { useNotify } from "@/lib/hooks/use-notify";
import {
  coursesAtRisk,
  deleteCourse,
  listCoursesWithStats,
  type CourseWithStats,
} from "@/lib/services/course-service";
import { buildCourseReport } from "@/lib/services/report-service";
import { coursesRepo, enrollmentsRepo, roomsRepo, usersRepo } from "@/lib/storage/db";
import type { Course, CourseStatus } from "@/lib/types";
import { formatDate } from "@/lib/utils/date";
import { formatVnd } from "@/lib/utils/format";

interface CoursesData {
  list: CourseWithStats[];
  atRisk: CourseWithStats[];
}

const EMPTY_DATA: CoursesData = { list: [], atRisk: [] };

const STATUS_FILTER_OPTIONS = [
  { value: "all", label: "Tất cả trạng thái" },
  ...(Object.keys(COURSE_STATUS_LABEL) as CourseStatus[]).map((value) => ({
    value,
    label: COURSE_STATUS_LABEL[value],
  })),
];

/** Khoá "open" sắp khai giảng mà còn thiếu học viên. */
function riskInfo(course: CourseWithStats) {
  if (course.status !== "open" || !course.isBelowMin) return null;
  if (course.daysToStart < 0 || course.daysToStart > 7) return null;
  return {
    days: course.daysToStart,
    missing: course.minStudents - course.enrolledCount,
  };
}

export default function AdminCoursesPage() {
  const notify = useNotify();
  const { data } = useQuery<CoursesData>(
    () => ({ list: listCoursesWithStats(), atRisk: coursesAtRisk() }),
    [coursesRepo, enrollmentsRepo, usersRepo, roomsRepo],
    EMPTY_DATA,
  );

  const [statusFilter, setStatusFilter] = useState<CourseStatus | "all">("all");
  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<Course | null>(null);
  const [cancelling, setCancelling] = useState<Course | null>(null);

  const filtered = useMemo(
    () =>
      statusFilter === "all"
        ? data.list
        : data.list.filter((c) => c.status === statusFilter),
    [data.list, statusFilter],
  );

  const openCreate = () => {
    setEditing(null);
    setFormOpen(true);
  };

  const openEdit = (course: Course) => {
    setEditing(course);
    setFormOpen(true);
  };

  const handleDelete = (course: Course) => {
    notify.confirmDelete({
      title: `Xoá khoá học "${course.name}"?`,
      content:
        "Chỉ xoá được khoá học chưa phát sinh đăng ký, buổi học hay điểm số.",
      onOk: () => {
        const result = deleteCourse(course.id);
        if (!result.ok) {
          notify.error(MSG.deleteFailed, result.errors);
          return;
        }
        notify.success(MSG.deleteSuccess);
      },
    });
  };

  const columns: ColumnsType<CourseWithStats> = [
    {
      title: "Mã",
      dataIndex: "code",
      key: "code",
      width: 120,
      render: (code: string) => <span className="font-mono text-sm">{code}</span>,
      sorter: (a, b) => a.code.localeCompare(b.code),
    },
    {
      title: "Tên khoá học",
      dataIndex: "name",
      key: "name",
      render: (name: string, record) => (
        <div className="min-w-[180px]">
          <Link href={`/admin/courses/${record.id}`} className="font-medium">
            {name}
          </Link>
          {record.description ? (
            <div className="line-clamp-1 text-xs text-black/45">
              {record.description}
            </div>
          ) : null}
        </div>
      ),
      sorter: (a, b) => a.name.localeCompare(b.name),
    },
    {
      title: "Giảng viên",
      dataIndex: "teacherName",
      key: "teacherName",
      width: 170,
    },
    {
      title: "Trạng thái",
      dataIndex: "status",
      key: "status",
      width: 210,
      render: (status: CourseStatus, record) => {
        const risk = riskInfo(record);
        return (
          <div className="flex flex-wrap items-center gap-1">
            <CourseStatusTag status={status} />
            {risk ? (
              <Tooltip title="Khoá sắp khai giảng nhưng chưa đủ sĩ số tối thiểu">
                <Tag color="orange">
                  {MSGF.daysUntilStartShort(risk.days, risk.missing)}
                </Tag>
              </Tooltip>
            ) : null}
          </div>
        );
      },
    },
    {
      title: "Sĩ số",
      key: "enrolled",
      width: 160,
      render: (_, record) => (
        <div className="min-w-[120px]">
          <div className="text-sm">
            <span
              className={record.isBelowMin ? "font-medium text-[#d4380d]" : "font-medium"}
            >
              {record.enrolledCount}
            </span>
            <span className="text-black/45">/{record.maxStudents}</span>
            <span className="ml-1 text-xs text-black/45">
              (tối thiểu {record.minStudents})
            </span>
          </div>
          <Progress
            percent={Math.round(record.fillRate * 100)}
            size="small"
            showInfo={false}
            status={record.isBelowMin ? "exception" : "normal"}
          />
        </div>
      ),
      sorter: (a, b) => a.fillRate - b.fillRate,
    },
    {
      title: "Khai giảng",
      dataIndex: "startDate",
      key: "startDate",
      width: 120,
      render: (date: string) => formatDate(date),
      sorter: (a, b) => a.startDate.localeCompare(b.startDate),
    },
    {
      title: "Học phí",
      dataIndex: "fee",
      key: "fee",
      width: 130,
      align: "right",
      render: (fee: number) => formatVnd(fee),
      sorter: (a, b) => a.fee - b.fee,
    },
    {
      title: "Thao tác",
      key: "actions",
      width: 170,
      fixed: "right",
      render: (_, record) => (
        <Space size={0}>
          <Tooltip title="Xem chi tiết">
            <Link href={`/admin/courses/${record.id}`}>
              <Button type="text" icon={<EyeOutlined />} aria-label="Xem chi tiết" />
            </Link>
          </Tooltip>
          <Tooltip title="Sửa khoá học">
            <Button
              type="text"
              icon={<EditOutlined />}
              aria-label="Sửa khoá học"
              onClick={() => openEdit(record)}
            />
          </Tooltip>
          <Tooltip title="Huỷ khoá học">
            <Button
              type="text"
              icon={<StopOutlined />}
              aria-label="Huỷ khoá học"
              disabled={record.status === "cancelled"}
              onClick={() => setCancelling(record)}
            />
          </Tooltip>
          <Tooltip title="Xoá khoá học">
            <Button
              type="text"
              danger
              icon={<DeleteOutlined />}
              aria-label="Xoá khoá học"
              onClick={() => handleDelete(record)}
            />
          </Tooltip>
        </Space>
      ),
    },
  ];

  return (
    <div>
      <PageHeader
        title="Khoá học"
        subtitle={`Đang quản lí ${data.list.length} khoá học của trung tâm`}
        extra={
          <>
            <ExportButton name="Danh sách khoá học" getRows={buildCourseReport} />
            <Button type="primary" icon={<PlusOutlined />} onClick={openCreate}>
              Thêm khoá học
            </Button>
          </>
        }
      />

      {data.atRisk.length > 0 ? (
        <Alert
          type="warning"
          showIcon
          className="mb-4"
          title={`${data.atRisk.length} khoá học sắp khai giảng nhưng chưa đủ sĩ số tối thiểu`}
          description={
            <ul className="m-0 list-disc pl-4">
              {data.atRisk.map((c) => (
                <li key={c.id}>
                  <Link href={`/admin/courses/${c.id}`}>
                    {c.code} — {c.name}
                  </Link>
                  {": "}
                  {MSGF.daysUntilStartShort(
                    c.daysToStart,
                    c.minStudents - c.enrolledCount,
                  )}{" "}
                  (hiện có {c.enrolledCount}/{c.minStudents})
                </li>
              ))}
            </ul>
          }
        />
      ) : null}

      <DataTable<CourseWithStats>
        data={filtered}
        columns={columns}
        searchable={(c) => `${c.code} ${c.name} ${c.teacherName}`}
        searchPlaceholder="Tìm theo mã, tên khoá học hoặc giảng viên…"
        emptyText="Chưa có khoá học nào"
        toolbar={
          <Select<CourseStatus | "all">
            value={statusFilter}
            onChange={setStatusFilter}
            options={STATUS_FILTER_OPTIONS}
            className="min-w-[180px]"
          />
        }
      />

      <CourseForm
        open={formOpen}
        course={editing}
        onClose={() => setFormOpen(false)}
      />

      <CancelCourseModal
        open={cancelling !== null}
        course={cancelling}
        onClose={() => setCancelling(null)}
      />
    </div>
  );
}
