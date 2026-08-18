# SASUCO — Hệ thống quản lí trung tâm đào tạo

Ứng dụng web quản lí trung tâm đào tạo SASUCO: khoá học, lịch học, phòng học,
giảng viên, học viên, điểm danh, điểm số, thống kê và xuất báo cáo.

Toàn bộ giao diện bằng **tiếng Việt**.

## Công nghệ

| Thành phần | Lựa chọn |
|---|---|
| Framework | Next.js 16 (App Router, Turbopack) |
| UI | Ant Design v6 + Tailwind CSS v4 |
| Ngôn ngữ | TypeScript (strict) |
| Ngày giờ | dayjs (locale `vi`) |
| Xuất file | SheetJS (`xlsx`), nạp động |
| Lưu trữ | **localStorage của trình duyệt** |

> **Lưu ý quan trọng:** đây là ứng dụng **demo/prototype chạy hoàn toàn ở phía
> client**. Không có máy chủ, không có cơ sở dữ liệu. Mọi dữ liệu nằm trong
> `localStorage` của trình duyệt nên **không có bảo mật thật**: mật khẩu chỉ
> được băm bằng một hàm đơn giản để tránh lưu dạng plain text, người dùng vẫn
> có thể đọc và sửa dữ liệu bằng DevTools. Với hệ thống thật, bắt buộc phải
> chuyển xác thực và phân quyền về phía máy chủ.

## Chạy dự án

```bash
npm install
npm run dev     # http://localhost:3000
```

Lần chạy đầu tiên, hệ thống tự động tạo **dữ liệu mẫu** (giảng viên, học viên,
phòng học, khoá học đủ các trạng thái, lịch học, điểm danh, điểm số) để dashboard
có số liệu ngay.

### Tài khoản dùng thử

Tất cả đều dùng mật khẩu `123456`, và được liệt kê sẵn ngay trên trang đăng nhập.

| Vai trò | Tài khoản |
|---|---|
| Quản trị viên | `admin` |
| Giám đốc | `giamdoc` |
| Giảng viên | `gv.an` |
| Học viên | `hv.binh` |

## Phân quyền

| Vai trò | Quyền hạn |
|---|---|
| **Quản trị viên** | Tạo/sửa khoá học, gán giảng viên, đặt phòng, lên lịch buổi học, quản lí người dùng – giảng viên – học viên – phòng học, xuất dữ liệu |
| **Giảng viên** | Xem lịch dạy, điểm danh từng buổi, nhập điểm cuối khoá |
| **Học viên** | Đăng ký / huỷ đăng ký khoá học, xem lịch học, xem điểm và chuyên cần |
| **Giám đốc** | Dashboard thống kê toàn trung tâm và báo cáo (chỉ đọc) |

Học viên có thể **tự đăng ký tài khoản** ở trang `/register`.

## Cấu trúc dự án

```
app/                      # App Router — chỉ chứa route
├── (auth)/               # login, register (bố cục căn giữa)
└── (main)/               # khu vực cần đăng nhập (AppShell + RoleGuard)
    ├── admin/  teacher/  student/  director/
    ├── profile/  notifications/
lib/
├── types/                # interface entity + enum trạng thái
├── constants/            # roles, storage keys, nhãn & thông báo tiếng Việt, menu
├── storage/              # local-storage, repository generic, db, seed
├── services/             # nghiệp vụ: auth, course, schedule, enrollment,
│                         # attendance, grade, lifecycle, stats, report
├── validation/           # conflict (xung đột lịch), rules (ràng buộc), Result
├── hooks/                # use-auth, use-collection, use-notify, use-mounted
├── providers/            # AppProviders (antd + locale), AuthProvider
├── components/           # layout, common, course, schedule, dashboard
└── utils/                # date, time, id, format, export
```

Nguyên tắc: **`app/` chỉ định tuyến và ghép giao diện; toàn bộ logic nằm trong
`lib/`.** Các hàm nghiệp vụ là hàm thuần, trả về `Result<T>` để tầng giao diện
chỉ việc hiển thị lỗi.

## Các quyết định kỹ thuật đáng lưu ý

**Ant Design + Tailwind v4.** Tailwind đặt utilities trong `@layer`, còn antd
inject CSS không layer nên mặc định antd luôn thắng. Cách xử lý: khai báo thứ tự
layer `@layer antd, theme, base, components, utilities;` **trước** `@import
"tailwindcss"` trong `app/globals.css`, và bọc `<StyleProvider layer>` để antd
ghi vào `@layer antd`. Nhờ đó Tailwind utilities override được style antd.

