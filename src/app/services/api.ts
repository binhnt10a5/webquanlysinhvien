/**
 * EduSMS — API Service Layer (Spring Boot backend)
 * Base: http://localhost:8080/api
 * Auth: JWT Bearer token stored in localStorage("auth_token")
 */

export const BASE_URL =
  (import.meta as any).env?.VITE_API_BASE_URL ?? "http://localhost:8080/api";

// ─── HTTP Core ────────────────────────────────────────────────────────────────

export function getToken(): string | null { return localStorage.getItem("auth_token"); }

let sessionExpirationSignaled = false;

export function expireSession() {
  clearAuth();
  if (sessionExpirationSignaled) return;
  sessionExpirationSignaled = true;
  window.dispatchEvent(new Event("auth:expired"));
}

function buildHeaders(): HeadersInit {
  const token = getToken();
  const h: Record<string, string> = { "Content-Type": "application/json" };
  if (token) h["Authorization"] = `Bearer ${token}`;
  return h;
}

async function handleResponse<T>(res: Response, isLoginRequest = false): Promise<T> {
  if (res.status === 401 && !isLoginRequest) {
    expireSession();
    throw new Error("Phiên đăng nhập hết hạn");
  }
  if (res.status === 403) {
    throw new Error("Bạn không có quyền thực hiện thao tác này");
  }
  if (!res.ok) {
    // Cố gắng parse JSON lỗi từ backend (ApiResponse hoặc Spring mặc định)
    let errMsg = `Lỗi máy chủ (${res.status})`;
    try {
      const err = await res.json();
      if (err && typeof err === "object") {
        // Format ApiResponse của chúng ta: { success, message, data }
        if (err.message) errMsg = err.message;
        // Format Spring Boot mặc định: { error, message, status }
        else if (err.error) errMsg = err.error + (err.message ? ": " + err.message : "");
      }
    } catch {
      // Response không phải JSON (vd: HTML error page) → dùng text
      try { errMsg = await res.text().then(t => t.substring(0, 200)); } catch {}
    }
    throw new Error(errMsg);
  }
  if (res.status === 204) return undefined as T;
  const body = await res.json();
  // Backend wraps in { success, message, data }
  if (body && typeof body === "object" && "data" in body) return body.data as T;
  return body as T;
}

function req<T>(path: string, init: RequestInit): Promise<T> {
  return fetch(`${BASE_URL}${path}`, { ...init, headers: buildHeaders() })
    .then(r => handleResponse<T>(r, path === "/auth/login"))
    .catch((e: any) => {
      // Nếu là network error (backend không chạy, CORS, ...)
      if (e instanceof TypeError && e.message === "Failed to fetch") {
        throw new Error("Không thể kết nối đến máy chủ. Vui lòng kiểm tra backend đang chạy.");
      }
      // Nếu là lỗi đã được throw từ handleResponse, giữ nguyên
      throw e;
    });
}

const http = {
  get:    <T>(path: string) => req<T>(path, { method: "GET" }),
  post:   <T>(path: string, body?: unknown) => req<T>(path, { method: "POST", body: JSON.stringify(body) }),
  put:    <T>(path: string, body?: unknown) => req<T>(path, { method: "PUT",  body: JSON.stringify(body) }),
  delete: <T>(path: string) => req<T>(path, { method: "DELETE" }),
  download: async (path: string, filename: string) => {
    const res = await fetch(`${BASE_URL}${path}`, { headers: { Authorization: `Bearer ${getToken()}` } });
    if (!res.ok) throw new Error("Lỗi xuất file");
    const blob = await res.blob();
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement("a"); a.href = url; a.download = filename;
    a.click(); window.URL.revokeObjectURL(url);
  },
};

function qs(params: Record<string, any>): string {
  const p = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v !== undefined && v !== null && v !== "") p.set(k, String(v));
  });
  const s = p.toString();
  return s ? `?${s}` : "";
}

// ─── Types ────────────────────────────────────────────────────────────────────

export type AppRole = "admin" | "training" | "head" | "teacher" | "student";

export interface AppUser {
  username: string;
  role: AppRole;
  refId: string;
  name?: string;
  email?: string;
  firstLogin?: boolean;
  token: string;
}

export interface PageResult<T> {
  content: T[];
  totalElements: number;
  totalPages: number;
  page: number;
}

// ─── 1. AUTH ──────────────────────────────────────────────────────────────────

export interface LoginResp {
  token: string;
  role: string;
  username: string;
  firstLogin: boolean;
  refId: string;
  name?: string;
  email?: string;
}

export interface MeResp {
  username: string;
  role: string;
  refId: string;
  firstLogin?: boolean;
  name?: string;
  email?: string;
}

export const authAPI = {
  login: (username: string, password: string) =>
    http.post<LoginResp>("/auth/login", { username, password }),
  logout: () => http.post<void>("/auth/logout"),
  changePassword: (oldPassword: string, newPassword: string) =>
    http.post<void>("/auth/change-password", { oldPassword, newPassword }),
  me: () => http.get<MeResp>("/auth/me"),
};

