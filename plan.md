# Kế hoạch: Trang web quản lí trung tâm SASUCO

## Context

SASUCO là một trung tâm đào tạo tại Việt Nam. Repo hiện tại là một project `create-next-app` trống (Next.js 16.3.1, React 19, TypeScript strict, Tailwind v4), chỉ có `app/layout.tsx`, `app/page.tsx`, `app/globals.css` — chưa có `lib/`, chưa cài Ant Design.

Cần xây một ứng dụng quản lí hoàn chỉnh, giao diện **hoàn toàn tiếng Việt**, với 4 vai trò (admin, giảng viên, học viên, giám đốc), phân quyền, quản lí khoá học / phòng học / lịch học, chống xung đột lịch, ràng buộc sĩ số min–max, dashboard thống kê, và xuất dữ liệu ra file. **Toàn bộ dữ liệu lưu trong localStorage** (không có backend).

### Quyết định đã chốt với người dùng

1. Giảng viên: xem lịch dạy + điểm danh từng buổi + nhập điểm cuối khoá.
2. Học viên tự đăng ký tài khoản qua trang public; admin cũng tạo/khoá được tài khoản.
3. Xuất file: **Excel `.xlsx` (SheetJS)** + CSV.
4. Seed dữ liệu mẫu đầy đủ ở lần chạy đầu (4 tài khoản demo, phòng học, khoá học, lịch, đăng ký) để dashboard giám đốc có số liệu ngay.

### Ràng buộc kỹ thuật quan trọng (đã xác minh)

- `params` / `searchParams` trong Next 16 **luôn là Promise**; dùng type helper toàn cục `PageProps<'/route'>` / `LayoutProps<'/route'>` (không cần import).
- `middleware.ts` đã đổi tên thành `proxy.ts` và **chỉ chạy trên server** → **không đọc được localStorage**. Vì vậy **route protection phải làm ở client**, không dùng `proxy.ts`.
- Mọi thứ chạm localStorage và mọi component antd đều phải `"use client"`. Phải chống hydration mismatch (lazy `useState` initializer + cờ `mounted`).
- antd v5: `message`/`notification` dạng static **không thấy** context của `ConfigProvider` → bắt buộc dùng `App.useApp()` bên trong `<AntApp>`.
- `@/*` đã map về root repo → `@/lib/...` dùng được ngay, không cần sửa tsconfig.

---

## 1. Dependencies cần cài

```bash
npm i antd @ant-design/icons @ant-design/nextjs-registry @ant-design/cssinjs dayjs xlsx
```

Không dùng `@ant-design/plots` (nặng, kéo theo G2/D3, còn vướng React 19). Biểu đồ dashboard sẽ vẽ bằng antd `Statistic`/`Progress` + thanh bar thuần CSS/Tailwind — xem mục 8.

---

## 2. Ant Design + Tailwind v4 (điểm dễ vỡ nhất, làm đầu tiên)

Tailwind v4 đặt preflight/utilities trong `@layer`, còn antd inject CSS **không layer** → mặc định **antd luôn thắng Tailwind**, nên `className="bg-red-500"` trên `<Button>` sẽ không ăn.

Cách xử lý:

**`app/globals.css`** — khai báo thứ tự layer _trước_ `@import` (hợp lệ theo spec CSS):

```css
@layer antd, theme, base, components, utilities;
@import "tailwindcss";
```

**Bọc `<StyleProvider layer>`** từ `@ant-design/cssinjs` trong provider gốc để antd ghi vào `@layer antd`. Kết quả: antd vẫn có style đầy đủ, nhưng Tailwind utilities override được khi cần.

**`app/layout.tsx`** (giữ là Server Component):

```tsx
export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="vi" suppressHydrationWarning>
      <body>
        <AntdRegistry>
          <AppProviders>{children}</AppProviders>
        </AntdRegistry>
      </body>
    </html>
  );
}
```

- `metadata`: `title: "SASUCO — Hệ thống quản lí trung tâm"`.
- Font: giữ Geist nhưng thêm fallback hỗ trợ tiếng Việt tốt (Geist có Vietnamese subset — set `subsets: ["latin", "vietnamese"]`).

---

## 3. Cấu trúc `lib/`

