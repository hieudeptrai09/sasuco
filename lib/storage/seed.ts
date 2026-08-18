import type {
  Attendance,
  ClassSession,
  Course,
  Enrollment,
  Grade,
  Room,
  StudentProfile,
  TeacherProfile,
  User,
  WeeklySlot,
} from "@/lib/types";
import { hashPassword } from "@/lib/services/auth-service";
import { computeTotal } from "@/lib/services/grade-service";
import { dayjs, ISO_DATE } from "@/lib/utils/date";
import { generateId, nowIso } from "@/lib/utils/id";
import {
  attendancesRepo,
  coursesRepo,
  enrollmentsRepo,
  getMeta,
  gradesRepo,
  roomsRepo,
  sessionsRepo,
  setMeta,
  studentProfilesRepo,
  teacherProfilesRepo,
  usersRepo,
} from "./db";

const DEMO_PASSWORD = "123456";

/** Bộ sinh số giả ngẫu nhiên có hạt giống → seed luôn giống nhau giữa các lần chạy. */
function makeRandom(seed: number) {
  let s = seed;
  return () => {
    s = (s * 1664525 + 1013904223) % 4294967296;
    return s / 4294967296;
  };
}
const rand = makeRandom(20260818);

function pick<T>(arr: readonly T[]): T {
  return arr[Math.floor(rand() * arr.length)];
}

function stamp<T extends object>(data: T) {
  const ts = nowIso();
  return { ...data, id: generateId(), createdAt: ts, updatedAt: ts };
}

const TEACHER_NAMES = [
  ["gv.an", "Nguyễn Văn An", "Tiếng Anh giao tiếp", "Thạc sĩ Ngôn ngữ Anh"],
  ["gv.binh", "Trần Thị Bình", "Luyện thi IELTS", "Thạc sĩ Giáo dục"],
  ["gv.cuong", "Lê Mạnh Cường", "Tin học văn phòng", "Kỹ sư CNTT"],
  ["gv.dung", "Phạm Thị Dung", "Lập trình Web", "Thạc sĩ Khoa học máy tính"],
  ["gv.giang", "Hoàng Trường Giang", "Tiếng Nhật", "Cử nhân Ngôn ngữ Nhật"],
  ["gv.hoa", "Vũ Thị Hoa", "Kế toán", "Thạc sĩ Kế toán"],
] as const;

const STUDENT_FIRST = [
  "Nguyễn",
  "Trần",
  "Lê",
  "Phạm",
  "Hoàng",
  "Vũ",
  "Đặng",
  "Bùi",
  "Đỗ",
  "Ngô",
] as const;

const STUDENT_MID = ["Văn", "Thị", "Minh", "Quang", "Thu", "Hữu", "Ngọc"] as const;

const STUDENT_LAST = [
  "Bình",
  "Chi",
  "Dũng",
  "Hà",
  "Hải",
  "Hạnh",
  "Khánh",
  "Lan",
  "Linh",
  "Long",
  "Mai",
  "Nam",
  "Nga",
  "Nhung",
  "Phong",
  "Phúc",
  "Quân",
  "Sơn",
  "Thảo",
  "Trang",
  "Tuấn",
  "Vy",
  "Yến",
  "Đạt",
  "Kiên",
] as const;

const ROOM_SEED: [string, string, number, string, boolean][] = [
  ["A101", "Phòng học A101", 30, "Toà nhà A", true],
  ["A102", "Phòng học A102", 25, "Toà nhà A", true],
  ["A201", "Phòng máy tính A201", 20, "Toà nhà A", true],
  ["B101", "Phòng học B101", 40, "Toà nhà B", true],
  ["B202", "Phòng hội thảo B202", 60, "Toà nhà B", true],
  ["C001", "Phòng học C001 (đang sửa chữa)", 15, "Toà nhà C", false],
];

function slots(...list: [number, string, string][]): WeeklySlot[] {
  return list.map(([dayOfWeek, startTime, endTime]) => ({
    dayOfWeek: dayOfWeek as WeeklySlot["dayOfWeek"],
    startTime,
    endTime,
  }));
}

export function isSeeded(): boolean {
  return getMeta().seeded === true;
}