// ─── 2. DASHBOARD ─────────────────────────────────────────────────────────────

export interface AdminStats {
  totalStudents: number; totalTeachers: number; totalCourses: number;
  totalClassSections: number; totalCreditsRegistered: number;
  newStudentsThisSemester: number; graduationRate: number; registrationRate: number;
}
export interface TeacherStats {
  classCount: number; totalStudents: number; todaySessionCount: number; pendingGradeCount: number;
}
export interface ProgressCourseDTO {
  maMH: string; tenMH: string; maLHP: string; soTinChi: number;
  diemTongKet: number; xepLoai?: string; passed: boolean; attempts: number;
}
export interface StudentStats {
  gpa: number; accumulatedCredits: number; currentCourseCount: number | null; tuitionDebt: number | null; dashboardWarnings?: string[];
  requiredCredits?: number | null; courseResults?: ProgressCourseDTO[]; unresolvedGrades?: number;
}
export interface GeneralStats {
  totalStudents: number; totalTeachers: number; totalCourses: number; totalClasses: number;
}

export const dashboardAPI = {
  getStats:        () => http.get<GeneralStats>("/dashboard/stats"),
  getAdminStats:   () => http.get<AdminStats>("/dashboard/admin"),
  getTeacherStats: () => http.get<TeacherStats>("/dashboard/teacher"),
  getStudentStats: () => http.get<StudentStats>("/dashboard/student"),
};

// ─── 3. STUDENTS ─────────────────────────────────────────────────────────────

export interface StudentDTO {
  maSV: string; hoTen: string; ngaySinh?: string; gioiTinh?: string;
  diaChi?: string; email?: string; sdt?: string; maLop?: string;
  nganh?: string; khoaHoc?: number; cccd?: string;
  diemTBTichLuy?: number; tinChiTichLuy?: number;
  trangThai?: string; trangThaiHocPhi?: string; ghiChu?: string;
  dienChinhSach?: string; // HO_NGHEO | CAN_NGHEO | DAN_TOC | KHUYET_TAT | CON_THUONG_BINH | ...
  faculty?: { id?: number; name?: string };
  major?: { id?: number; maNganh?: string; tenNganh?: string };
}

export const studentAPI = {
  getAll:  (p: { search?: string; status?: string; maLop?: string; page?: number; size?: number } = {}) =>
    http.get<PageResult<StudentDTO>>(`/students${qs(p)}`),
  getById: (id: string) => http.get<StudentDTO>(`/students/${id}`),
  create:  (data: StudentDTO) => http.post<StudentDTO>("/students", data),
  update:  (id: string, data: Partial<StudentDTO>) => http.put<StudentDTO>(`/students/${id}`, data),
  delete:  (id: string) => http.delete<void>(`/students/${id}`),
  /** Import sinh viên từ file Excel */
  importExcel: async (file: File) => {
    const fd = new FormData(); fd.append("file", file);
    const res = await fetch(`${BASE_URL}/students/import`, { method: "POST", headers: { Authorization: `Bearer ${getToken()}` }, body: fd });
    return handleResponse<any>(res);
  },
  /** Xuất danh sách sinh viên ra Excel */
  exportExcel: async () => {
    const res = await fetch(`${BASE_URL}/students/export`, { headers: { Authorization: `Bearer ${getToken()}` } });
    if (!res.ok) throw new Error("Lỗi xuất file");
    const blob = await res.blob();
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement("a"); a.href = url; a.download = "danh_sach_sinh_vien.xlsx";
    a.click(); window.URL.revokeObjectURL(url);
  },
};

// ─── 4. TEACHERS ─────────────────────────────────────────────────────────────

export interface TeacherDTO {
  maGV: string; hoTen: string; hocVi?: string; email?: string; sdt?: string;
  chuyenNganh?: string; trangThai?: string; ghiChu?: string;
  faculty?: { id?: number; name?: string };
}

export const teacherAPI = {
  getAll:  (p: { search?: string; status?: string; page?: number; size?: number } = {}) =>
    http.get<PageResult<TeacherDTO>>(`/teachers${qs(p)}`),
  getById: (id: string) => http.get<TeacherDTO>(`/teachers/${id}`),
  create:  (data: TeacherDTO) => http.post<TeacherDTO>("/teachers", data),
  update:  (id: string, data: Partial<TeacherDTO>) => http.put<TeacherDTO>(`/teachers/${id}`, data),
  delete:  (id: string) => http.delete<void>(`/teachers/${id}`),
  /** Import giảng viên từ file Excel */
  importExcel: async (file: File) => {
    const fd = new FormData(); fd.append("file", file);
    const res = await fetch(`${BASE_URL}/teachers/import`, { method: "POST", headers: { Authorization: `Bearer ${getToken()}` }, body: fd });
    return handleResponse<any>(res);
  },
  /** Xuất danh sách giảng viên ra Excel */
  exportExcel: async () => {
    const res = await fetch(`${BASE_URL}/teachers/export`, { headers: { Authorization: `Bearer ${getToken()}` } });
    if (!res.ok) throw new Error("Lỗi xuất file");
    const blob = await res.blob();
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement("a"); a.href = url; a.download = "danh_sach_giang_vien.xlsx";
    a.click(); window.URL.revokeObjectURL(url);
  },
};