```
lib/
├── types/
│   ├── entities.ts        # tất cả interface entity + enum status
│   └── index.ts
├── constants/
│   ├── roles.ts           # Role enum, nhãn tiếng Việt, route mặc định theo role
│   ├── storage-keys.ts    # namespace key localStorage
│   ├── labels.ts          # nhãn tiếng Việt cho status, thứ trong tuần, ...
│   ├── messages.ts        # toàn bộ chuỗi lỗi/thành công tiếng Việt (nguồn duy nhất)
│   └── navigation.ts      # định nghĩa menu sider theo role
├── storage/
│   ├── local-storage.ts   # safeGet/safeSet, SSR-safe, JSON parse có try/catch
│   ├── repository.ts      # createRepository<T>() — CRUD generic
│   ├── db.ts              # export các repo: usersRepo, coursesRepo, ...
│   ├── seed.ts            # seedDatabase() chạy 1 lần, có version
│   └── migrations.ts      # bump SCHEMA_VERSION → reset/migrate
├── services/
│   ├── auth-service.ts        # login, register, logout, đổi mật khẩu
│   ├── course-service.ts      # tạo/sửa khoá, gán GV, đổi trạng thái
│   ├── schedule-service.ts    # sinh buổi học từ pattern, CRUD buổi học
│   ├── enrollment-service.ts  # đăng ký / huỷ đăng ký học viên
│   ├── attendance-service.ts  # điểm danh
│   ├── grade-service.ts       # nhập điểm
│   ├── lifecycle-service.ts   # tự động huỷ/khai giảng/kết thúc khoá
│   └── stats-service.ts       # tổng hợp số liệu cho dashboard
├── validation/
│   ├── conflict.ts        # phát hiện xung đột lịch
│   ├── rules.ts           # ràng buộc nghiệp vụ (min/max, isActive, ...)
│   └── result.ts          # kiểu Result<T> / ValidationError
├── hooks/
│   ├── use-auth.ts
│   ├── use-collection.ts  # đọc + subscribe 1 collection, tự re-render
│   ├── use-mounted.ts     # chống hydration mismatch
│   ├── use-notify.ts      # bọc App.useApp() → message/notification
│   └── use-lifecycle-check.ts
├── providers/
│   ├── app-providers.tsx  # StyleProvider + ConfigProvider(viVN) + AntApp + AuthProvider
│   └── auth-provider.tsx  # context session
├── components/
│   ├── layout/            # AppShell, Sider, HeaderBar, UserMenu, RoleGuard
│   ├── common/            # PageHeader, StatusTag, EmptyState, ConfirmButton,
│   │                      # ActiveSwitch, ExportButton, DataTable
│   ├── course/            # CourseForm, CourseCard, EnrollmentPanel, SchedulePreview
│   ├── schedule/          # SessionForm, WeeklyPatternInput, ScheduleCalendar, ConflictAlert
│   └── dashboard/         # StatCard, BarChart (thuần CSS), TopList
└── utils/
    ├── date.ts            # dayjs + locale vi, format dd/MM/yyyy, so sánh giờ
    ├── time.ts            # parse "HH:mm" → phút, kiểm tra overlap
    ├── id.ts              # generateId()
    ├── format.ts          # tiền VND, %, số
    └── export.ts          # exportToExcel(), exportToCsv()
```

---

## 4. Data model — `lib/types/entities.ts`

Lưu **normalized**, mỗi collection một key localStorage.