/** Tạo dữ liệu mẫu đầy đủ. Chỉ chạy khi kho dữ liệu còn trống. */
export function seedDatabase(force = false): void {
  if (!force && isSeeded()) return;

  const pwd = hashPassword(DEMO_PASSWORD);
  const users: User[] = [];
  const teacherProfiles: TeacherProfile[] = [];
  const studentProfiles: StudentProfile[] = [];

  const addUser = (u: Omit<User, "id" | "createdAt" | "updatedAt">): User => {
    const user = stamp(u) as User;
    users.push(user);
    return user;
  };

  // --- Tài khoản quản trị & giám đốc ---
  addUser({
    username: "admin",
    passwordHash: pwd,
    fullName: "Nguyễn Quản Trị",
    email: "admin@sasuco.vn",
    phone: "0901000001",
    role: "admin",
    isActive: true,
  });
  addUser({
    username: "giamdoc",
    passwordHash: pwd,
    fullName: "Trần Giám Đốc",
    email: "giamdoc@sasuco.vn",
    phone: "0901000002",
    role: "director",
    isActive: true,
  });

  // --- Giảng viên (người cuối cùng ngừng hoạt động) ---
  const teachers: User[] = TEACHER_NAMES.map(
    ([username, fullName, specialization, degree], i) => {
      const u = addUser({
        username,
        passwordHash: pwd,
        fullName,
        email: `${username}@sasuco.vn`,
        phone: `09020000${String(i + 10)}`,
        role: "teacher",
        isActive: i < TEACHER_NAMES.length - 1,
      });
      teacherProfiles.push(
        stamp({
          userId: u.id,
          specialization,
          degree,
          bio: `${degree}, chuyên môn ${specialization}.`,
        }) as TeacherProfile,
      );
      return u;
    },
  );

  // --- Học viên: hv.binh là tài khoản demo, 2 người cuối ngừng hoạt động ---
  const STUDENT_COUNT = 25;
  const students: User[] = [];
  for (let i = 0; i < STUDENT_COUNT; i += 1) {
    const fullName =
      i === 0
        ? "Trần Thị Bình"
        : `${pick(STUDENT_FIRST)} ${pick(STUDENT_MID)} ${
            STUDENT_LAST[i % STUDENT_LAST.length]
          }`;
    const username = i === 0 ? "hv.binh" : `hv${String(i + 1).padStart(2, "0")}`;
    const u = addUser({
      username,
      passwordHash: pwd,
      fullName,
      email: `${username}@gmail.com`,
      phone: `0912${String(100000 + i)}`,
      role: "student",
      isActive: i < STUDENT_COUNT - 2,
    });
    studentProfiles.push(
      stamp({
        userId: u.id,
        dateOfBirth: dayjs()
          .subtract(18 + Math.floor(rand() * 15), "year")
          .format(ISO_DATE),
        address: `Số ${i + 1}, đường Lê Lợi, Quận ${1 + (i % 12)}, TP. Hồ Chí Minh`,
        studentCode: `HV${String(i + 1).padStart(4, "0")}`,
      }) as StudentProfile,
    );
    students.push(u);
  }

  // --- Phòng học ---
  const rooms: Room[] = ROOM_SEED.map(
    ([code, name, capacity, building, isActive]) =>
      stamp({ code, name, capacity, building, isActive }) as Room,
  );

  // --- Khoá học: rải đủ trạng thái quanh ngày hiện tại ---
  const today = dayjs();
  const d = (offset: number) => today.add(offset, "day").format(ISO_DATE);

  interface CourseSeed {
    code: string;
    name: string;
    description: string;
    teacher: number;
    room: number;
    min: number;
    max: number;
    start: string;
    end: string;
    fee: number;
    pattern: WeeklySlot[];
    status: Course["status"];
    cancelReason?: string;
  }

  const courseSeed: CourseSeed[] = [
    {
      code: "TA-B1-01",
      name: "Tiếng Anh giao tiếp B1",
      description: "Khoá giao tiếp nền tảng, tập trung phản xạ nghe nói.",
      teacher: 0,
      room: 0,
      min: 8,
      max: 24,
      start: d(-60),
      end: d(-5),
      fee: 3500000,
      pattern: slots([2, "18:00", "20:00"], [4, "18:00", "20:00"]),
      status: "finished",
    },
    {
      code: "IELTS-65",
      name: "Luyện thi IELTS 6.5+",
      description: "Chiến lược làm bài 4 kỹ năng, chấm chữa writing hằng tuần.",
      teacher: 1,
      room: 1,
      min: 6,
      max: 18,
      start: d(-30),
      end: d(45),
      fee: 6800000,
      pattern: slots([1, "18:00", "20:30"], [5, "18:00", "20:30"]),
      status: "running",
    },
    {
      code: "TIN-VP-03",
      name: "Tin học văn phòng nâng cao",
      description: "Excel, Word, PowerPoint theo chuẩn MOS.",
      teacher: 2,
      room: 2,
      min: 5,
      max: 20,
      start: d(-20),
      end: d(25),
      fee: 2400000,
      pattern: slots([3, "17:30", "19:30"], [6, "08:00", "10:00"]),
      status: "running",
    },
    {
      code: "WEB-FE-02",
      name: "Lập trình Web Front-end",
      description: "HTML, CSS, JavaScript và React cho người mới bắt đầu.",
      teacher: 3,
      room: 2,
      min: 8,
      max: 20,
      start: d(12),
      end: d(100),
      fee: 8900000,
      pattern: slots([2, "19:00", "21:00"], [6, "14:00", "16:00"]),
      status: "open",
    },
    {
      code: "TN-N5-01",
      name: "Tiếng Nhật sơ cấp N5",
      description: "Bảng chữ cái, 800 từ vựng và ngữ pháp trình độ N5.",
      teacher: 4,
      room: 3,
      min: 10,
      max: 25,
      start: d(5),
      end: d(120),
      fee: 4200000,
      pattern: slots([1, "17:30", "19:30"], [4, "17:30", "19:30"]),
      status: "open",
    },
    {
      code: "KT-CB-01",
      name: "Kế toán cơ bản cho người mới",
      description: "Nguyên lý kế toán và thực hành ghi sổ sách.",
      teacher: 1,
      room: 0,
      min: 12,
      max: 30,
      start: d(3),
      end: d(90),
      fee: 5000000,
      pattern: slots([3, "19:00", "21:00"]),
      status: "open",
    },
    {
      code: "TA-TN-01",
      name: "Tiếng Anh thiếu nhi",
      description: "Học qua trò chơi và bài hát, dành cho trẻ 6 đến 10 tuổi.",
      teacher: 0,
      room: 1,
      min: 8,
      max: 16,
      start: d(30),
      end: d(150),
      fee: 3000000,
      pattern: slots([6, "09:00", "11:00"]),
      status: "draft",
    },
    {
      code: "PY-DA-01",
      name: "Phân tích dữ liệu với Python",
      description: "Pandas, trực quan hoá và xây dựng báo cáo dữ liệu.",
      teacher: 3,
      room: 2,
      min: 10,
      max: 20,
      start: d(-10),
      end: d(80),
      fee: 9500000,
      pattern: slots([5, "19:00", "21:00"]),
      status: "cancelled",
      cancelReason:
        "Không đủ số học viên tối thiểu (3/10) tính đến ngày khai giảng",
    },
  ];

  const courses: Course[] = courseSeed.map(
    (c) =>
      stamp({
        code: c.code,
        name: c.name,
        description: c.description,
        teacherId: teachers[c.teacher].id,
        defaultRoomId: rooms[c.room].id,
        minStudents: c.min,
        maxStudents: c.max,
        startDate: c.start,
        endDate: c.end,
        fee: c.fee,
        weeklyPattern: c.pattern,
        status: c.status,
        cancelReason: c.cancelReason,
      }) as Course,
  );

  // --- Đăng ký ---
  const activeStudents = students.filter((s) => s.isActive);
  const enrollments: Enrollment[] = [];

  // [chỉ số khoá, số học viên] — khoá 3 và 5 cố ý thiếu sĩ số tối thiểu
  // để dashboard và cảnh báo "nguy cơ huỷ" có dữ liệu thật.
  const enrollTargets: [number, number][] = [
    [0, 14],
    [1, 12],
    [2, 9],
    [3, 6],
    [4, 11],
    [5, 4],
    [6, 0],
    [7, 3],
  ];

  for (const [courseIdx, count] of enrollTargets) {
    const course = courses[courseIdx];
    // Xoay vòng danh sách để mỗi khoá có tập học viên khác nhau
    const offset = courseIdx * 3;
    for (let i = 0; i < count; i += 1) {
      const student = activeStudents[(offset + i) % activeStudents.length];
      if (
        enrollments.some(
          (e) => e.courseId === course.id && e.studentId === student.id,
        )
      ) {
        continue;
      }
      const status: Enrollment["status"] =
        course.status === "finished"
          ? "completed"
          : course.status === "cancelled"
            ? "cancelled"
            : "active";
      enrollments.push(
        stamp({
          courseId: course.id,
          studentId: student.id,
          status,
          enrolledAt: dayjs(course.startDate).subtract(10, "day").toISOString(),
          cancelReason:
            course.status === "cancelled" ? course.cancelReason : undefined,
        }) as Enrollment,
      );
    }
  }

  // Đảm bảo tài khoản demo hv.binh có mặt ở khoá đã kết thúc và các khoá đang chạy
  for (const idx of [0, 1, 2]) {
    const course = courses[idx];
    const already = enrollments.some(
      (e) => e.courseId === course.id && e.studentId === students[0].id,
    );
    if (already) continue;
    enrollments.push(
      stamp({
        courseId: course.id,
        studentId: students[0].id,
        status: course.status === "finished" ? "completed" : "active",
        enrolledAt: dayjs(course.startDate).subtract(10, "day").toISOString(),
      }) as Enrollment,
    );
  }

  // --- Buổi học cho khoá đã kết thúc và đang chạy ---
  const sessions: ClassSession[] = [];
  for (const course of courses) {
    if (course.status !== "finished" && course.status !== "running") continue;

    let cursor = dayjs(course.startDate);
    const end = dayjs(course.endDate);
    let index = 0;
    let guard = 0;
    while (cursor.isBefore(end) && guard < 400) {
      const slot = course.weeklyPattern.find((s) => s.dayOfWeek === cursor.day());
      if (slot) {
        index += 1;
        const date = cursor.format(ISO_DATE);
        sessions.push(
          stamp({
            courseId: course.id,
            roomId: course.defaultRoomId,
            teacherId: course.teacherId,
            date,
            startTime: slot.startTime,
            endTime: slot.endTime,
            topic: `Buổi ${index}`,
            status: dayjs(date).isBefore(today, "day") ? "completed" : "scheduled",
          }) as ClassSession,
        );
      }
      cursor = cursor.add(1, "day");
      guard += 1;
    }
  }

  // --- Điểm danh cho các buổi đã hoàn thành ---
  const attendances: Attendance[] = [];
  for (const session of sessions) {
    if (session.status !== "completed") continue;
    const roster = enrollments.filter(
      (e) => e.courseId === session.courseId && e.status !== "cancelled",
    );
    for (const e of roster) {
      const r = rand();
      const status: Attendance["status"] =
        r < 0.82 ? "present" : r < 0.9 ? "late" : r < 0.96 ? "absent" : "excused";
      attendances.push(
        stamp({
          sessionId: session.id,
          studentId: e.studentId,
          status,
        }) as Attendance,
      );
    }
  }

  // --- Điểm cho khoá đã kết thúc ---
  const grades: Grade[] = [];
  for (const course of courses) {
    if (course.status !== "finished") continue;
    for (const e of enrollments.filter((x) => x.courseId === course.id)) {
      const midterm = Math.round((5 + rand() * 5) * 10) / 10;
      const final = Math.round((5 + rand() * 5) * 10) / 10;
      grades.push(
        stamp({
          courseId: course.id,
          studentId: e.studentId,
          midterm,
          final,
          total: computeTotal(midterm, final),
          comment: final >= 8 ? "Học viên tiến bộ tốt." : undefined,
        }) as Grade,
      );
    }
  }

  // --- Ghi một lần duy nhất ---
  usersRepo.bulkWrite(users);
  teacherProfilesRepo.bulkWrite(teacherProfiles);
  studentProfilesRepo.bulkWrite(studentProfiles);
  roomsRepo.bulkWrite(rooms);
  coursesRepo.bulkWrite(courses);
  sessionsRepo.bulkWrite(sessions);
  enrollmentsRepo.bulkWrite(enrollments);
  attendancesRepo.bulkWrite(attendances);
  gradesRepo.bulkWrite(grades);

  setMeta({ seeded: true, seededAt: nowIso() });
}

export const DEMO_ACCOUNTS = [
  { role: "Quản trị viên", username: "admin", password: DEMO_PASSWORD },
  { role: "Giám đốc", username: "giamdoc", password: DEMO_PASSWORD },
  { role: "Giảng viên", username: "gv.an", password: DEMO_PASSWORD },
  { role: "Học viên", username: "hv.binh", password: DEMO_PASSWORD },
] as const;