**Chống hydration mismatch.** `localStorage` không tồn tại khi render trên
server. Nguyên tắc bắt buộc: *không bao giờ đọc localStorage trong lần render
đầu tiên*. `AuthProvider` khởi tạo ở trạng thái `loading`, `useCollection` khởi
tạo mảng rỗng — cả hai chỉ nạp dữ liệu trong `useEffect`.

**Route protection ở client.** Trong Next 16, `middleware.ts` đã đổi tên thành
`proxy.ts` và chỉ chạy trên server, nên không đọc được localStorage. Vì vậy phân
quyền được thực hiện bằng `<RoleGuard allow={[...]}>` ở client.

**Thông báo lỗi.** `message`/`notification` dạng static của antd không thấy
context của `ConfigProvider`. Toàn hệ thống dùng hook `useNotify()` (bọc
`App.useApp()`): `message` cho phản hồi ngắn, `notification` cho lỗi nghiệp vụ
nhiều dòng như danh sách xung đột lịch.

**Đồng bộ nhiều tab.** Mỗi lần ghi, repository phát `CustomEvent` cho tab hiện
tại và lắng nghe sự kiện `storage` từ tab khác, nên mở hai tab sẽ thấy dữ liệu
cập nhật ở cả hai.

## Nghiệp vụ cốt lõi

### Chống xung đột lịch

`lib/validation/conflict.ts` kiểm tra một buổi học dự kiến theo 3 chiều, cộng
với các ràng buộc tài nguyên:

1. **Phòng học** — cùng phòng, cùng ngày, giao giờ.
2. **Giảng viên** — cùng giảng viên, cùng ngày, giao giờ.
3. **Học viên** — học viên của khoá này đã có buổi học của khoá khác trùng giờ.
4. Phòng/giảng viên phải đang hoạt động; sức chứa phòng phải đủ cho sĩ số.

Khi sinh lịch cả khoá, hệ thống **tiền kiểm toàn bộ trước khi ghi**: chỉ cần một
buổi xung đột là không ghi gì cả và trả về danh sách lỗi tiếng Việt. Admin có thể
chọn "Bỏ qua các buổi xung đột" để tạo phần còn lại.

### Ràng buộc sĩ số min–max

- Không cho đăng ký khi đã đủ `maxStudents`, khi khoá chưa mở, khi tài khoản bị
  khoá, khi đã đăng ký rồi, hoặc khi **lịch khoá mới trùng với khoá đang học**.
- `minStudents` là ràng buộc **tại ngày khai giảng**, không chặn lúc đăng ký
  (sĩ số luôn bắt đầu từ 0).

### Vòng đời khoá học

Vì không có backend, `lib/services/lifecycle-service.ts` chạy ở client (sau khi
đăng nhập, tối đa 1 lần/giờ) và có nút **"Chạy kiểm tra hệ thống"** ở trang admin:

| Điều kiện | Hành động |
|---|---|
| `open` + đã tới ngày khai giảng + chưa đủ `minStudents` | → `cancelled`, huỷ mọi đăng ký và buổi học, gửi thông báo cho học viên và giảng viên |
| `open` + đã tới ngày khai giảng + đủ `minStudents` | → `running` |
| `running` + đã qua ngày kết thúc | → `finished`, đăng ký chuyển thành `completed` |

Trang khoá học của admin còn hiển thị **cảnh báo sớm** cho khoá sắp khai giảng mà
chưa đủ sĩ số ("Còn 3 ngày, thiếu 4 học viên").

## Xuất dữ liệu

Có ở `/admin/export` và `/director/reports`. Mỗi báo cáo xuất được **Excel
(.xlsx)** hoặc **CSV** (có BOM UTF-8 để Excel trên Windows đọc đúng tiếng Việt),
kèm tuỳ chọn **xuất toàn bộ thành nhiều sheet trong một file**.

Danh sách học viên · giảng viên · phòng học · khoá học · đăng ký · lịch học ·
bảng điểm · chuyên cần · tài khoản.

## Đặt lại dữ liệu

Trang `/admin/export` có mục "Đặt lại dữ liệu mẫu" để xoá sạch và seed lại.
Ngoài ra, tăng `DB_VERSION` trong `lib/constants/storage-keys.ts` sẽ đổi toàn bộ
key localStorage — dữ liệu cũ bị bỏ qua và hệ thống seed lại từ đầu.