// ─── 5. FACULTIES ─────────────────────────────────────────────────────────────

export interface FacultyDTO {
  id?: number; name: string; code?: string; headTeacherId?: string; headTeacherName?: string;
  studentCount?: number; teacherCount?: number;
}

export const facultyAPI = {
  getAll:  () => http.get<FacultyDTO[]>("/faculties"),
  getById: (id: number) => http.get<FacultyDTO>(`/faculties/${id}`),
  create:  (data: FacultyDTO) => http.post<FacultyDTO>("/faculties", data),
  update:  (id: number, data: FacultyDTO) => http.put<FacultyDTO>(`/faculties/${id}`, data),
  delete:  (id: number) => http.delete<void>(`/faculties/${id}`),
};

// ─── 6. COURSES ───────────────────────────────────────────────────────────────

export interface CourseDTO {
  maMH: string; tenMH: string; soTinChi?: number; soTiet?: number;
  facultyName?: string; facultyId?: number;
  maNganh?: string;
  hocPhanTienQuyet?: string; hocPhi?: number; phiThucHanh?: number;
  loaiMon?: string; // DAI_CUONG | CO_SO_NGANH | CHUYEN_NGANH
}

export const courseAPI = {
  getAll:  (p: { search?: string; page?: number; size?: number; facultyName?: string } = {}) =>
    http.get<PageResult<CourseDTO>>(`/courses${qs(p)}`),
  getById: (id: string) => http.get<CourseDTO>(`/courses/${id}`),
  create:  (data: CourseDTO) => http.post<CourseDTO>("/courses", data),
  update:  (id: string, data: Partial<CourseDTO>) => http.put<CourseDTO>(`/courses/${id}`, data),
  delete:  (id: string) => http.delete<void>(`/courses/${id}`),
};

// ─── 6b. CURRICULUM (Chương trình đào tạo) ─────────────────────────────────

export interface CurriculumDTO {
  id?: number; maMH: string; maNganh?: string;
  loaiMon: string; hocKy?: number; batBuoc?: boolean;
  tenMH?: string; soTinChi?: number; facultyName?: string;
}

export const curriculumAPI = {
  getAll:      () => http.get<CurriculumDTO[]>("/curriculum"),
  getByMajor:  (maNganh: string) => http.get<CurriculumDTO[]>(`/curriculum/major/${maNganh}`),
  getGeneral:  () => http.get<CurriculumDTO[]>("/curriculum/general"),
  add:         (data: Partial<CurriculumDTO>) => http.post<CurriculumDTO>("/curriculum", data),
  update:      (id: number, data: Partial<CurriculumDTO>) => http.put<CurriculumDTO>(`/curriculum/${id}`, data),
  delete:      (id: number) => http.delete<void>(`/curriculum/${id}`),
  addGeneralBatch: (maMHList: string[]) => http.post<any>("/curriculum/general/batch", maMHList),
  importExcel: async (file: File, maNganh: string) => {
    const fd = new FormData(); fd.append("file", file);
    const res = await fetch(`${BASE_URL}/curriculum/import?maNganh=${encodeURIComponent(maNganh)}`, {
      method: "POST", headers: { Authorization: `Bearer ${getToken()}` }, body: fd,
    });
    return handleResponse<any>(res);
  },
  exportExcel: (maNganh: string) =>
    http.download(`/curriculum/export?maNganh=${encodeURIComponent(maNganh)}`, `chuong_trinh_${maNganh}.xlsx`),
};

// ─── 7. CLASS SECTIONS ────────────────────────────────────────────────────────

export interface ClassSectionDTO {
  maLHP: string; maMH?: string; maGV?: string; maHK?: string;
  phongHoc?: string; thu?: string; tietHoc?: string;
  siSoToiDa?: number; siSoHienTai?: number; gradesLocked?: boolean;
  tenMH?: string; tenGV?: string; soTinChi?: number; maNganh?: string; isRetake?: boolean;
  facultyId?: number; khoaHoc?: number;
}

export const classSectionAPI = {
  getAll:  (p: { maHK?: string; maGV?: string; khoaHoc?: number; currentOnly?: boolean } = {}) =>
    http.get<ClassSectionDTO[]>(`/class-sections${qs(p)}`),
  getById: (id: string) => http.get<ClassSectionDTO>(`/class-sections/${id}`),
  create:  (data: ClassSectionDTO) => http.post<ClassSectionDTO>("/class-sections", data),
  update:  (id: string, data: Partial<ClassSectionDTO>) => http.put<ClassSectionDTO>(`/class-sections/${id}`, data),
  delete:  (id: string) => http.delete<void>(`/class-sections/${id}`),
};

