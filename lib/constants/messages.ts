/** Nguồn duy nhất cho mọi chuỗi thông báo tiếng Việt. */

export const MSG = {
  // --- Chung ---
  saveSuccess: "Lưu thành công",
  createSuccess: "Tạo mới thành công",
  updateSuccess: "Cập nhật thành công",
  deleteSuccess: "Đã xoá",
  deleteFailed: "Không thể xoá",
  saveFailed: "Không thể lưu",
  unknownError: "Đã xảy ra lỗi không xác định. Vui lòng thử lại.",
  notFound: "Không tìm thấy dữ liệu",
  confirmDeleteTitle: "Xác nhận xoá",
  confirmDeleteContent: "Bạn có chắc chắn muốn xoá mục này? Hành động này không thể hoàn tác.",
  yes: "Đồng ý",
  no: "Huỷ",
  storageQuota:
    "Bộ nhớ trình duyệt đã đầy. Vui lòng xoá bớt dữ liệu hoặc xuất file sao lưu rồi thử lại.",

  // --- Xác thực ---
  loginSuccess: "Đăng nhập thành công",
  loginFailed: "Đăng nhập thất bại",
  wrongCredentials: "Tên đăng nhập hoặc mật khẩu không đúng.",
  accountLocked: "Tài khoản của bạn đã bị khoá. Vui lòng liên hệ quản trị viên.",
  logoutSuccess: "Đã đăng xuất",
  registerSuccess: "Đăng ký tài khoản thành công. Bạn có thể đăng nhập ngay.",
  usernameTaken: "Tên đăng nhập đã tồn tại.",
  emailTaken: "Email đã được sử dụng.",
  passwordChanged: "Đổi mật khẩu thành công",
  wrongOldPassword: "Mật khẩu hiện tại không đúng.",
  passwordMismatch: "Mật khẩu xác nhận không khớp.",
  noPermission: "Bạn không có quyền truy cập trang này.",
  sessionExpired: "Phiên đăng nhập không còn hợp lệ. Vui lòng đăng nhập lại.",

  // --- Người dùng / danh mục ---
  cannotDeleteReferenced:
    "Không thể xoá vì dữ liệu đang được sử dụng. Hãy chuyển sang trạng thái ngừng hoạt động.",
  teacherInactive: "Giảng viên này đang ngừng hoạt động.",
  roomInactive: "Phòng học này đang ngừng hoạt động.",
  studentInactive: "Học viên này đang ngừng hoạt động.",

  // --- Khoá học ---
  courseCodeTaken: "Mã khoá học đã tồn tại.",
  invalidDateRange: "Ngày kết thúc phải sau ngày bắt đầu.",
  invalidMinMax: "Sĩ số tối thiểu phải nhỏ hơn hoặc bằng sĩ số tối đa.",
  emptyWeeklyPattern: "Vui lòng thêm ít nhất một buổi học trong tuần.",
  courseNotEditable: "Khoá học đã kết thúc hoặc đã huỷ, không thể chỉnh sửa.",

  // --- Lịch học ---
  invalidTimeRange: "Giờ kết thúc phải sau giờ bắt đầu.",
  scheduleConflictTitle: "Xung đột lịch học",
  scheduleCreated: "Đã tạo lịch học thành công",
  noSessionGenerated:
    "Không sinh được buổi học nào. Hãy kiểm tra lại khoảng thời gian và mẫu lịch tuần.",

  // --- Đăng ký ---
  enrollSuccess: "Đăng ký khoá học thành công",
  cancelEnrollSuccess: "Đã huỷ đăng ký khoá học",
  enrollFailed: "Không thể đăng ký khoá học",

  // --- Điểm danh & điểm ---
  attendanceSaved: "Đã lưu điểm danh",
  gradeSaved: "Đã lưu điểm",
  gradeRange: "Điểm phải nằm trong khoảng từ 0 đến 10.",

  // --- Vòng đời ---
  lifecycleDone: "Đã chạy kiểm tra hệ thống",
  lifecycleNoChange: "Không có khoá học nào cần cập nhật trạng thái.",

  // --- Xuất file ---
  exportSuccess: "Đã xuất file thành công",
  exportFailed: "Không thể xuất file",
  exportEmpty: "Không có dữ liệu để xuất.",
} as const;

/** Các thông báo cần tham số */
export const MSGF = {
  courseFull: (current: number, max: number) =>
    `Khoá học đã đủ ${current}/${max} học viên.`,
  alreadyEnrolled: (courseName: string) =>
    `Bạn đã đăng ký khoá học "${courseName}" rồi.`,
  courseNotOpen: (status: string) =>
    `Khoá học đang ở trạng thái "${status}", chưa mở đăng ký.`,
  belowMinAfterCancel: (courseName: string, current: number, min: number) =>
    `Khoá "${courseName}" chỉ còn ${current}/${min} học viên tối thiểu.`,
  cancelledNotEnough: (current: number, min: number) =>
    `Không đủ số học viên tối thiểu (${current}/${min}) tính đến ngày khai giảng`,
  roomConflict: (
    roomName: string,
    courseName: string,
    start: string,
    end: string,
    date: string,
  ) => `Phòng ${roomName} đã có lớp "${courseName}" từ ${start}–${end} ngày ${date}.`,
  teacherConflict: (
    teacherName: string,
    courseName: string,
    start: string,
    end: string,
    date: string,
  ) =>
    `Giảng viên ${teacherName} đang dạy khoá "${courseName}" từ ${start}–${end} ngày ${date}.`,
  studentConflict: (count: number, names: string[]) =>
    `${count} học viên đã có buổi học khác trùng giờ (${names.join(", ")}${
      count > names.length ? ", …" : ""
    }).`,
  roomTooSmall: (roomName: string, capacity: number, needed: number) =>
    `Phòng ${roomName} chỉ chứa được ${capacity} chỗ, trong khi khoá học có ${needed} học viên.`,
  scheduleOverlapWithOwn: (courseName: string) =>
    `Lịch khoá này trùng với khoá "${courseName}" bạn đang học.`,
  daysUntilStartShort: (days: number, missing: number) =>
    `Còn ${days} ngày, thiếu ${missing} học viên`,
  courseAutoCancelled: (courseName: string) =>
    `Khoá học "${courseName}" đã bị huỷ do không đủ số học viên tối thiểu.`,
  courseStarted: (courseName: string) =>
    `Khoá học "${courseName}" đã chính thức khai giảng.`,
  courseFinished: (courseName: string) => `Khoá học "${courseName}" đã kết thúc.`,
  minLength: (field: string, n: number) =>
    `${field} phải có ít nhất ${n} ký tự.`,
  required: (field: string) => `Vui lòng nhập ${field}.`,
  requiredSelect: (field: string) => `Vui lòng chọn ${field}.`,
} as const;
