"use client";

import { Tag } from "antd";
import {
  ATTENDANCE_STATUS_COLOR,
  ATTENDANCE_STATUS_LABEL,
  COURSE_STATUS_COLOR,
  COURSE_STATUS_LABEL,
  ENROLLMENT_STATUS_COLOR,
  ENROLLMENT_STATUS_LABEL,
  SESSION_STATUS_COLOR,
  SESSION_STATUS_LABEL,
} from "@/lib/constants/labels";
import { ROLE_COLOR, ROLE_LABEL } from "@/lib/constants/roles";
import type {
  AttendanceStatus,
  CourseStatus,
  EnrollmentStatus,
  Role,
  SessionStatus,
} from "@/lib/types";

export function CourseStatusTag({ status }: { status: CourseStatus }) {
  return <Tag color={COURSE_STATUS_COLOR[status]}>{COURSE_STATUS_LABEL[status]}</Tag>;
}

export function SessionStatusTag({ status }: { status: SessionStatus }) {
  return (
    <Tag color={SESSION_STATUS_COLOR[status]}>{SESSION_STATUS_LABEL[status]}</Tag>
  );
}

export function EnrollmentStatusTag({ status }: { status: EnrollmentStatus }) {
  return (
    <Tag color={ENROLLMENT_STATUS_COLOR[status]}>
      {ENROLLMENT_STATUS_LABEL[status]}
    </Tag>
  );
}

export function AttendanceStatusTag({ status }: { status: AttendanceStatus }) {
  return (
    <Tag color={ATTENDANCE_STATUS_COLOR[status]}>
      {ATTENDANCE_STATUS_LABEL[status]}
    </Tag>
  );
}

export function RoleTag({ role }: { role: Role }) {
  return <Tag color={ROLE_COLOR[role]}>{ROLE_LABEL[role]}</Tag>;
}

export function ActiveTag({ active }: { active: boolean }) {
  return (
    <Tag color={active ? "green" : "default"}>
      {active ? "Đang hoạt động" : "Ngừng hoạt động"}
    </Tag>
  );
}