// ─── 8. GRADES ────────────────────────────────────────────────────────────────

export interface GradeDTO {
  id?: number; maSV: string; maLHP: string;
  diemQT?: number; diemThi?: number; diemTongKet?: number;
  xepLoai?: string; updatedAt?: string;
  diemChuyenCan?: number | null; diemKiemTra?: (number | null)[] | null;
  maMH?: string; tenMH?: string; soTinChi?: number; maHK?: string; semesterName?: string; academicYear?: string;
  currentSemester?: boolean; semesterStart?: string; hasGrade?: boolean;
}

export const gradeAPI = {
  getByClass:   (maLHP: string) => http.get<GradeDTO[]>(`/grades/class/${maLHP}`),
  getByStudent: (maSV: string)  => http.get<GradeDTO[]>(`/grades/student/${maSV}`),
  getMy:        () => http.get<GradeDTO[]>("/grades/my"),
  getMyTranscript: () => http.get<GradeDTO[]>("/grades/my/transcript"),
  save:         (grade: GradeDTO) => http.post<GradeDTO>("/grades", grade),
  saveBatch:    (maLHP: string, grades: { maSV: string; diemQT?: number; diemThi?: number }[]) =>
    http.post<GradeDTO[]>("/grades/batch", { maLHP, grades }),
  saveProcess: (maLHP: string, grades: {maSV:string; diemChuyenCan:number|null; diemKiemTra:(number|null)[]}[]) => http.post<GradeDTO[]>("/grades/process",{maLHP,grades}),
  saveExam: (maLHP: string, grades: {maSV:string; diemThi:number|null}[]) => http.post<GradeDTO[]>("/grades/exam",{maLHP,grades}),
  lock:   (maLHP: string) => http.post<void>(`/grades/lock/${maLHP}`),
  unlock: (maLHP: string) => http.post<void>(`/grades/unlock/${maLHP}`),
};

// ─── 9. ATTENDANCE ────────────────────────────────────────────────────────────

export interface AttendanceDTO {
  id?: number; maLHP: string; maSV: string;
  sessionNumber?: number; status?: string; sessionDate?: string;
}

export const attendanceAPI = {
  getByClass:   (maLHP: string) => http.get<AttendanceDTO[]>(`/attendance/class/${maLHP}`),
  getByStudent: (maSV: string)  => http.get<AttendanceDTO[]>(`/attendance/student/${maSV}`),
  save:         (att: AttendanceDTO) => http.post<AttendanceDTO>("/attendance", att),
  saveBatch:    (list: AttendanceDTO[]) => http.post<AttendanceDTO[]>("/attendance/batch", list),
};

// ─── 10. SCHEDULE ─────────────────────────────────────────────────────────────

export interface ScheduleSessionDTO {
  id?: number; maLHP?: string; course?: string; courseCode?: string;
  classGroup?: string; dayOfWeek?: string; dayIndex?: number;
  period?: string; room?: string; teacher?: string;
  weeks?: string; startTime?: string; endTime?: string;
  semester?: string; teacherId?: string;
}

export interface ExamScheduleDTO {
  id?: number; maLHP?: string; course?: string; courseCode?: string;
  classGroup?: string; date?: string; time?: string; endTime?: string;
  room?: string; duration?: string; type?: string; supervisor?: string; semester?: string;
}

export const scheduleAPI = {
  getSessions:   (p: { semester?: string; teacherId?: string } = {}) =>
    http.get<ScheduleSessionDTO[]>(`/schedule/sessions${qs(p)}`),
  createSession: (data: Partial<ScheduleSessionDTO>) =>
    http.post<ScheduleSessionDTO>("/schedule/sessions", data),
  updateSession: (id: number, data: Partial<ScheduleSessionDTO>) =>
    http.put<ScheduleSessionDTO>(`/schedule/sessions/${id}`, data),
  deleteSession: (id: number) => http.delete<void>(`/schedule/sessions/${id}`),
  getExams:      (p: { semester?: string } = {}) =>
    http.get<ExamScheduleDTO[]>(`/schedule/exams${qs(p)}`),
  createExam:    (data: Partial<ExamScheduleDTO>) =>
    http.post<ExamScheduleDTO>("/schedule/exams", data),
  updateExam:    (id: number, data: Partial<ExamScheduleDTO>) =>
    http.put<ExamScheduleDTO>(`/schedule/exams/${id}`, data),
  deleteExam:    (id: number) => http.delete<void>(`/schedule/exams/${id}`),
  getMySchedule: (semester?: string) =>
    http.get<ScheduleSessionDTO[]>(`/schedule/my-schedule${semester ? `?semester=${encodeURIComponent(semester)}` : ""}`),
  getMyExams:    () => http.get<ExamScheduleDTO[]>("/schedule/my-exams"),
  autoSchedule:  (data: { maHK: string; maNganh?: string; facultyId?: number; khoaHoc?: number; courseCodes: string[]; siSoToiDa?: number }) =>
    http.post<any>("/schedule/ai-auto", data),
};