```ts
type Role = "admin" | "teacher" | "student" | "director";

interface BaseEntity {
  id: string;
  createdAt: string;
  updatedAt: string;
}

interface User extends BaseEntity {
  username: string;
  passwordHash: string;
  fullName: string;
  email: string;
  phone: string;
  role: Role;
  isActive: boolean;
}

// Hồ sơ mở rộng, khoá theo userId
interface TeacherProfile extends BaseEntity {
  userId: string;
  specialization: string;
  degree: string;
  bio?: string;
}
interface StudentProfile extends BaseEntity {
  userId: string;
  dateOfBirth: string;
  address: string;
  studentCode: string;
}

interface Room extends BaseEntity {
  code: string;
  name: string;
  capacity: number;
  building?: string;
  isActive: boolean;
  note?: string;
}

type CourseStatus = "draft" | "open" | "running" | "finished" | "cancelled";

interface WeeklySlot {
  dayOfWeek: 0 | 1 | 2 | 3 | 4 | 5 | 6;
  startTime: string;
  endTime: string;
} // "HH:mm"

interface Course extends BaseEntity {
  code: string;
  name: string;
  description: string;
  teacherId: string; // = User.id (role teacher)
  defaultRoomId: string;
  minStudents: number;
  maxStudents: number;
  startDate: string;
  endDate: string; // ISO date
  fee: number;
  weeklyPattern: WeeklySlot[];
  status: CourseStatus;
  cancelReason?: string;
}

type SessionStatus = "scheduled" | "completed" | "cancelled";
interface ClassSession extends BaseEntity {
  courseId: string;
  roomId: string;
  teacherId: string;
  date: string;
  startTime: string;
  endTime: string;
  topic?: string;
  status: SessionStatus;
  note?: string;
}

type EnrollmentStatus = "active" | "cancelled" | "completed";
interface Enrollment extends BaseEntity {
  courseId: string;
  studentId: string; // studentId = User.id
  status: EnrollmentStatus;
  enrolledAt: string;
  cancelReason?: string;
}

type AttendanceStatus = "present" | "absent" | "late" | "excused";
interface Attendance extends BaseEntity {
  sessionId: string;
  studentId: string;
  status: AttendanceStatus;
  note?: string;
}

interface Grade extends BaseEntity {
  courseId: string;
  studentId: string;
  midterm: number | null;
  final: number | null; // thang 10
  total: number | null;
  comment?: string;
}

interface AppNotification extends BaseEntity {
  userId: string;
  title: string;
  content: string;
  type: "info" | "success" | "warning" | "error";
  isRead: boolean;
  link?: string;
}
```

**Quyết định thiết kế:** `teacherId` / `studentId` trỏ thẳng tới `User.id` (không tạo id riêng cho profile-as-actor) để tránh hai tầng khoá ngoại — `TeacherProfile`/`StudentProfile` chỉ là bảng thuộc tính mở rộng, khoá bằng `userId`.

---

## 5. Tầng lưu trữ

**`lib/constants/storage-keys.ts`** — namespace + version:

```ts
export const DB_VERSION = 1;
const P = `sasuco:v${DB_VERSION}:`;
export const KEYS = {
  users: P + "users",
  teacherProfiles: P + "teacher_profiles",
  studentProfiles: P + "student_profiles",
  rooms: P + "rooms",
  courses: P + "courses",
  sessions: P + "sessions",
  enrollments: P + "enrollments",
  attendances: P + "attendances",
  grades: P + "grades",
  notifications: P + "notifications",
  meta: P + "meta", // { seeded: true, lastLifecycleRun: ISO }
  session: "sasuco:session", // phiên đăng nhập, không version
} as const;
```

**`lib/storage/repository.ts`** — generic, đây là nơi tập trung mọi truy cập:

```ts
function createRepository<T extends BaseEntity>(key: string) {
  return {
    all(): T[],
    find(id: string): T | undefined,
    where(pred: (x: T) => boolean): T[],
    create(data: Omit<T, keyof BaseEntity>): T,
    update(id: string, patch: Partial<T>): T,
    remove(id: string): void,
    bulkWrite(items: T[]): void,
    subscribe(cb: () => void): () => void,   // gộp custom event + storage event
  };
}
```

- **SSR-safe**: mọi hàm đọc kiểm tra `typeof window === "undefined"` → trả `[]`.
- **Đồng bộ đa tab**: mỗi lần ghi, dispatch `window.dispatchEvent(new CustomEvent("sasuco:db-change", { detail: key }))`, đồng thời listen `window.addEventListener("storage")` cho tab khác. `useCollection(repo)` subscribe cả hai và `useSyncExternalStore` để re-render.
- **Seeding**: `seedDatabase()` chạy trong `AuthProvider` effect, chỉ khi `meta.seeded !== true`. Đổi `DB_VERSION` → toàn bộ key đổi → tự động "migrate" bằng cách seed lại sạch (chấp nhận được với app localStorage; ghi rõ trong README).

---

## 6. Auth & phân quyền