// ─── 11. SEMESTERS ────────────────────────────────────────────────────────────

export interface SemesterDTO {
  id?: number; code: string; name: string; academicYear?: string;
  startDate?: string; endDate?: string; registrationStart?: string; registrationEnd?: string;
  khoaHoc?: number;
  status?: string; current?: boolean; registrationLocked?: boolean;
}

export const semesterAPI = {
  getAll:    (khoaHoc?: number) => http.get<SemesterDTO[]>(`/semesters${khoaHoc != null ? `?khoaHoc=${khoaHoc}` : ""}`),
  getCurrent:(khoaHoc?: number) => http.get<SemesterDTO>(`/semesters/current${khoaHoc != null ? `?khoaHoc=${khoaHoc}` : ""}`),
  getById:   (id: number) => http.get<SemesterDTO>(`/semesters/${id}`),
  create:    (data: SemesterDTO) => http.post<SemesterDTO>("/semesters", data),
  update:    (id: number, data: Partial<SemesterDTO>) => http.put<SemesterDTO>(`/semesters/${id}`, data),
  delete:    (id: number) => http.delete<void>(`/semesters/${id}`),
};

// ─── 12. REGISTRATION ─────────────────────────────────────────────────────────

export interface RegistrationDTO {
  id?: number; maSV?: string; maLHP?: string; maHK?: string; ngayDangKy?: string;
}

export const registrationAPI = {
  getByStudent: (maSV: string)  => http.get<RegistrationDTO[]>(`/registrations/student/${maSV}`),
  getByClass:   (maLHP: string) => http.get<RegistrationDTO[]>(`/registrations/class/${maLHP}`),
  getMy:        () => http.get<RegistrationDTO[]>("/registrations/my"),
  getFee:       (maLHP: string) => http.get<{ maLHP: string; soTien: number; soDuToiThieuSauDangKy: number }>(`/registrations/fee/${encodeURIComponent(maLHP)}`),
  register:     (maLHP: string) => http.post<RegistrationDTO>("/registrations", { maLHP }),
  registerOnBehalf: (maSV: string, maLHP: string) =>
    http.post<RegistrationDTO>("/registrations/on-behalf", { maSV, maLHP }),
  cancel:       (id: number) => http.delete<void>(`/registrations/${id}`),
};

// ─── 13. NOTIFICATIONS ───────────────────────────────────────────────────────

export interface NotificationDTO {
  id?: number; title?: string; content?: string;
  type?: string; category?: string; read?: boolean;
  createdAt?: string; targetUserId?: string; targetRole?: string;
}

export const notificationAPI = {
  getAll:         () => http.get<NotificationDTO[]>("/notifications"),
  getUnreadCount: () => http.get<number>("/notifications/unread-count"),
  markRead:       (id: number) => http.post<void>(`/notifications/${id}/read`),
  markAllRead:    () => http.post<void>("/notifications/read-all"),
  create:         (data: NotificationDTO) => http.post<NotificationDTO>("/notifications", data),
  delete:         (id: number) => http.delete<void>(`/notifications/${id}`),
};

// ─── 14. PROFILE ──────────────────────────────────────────────────────────────

export interface ProfileDTO {
  username?: string; role?: string; refId?: string;
  hoTen?: string; email?: string; sdt?: string;
  ngaySinh?: string; gioiTinh?: string; diaChi?: string;
  maLop?: string; nganh?: string; khoaHoc?: number; hocVi?: string; chuyenNganh?: string;
  facultyId?: number; facultyName?: string;
}

export const profileAPI = {
  get:    () => http.get<ProfileDTO>("/profile"),
  update: (data: Partial<ProfileDTO>) => http.put<ProfileDTO>("/profile", data),
};

// ─── 15. TUITION ─────────────────────────────────────────────────────────────

export interface TuitionDTO {
  id: number; maSV: string; maHK: string; soTinChi: number;
  hocPhiMotTC: number; tongHocPhi: number; giamTru: number;
  soTienPhaiDong: number; soTienDaDong: number;
  soDu?: number; // Số dư khi đã đóng > phải đóng
  trangThai: "unpaid" | "partial" | "paid";
  hanDong: string; thoiGianCapNhat: string; ghiChu?: string;
  hoTen?: string; dienChinhSach?: string; maLop?: string;
}

export interface VnpayPaymentStatusDTO {
  orderId: string;
  maHK?: string;
  amount: number;
  status: "PENDING" | "PAID" | "FAILED" | "EXPIRED";
  purpose?: "TUITION" | "WALLET_TOPUP";
}

export interface StudentWalletDTO {
  maSV: string;
  balance: number;
  recentTransactions?: Array<{
    id: number;
    type: string;
    amount: number;
    maHK?: string;
    maLHP?: string;
    createdAt: string;
  }>;
}

export const walletAPI = {
  getMy: () => http.get<StudentWalletDTO>("/wallet/my"),
  settleOutstanding: () =>
    http.post<{ amountApplied: number; balance: number; remainingDebt: number }>("/wallet/settle-outstanding", {}),
  topUpDemo: (data: { soTien: number }) =>
    http.post<{ mode: "demo"; amount: number; balance: number }>("/wallet/top-up", data),
};

export const tuitionAPI = {
  getMy:          () => http.get<TuitionDTO[]>("/tuition/my"),
  getMyBySemester:(maHK: string) => http.get<TuitionDTO>(`/tuition/my/${maHK}`),
  getVnpayPaymentStatus: (orderId: string) =>
    http.get<VnpayPaymentStatusDTO>(`/tuition/vnpay/status/${encodeURIComponent(orderId)}`),
  pay:            (data: { maHK: string; soTien: number; phuongThuc?: string; maSV?: string }) =>
    http.post<TuitionDTO>("/tuition/pay", data),
  getBySemester:  (maHK: string) => http.get<TuitionDTO[]>(`/tuition/semester/${maHK}`),
  create:         (data: Partial<TuitionDTO>) => http.post<TuitionDTO>("/tuition", data),
  bulkCreate:     (records: Partial<TuitionDTO>[]) => http.post<TuitionDTO[]>("/tuition/bulk-create", records),
  update:         (id: number, data: Partial<TuitionDTO>) => http.put<TuitionDTO>(`/tuition/${id}`, data),
  delete:         (id: number) => http.delete<void>(`/tuition/${id}`),
  generateForSemester: (maHK: string) => http.post<TuitionDTO[]>(`/tuition/generate/${maHK}`),
  synchronizeForSemester: (maHK: string) => http.post<TuitionDTO[]>(`/tuition/synchronize/${maHK}`),
};

// ─── 15B. TUITION CONFIG (Cấu hình học phí theo khoa) ───────────────────────

export interface TuitionConfigDTO {
  id: number; facultyId: number; maHK: string;
  donGiaMotTC: number; // giá trên 1 tín chỉ
  facultyName?: string;
}

export const tuitionConfigAPI = {
  getBySemester: (maHK: string) => http.get<TuitionConfigDTO[]>(`/tuition-config/semester/${maHK}`),
  save:          (data: Partial<TuitionConfigDTO>) => http.post<TuitionConfigDTO>("/tuition-config", data),
  update:        (id: number, data: Partial<TuitionConfigDTO>) => http.put<TuitionConfigDTO>(`/tuition-config/${id}`, data),
  delete:        (id: number) => http.delete<void>(`/tuition-config/${id}`),
  getCurrentPrice: (facultyId: number, maHK: string) => http.get<number>(`/tuition-config/price?facultyId=${facultyId}&maHK=${encodeURIComponent(maHK)}`),
};

// ─── 15C. SUBSIDY POLICY (Chính sách giảm trừ học phí) ─────────────────────

export interface SubsidyPolicyDTO {
  id: number;
  dienChinhSach: string;  // HO_NGHEO | CAN_NGHEO | DAN_TOC | KHUYET_TAT | CON_THUONG_BINH | ...
  tenChinhSach: string;   // "Hộ nghèo", "Hộ cận nghèo", ...
  mucGiam: number;        // phần trăm giảm: 100 = miễn 100%, 50 = giảm 50%
  moTa?: string;
  active: boolean;
}

export const subsidyPolicyAPI = {
  getAll:  () => http.get<SubsidyPolicyDTO[]>("/subsidy-policies"),
  create:  (data: Partial<SubsidyPolicyDTO>) => http.post<SubsidyPolicyDTO>("/subsidy-policies", data),
  update:  (id: number, data: Partial<SubsidyPolicyDTO>) => http.put<SubsidyPolicyDTO>(`/subsidy-policies/${id}`, data),
  delete:  (id: number) => http.delete<void>(`/subsidy-policies/${id}`),
};

// ─── 15D. SUBSIDY APPLICATION (Đơn xin miễn giảm) ──────────────────────────

export interface SubsidyApplicationDTO {
  id: number; maSV: string; dienChinhSach: string; maHK?: string;
  trangThai: "pending" | "approved" | "rejected";
  giayTo?: string; ghiChu?: string;
  ngayNop: string; ngayDuyet?: string; nguoiDuyet?: string;
  hoTen?: string; maLop?: string; khoaHoc?: number;
}