- **Mật khẩu**: hash bằng một hàm băm đơn giản, có salt cố định trong `lib/services/auth-service.ts`. **Ghi chú rõ trong code**: đây _không_ phải bảo mật thật — dữ liệu nằm hoàn toàn ở client, chỉ nhằm tránh lưu mật khẩu dạng plain text trong localStorage.
- **Session**: `{ userId, role, loginAt }` lưu ở `KEYS.session`.
- **`AuthProvider`** (`"use client"`): state `{ user, status: "loading" | "authenticated" | "unauthenticated" }`. Khởi tạo `status = "loading"`, đọc localStorage trong `useEffect` → **không bao giờ render khác nhau giữa server và client ở lần render đầu** → hết hydration mismatch.
- **`RoleGuard`** (`lib/components/layout/role-guard.tsx`): nhận `allow: Role[]`. Khi `status === "loading"` → render `<Skeleton>` full-page. Khi `unauthenticated` → `router.replace("/login")`. Khi role không thuộc `allow` → `notification.error("Bạn không có quyền truy cập trang này")` + redirect về trang chủ theo role.
- **Kiểm tra `isActive`**: user bị khoá thì login bị từ chối; nếu đang đăng nhập mà bị khoá, `AuthProvider` phát hiện ở lần đồng bộ tiếp theo → logout + thông báo.
- `app/page.tsx` là client component: redirect theo `ROLE_HOME[role]`.

---

## 7. Bản đồ route

**Quy ước: URL slug và tên file dùng tiếng Anh; toàn bộ nội dung hiển thị vẫn tiếng Việt.** Nhãn tiếng Việt của từng route nằm tập trung ở `lib/constants/navigation.ts` (dùng cho Sider menu, breadcrumb, tiêu đề trang).

```
app/
├── layout.tsx                          # Server: AntdRegistry + AppProviders
├── page.tsx                            # redirect theo role
├── globals.css
├── (auth)/
│   ├── layout.tsx                      # layout căn giữa, logo SASUCO
│   ├── login/page.tsx                  # "Đăng nhập"
│   └── register/page.tsx               # "Đăng ký" — chỉ tạo tài khoản role "student"
└── (main)/
    ├── layout.tsx                      # AppShell: Sider theo role + Header + RoleGuard
    ├── profile/page.tsx                # "Tài khoản của tôi" — hồ sơ, đổi mật khẩu (mọi role)
    ├── notifications/page.tsx          # "Thông báo"
    ├── admin/
    │   ├── page.tsx                    # "Tổng quan"
    │   ├── users/page.tsx              # "Người dùng" — CRUD, khoá/mở khoá
    │   ├── teachers/page.tsx           # "Giảng viên" — hồ sơ + isActive
    │   ├── students/page.tsx           # "Học viên" — hồ sơ + isActive
    │   ├── rooms/page.tsx              # "Phòng học" — CRUD + isActive
    │   ├── courses/
    │   │   ├── page.tsx                # "Khoá học" — danh sách + tạo khoá
    │   │   └── [courseId]/page.tsx     # chi tiết: gán GV, lịch, học viên, huỷ khoá
    │   ├── schedule/page.tsx           # "Lịch học" — lịch tổng theo tuần + tạo/sửa buổi
    │   └── export/page.tsx             # "Xuất dữ liệu"
    ├── teacher/
    │   ├── page.tsx                    # "Lịch dạy của tôi"
    │   ├── courses/page.tsx            # "Khoá học phụ trách"
    │   ├── attendance/[sessionId]/page.tsx   # "Điểm danh"
    │   └── grades/[courseId]/page.tsx        # "Nhập điểm"
    ├── student/
    │   ├── page.tsx                    # "Lịch học của tôi"
    │   ├── courses/page.tsx            # "Đăng ký khoá học"
    │   ├── my-courses/page.tsx         # "Khoá học của tôi" — đã đăng ký + huỷ
    │   └── results/page.tsx            # "Kết quả học tập" — điểm + chuyên cần
    └── director/
        ├── page.tsx                    # "Bảng điều khiển" — DASHBOARD thống kê
        └── reports/page.tsx            # "Báo cáo" — chi tiết + xuất file
```