export const subsidyApplicationAPI = {
  apply:    async (formData: FormData) => {
    const res = await fetch(`${BASE_URL}/subsidy/apply`, { method: "POST", headers: { Authorization: `Bearer ${getToken()}` }, body: formData });
    return handleResponse<SubsidyApplicationDTO>(res);
  },
  getMy:    () => http.get<SubsidyApplicationDTO[]>("/subsidy/my"),
  getPending: () => http.get<SubsidyApplicationDTO[]>("/subsidy/pending"),
  getAll:    () => http.get<SubsidyApplicationDTO[]>("/subsidy/all"),
  approve:  (id: number) => http.post<{ message: string; appliedTo: number; refundedAmount: number }>(`/subsidy/${id}/approve`),
  reject:   (id: number, ghiChu?: string) => http.post<{ message: string }>(`/subsidy/${id}/reject`, { ghiChu }),
};

// ─── 16. DOCUMENTS ───────────────────────────────────────────────────────────

export interface DocumentDTO {
  id: number; maLHP: string; tenFile: string; duongDan: string;
  loaiFile: string; kichThuoc: number; uploadedBy: string;
  uploaderName: string; uploadedAt: string; moTa?: string; visible: boolean;
}

export const documentAPI = {
  getAll:       (p: { maLHP?: string; uploadedBy?: string } = {}) =>
    http.get<DocumentDTO[]>(`/documents${qs(p)}`),
  getBySection: (maLHP: string) => http.get<DocumentDTO[]>(`/documents/section/${maLHP}`),
  create:       (data: Omit<DocumentDTO, "id" | "uploadedAt" | "visible">) =>
    http.post<DocumentDTO>("/documents", data),
  update:       (id: number, data: Partial<DocumentDTO>) => http.put<DocumentDTO>(`/documents/${id}`, data),
  delete:       (id: number) => http.delete<void>(`/documents/${id}`),
  toggle:       (id: number) => http.put<DocumentDTO>(`/documents/${id}/toggle`, {}),
};

// ─── 17. ASSIGNMENTS ─────────────────────────────────────────────────────────

export interface AssignmentDTO {
  id: number; maLHP: string; tieuDe: string; moTa: string;
  deadline: string; createdAt: string; maGV: string;
  diemToiDa: number; fileUrl?: string; trangThai: "open" | "closed";
}

export interface SubmissionDTO {
  id: number; assignmentId: number; maSV: string; studentName: string;
  fileUrl: string; nhanXetCuaSV?: string; nopLuc: string; muon: boolean;
  diem?: number; nhanXetCuaGV?: string; chamLuc?: string;
  trangThai: "submitted" | "graded";
}

export const assignmentAPI = {
  getBySection:           (maLHP: string) => http.get<AssignmentDTO[]>(`/assignments/section/${maLHP}`),
  getMyTeacherAssignments:() => http.get<AssignmentDTO[]>("/assignments/teacher"),
  create:                 (data: Partial<AssignmentDTO>) => http.post<AssignmentDTO>("/assignments", data),
  update:                 (id: number, data: Partial<AssignmentDTO>) =>
    http.put<AssignmentDTO>(`/assignments/${id}`, data),
  delete:                 (id: number) => http.delete<void>(`/assignments/${id}`),
  getSubmissions:         (assignmentId: number) =>
    http.get<SubmissionDTO[]>(`/assignments/${assignmentId}/submissions`),
  submit:                 (assignmentId: number, data: { fileUrl: string; nhanXetCuaSV?: string }) =>
    http.post<SubmissionDTO>(`/assignments/${assignmentId}/submit`, data),
  getMySubmissions:       () => http.get<SubmissionDTO[]>("/assignments/my-submissions"),
  grade:                  (submissionId: number, data: { diem: number; nhanXetCuaGV: string }) =>
    http.put<SubmissionDTO>(`/assignments/submissions/${submissionId}/grade`, data),
};

// ─── 18. MAJORS ──────────────────────────────────────────────────────────────

export interface MajorDTO {
  id: number; maNganh: string; tenNganh: string;
  facultyId?: number; facultyName?: string;
  soTinChiTotNghiep: number; moTa?: string; active: boolean;
}

export const majorAPI = {
  getAll:      () => http.get<MajorDTO[]>("/majors"),
  getByFaculty:(facultyId: number) => http.get<MajorDTO[]>(`/majors/faculty/${facultyId}`),
  create:      (data: Partial<MajorDTO>) => http.post<MajorDTO>("/majors", data),
  update:      (id: number, data: Partial<MajorDTO>) => http.put<MajorDTO>(`/majors/${id}`, data),
  delete:      (id: number) => http.delete<void>(`/majors/${id}`),
};

// ─── 19. ACADEMIC YEARS ──────────────────────────────────────────────────────

export interface AcademicYearDTO {
  id: number; code: string; name: string; startDate: string; endDate: string;
  active: boolean; status: "upcoming" | "active" | "closed";
}

export const academicYearAPI = {
  getAll:   () => http.get<AcademicYearDTO[]>("/academic-years"),
  getActive:() => http.get<AcademicYearDTO>("/academic-years/active"),
  create:   (data: Partial<AcademicYearDTO>) => http.post<AcademicYearDTO>("/academic-years", data),
  update:   (id: number, data: Partial<AcademicYearDTO>) =>
    http.put<AcademicYearDTO>(`/academic-years/${id}`, data),
  activate: (id: number) => http.put<AcademicYearDTO>(`/academic-years/${id}/activate`, {}),
  delete:   (id: number) => http.delete<void>(`/academic-years/${id}`),
};

// ─── 20. ACCOUNTS ────────────────────────────────────────────────────────────

export interface AccountDTO {
  id: number; username: string; role: string;
  refId?: string; firstLogin?: boolean; enabled?: boolean;
}

export const accountAPI = {
  getAll:       (p: { search?: string; role?: string } = {}) =>
    http.get<AccountDTO[]>(`/accounts${qs(p)}`),
  getById:      (id: number) => http.get<AccountDTO>(`/accounts/${id}`),
  create:       (data: { username: string; password?: string; role: string; refId?: string }) =>
    http.post<AccountDTO>("/accounts", data),
  update:       (id: number, data: Partial<AccountDTO & { password?: string }>) =>
    http.put<AccountDTO>(`/accounts/${id}`, data),
  delete:       (id: number) => http.delete<void>(`/accounts/${id}`),
  lock:         (id: number) => http.post<void>(`/accounts/${id}/lock`),
  unlock:       (id: number) => http.post<void>(`/accounts/${id}/unlock`),
  resetPassword:(id: number, newPassword?: string) =>
    http.post<void>(`/accounts/${id}/reset-password`, newPassword ? { newPassword } : undefined),
};

// ─── 21. ROOMS ───────────────────────────────────────────────────────────────

export interface RoomDTO {
  id?: number; maPhong: string; tenPhong: string;
  loaiPhong?: string; sucChua?: number; toa?: string; tang?: string; trangThai?: boolean;
}

export const roomAPI = {
  getAll:  (p: { loaiPhong?: string; trangThai?: boolean } = {}) =>
    http.get<RoomDTO[]>(`/rooms${qs(p)}`),
  getById: (id: number) => http.get<RoomDTO>(`/rooms/${id}`),
  create:  (data: RoomDTO) => http.post<RoomDTO>("/rooms", data),
  update:  (id: number, data: Partial<RoomDTO>) => http.put<RoomDTO>(`/rooms/${id}`, data),
  delete:  (id: number) => http.delete<void>(`/rooms/${id}`),
};

// ─── 22. SYSTEM CONFIG ───────────────────────────────────────────────────────

export const systemConfigAPI = {
  get:    () => http.get<Record<string, any>>("/system/config"),
  update: (data: Record<string, any>) => http.put<Record<string, any>>("/system/config", data),
};

// ─── 23. AUDIT LOGS ──────────────────────────────────────────────────────────

export interface AuditLogDTO {
  id: number; username: string; role: string; thoiGian: string;
  hanhDong: string; chucNang: string; chiTiet?: string;
  ipAddress?: string; userAgent?: string; ketQua: "success" | "failed";
}

export const auditLogAPI = {
  getAll:       (params: { page?: number; size?: number; username?: string; action?: string } = {}) =>
    http.get<PageResult<AuditLogDTO>>(`/audit-logs${qs(params)}`),
  getStats:     () => http.get<Record<string, number>>("/audit-logs/stats"),
  deleteBefore: (days: number) => http.delete<void>(`/audit-logs/before/${days}`),
};

// ─── Auth helpers ─────────────────────────────────────────────────────────────

export function saveAuth(token: string, user: Omit<AppUser, "token">) {
  sessionExpirationSignaled = false;
  localStorage.setItem("auth_token", token);
  localStorage.setItem("auth_user", JSON.stringify(user));
}

export function loadAuth(): AppUser | null {
  const token = localStorage.getItem("auth_token");
  const raw = localStorage.getItem("auth_user");
  if (!token || !raw) return null;
  try { return { ...JSON.parse(raw), token }; } catch { return null; }
}

export function clearAuth() {
  localStorage.removeItem("auth_token");
  localStorage.removeItem("auth_user");
}

export function mapRole(backendRole: string): AppRole {
  const r = backendRole.toUpperCase();
  if (r === "TRAINING") return "training";
  if (r === "HEAD") return "head";
  if (r === "TEACHER") return "teacher";
  if (r === "STUDENT") return "student";
  return "admin";
}

export default {
  authAPI, dashboardAPI, studentAPI, teacherAPI, facultyAPI, courseAPI,
  classSectionAPI, gradeAPI, attendanceAPI, scheduleAPI, semesterAPI,
  registrationAPI, notificationAPI, profileAPI, tuitionAPI, tuitionConfigAPI,
  subsidyPolicyAPI, subsidyApplicationAPI, documentAPI,
  assignmentAPI, majorAPI, academicYearAPI, accountAPI, roomAPI,
  systemConfigAPI, auditLogAPI,
};