- Không cần `default.tsx` (không dùng parallel routes). Thêm `loading.tsx` ở `(main)/layout` cấp trên là đủ.
- Type props dùng `PageProps<'/admin/courses/[courseId]'>` và `await params`.
- `ROLE_HOME` trong `lib/constants/roles.ts`: `admin → /admin`, `teacher → /teacher`, `student → /student`, `director → /director`.

---

## 8. Nghiệp vụ cốt lõi

### 8.1 Chống xung đột lịch — `lib/validation/conflict.ts`

Chuẩn hoá giờ về phút: `toMinutes("14:30") → 870`.

```ts
interface SessionDraft {
  id?: string;
  courseId: string;
  roomId: string;
  teacherId: string;
  date: string;
  startTime: string;
  endTime: string;
}
type ConflictKind = "room" | "teacher" | "student";
interface ScheduleConflict {
  kind: ConflictKind;
  message: string; // tiếng Việt
  conflictingSessionId: string;
  entityName: string;
}

function overlaps(a: SessionDraft, b: ClassSession): boolean; // cùng ngày && aStart < bEnd && bStart < aEnd
function findScheduleConflicts(draft: SessionDraft): ScheduleConflict[];
```

`findScheduleConflicts` duyệt các buổi `status !== "cancelled"`, bỏ qua chính `draft.id`, kiểm tra 3 chiều:

1. **Phòng**: cùng `roomId` và overlap → `"Phòng A101 đã có lớp Tiếng Anh B1 từ 14:00–16:00 ngày 20/08/2026."`
2. **Giảng viên**: cùng `teacherId` và overlap → `"Giảng viên Nguyễn Văn A đang dạy khoá ... trong khung giờ này."`
3. **Học viên**: lấy tập học viên `active` của `draft.courseId`, tìm buổi nào của khoá khác có giao học viên và overlap → `"3 học viên đã có buổi học khác trùng giờ (Trần Thị B, ...)."`

Ngoài ra kiểm tra: `endTime > startTime`, phòng `isActive`, GV `isActive`, `capacity` phòng ≥ số học viên đang đăng ký.

### 8.2 Sinh lịch từ mẫu tuần — `lib/services/schedule-service.ts`

```ts
function generateSessions(course: Course): SessionDraft[];
// duyệt từ startDate → endDate, với mỗi ngày khớp weeklyPattern.dayOfWeek → tạo 1 buổi
function createCourseSchedule(courseId): {
  created: ClassSession[];
  conflicts: ScheduleConflict[];
};
```

Tiền kiểm toàn bộ trước khi ghi: nếu **bất kỳ** buổi nào xung đột → không ghi gì cả, trả về danh sách xung đột để UI hiển thị `<ConflictAlert>` (Ant `Alert type="error"` + list). Admin sửa pattern rồi thử lại. Có nút "Bỏ qua các buổi xung đột" để tạo phần còn lại.

### 8.3 Ràng buộc sĩ số — `lib/validation/rules.ts`

```ts
type Result<T> = { ok: true; data: T } | { ok: false; errors: string[] };

function canEnroll(courseId, studentId): Result<void>;
```

Kiểm tra theo thứ tự, trả thông báo tiếng Việt:

- Khoá tồn tại & `status === "open"` → `"Khoá học chưa mở đăng ký hoặc đã kết thúc."`
- Học viên `isActive` → `"Tài khoản của bạn đang bị khoá."`
- Chưa đăng ký khoá này → `"Bạn đã đăng ký khoá học này rồi."`
- `activeCount < maxStudents` → `"Khoá học đã đủ 30/30 học viên."`
- Không trùng lịch với khoá đang học của học viên (dùng lại `overlaps`) → `"Lịch khoá này trùng với khoá ... bạn đang học."`

`canCancelEnrollment`: cấm huỷ nếu khoá đã `running` (`"Khoá học đã khai giảng, vui lòng liên hệ trung tâm để huỷ."`). Nếu huỷ khiến `activeCount < minStudents` mà khoá đang `open` → vẫn cho huỷ nhưng `notification.warning` cho admin biết khoá đang thiếu chỉ tiêu.

`minStudents` chỉ là ràng buộc **tại ngày khai giảng**, không chặn lúc đăng ký (không thể chặn — sĩ số bắt đầu từ 0).

### 8.4 Vòng đời khoá học — `lib/services/lifecycle-service.ts`

```ts
function runLifecycleCheck(today = dayjs()): LifecycleReport;
```

Không có backend nên chạy **ở client**: gọi trong `AuthProvider` sau khi đăng nhập thành công, và mỗi lần vào `(main)/layout` (throttle qua `meta.lastLifecycleRun`, tối đa 1 lần/giờ). Thêm nút **"Chạy kiểm tra hệ thống"** ở trang admin để chạy thủ công.

Luật:
| Điều kiện | Hành động |
|---|---|
| `status === "open"` && `startDate <= today` && `activeCount < minStudents` | → `cancelled`, `cancelReason = "Không đủ số học viên tối thiểu (5/10) tính đến ngày khai giảng"`; huỷ toàn bộ enrollment; huỷ mọi buổi học; tạo `AppNotification` cho từng học viên + GV |
| `status === "open"` && `startDate <= today` && `activeCount >= minStudents` | → `running` |
| `status === "running"` && `endDate < today` | → `finished`; enrollment `active` → `completed` |

`LifecycleReport` trả về `{ cancelled: Course[]; started: Course[]; finished: Course[] }` → UI hiện `notification.warning` liệt kê khoá bị huỷ.

**Cảnh báo sớm**: trang admin khoá học hiển thị `Tag` màu cam cho khoá `open` sắp khai giảng (≤7 ngày) mà chưa đủ min — `"Còn 3 ngày, thiếu 4 học viên"`.

---

## 9. Dashboard giám đốc — `app/(main)/director/page.tsx`

Không thêm thư viện biểu đồ. Dùng antd `Statistic`, `Progress`, `Table`, `Tag` + component `BarChart` tự viết (`div` với `height: %` + Tailwind, có `Tooltip` của antd).

Nội dung:

- **Hàng thẻ số** (`Statistic` trong `Card`): tổng học viên đang hoạt động, tổng giảng viên, số khoá đang chạy, số khoá mở đăng ký, doanh thu ước tính (Σ `fee × activeEnrollments`), số phòng đang dùng.
- **Tỉ lệ lấp đầy khoá học**: bảng khoá + `Progress` `activeCount / maxStudents`, tô đỏ khi dưới `minStudents`.
- **Biểu đồ cột**: số học viên đăng ký mới theo 6 tháng gần nhất (CSS bar).
- **Tỉ lệ chuyên cần toàn trung tâm**: `Progress type="circle"` — `present+late / tổng attendance`.
- **Top 5 khoá học đông nhất** và **Top giảng viên theo số buổi dạy** (`List`).
- **Công suất phòng học**: bảng phòng + số giờ được đặt trong tuần hiện tại.
- **Cảnh báo**: danh sách khoá có nguy cơ bị huỷ (thiếu min, sắp khai giảng) — `Alert type="warning"`.

Toàn bộ tính toán nằm ở `lib/services/stats-service.ts` (hàm thuần, dễ test), UI chỉ hiển thị. Giám đốc **read-only** — không có nút sửa/xoá ở khu vực này.

---

## 10. Xuất dữ liệu — `lib/utils/export.ts`

```ts
function exportToExcel(
  sheets: { name: string; rows: Record<string, unknown>[] }[],
  filename: string,
): void;
function exportToCsv(rows: Record<string, unknown>[], filename: string): void; // có BOM
function buildFilename(base: string): string; // "danh-sach-hoc-vien_2026-08-18.xlsx"
```

- SheetJS: `XLSX.utils.json_to_sheet` → `book_append_sheet` → `XLSX.writeFile`. Import động (`await import("xlsx")`) trong handler để không phình bundle.
- Tiêu đề cột tiếng Việt, map từ entity sang object đã "phẳng hoá" (thay id bằng tên) trong `lib/services/*-service.ts` — ví dụ `buildStudentReport()`, `buildCourseReport()`.

Báo cáo xuất được (trang `/admin/export` và `/director/reports`):

1. Danh sách học viên (kèm khoá đang học)
2. Danh sách giảng viên
3. Danh sách phòng học
4. Danh sách khoá học (sĩ số, trạng thái, doanh thu)
5. Đăng ký theo khoá học
6. Lịch học theo khoảng thời gian
7. Bảng điểm theo khoá
8. Báo cáo chuyên cần theo khoá
9. **Xuất toàn bộ (nhiều sheet trong 1 file .xlsx)**

Component dùng chung `<ExportButton reports={[...]} />` (Dropdown: "Xuất Excel" / "Xuất CSV").

---

## 11. Thông báo lỗi cho người dùng

- Hook `useNotify()` bọc `App.useApp()`:
  ```ts
  const { success, error, warning, info, confirmDelete } = useNotify();
  ```

  - `message.*` cho phản hồi ngắn (lưu thành công, đã xoá).
  - `notification.*` cho lỗi nghiệp vụ nhiều dòng (danh sách xung đột lịch, khoá bị huỷ tự động).
- Mọi service trả `Result<T>` với `errors: string[]` tiếng Việt; component gọi service rồi `if (!res.ok) error("Không thể lưu", res.errors)`.
- Thêm `app/(main)/error.tsx` và `app/global-error.tsx` với giao diện tiếng Việt để bắt lỗi runtime.
- `ConfigProvider locale={viVN}` + `dayjs.locale("vi")` để DatePicker, Table, Pagination, Empty hiển thị tiếng Việt.

---

## 12. Dữ liệu seed — `lib/storage/seed.ts`

Tài khoản demo (hiển thị gợi ý ngay trên trang đăng nhập):

| Vai trò    | Tài khoản | Mật khẩu |
| ---------- | --------- | -------- |
| Admin      | `admin`   | `123456` |
| Giám đốc   | `giamdoc` | `123456` |
| Giảng viên | `gv.an`   | `123456` |
| Học viên   | `hv.binh` | `123456` |

Kèm: ~6 giảng viên (1 inactive), ~25 học viên (2 inactive), 6 phòng học (1 inactive), 8 khoá học rải đủ các trạng thái (`draft`, `open`, `running`, `finished`, 1 `cancelled` do thiếu min), lịch học sinh sẵn cho khoá `running`/`finished`, đăng ký, điểm danh và điểm cho khoá `finished` → dashboard có số liệu thật.

---

## 13. Thứ tự triển khai

| #   | Mốc                 | Nội dung                                                                                                                                | Cách kiểm chứng                                                                                                 |
| --- | ------------------- | --------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------- |
| 1   | Nền tảng            | Cài deps; `globals.css` layer order; `AppProviders` (StyleProvider layer + ConfigProvider viVN + AntApp); theme token; `app/layout.tsx` | `npm run dev`, render 1 `<Button>` + 1 `<DatePicker>`: style đúng, chữ tiếng Việt, Tailwind class override được |
| 2   | Dữ liệu             | `types/entities.ts`, `storage/*`, `constants/*`, `utils/*`                                                                              | Console: tạo/đọc/xoá qua repo; mở 2 tab kiểm tra đồng bộ                                                        |
| 3   | Auth                | `auth-service`, `AuthProvider`, `RoleGuard`, `/login`, `/register`, seed                                                                | Đăng nhập 4 tài khoản demo → vào đúng trang chủ; gõ URL sai role → bị chặn; F5 không nháy màn hình              |
| 4   | Khung app           | `(main)/layout.tsx` AppShell + Sider theo role (nhãn tiếng Việt từ `navigation.ts`) + `/profile`, `/notifications`                      | Menu đổi theo từng role                                                                                         |
| 5   | Admin danh mục      | Phòng học, người dùng, giảng viên, học viên (CRUD + isActive)                                                                           | Khoá 1 GV → không chọn được GV đó khi tạo khoá                                                                  |
| 6   | Khoá học            | CRUD khoá, gán GV/phòng, `weeklyPattern`                                                                                                | Tạo khoá đầy đủ, validate min<max, ngày hợp lệ                                                                  |
| 7   | **Lịch & xung đột** | `conflict.ts`, `schedule-service`, `/admin/schedule`, `ConflictAlert`                                                                   | Cố đặt 2 buổi cùng phòng/cùng GV trùng giờ → hiện lỗi tiếng Việt, không ghi dữ liệu                             |
| 8   | Đăng ký             | `enrollment-service`, `rules.ts`, khu vực học viên                                                                                      | Đăng ký vượt max → chặn; trùng lịch → chặn; huỷ đăng ký hoạt động                                               |
| 9   | Giảng viên          | Lịch dạy, điểm danh, nhập điểm                                                                                                          | Điểm danh 1 buổi → học viên thấy ở `/student/results`                                                           |
| 10  | Vòng đời            | `lifecycle-service` + chạy tự động + nút thủ công                                                                                       | Tạo khoá `open` với startDate hôm qua, thiếu min → chạy check → khoá `cancelled`, học viên nhận thông báo       |
| 11  | Dashboard           | `stats-service` + `/director`                                                                                                           | Số liệu khớp với dữ liệu seed                                                                                   |
| 12  | Xuất file           | `export.ts` + `/admin/export` + `/director/reports`                                                                                     | Tải `.xlsx` mở bằng Excel, tiếng Việt không lỗi font; CSV có BOM                                                |
| 13  | Hoàn thiện          | `error.tsx`, `loading.tsx`, responsive, `npm run build`, `npx eslint .`                                                                 | Build sạch, không lỗi lint/type                                                                                 |

---

## 14. Rủi ro & lưu ý

1. **Hydration mismatch** — nguy cơ lớn nhất. Nguyên tắc: **không đọc localStorage trong render đầu tiên**, luôn qua `useEffect` + trạng thái `loading`. Áp dụng cho `AuthProvider` và `useCollection`.
2. **antd vs Tailwind preflight** — xử lý bằng layer order ở mục 2. Nếu vẫn lệch, fallback là bỏ `StyleProvider layer` và chỉ dùng antd style (không dùng Tailwind utility trên component antd).
3. **Bundle size** — `xlsx` phải import động; `@ant-design/icons` chỉ import icon lẻ (`import { UserOutlined } from "@ant-design/icons"` đã tree-shake tốt).
4. **Xung đột chiều "học viên" tốn O(n²)** — với quy mô demo (vài chục học viên, vài trăm buổi) hoàn toàn ổn. Nếu chậm, index buổi học theo `date` trước khi duyệt.
5. **localStorage ~5MB** — đủ dư cho dữ liệu này; vẫn bắt `QuotaExceededError` trong `safeSet` và báo lỗi tiếng Việt.
6. **Bảo mật** — không có bảo mật thật (dữ liệu ở client). Ghi rõ trong `README.md` rằng đây là ứng dụng demo/prototype.
7. **Xoá dữ liệu** — không xoá cứng entity đã được tham chiếu (khoá học đã có buổi/đăng ký). Dùng `isActive = false` hoặc chuyển `status = "cancelled"`; chỉ cho xoá cứng khi chưa có ràng buộc, và luôn hỏi xác nhận `Modal.confirm`.

---

## 15. Kiểm chứng cuối

```bash
npm run dev        # http://localhost:3000
npm run build      # phải build sạch, không lỗi type
npx eslint .
```

Kịch bản end-to-end thủ công:

1. Vào `/` → chuyển tới `/login`, thấy gợi ý tài khoản demo.
2. Đăng nhập `admin` → tạo phòng mới, tạo khoá học mới gán GV + phòng + mẫu lịch tuần → sinh lịch thành công.
3. Cố tạo buổi học trùng phòng/GV → nhận `notification` lỗi tiếng Việt, dữ liệu không đổi.
4. Đăng xuất → đăng ký tài khoản học viên mới → đăng ký khoá vừa tạo → thấy trong "Khoá học của tôi" và trên lịch.
5. Đăng ký vượt `maxStudents` → bị chặn với thông báo rõ ràng.
6. Đăng nhập `gv.an` → điểm danh 1 buổi, nhập điểm 1 khoá đã kết thúc.
7. Đăng nhập `giamdoc` → dashboard hiển thị số liệu đúng, xuất file `.xlsx` mở được bằng Excel.
8. Chạy "Kiểm tra hệ thống" ở admin với khoá thiếu min quá ngày khai giảng → khoá tự huỷ, học viên nhận thông báo.
9. Gõ trực tiếp `/director` khi đang đăng nhập bằng tài khoản học viên → bị chặn và chuyển hướng.
