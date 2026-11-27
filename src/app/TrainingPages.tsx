import { useState, useEffect, useRef, useMemo } from "react";
import {
  dashboardAPI, semesterAPI, classSectionAPI, studentAPI,
  courseAPI, curriculumAPI, tuitionConfigAPI, facultyAPI, majorAPI, profileAPI,
  teacherAPI, scheduleAPI, gradeAPI, registrationAPI, roomAPI, tuitionAPI, subsidyPolicyAPI,
  type SemesterDTO, type ClassSectionDTO, type StudentDTO, type GeneralStats,
  type CourseDTO, type CurriculumDTO, type TuitionConfigDTO, type FacultyDTO, type MajorDTO,
  type TeacherDTO, type ScheduleSessionDTO, type GradeDTO, type ExamScheduleDTO,
  type RoomDTO, type TuitionDTO, type SubsidyPolicyDTO
} from "./services/api";
import { BookOpen, Users, AlertCircle, Award, Calendar, BarChart3, TrendingUp,
  Clock, CheckCircle, ChevronRight, HelpCircle, GraduationCap, Building, Sparkles, Search,
  Plus, X, Pencil, Trash2, Upload, FileSpreadsheet, Lock, LockOpen, Save, Send,
  AlertTriangle, Eye, RefreshCw } from "lucide-react";
import { toast } from "sonner";
import {
  ResponsiveContainer, AreaChart, Area, XAxis, YAxis, Tooltip, CartesianGrid,
  BarChart, Bar, Cell, PieChart, Pie, Legend
} from "recharts";

// ─── Spinner ──────────────────────────────────────────────────────────────────

function Spinner() {
  return (
    <div className="flex items-center justify-center py-20">
      <div className="animate-spin w-8 h-8 border-2 border-primary border-t-transparent rounded-full" />
    </div>
  );
}

// ─── Training Dashboard ────────────────────────────────────────────────────────

export function TrainingDashboard() {
  const [stats, setStats] = useState<GeneralStats | null>(null);
  const [currentSem, setCurrentSem] = useState<SemesterDTO | null>(null);
  const [sections, setSections] = useState<ClassSectionDTO[]>([]);
  const [semesters, setSemesters] = useState<SemesterDTO[]>([]);
  const [warnedStudents, setWarnedStudents] = useState<StudentDTO[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    try {
      const [s, sem, allSems, warned] = await Promise.all([
        dashboardAPI.getStats(),
        semesterAPI.getCurrent(),
        semesterAPI.getAll(),
        studentAPI.getAll({ status: "warned", page: 0, size: 10 }),
      ]);
      setStats(s);
      setCurrentSem(sem);
      setSemesters(allSems);
      setWarnedStudents(warned.content ?? []);
      if (sem?.code) {
        const secs = await classSectionAPI.getAll({ maHK: sem.code });
        setSections(secs);
      }
    } catch (e) { console.error(e); } finally { setLoading(false); }
  };

  if (loading) return <Spinner />;

  const sem = currentSem;
  const lockedSections = sections.filter(s => s.gradesLocked).length;

  // Thống kê tỉ lệ điền đầy của các lớp học phần
  const classFillData = sections.map(sec => ({
    name: sec.maLHP,
    HocVien: sec.siSoHienTai ?? 0,
    ConTrong: Math.max(0, (sec.siSoToiDa ?? 40) - (sec.siSoHienTai ?? 0)),
  })).slice(0, 10);

  // Trạng thái các lớp
  const sectionStatusData = [
    { name: "Đã khóa điểm", value: lockedSections, color: "#EF4444" },
    { name: "Đang mở điểm", value: Math.max(0, sections.length - lockedSections), color: "#10B981" },
  ];

  return (
    <div className="space-y-6">
      {/* Welcome Banner */}
      <div className="bg-gradient-to-r from-blue-600 via-indigo-600 to-violet-700 rounded-2xl p-6 text-white shadow-lg relative overflow-hidden">
        <div className="absolute right-0 bottom-0 opacity-10 transform translate-x-12 translate-y-12">
          <Building className="w-64 h-64" />
        </div>
        <div className="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-2 bg-white/20 px-3 py-1 rounded-full w-fit mb-3">
              <Sparkles className="w-4 h-4 text-amber-200 animate-pulse" />
              <span style={{ fontSize: "11px", fontWeight: 600 }} className="text-white">Khu vực Điều phối Đào tạo</span>
            </div>
            <h2 style={{ fontSize: "24px", fontWeight: 800 }} className="tracking-tight">Nghiệp vụ phòng Quản lý Đào tạo</h2>
            <p style={{ fontSize: "12px" }} className="text-blue-100 mt-0.5">
              Học kỳ hoạt động: <strong className="text-white">{sem?.name ?? "Học kỳ I - 2026"}</strong> · Điều phối tuyển sinh và tổ chức chương trình dạy
            </p>
          </div>
          <div className="bg-white/10 backdrop-blur-md rounded-xl p-3 border border-white/20 flex flex-col items-center justify-center text-center shrink-0 min-w-[150px]">
            <Clock className="w-5 h-5 text-blue-200 mb-1" />
            <span style={{ fontSize: "10px" }} className="text-blue-100 uppercase tracking-wider">Trạng thái học kỳ</span>
            <span style={{ fontSize: "14px", fontWeight: 700 }} className="text-white mt-0.5">
              {sem?.status === "ongoing" ? "Đang diễn ra" : "Chuẩn bị"}
            </span>
          </div>
        </div>

        <div className="mt-6 grid grid-cols-2 md:grid-cols-4 gap-4">
          {[
            { label: "Tổng Lớp Học Phần", val: sections.length, sub: `${lockedSections} đã khóa điểm`, icon: <BookOpen className="w-4 h-4 text-blue-200" /> },
            { label: "Sinh Viên Đang Học", val: stats?.totalStudents ?? 0, sub: "Trên hệ thống", icon: <Users className="w-4 h-4 text-blue-200" /> },
            { label: "Cảnh Báo Học Tập", val: warnedStudents.length, sub: "Trạng thái học vụ kém", icon: <AlertCircle className="w-4 h-4 text-blue-200" /> },
            { label: "Môn Học Quản Lý", val: stats?.totalCourses ?? 0, sub: "Chương trình đào tạo", icon: <Award className="w-4 h-4 text-blue-200" /> },
          ].map(s => (
            <div key={s.label} className="bg-white/10 hover:bg-white/15 transition-all border border-white/10 rounded-xl p-3.5">
              <div className="flex items-center justify-between gap-2 mb-1">
                <p style={{ fontSize: "10.5px" }} className="text-blue-100">{s.label}</p>
                {s.icon}
              </div>
              <p style={{ fontSize: "22px", fontWeight: 800 }} className="text-white">{s.val}</p>
              <p style={{ fontSize: "9.5px" }} className="text-blue-200 mt-1 truncate">{s.sub}</p>
            </div>
          ))}
        </div>
      </div>

      {/* Interactive Charts Row */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Student enrollment per class chart */}
        <div className="bg-card rounded-xl border border-border p-5 lg:col-span-2">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h3 style={{ fontSize: "14px", fontWeight: 700 }} className="text-foreground">Tình Trạng Sĩ Số Lớp Học Phần</h3>
              <p style={{ fontSize: "11px" }} className="text-muted-foreground">Số lượng học viên đã đăng ký và số chỗ trống khả dụng</p>
            </div>
            <BarChart3 className="w-5 h-5 text-indigo-500" />
          </div>
          <div className="h-[240px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={classFillData} margin={{ top: 10, right: 10, left: -25, bottom: 0 }} stackOffset="expand">
                <CartesianGrid strokeDasharray="3 3" className="stroke-border/50" />
                <XAxis dataKey="name" tickLine={false} axisLine={false} className="text-[11px] fill-muted-foreground" />
                <YAxis tickLine={false} axisLine={false} className="text-[11px] fill-muted-foreground" />
                <Tooltip contentStyle={{ background: "hsl(var(--card))", borderColor: "hsl(var(--border))", borderRadius: "8px" }} />
                <Bar dataKey="HocVien" fill="#4F46E5" stackId="a" name="Đã đăng ký" />
                <Bar dataKey="ConTrong" fill="#E2E8F0" stackId="a" name="Cơ hội đăng ký" />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Section Grade Status Pie chart */}
        <div className="bg-card rounded-xl border border-border p-5">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h3 style={{ fontSize: "14px", fontWeight: 700 }} className="text-foreground">Trạng Thái Nhập Điểm Lớp Học Phần</h3>
              <p style={{ fontSize: "11px" }} className="text-muted-foreground">Tổng quan tỷ lệ lớp đã khóa điểm và lớp đang mở</p>
            </div>
            <Award className="w-5 h-5 text-indigo-500" />
          </div>
          <div className="h-[180px] w-full flex items-center justify-center">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={sectionStatusData.filter(v => v.value > 0)}
                  cx="50%"
                  cy="50%"
                  innerRadius={50}
                  outerRadius={70}
                  paddingAngle={5}
                  dataKey="value"
                >
                  {sectionStatusData.filter(v => v.value > 0).map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={entry.color} />
                  ))}
                </Pie>
                <Tooltip contentStyle={{ background: "hsl(var(--card))", borderColor: "hsl(var(--border))", borderRadius: "8px" }} />
              </PieChart>
            </ResponsiveContainer>
          </div>
          <div className="space-y-2 mt-4">
            <div className="flex items-center justify-between text-xs">
              <span className="flex items-center gap-1.5 text-muted-foreground">
                <span className="w-2.5 h-2.5 rounded-full bg-red-500" />
                Đã hoàn tất nhập điểm (Khóa)
              </span>
              <span className="font-bold text-foreground">{lockedSections} lớp</span>
            </div>
            <div className="flex items-center justify-between text-xs">
              <span className="flex items-center gap-1.5 text-muted-foreground">
                <span className="w-2.5 h-2.5 rounded-full bg-emerald-500" />
                Đang cập nhật (Mở)
              </span>
              <span className="font-bold text-foreground">{Math.max(0, sections.length - lockedSections)} lớp</span>
            </div>
          </div>
        </div>
      </div>

      {/* Bottom Grid: Class Sections List & Student Warning List */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Class Sections table */}
        <div className="bg-card rounded-xl border border-border p-5">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h3 style={{ fontSize: "14px", fontWeight: 700 }} className="text-foreground">Danh Sách Lớp Học Phần Học Kỳ</h3>
              <p style={{ fontSize: "11px" }} className="text-muted-foreground">Tình trạng vận hành các lớp học phần học kỳ hiện tại</p>
            </div>
            <span className="text-xs font-semibold text-indigo-500 bg-indigo-500/10 px-2.5 py-1 rounded-full">{sections.length} Lớp</span>
          </div>
          <div className="space-y-3 max-h-[320px] overflow-y-auto pr-1">
            {sections.map(sec => {
              const pct = sec.siSoToiDa ? Math.round(((sec.siSoHienTai ?? 0) / sec.siSoToiDa) * 100) : 0;
              return (
                <div key={sec.maLHP} className="p-3.5 bg-muted/20 border border-border/50 rounded-xl flex items-center justify-between gap-4 hover:bg-muted/30 transition-all">
                  <div className="min-w-0">
                    <div className="flex items-center gap-2 mb-1">
                      <span style={{ fontSize: "12.5px", fontWeight: 700 }} className="text-foreground">{sec.maLHP}</span>
                      <span className="px-1.5 py-0.5 bg-muted text-muted-foreground rounded text-[10px] font-mono">{sec.maMH}</span>
                    </div>
                    <div className="flex items-center gap-3 text-[11px] text-muted-foreground">
                      <span>Giảng viên: <strong className="text-foreground font-semibold">{sec.maGV}</strong></span>
                      <span>Sĩ số: <strong className="text-foreground font-semibold">{sec.siSoHienTai ?? 0}/{sec.siSoToiDa ?? 40}</strong></span>
                    </div>
                  </div>
                  <span className={`px-2 py-0.5 rounded text-[10px] font-bold ${sec.gradesLocked ? "bg-red-500/10 text-red-600 dark:text-red-400" : "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400"}`}>
                    {sec.gradesLocked ? "Đóng điểm" : "Mở điểm"}
                  </span>
                </div>
              );
            })}
            {sections.length === 0 && (
              <p style={{ fontSize: "12px" }} className="text-muted-foreground text-center py-8">Không tìm thấy lớp học phần nào phù hợp</p>
            )}
          </div>
        </div>

        {/* Warnings list */}
        <div className="bg-card rounded-xl border border-border p-5">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h3 style={{ fontSize: "14px", fontWeight: 700 }} className="text-foreground">Cảnh Báo Học Vụ Khẩn</h3>
              <p style={{ fontSize: "11px" }} className="text-muted-foreground">Sinh viên cần hỗ trợ học vụ hoặc có vấn đề về số dư ví học phí</p>
            </div>
            <AlertCircle className="w-5 h-5 text-red-500 animate-bounce" />
          </div>
          <div className="space-y-3 max-h-[320px] overflow-y-auto pr-1">
            {warnedStudents.map(std => (
              <div key={std.maSV} className="p-3.5 bg-red-500/5 hover:bg-red-500/10 border border-red-500/10 rounded-xl flex items-center justify-between gap-4 transition-all">
                <div className="min-w-0">
                  <p style={{ fontSize: "12.5px", fontWeight: 700 }} className="text-red-600 dark:text-red-400">{std.hoTen}</p>
                  <p style={{ fontSize: "10.5px" }} className="text-muted-foreground mt-0.5">Mã SV: {std.maSV} · Lớp chuyên ngành: {std.maLop ?? "—"}</p>
                  <p style={{ fontSize: "10px" }} className="text-red-500/80 mt-1 font-semibold">Lý do: Tích lũy kém & Cảnh cáo học tập học kỳ</p>
                </div>
                <span className="px-2.5 py-1 rounded bg-red-100 text-red-700 dark:bg-red-950/40 dark:text-red-400 text-xs font-bold shrink-0">
                  Cần xử lý
                </span>
              </div>
            ))}
            {warnedStudents.length === 0 && (
              <div className="text-center py-10">
                <CheckCircle className="w-10 h-10 text-emerald-500 mx-auto mb-2" />
                <p style={{ fontSize: "12px" }} className="text-muted-foreground">Hệ thống không ghi nhận cảnh vụ nào!</p>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

export function SemesterManagement() {
  const [semesters, setSemesters] = useState<SemesterDTO[]>([]);
  const [loading, setLoading] = useState(true);
  const [showAdd, setShowAdd] = useState(false);
  const [form, setForm] = useState({ name: "", code: "", academicYear: "", khoaHoc: "", startDate: "", endDate: "", registrationStart: "", registrationEnd: "" });
  const [editId, setEditId] = useState<number | null>(null);

  const statusLabel: Record<string, string> = { upcoming: "Sắp tới", registration: "Đang đăng ký", ongoing: "Đang diễn ra", exam: "Thi", grading: "Nhập điểm", closed: "Đã kết thúc" };
  const statusColor: Record<string, string> = { upcoming: "bg-blue-100 text-blue-700", registration: "bg-violet-100 text-violet-700", ongoing: "bg-emerald-100 text-emerald-700", exam: "bg-amber-100 text-amber-700", grading: "bg-orange-100 text-orange-700", closed: "bg-muted text-muted-foreground" };

  useEffect(() => {
    loadSemesters();
    const timer = window.setInterval(loadSemesters, 15000);
    return () => window.clearInterval(timer);
  }, []);

  const today = new Intl.DateTimeFormat("sv-SE", { timeZone: "Asia/Ho_Chi_Minh", year: "numeric", month: "2-digit", day: "2-digit" }).format(new Date());
  const expired = (s: SemesterDTO) => Boolean(s.registrationEnd && /^\d{4}-\d{2}-\d{2}$/.test(s.registrationEnd) && today > s.registrationEnd);

  const loadSemesters = async () => {
    try {
      const data = await semesterAPI.getAll();
      setSemesters(data);
    } catch (e) { console.error(e); } finally { setLoading(false); }
  };

  const handleSave = async () => {
    try {
      const data: SemesterDTO = {
        code: form.code, name: form.name, academicYear: form.academicYear, khoaHoc: form.khoaHoc ? Number(form.khoaHoc) : undefined,
        startDate: form.startDate, endDate: form.endDate,
        registrationStart: form.registrationStart, registrationEnd: form.registrationEnd,
      };
      if (editId !== null) {
        await semesterAPI.update(editId, data);
        toast.success("Cập nhật học kỳ thành công!");
      } else {
        await semesterAPI.create(data);
        toast.success("Thêm học kỳ thành công!");
      }
      setShowAdd(false);
      setEditId(null);
      setForm({ name: "", code: "", academicYear: "", khoaHoc: "", startDate: "", endDate: "", registrationStart: "", registrationEnd: "" });
      loadSemesters();
    } catch (e) { console.error(e); toast.error("Có lỗi xảy ra"); }
  };

  const openEdit = (s: SemesterDTO) => {
    setForm({ name: s.name, code: s.code, academicYear: s.academicYear ?? "", khoaHoc: String(s.khoaHoc ?? ""), startDate: s.startDate ?? "", endDate: s.endDate ?? "", registrationStart: s.registrationStart ?? "", registrationEnd: s.registrationEnd ?? "" });
    setEditId(s.id ?? null);
    setShowAdd(true);
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h2 style={{ fontSize: "16px", fontWeight: 700 }} className="text-foreground">Quản lý học kỳ</h2>
        <button onClick={() => { setShowAdd(v => !v); setEditId(null); setForm({ name: "", code: "", academicYear: "", khoaHoc: "", startDate: "", endDate: "", registrationStart: "", registrationEnd: "" }); }}
          className="flex items-center gap-1.5 px-3 py-1.5 bg-primary text-primary-foreground rounded-lg hover:opacity-90 transition" style={{ fontSize: "12px", fontWeight: 600 }}>
          <Plus className="w-3.5 h-3.5" /> Thêm học kỳ
        </button>
      </div>

      {showAdd && (
        <div className="bg-card border border-border rounded-xl p-4">
          <h3 style={{ fontSize: "13px", fontWeight: 600 }} className="text-foreground mb-3">{editId ? "Sửa học kỳ" : "Thêm học kỳ mới"}</h3>
          <div className="grid grid-cols-3 gap-3">
            {[
              { label: "Mã học kỳ", key: "code", type: "text" },
              { label: "Tên học kỳ", key: "name", type: "text" },
              { label: "Năm học", key: "academicYear", type: "text" },
              { label: "Bắt đầu", key: "startDate", type: "date" },
              { label: "Kết thúc", key: "endDate", type: "date" },
              { label: "Đăng ký từ", key: "registrationStart", type: "date" },
              { label: "Đăng ký đến", key: "registrationEnd", type: "date" },
              { label: "Khóa", key: "khoaHoc", type: "number" },
            ].map(f => (
              <div key={f.key}>
                <label style={{ fontSize: "11px", fontWeight: 500 }} className="text-muted-foreground block mb-1">{f.label}</label>
                <input type={f.type} value={(form as any)[f.key]} onChange={e => setForm(v => ({ ...v, [f.key]: e.target.value }))}
                  className="w-full px-2.5 py-1.5 bg-background border border-border rounded-lg text-foreground focus:outline-none focus:ring-1 focus:ring-ring" style={{ fontSize: "12px" }} />
              </div>
            ))}
          </div>
          <div className="flex gap-2 mt-3">
            <button onClick={handleSave}
              className="px-3 py-1.5 bg-primary text-primary-foreground rounded-lg hover:opacity-90" style={{ fontSize: "12px", fontWeight: 600 }}>Lưu</button>
            <button onClick={() => setShowAdd(false)} className="px-3 py-1.5 bg-muted text-muted-foreground rounded-lg hover:opacity-80" style={{ fontSize: "12px" }}>Hủy</button>
          </div>
        </div>
      )}

      {loading ? <Spinner /> : (
        <div className="bg-card rounded-xl border border-border overflow-hidden">
          <table className="w-full">
            <thead>
              <tr className="border-b border-border bg-muted/30">
                {["Mã HK", "Tên học kỳ", "Năm học", "Khóa", "Bắt đầu ĐK", "Kết thúc ĐK", "Bắt đầu HK", "Kết thúc HK", "Trạng thái", "Đăng ký học phần", "Hành động"].map(h => (
                  <th key={h} className="px-3 py-2.5 text-left text-muted-foreground font-medium" style={{ fontSize: "11px" }}>{h}</th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {[...semesters].reverse().map(s => (
                <tr key={s.id} className="hover:bg-muted/20 transition-colors">
                  <td className="px-3 py-2.5" style={{ fontSize: "12px", fontWeight: 600 }}>{s.code}</td>
                  <td className="px-3 py-2.5 text-foreground" style={{ fontSize: "12px" }}>{s.name}</td>
                  <td className="px-3 py-2.5 text-muted-foreground" style={{ fontSize: "12px" }}>{s.academicYear}</td>
                  <td className="px-3 py-2.5 text-muted-foreground" style={{ fontSize: "12px", fontWeight: 500 }}>{s.khoaHoc != null ? `K${s.khoaHoc}` : "—"}</td>
                  <td className="px-3 py-2.5 text-muted-foreground" style={{ fontSize: "12px" }}>{s.registrationStart}</td>
                  <td className="px-3 py-2.5 text-muted-foreground" style={{ fontSize: "12px" }}>{s.registrationEnd}</td>
                  <td className="px-3 py-2.5 text-muted-foreground" style={{ fontSize: "12px" }}>{s.startDate}</td>
                  <td className="px-3 py-2.5 text-muted-foreground" style={{ fontSize: "12px" }}>{s.endDate}</td>
                  <td className="px-3 py-2.5">
                    <span className={`px-2 py-0.5 rounded-full font-medium ${statusColor[s.status ?? ""] ?? "bg-muted text-muted-foreground"}`} style={{ fontSize: "11px" }}>{statusLabel[s.status ?? ""] ?? s.status}</span>
                  </td>
                  <td className="px-3 py-2.5 text-xs">
                    {expired(s) ? <span className="text-red-600 font-medium">Đã khóa (hết hạn)</span> : s.registrationLocked ? <span className="text-amber-600 font-medium">Đã khóa</span> : !s.registrationStart || !s.registrationEnd ? <span className="text-muted-foreground">Chưa cấu hình</span> : today < s.registrationStart ? <span className="text-muted-foreground">Chưa mở</span> : <span className="text-emerald-600 font-medium">Đang mở</span>}
                  </td>
                  <td className="px-3 py-2.5">
                    <div className="flex items-center gap-2">
                      <button onClick={() => openEdit(s)} className="text-primary hover:underline" style={{ fontSize: "11px" }}>Sửa</button>
                      <button
                        disabled={expired(s)}
                        title={expired(s) ? "Hãy gia hạn đăng ký trước khi mở lại" : undefined}
                        onClick={async () => {
                          try {
                            await semesterAPI.update(s.id!, { registrationLocked: !s.registrationLocked });
                            toast.success(s.registrationLocked ? "Đã mở đăng ký học phần" : "Đã khóa đăng ký học phần");
                            loadSemesters();
                          } catch (e: any) {
                            toast.error(e.message ?? "Không thể cập nhật trạng thái đăng ký");
                          }
                        }}
                        className={`text-xs font-medium px-2 py-0.5 rounded border disabled:opacity-50 disabled:cursor-not-allowed ${s.registrationLocked ? "border-emerald-300 text-emerald-700 hover:bg-emerald-50" : "border-amber-300 text-amber-700 hover:bg-amber-50"}`}
                        style={{ fontSize: "10px" }}>
                        {expired(s) ? "Hết hạn" : s.registrationLocked ? "Mở ĐK" : "Khóa ĐK"}
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}

// ─── Course Management ─────────────────────────────────────────────────────────

type CourseForm = {
  maMH: string; tenMH: string; soTinChi: string;
  facultyId: string; maNganh: string;
  hocPhanTienQuyet: string; soTiet: string; hocPhi: string;
  loaiMon: string;
};

const defaultCourseForm: CourseForm = {
  maMH: "", tenMH: "", soTinChi: "3",
  facultyId: "", maNganh: "",
  hocPhanTienQuyet: "", soTiet: "45", hocPhi: "1800000",
  loaiMon: "CHUYEN_NGANH",
};

const fldCls2 = "w-full px-3 py-1.5 bg-background border border-border rounded-lg text-foreground focus:outline-none focus:ring-1 focus:ring-ring text-[12px]";

function CourseModal({ title, form, onFormChange, onSave, onClose, faculties, majors, courses }: {
  title: string; form: CourseForm; onFormChange: (f: CourseForm) => void;
  onSave: () => void; onClose: () => void;
  faculties: FacultyDTO[]; majors: MajorDTO[]; courses: CourseDTO[];
}) {
  const filteredMajors = form.facultyId
    ? majors.filter(m => m.faculty?.id === Number(form.facultyId) || m.facultyId === Number(form.facultyId))
    : majors;
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center">
      <div className="absolute inset-0 bg-black/50 backdrop-blur-sm" onClick={onClose} />
      <div className="relative bg-card border border-border rounded-2xl shadow-2xl w-full max-w-lg mx-4 overflow-y-auto max-h-[90vh]">
        <div className="flex items-center justify-between px-5 py-4 border-b border-border sticky top-0 bg-card">
          <h3 style={{ fontSize: "14px", fontWeight: 700 }} className="text-foreground">{title}</h3>
          <button onClick={onClose} className="w-7 h-7 flex items-center justify-center rounded-lg hover:bg-muted text-muted-foreground"><X className="w-4 h-4" /></button>
        </div>
        <div className="p-5 space-y-3">
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="text-muted-foreground block mb-1 text-[11px] font-medium">Mã môn học</label>
              <input value={form.maMH} onChange={e => onFormChange({ ...form, maMH: e.target.value })} className={fldCls2} placeholder="CS999" />
            </div>
            <div>
              <label className="text-muted-foreground block mb-1 text-[11px] font-medium">Số tín chỉ</label>
              <input type="number" min="1" max="10" value={form.soTinChi} onChange={e => onFormChange({ ...form, soTinChi: e.target.value })} className={fldCls2} />
            </div>
          </div>
          <div>
            <label className="text-muted-foreground block mb-1 text-[11px] font-medium">Tên môn học</label>
            <input value={form.tenMH} onChange={e => onFormChange({ ...form, tenMH: e.target.value })} className={fldCls2} placeholder="Nhập tên môn học..." />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="text-muted-foreground block mb-1 text-[11px] font-medium">Khoa</label>
              <select value={form.facultyId} onChange={e => onFormChange({ ...form, facultyId: e.target.value, maNganh: "" })} className={fldCls2}>
                <option value="">— Tất cả khoa —</option>
                {faculties.map(f => <option key={f.id} value={String(f.id)}>{f.name}</option>)}
              </select>
            </div>
            <div>
              <label className="text-muted-foreground block mb-1 text-[11px] font-medium">Ngành</label>
              <select value={form.maNganh} onChange={e => onFormChange({ ...form, maNganh: e.target.value })} className={fldCls2} disabled={!form.facultyId}>
                <option value="">— Tất cả ngành —</option>
                {filteredMajors.map(m => <option key={m.id} value={m.maNganh}>{m.maNganh} - {m.tenNganh}</option>)}
              </select>
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="text-muted-foreground block mb-1 text-[11px] font-medium">Loại môn</label>
              <select value={form.loaiMon} onChange={e => onFormChange({ ...form, loaiMon: e.target.value })} className={fldCls2}>
                <option value="DAI_CUONG">📘 Đại cương</option>
                <option value="CO_SO_NGANH">📙 Cơ sở ngành</option>
                <option value="CHUYEN_NGANH">📕 Chuyên ngành</option>
              </select>
            </div>
            <div>
              <label className="text-muted-foreground block mb-1 text-[11px] font-medium">Số tiết</label>
              <input type="number" min="1" value={form.soTiet} onChange={e => onFormChange({ ...form, soTiet: e.target.value })} className={fldCls2} />
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="text-muted-foreground block mb-1 text-[11px] font-medium">Học phí (VND)</label>
              <input type="number" min="0" value={form.hocPhi} onChange={e => onFormChange({ ...form, hocPhi: e.target.value })} className={fldCls2} placeholder="1800000" />
            </div>
            <div>
              <label className="text-muted-foreground block mb-1 text-[11px] font-medium">Học phần tiên quyết</label>
              {courses.length > 0 ? (
                <select value={form.hocPhanTienQuyet} onChange={e => onFormChange({ ...form, hocPhanTienQuyet: e.target.value })} className={fldCls2}>
                  <option value="">— Không có —</option>
                  {courses.map(c => <option key={c.maMH} value={c.maMH}>{c.maMH} - {c.tenMH}</option>)}
                </select>
              ) : (
                <input value={form.hocPhanTienQuyet} onChange={e => onFormChange({ ...form, hocPhanTienQuyet: e.target.value })} className={fldCls2} placeholder="CS101" />
              )}
            </div>
          </div>
          <div className="flex justify-end gap-2 pt-1">
            <button onClick={onClose} className="px-3 py-1.5 bg-muted text-muted-foreground rounded-lg hover:opacity-80 text-[12px]">Hủy</button>
            <button onClick={onSave} className="px-4 py-1.5 bg-primary text-primary-foreground rounded-lg hover:opacity-90 text-[12px] font-semibold">{title.startsWith("Thêm") ? "Thêm môn học" : "Lưu thay đổi"}</button>
          </div>
        </div>
      </div>
    </div>
  );
}

export function CourseAndCurriculumManagement({ role }: { role?: string }) {
  const isHead = role === "head";
  const isStudent = role === "student";
  const isTeacher = role === "teacher";
  const isReadOnly = isStudent || isTeacher;
  const [tab, setTab] = useState<"courses" | "curriculum">(isReadOnly ? "curriculum" : "courses");
  const [courses, setCourses] = useState<CourseDTO[]>([]);
  const [tuitionConfigs, setTuitionConfigs] = useState<TuitionConfigDTO[]>([]);
  const [faculties, setFaculties] = useState<FacultyDTO[]>([]);
  const [majors, setMajors] = useState<MajorDTO[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [modal, setModal] = useState<"add" | "edit" | null>(null);
  const [editId, setEditId] = useState<string | null>(null);
  const [form, setForm] = useState<CourseForm>(defaultCourseForm);
  const [page, setPage] = useState(0);
  const [totalPages, setTotalPages] = useState(0);

  // ── Curriculum state ──
  const [curriculum, setCurriculum] = useState<CurriculumDTO[]>([]);
  const [allCoursesForCurriculum, setAllCoursesForCurriculum] = useState<CourseDTO[]>([]);
  const [selectedMajor, setSelectedMajor] = useState("");
  const [selectedFaculty, setSelectedFaculty] = useState<number>(0);
  const [curLoading, setCurLoading] = useState(false);
  const [curModal, setCurModal] = useState<"add" | "general" | null>(null);
  const [curForm, setCurForm] = useState({ loaiMon: "CHUYEN_NGANH", maMH: "", tenMH: "", hocKy: 1, soTinChi: "3", batBuoc: true });
  const [generalCourses, setGeneralCourses] = useState<CurriculumDTO[]>([]);
  const [editingGeneralId, setEditingGeneralId] = useState<number | null>(null);
  const [editGHocKy, setEditGHocKy] = useState(1);
  const [editGBatBuoc, setEditGBatBuoc] = useState(true);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [importing, setImporting] = useState(false);

  useEffect(() => { loadAll(); }, []);
  useEffect(() => { loadCourses(); }, [search, page]);

  const loadAll = async () => {
    try {
      const [fRes, mRes, cRes] = await Promise.all([
        facultyAPI.getAll(), majorAPI.getAll(),
        courseAPI.getAll({ size: 500 }).then(r => r.content ?? []),
      ]);
      setFaculties(Array.isArray(fRes) ? fRes : []);
      setMajors(Array.isArray(mRes) ? mRes : []);
      setAllCoursesForCurriculum(cRes ?? []);
      // Load tuition configs for current semester
      try {
        const sems = await semesterAPI.getAll();
        const cur = sems.find((s: any) => s.current) ?? sems[0];
        if (cur) tuitionConfigAPI.getBySemester(cur.code).then(setTuitionConfigs).catch(() => {});
      } catch {}
      if (isHead) {
        try { const profile = await profileAPI.get(); if (profile.facultyId) setSelectedFaculty(profile.facultyId); } catch { }
      }
    } catch (e) { console.error(e); }
  };

  const loadCourses = async () => {
    setLoading(true);
    try {
      const result = await courseAPI.getAll({ search, page, size: 20 });
      setCourses(result.content ?? []);
      setTotalPages(result.totalPages ?? 0);
    } catch (e) { console.error(e); } finally { setLoading(false); }
  };

  const openAdd = () => { setForm(defaultCourseForm); setModal("add"); };
  const openEdit = (c: CourseDTO) => {
    setForm({
      maMH: c.maMH, tenMH: c.tenMH, soTinChi: String(c.soTinChi ?? 3),
      facultyId: c.faculty?.id != null ? String(c.faculty.id) : (c.facultyId ? String(c.facultyId) : ""),
      maNganh: c.maNganh ?? "",
      hocPhanTienQuyet: c.hocPhanTienQuyet ?? "", soTiet: String(c.soTiet ?? 45),
      hocPhi: String(c.hocPhi ?? 1800000), loaiMon: c.loaiMon ?? "CHUYEN_NGANH"
    });
    setEditId(c.maMH); setModal("edit");
  };

  const handleSave = async () => {
    if (!form.maMH.trim() || !form.tenMH.trim()) { toast.error("Vui lòng nhập mã và tên môn học"); return; }
    const data: CourseDTO = {
      maMH: form.maMH.trim(), tenMH: form.tenMH.trim(),
      soTinChi: +form.soTinChi || 3, soTiet: +form.soTiet || 45,
      faculty: form.facultyId ? { id: Number(form.facultyId) } as any : undefined,
      maNganh: form.maNganh || undefined,
      hocPhanTienQuyet: form.hocPhanTienQuyet || undefined,
      hocPhi: +form.hocPhi || 0, loaiMon: form.loaiMon
    };
    try {
      if (modal === "add") {
        await courseAPI.create(data);
        if (form.facultyId) await autoSyncCurriculum(form.maMH.trim(), form.loaiMon, form.facultyId, form.maNganh);
        toast.success(`Đã thêm môn học ${form.maMH} — ${form.tenMH}`);
      }
      else if (editId) {
        await courseAPI.update(editId, data);
        if (form.facultyId) await autoSyncCurriculum(editId, form.loaiMon, form.facultyId, form.maNganh);
        toast.success(`Đã cập nhật môn học ${form.tenMH}`);
      }
      setModal(null); loadCourses(); loadAll();
    } catch (e) { console.error(e); toast.error("Có lỗi xảy ra"); }
  };

  const autoSyncCurriculum = async (maMH: string, loaiMon: string, facultyId: string, maNganh?: string) => {
    const targetMajors = maNganh
      ? [maNganh]
      : majors.filter(m => (m.faculty?.id ?? m.facultyId) === Number(facultyId)).map(m => m.maNganh);
    for (const mn of targetMajors) {
      try {
        await curriculumAPI.add({ maMH, maNganh: mn, loaiMon, hocKy: 1, batBuoc: true });
      } catch { /* ignore duplicates */ }
    }
  };

  const handleDelete = async (maMH: string) => {
    if (!confirm(`Xóa môn học ${maMH}?`)) return;
    try { await courseAPI.delete(maMH); toast.success("Đã xóa môn học"); loadCourses(); }
    catch (e: any) { toast.error(e.message ?? "Lỗi khi xóa"); }
  };

  // ── Curriculum functions ──
  const loadCurriculum = async (maNganh: string) => {
    if (!maNganh) { setCurriculum([]); return; }
    setCurLoading(true);
    try {
      const data = await curriculumAPI.getByMajor(maNganh);
      const seen = new Set<number>();
      setCurriculum((data ?? []).filter(c => { const k = c.id ?? 0; if (seen.has(k)) return false; seen.add(k); return true; }));
    } catch { toast.error("Không tải được chương trình"); }
    finally { setCurLoading(false); }
  };

  const loadAllCurriculum = async () => {
    if (!selectedMajor || selectedMajor === "*") {
      setCurLoading(true);
      try {
        const data = await curriculumAPI.getAll();
        const seen = new Set<number>();
        setCurriculum((data ?? []).filter(c => { const k = c.id ?? 0; if (seen.has(k)) return false; seen.add(k); return true; }));
      } catch { toast.error("Không tải được chương trình"); }
      finally { setCurLoading(false); }
    }
  };

  const loadGeneral = async () => { try { setGeneralCourses(await curriculumAPI.getGeneral()); } catch { } };

  const filteredMajors = isHead
    ? majors.filter(m => (m.faculty?.id ?? m.facultyId) === selectedFaculty)
    : (selectedFaculty ? majors.filter(m => m.faculty?.id === selectedFaculty) : majors);

  const handleAddCurriculum = async () => {
    if (!isHead && selectedFaculty === 0) { toast.error("Vui lòng chọn Khoa trước"); return; }
    if (selectedFaculty > 0 && !selectedMajor) { toast.error("Vui lòng chọn Ngành"); return; }
    if (!curForm.maMH.trim() || !curForm.tenMH.trim()) { toast.error("Vui lòng nhập mã môn và tên môn"); return; }
    try {
      let targetMajors: string[] = [];
      if (!isHead && selectedFaculty === -1) targetMajors = majors.map(m => m.maNganh);
      else if (!isHead && selectedMajor === "*") targetMajors = filteredMajors.map(m => m.maNganh);
      else targetMajors = [selectedMajor];
      await courseAPI.create({ maMH: curForm.maMH.trim(), tenMH: curForm.tenMH.trim(), soTinChi: +curForm.soTinChi || 3, loaiMon: curForm.loaiMon, faculty: selectedFaculty > 0 ? { id: selectedFaculty } as any : undefined, maNganh: targetMajors.length > 1 ? "*" : selectedMajor });
      for (const maNganh of targetMajors) await curriculumAPI.add({ maMH: curForm.maMH.trim(), maNganh, loaiMon: curForm.loaiMon, hocKy: curForm.hocKy, batBuoc: curForm.batBuoc });
      toast.success("Đã thêm " + curForm.maMH + " vào " + targetMajors.length + " ngành");
      setCurModal(null);
      if (selectedMajor && selectedMajor !== "*") loadCurriculum(selectedMajor);
      const cRes = await courseAPI.getAll({ size: 500 });
      setAllCoursesForCurriculum(cRes.content ?? []);
    } catch (e: any) { toast.error(e.message ?? "Lỗi khi thêm"); }
  };

  const handleAddGeneral = async (maMHList: string[]) => {
    try { const res = await curriculumAPI.addGeneralBatch(maMHList); toast.success(res?.message ?? "Đã thêm môn đại cương"); loadGeneral(); }
    catch (e: any) { toast.error(e.message ?? "Lỗi"); }
  };

  const handleCurriculumDelete = async (id: number) => {
    if (!confirm("Xóa môn này khỏi chương trình?")) return;
    try { await curriculumAPI.delete(id); toast.success("Đã xóa"); loadCurriculum(selectedMajor); }
    catch (e: any) { toast.error(e.message ?? "Lỗi"); }
  };

  const handleImportExcel = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]; if (!file) return;
    setImporting(true);
    try { const res = await curriculumAPI.importExcel(file, selectedMajor); toast.success(res?.message ?? "Import thành công!"); loadCurriculum(selectedMajor); }
    catch (err: any) { toast.error(err.message ?? "Lỗi import file"); }
    finally { setImporting(false); if (fileInputRef.current) fileInputRef.current.value = ""; }
  };

  const handleExportExcel = async () => {
    try { await curriculumAPI.exportExcel(selectedMajor); toast.success("Đã xuất file Excel!"); }
    catch (err: any) { toast.error(err.message ?? "Lỗi xuất file"); }
  };

  const startEditGeneral = (g: CurriculumDTO) => { setEditingGeneralId(g.id ?? null); setEditGHocKy(g.hocKy ?? 1); setEditGBatBuoc(g.batBuoc ?? true); };
  const saveEditGeneral = async () => {
    if (editingGeneralId == null) return;
    try { await curriculumAPI.update(editingGeneralId, { hocKy: editGHocKy, batBuoc: editGBatBuoc }); toast.success("Đã cập nhật môn đại cương"); setEditingGeneralId(null); loadGeneral(); loadCurriculum(selectedMajor); }
    catch (e: any) { toast.error(e.message ?? "Lỗi"); }
  };

  const nonGeneralCourses = allCoursesForCurriculum.filter(c => c.loaiMon !== "DAI_CUONG" && !generalCourses.some(g => g.maMH === c.maMH));


  return (
    <div className="space-y-4">
      {/* Tabs — ẩn tab "Danh sách môn học" với SV/GV */}
      {!isReadOnly && (
      <div className="flex items-center gap-1 bg-muted/50 rounded-xl p-1 w-fit">
        <button
          onClick={() => setTab("courses")}
          className={`px-4 py-2 rounded-lg text-[13px] font-semibold transition-all ${tab === "courses" ? "bg-card text-foreground shadow-sm" : "text-muted-foreground hover:text-foreground"}`}
        >
          📋 Danh sách môn học
        </button>
        <button
          onClick={() => { setTab("curriculum"); loadGeneral(); }}
          className={`px-4 py-2 rounded-lg text-[13px] font-semibold transition-all ${tab === "curriculum" ? "bg-card text-foreground shadow-sm" : "text-muted-foreground hover:text-foreground"}`}
        >
          📚 Chương trình đào tạo
        </button>
      </div>
      )}

      {/* TAB: Danh sách môn học */}
      {tab === "courses" && (
    <div className="space-y-4">
      {modal && (
        <CourseModal
          title={modal === "add" ? "Thêm môn học mới" : "Chỉnh sửa môn học"}
          form={form} onFormChange={setForm} onSave={handleSave} onClose={() => setModal(null)}
          faculties={faculties} majors={majors} courses={courses.filter(c => c.maMH !== editId)}
        />
      )}

      <div className="flex items-center justify-between">
        <h2 style={{ fontSize: "16px", fontWeight: 700 }} className="text-foreground">Quản lý môn học</h2>
        <button onClick={openAdd} className="flex items-center gap-1.5 px-3 py-1.5 bg-primary text-primary-foreground rounded-lg hover:opacity-90 transition text-[12px] font-semibold">
          <Plus className="w-3.5 h-3.5" /> Thêm môn học
        </button>
      </div>

      <div className="flex gap-2">
        <div className="relative flex-1 max-w-xs">
          <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-muted-foreground" />
          <input value={search} onChange={e => { setSearch(e.target.value); setPage(0); }} placeholder="Tìm môn học..."
            className="w-full pl-8 pr-3 py-1.5 bg-background border border-border rounded-lg text-foreground focus:outline-none focus:ring-1 focus:ring-ring text-[12px]" />
        </div>
        {faculties.length === 0 && (
          <span className="self-center text-[11px] text-amber-600 bg-amber-50 px-2.5 py-1 rounded-lg border border-amber-200">
            Chưa có khoa — hãy thêm khoa trước
          </span>
        )}
      </div>

      {loading ? <Spinner /> : (
        <>
          <div className="bg-card rounded-xl border border-border overflow-hidden">
            <table className="w-full">
              <thead>
                <tr className="border-b border-border bg-muted/30">
                  {["Mã MH", "Tên môn học", "TC", "Số tiết", "Loại", "Khoa", "Ngành", ""].map(h => (
                    <th key={h} className="px-3 py-2.5 text-left text-muted-foreground font-medium text-[11px]">{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {courses.map(c => (
                  <tr key={c.maMH} className="hover:bg-muted/20 transition-colors">
                    <td className="px-3 py-2.5 font-mono font-semibold text-primary text-[12px]">{c.maMH}</td>
                    <td className="px-3 py-2.5 text-foreground text-[12px] font-medium">{c.tenMH}</td>
                    <td className="px-3 py-2.5 text-center font-bold text-foreground text-[12px]">{c.soTinChi}</td>
                    <td className="px-3 py-2.5 text-center text-muted-foreground text-[12px]">{c.soTiet}</td>
                    <td className="px-3 py-2.5">
                      {c.loaiMon === "DAI_CUONG" ? <span className="px-2 py-0.5 rounded-full text-[10px] font-medium bg-blue-100 text-blue-700">Đại cương</span>
                       : c.loaiMon === "CO_SO_NGANH" ? <span className="px-2 py-0.5 rounded-full text-[10px] font-medium bg-amber-100 text-amber-700">Cơ sở ngành</span>
                       : <span className="px-2 py-0.5 rounded-full text-[10px] font-medium bg-purple-100 text-purple-700">Chuyên ngành</span>}
                    </td>
                    <td className="px-3 py-2.5 text-muted-foreground text-[12px]">{c.faculty?.name ?? c.facultyName ?? "—"}</td>
                    <td className="px-3 py-2.5 text-muted-foreground text-[12px]">{c.maNganh || "—"}</td>
                    <td className="px-3 py-2.5">
                      <div className="flex gap-2">
                        <button onClick={() => openEdit(c)} className="flex items-center gap-1 text-primary hover:underline text-[11px]"><Pencil className="w-3 h-3" /> Sửa</button>
                        <button onClick={() => handleDelete(c.maMH)} className="flex items-center gap-1 text-red-600 hover:underline text-[11px]"><Trash2 className="w-3 h-3" /> Xóa</button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
            {courses.length === 0 && (
              <div className="py-8 text-center text-muted-foreground text-[12px]">Chưa có môn học nào</div>
            )}
          </div>
          {totalPages > 1 && (
            <div className="flex justify-center gap-2">
              <button disabled={page === 0} onClick={() => setPage(p => p - 1)} className="px-3 py-1 bg-muted text-muted-foreground rounded-lg disabled:opacity-40 text-[12px]">Trước</button>
              <span className="text-muted-foreground self-center text-[12px]">Trang {page + 1}/{totalPages}</span>
              <button disabled={page >= totalPages - 1} onClick={() => setPage(p => p + 1)} className="px-3 py-1 bg-muted text-muted-foreground rounded-lg disabled:opacity-40 text-[12px]">Sau</button>
            </div>
          )}
        </>
      )}
    </div>
      )}

      {/* TAB: Chương trình đào tạo */}
      {tab === "curriculum" && (
        <div className="space-y-4">
          <h2 className="text-foreground font-bold text-[16px]">📚 Chương trình đào tạo</h2>
          <div className="flex gap-2 flex-wrap">
            {!isHead && (
              <select value={selectedFaculty} onChange={e => { const v = +e.target.value; setSelectedFaculty(v); setSelectedMajor(""); setCurriculum([]); }}
                className="px-2.5 py-1.5 bg-background border border-border rounded-lg text-foreground text-[12px]">
                <option value={0}>— Chọn khoa —</option>
                <option value={-1}>🌐 Tất cả các khoa</option>
                {faculties.map(f => <option key={f.id} value={f.id}>{f.name}</option>)}
              </select>
            )}
            <select value={selectedMajor} onChange={e => { setSelectedMajor(e.target.value); if (e.target.value && e.target.value !== "*") loadCurriculum(e.target.value); else if (e.target.value === "*") loadAllCurriculum(); else setCurriculum([]); }}
              className="px-2.5 py-1.5 bg-background border border-border rounded-lg text-foreground text-[12px]" disabled={selectedFaculty === 0}>
              {isHead ? (
                <><option value="">— Chọn ngành —</option>{filteredMajors.map(m => <option key={m.id} value={m.maNganh}>{m.maNganh} - {m.tenNganh}</option>)}</>
              ) : selectedFaculty === -1 ? (
                <><option value="">— Chọn ngành —</option><option value="*">🌐 Tất cả các ngành</option>{majors.map(m => <option key={m.id} value={m.maNganh}>{m.maNganh} - {m.tenNganh}</option>)}</>
              ) : (
                <><option value="">— Chọn ngành —</option><option value="*">🌐 Tất cả các ngành</option>{filteredMajors.map(m => <option key={m.id} value={m.maNganh}>{m.maNganh} - {m.tenNganh}</option>)}</>
              )}
            </select>
            {selectedMajor && selectedMajor !== "*" && selectedFaculty !== -1 && !isReadOnly && (
              <>
                <input type="file" ref={fileInputRef} accept=".xlsx,.xls" onChange={handleImportExcel} className="hidden" />
                <button onClick={() => fileInputRef.current?.click()} disabled={importing} className="flex items-center gap-1.5 px-3 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg text-[12px] font-medium disabled:opacity-60"><Upload className="w-3.5 h-3.5" /> {importing ? "Đang nhập..." : "Import Excel"}</button>
                <button onClick={handleExportExcel} className="flex items-center gap-1.5 px-3 py-1.5 bg-blue-600 hover:bg-blue-700 text-white rounded-lg text-[12px] font-medium"><FileSpreadsheet className="w-3.5 h-3.5" /> Xuất Excel</button>
              </>
            )}
            {!isReadOnly && <button onClick={() => { setCurForm({ loaiMon: "CHUYEN_NGANH", maMH: "", tenMH: "", hocKy: 1, soTinChi: "3", batBuoc: true }); setCurModal("add"); }} className="px-3 py-1.5 bg-primary text-primary-foreground rounded-lg text-[12px] font-semibold"><Plus className="w-3.5 h-3.5 inline mr-1" />Thêm chương trình học</button>}
            {!isHead && !isReadOnly && (
              <button onClick={() => { loadGeneral(); setCurModal("general"); }} className="px-3 py-1.5 bg-blue-600 hover:bg-blue-700 text-white rounded-lg text-[12px] font-medium">📘 Môn đại cương</button>
            )}
          </div>

          {curModal === "add" && (
            <div className="fixed inset-0 z-50 flex items-center justify-center">
              <div className="absolute inset-0 bg-black/50" onClick={() => setCurModal(null)} />
              <div className="relative bg-card border border-border rounded-2xl shadow-2xl w-full max-w-lg mx-4 p-5 max-h-[90vh] overflow-y-auto">
                <h3 className="font-bold text-[14px] mb-4">📝 Thêm chương trình học</h3>
                <div className="space-y-3">
                  <div className="grid grid-cols-2 gap-3">
                    <div><label className="text-[11px] font-medium text-muted-foreground block mb-1">Loại môn</label><select value={curForm.loaiMon} onChange={e => setCurForm({...curForm, loaiMon: e.target.value})} className={fldCls2}>{!isHead && <option value="DAI_CUONG">📘 Đại cương</option>}<option value="CO_SO_NGANH">📙 Cơ sở ngành</option><option value="CHUYEN_NGANH">📕 Chuyên ngành</option></select></div>
                    <div><label className="text-[11px] font-medium text-muted-foreground block mb-1">Số tín chỉ</label><input type="number" min="1" max="10" value={curForm.soTinChi} onChange={e => setCurForm({...curForm, soTinChi: e.target.value})} className={fldCls2} /></div>
                  </div>
                  <div className="grid grid-cols-2 gap-3">
                    <div><label className="text-[11px] font-medium text-muted-foreground block mb-1">Mã môn học</label><input value={curForm.maMH} onChange={e => setCurForm({...curForm, maMH: e.target.value})} className={fldCls2} placeholder="CS101" /></div>
                    <div><label className="text-[11px] font-medium text-muted-foreground block mb-1">Học kỳ</label><select value={curForm.hocKy} onChange={e => setCurForm({...curForm, hocKy: +e.target.value})} className={fldCls2}>{[1,2,3,4,5,6,7,8].map(k => <option key={k} value={k}>Học kỳ {k}</option>)}</select></div>
                  </div>
                  <div><label className="text-[11px] font-medium text-muted-foreground block mb-1">Tên môn học</label><input value={curForm.tenMH} onChange={e => setCurForm({...curForm, tenMH: e.target.value})} className={fldCls2} placeholder="Nhập tên môn học..." /></div>
                  <label className="flex items-center gap-2 cursor-pointer mt-1"><input type="checkbox" checked={curForm.batBuoc} onChange={e => setCurForm({...curForm, batBuoc: e.target.checked})} className="w-4 h-4" /><span className="text-[12px]">Môn bắt buộc</span></label>
                </div>
                <div className="flex justify-end gap-2 mt-5"><button onClick={() => setCurModal(null)} className="px-3 py-1.5 bg-muted text-muted-foreground rounded-lg text-[12px]">Hủy</button><button onClick={handleAddCurriculum} className="px-4 py-1.5 bg-primary text-primary-foreground rounded-lg text-[12px] font-semibold">Thêm vào chương trình</button></div>
              </div>
            </div>
          )}

          {curModal === "general" && (
            <div className="fixed inset-0 z-50 flex items-center justify-center">
              <div className="absolute inset-0 bg-black/50" onClick={() => setCurModal(null)} />
              <div className="relative bg-card border border-border rounded-2xl shadow-2xl w-full max-w-lg mx-4 p-5 max-h-[80vh] overflow-y-auto">
                <h3 className="font-bold text-[14px] mb-3">📘 Quản lý môn đại cương (áp dụng tất cả ngành)</h3>
                <div className="mb-4"><p className="text-[11px] font-medium text-muted-foreground mb-2">Đã có ({generalCourses.length} môn):</p>
                  {generalCourses.length === 0 ? <p className="text-[12px] text-muted-foreground">Chưa có môn đại cương nào</p> : (
                    <div className="space-y-1">{generalCourses.map(g => { const isEditing = editingGeneralId === g.id; return (
                      <div key={g.id} className={`px-3 py-2 rounded-lg text-[12px] transition-colors ${isEditing ? 'bg-blue-50 border border-blue-300' : 'bg-emerald-50 border border-emerald-200'}`}>
                        <div className="flex items-center justify-between"><span className="font-medium">{g.maMH} - {g.tenMH}</span>
                          <div className="flex items-center gap-2">{isEditing ? (<>
                            <select value={editGHocKy} onChange={e => setEditGHocKy(+e.target.value)} className="px-1.5 py-0.5 bg-white border border-border rounded text-[11px]">{[1,2,3,4,5,6,7,8].map(k => <option key={k} value={k}>HK{k}</option>)}</select>
                            <label className="flex items-center gap-1 cursor-pointer text-[11px]"><input type="checkbox" checked={editGBatBuoc} onChange={e => setEditGBatBuoc(e.target.checked)} className="w-3.5 h-3.5" /> BB</label>
                            <button onClick={saveEditGeneral} className="text-emerald-600 hover:underline text-[11px] font-medium">Lưu</button>
                            <button onClick={() => setEditingGeneralId(null)} className="text-muted-foreground hover:underline text-[11px]">Hủy</button>
                          </>) : (<>
                            <span className="text-[11px] text-muted-foreground">HK{g.hocKy ?? "?"} {g.batBuoc ? "· BB" : ""}</span>
                            <button onClick={() => startEditGeneral(g)} className="text-blue-600 hover:underline text-[11px]">Sửa</button>
                            <button onClick={() => g.id && handleCurriculumDelete(g.id)} className="text-red-500 hover:underline text-[11px]">Xóa</button>
                          </>)}</div></div></div>);
                    })}</div>)}
                </div>
                <div><p className="text-[11px] font-medium text-muted-foreground mb-2">Thêm môn đại cương mới:</p><MultipleCourseSelect courses={nonGeneralCourses} onAdd={handleAddGeneral} /></div>
                <div className="flex justify-end mt-4"><button onClick={() => setCurModal(null)} className="px-4 py-1.5 bg-primary text-primary-foreground rounded-lg text-[12px] font-semibold">Đóng</button></div>
              </div>
            </div>
          )}

          {selectedMajor && (curLoading ? <Spinner /> : (
            <div className="bg-card rounded-xl border border-border overflow-hidden">
              <table className="w-full text-[12px]"><thead><tr className="border-b border-border bg-muted/20">{(isReadOnly ? ["Mã MH","Tên môn học","Loại","TC","HK","Bắt buộc"] : ["Mã MH","Tên môn học","Loại","TC","HK","Bắt buộc",""]).map(h => <th key={h} className="px-3 py-2.5 text-left text-muted-foreground font-medium text-[11px]">{h}</th>)}</tr></thead>
                <tbody className="divide-y divide-border">{curriculum.map(c => { const typeLabel = c.loaiMon === "DAI_CUONG" ? "Đại cương" : c.loaiMon === "CO_SO_NGANH" ? "Cơ sở ngành" : "Chuyên ngành"; const typeCls = c.loaiMon === "DAI_CUONG" ? "bg-blue-100 text-blue-700" : c.loaiMon === "CO_SO_NGANH" ? "bg-amber-100 text-amber-700" : "bg-purple-100 text-purple-700"; return (
                  <tr key={c.id} className="hover:bg-muted/20"><td className="px-3 py-2 font-mono text-primary font-semibold">{c.maMH}</td><td className="px-3 py-2 text-foreground">{c.tenMH}</td><td className="px-3 py-2"><span className={`px-2 py-0.5 rounded-full text-[10px] font-medium ${typeCls}`}>{typeLabel}</span></td><td className="px-3 py-2 text-muted-foreground">{c.soTinChi}</td><td className="px-3 py-2 text-muted-foreground">{c.hocKy ?? "—"}</td><td className="px-3 py-2">{c.batBuoc ? <span className="text-emerald-600 font-medium">✔</span> : <span className="text-muted-foreground">—</span>}</td><td className="px-3 py-2">{!isReadOnly && !(isHead && c.loaiMon === "DAI_CUONG") && <button onClick={() => c.id && handleCurriculumDelete(c.id)} className="text-red-500 hover:underline text-[11px]">Xóa</button>}</td></tr>);
                })}</tbody></table>
              {curriculum.length === 0 && <div className="py-8 text-center text-muted-foreground text-[13px]">Chưa có môn nào. Chọn ngành và thêm môn học.</div>}
            </div>
          ))}
          {!selectedMajor && <div className="py-8 text-center text-muted-foreground text-[13px] bg-card rounded-xl border border-border">Chọn Khoa và Ngành để xem chương trình đào tạo</div>}
        </div>
      )}
    </div>
  );
}

// ─── Section Management ────────────────────────────────────────────────────────

const ROOMS_LIST = ["A101","A102","A103","A201","A202","A203","A301","A302","B101","B102","B201","B202","C101","C102","HT-LỚN","LAB-01","LAB-02","LAB-03"];
const THU_LIST = [2,3,4,5,6,7];
const TIET_LIST = ["1-3","2-4","3-5","4-6","5-7","6-8","7-9","8-10","1-2","3-4","5-6","7-8"];

type SecForm = { maLHP:string; maMH:string; maGV:string; phongHoc:string; thu:string; tietHoc:string; siSoToiDa:number; facultyId:number; maNganh:string; isRetake:boolean };
const defSecForm: SecForm = { maLHP:"", maMH:"", maGV:"", phongHoc:"A101", thu:"2", tietHoc:"1-3", siSoToiDa:40, facultyId:0, maNganh:"", isRetake:false };

function SectionModal({ title, form, setForm, onSave, onClose, courses, teachers, faculties, allMajors }: {
  title:string; form:SecForm; setForm:(f:SecForm)=>void;
  onSave:()=>void; onClose:()=>void; courses:CourseDTO[]; teachers:TeacherDTO[];
  faculties:FacultyDTO[]; allMajors:MajorDTO[];
}) {
  // Lọc ngành theo khoa đã chọn
  const filteredMajors = useMemo(() => {
    if (!form.facultyId) return allMajors;
    return allMajors.filter(m => m.faculty?.id === form.facultyId);
  }, [form.facultyId, allMajors]);

  // Lọc môn học theo tên khoa (từ faculty được chọn)
  const filteredCourses = useMemo(() => {
    if (!form.facultyId) return courses;
    const fac = faculties.find(f => f.id === form.facultyId);
    if (!fac) return courses;
    return courses.filter(c => c.loaiMon === "DAI_CUONG" || c.facultyName === fac.name);
  }, [form.facultyId, faculties, courses]);

  // Kiểm tra môn đã chọn có phải đại cương không
  const selectedCourse = useMemo(() => courses.find(c => c.maMH === form.maMH), [form.maMH, courses]);
  const isDaiCuong = selectedCourse?.loaiMon === "DAI_CUONG";

  // Lọc giảng viên: đại cương → tất cả GV, còn lại → chỉ GV trong khoa
  const filteredTeachers = useMemo(() => {
    if (!form.facultyId) return teachers;
    if (isDaiCuong) return teachers;
    return teachers.filter(t => t.faculty?.id === form.facultyId);
  }, [form.facultyId, teachers, isDaiCuong]);

  // Khi chọn môn đại cương, tự set maNganh = "*"
  const handleCourseChange = (maMH: string) => {
    const course = courses.find(c => c.maMH === maMH);
    setForm({...form, maMH, maNganh: course?.loaiMon === "DAI_CUONG" ? "*" : form.maNganh});
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center">
      <div className="absolute inset-0 bg-black/50 backdrop-blur-sm" onClick={onClose} />
      <div className="relative bg-card border border-border rounded-2xl shadow-2xl w-full max-w-lg mx-4 overflow-y-auto max-h-[90vh]">
        <div className="flex items-center justify-between px-5 py-4 border-b border-border sticky top-0 bg-card">
          <h3 className="text-foreground font-bold text-[14px]">{title}</h3>
          <button onClick={onClose} className="w-7 h-7 flex items-center justify-center rounded-lg hover:bg-muted text-muted-foreground"><X className="w-4 h-4" /></button>
        </div>
        <div className="p-5 space-y-3">
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="text-muted-foreground block mb-1 text-[11px] font-medium">Mã lớp học phần</label>
              <input value={form.maLHP} onChange={e=>setForm({...form,maLHP:e.target.value})} className={fldCls2} placeholder="CS101.01" />
            </div>
            <div>
              <label className="text-muted-foreground block mb-1 text-[11px] font-medium">Sĩ số tối đa</label>
              <input type="number" min="1" max="150" value={form.siSoToiDa} onChange={e=>setForm({...form,siSoToiDa:+e.target.value})} className={fldCls2} />
            </div>
          </div>
          {/* Cascade: Khoa → Ngành → Môn học */}
          <div>
            <label className="text-muted-foreground block mb-1 text-[11px] font-medium">Khoa</label>
            <select value={form.facultyId} onChange={e=>setForm({...form,facultyId:+e.target.value,maMH:"",maNganh:""})} className={fldCls2}>
              <option value={0}>— Chọn khoa —</option>
              {faculties.map(f=><option key={f.id} value={f.id}>{f.name}</option>)}
            </select>
          </div>
          <div>
            <label className="text-muted-foreground block mb-1 text-[11px] font-medium">
              Ngành (lớp được phép đăng ký)
              {isDaiCuong && <span className="ml-1 text-green-600 text-[10px]">— Đại cương: tất cả ngành</span>}
            </label>
            {isDaiCuong ? (
              <div className="px-3 py-2 bg-green-50 border border-green-200 rounded-lg text-green-700 text-[12px]">
                ✅ Môn đại cương — Tất cả sinh viên đều được đăng ký
              </div>
            ) : (
              <select value={form.maNganh} onChange={e=>setForm({...form,maNganh:e.target.value})} className={fldCls2} disabled={!form.facultyId}>
                <option value="">— Chọn ngành —</option>
                {filteredMajors.map(m=><option key={m.id} value={m.maNganh}>{m.maNganh} - {m.tenNganh}</option>)}
              </select>
            )}
          </div>
          <div>
            <label className="text-muted-foreground block mb-1 text-[11px] font-medium">Môn học</label>
            {filteredCourses.length > 0 ? (
              <select value={form.maMH} onChange={e=>handleCourseChange(e.target.value)} className={fldCls2} disabled={!form.facultyId}>
                <option value="">— Chọn môn học —</option>
                {filteredCourses.map(c=><option key={c.maMH} value={c.maMH}>{c.maMH} - {c.tenMH} {c.loaiMon === "DAI_CUONG" ? "(Đại cương)" : ""}</option>)}
              </select>
            ) : (
              <input value={form.maMH} onChange={e=>handleCourseChange(e.target.value)} className={fldCls2} placeholder={form.facultyId ? "Chưa có môn học cho khoa này" : "Chọn khoa trước"} disabled={!form.facultyId} />
            )}
          </div>
          {/* Checkbox lớp học lại */}
          <div className="flex items-center gap-3 py-1">
            <label className="flex items-center gap-2 cursor-pointer">
              <input type="checkbox" checked={form.isRetake} onChange={e=>setForm({...form,isRetake:e.target.checked})}
                className="w-4 h-4 rounded border-border text-orange-500 focus:ring-orange-400" />
              <span className="text-[12px] text-foreground font-medium">🔁 Lớp học lại</span>
            </label>
            {form.isRetake && <span className="text-[10px] text-orange-600 bg-orange-50 px-2 py-0.5 rounded">Dành cho SV học lại, cải thiện</span>}
          </div>
          <div>
            <label className="text-muted-foreground block mb-1 text-[11px] font-medium">Giảng viên phụ trách{!isDaiCuong && form.facultyId ? <span className="ml-1 text-orange-500 text-[10px]">(cùng khoa)</span> : ""}</label>
            {filteredTeachers.length > 0 ? (
              <select value={form.maGV} onChange={e=>setForm({...form,maGV:e.target.value})} className={fldCls2}>
                <option value="">— Chọn giảng viên —</option>
                {filteredTeachers.map(t=><option key={t.maGV} value={t.maGV}>{t.maGV} - {t.hoTen}</option>)}
              </select>
            ) : (
              <input value={form.maGV} onChange={e=>setForm({...form,maGV:e.target.value})} className={fldCls2} placeholder={form.facultyId ? "Không có GV trong khoa này" : "Mã giảng viên"} />
            )}
          </div>
          <div className="grid grid-cols-3 gap-3">
            <div>
              <label className="text-muted-foreground block mb-1 text-[11px] font-medium">Phòng học</label>
              <select value={form.phongHoc} onChange={e=>setForm({...form,phongHoc:e.target.value})} className={fldCls2}>
                <option value="">— Chọn phòng —</option>
                {ROOMS_LIST.map(r=><option key={r} value={r}>{r}</option>)}
              </select>
            </div>
            <div>
              <label className="text-muted-foreground block mb-1 text-[11px] font-medium">Thứ</label>
              <select value={form.thu} onChange={e=>setForm({...form,thu:e.target.value})} className={fldCls2}>
                {THU_LIST.map(t=><option key={t} value={String(t)}>Thứ {t}</option>)}
              </select>
            </div>
            <div>
              <label className="text-muted-foreground block mb-1 text-[11px] font-medium">Tiết</label>
              <select value={form.tietHoc} onChange={e=>setForm({...form,tietHoc:e.target.value})} className={fldCls2}>
                {TIET_LIST.map(t=><option key={t} value={t}>{t}</option>)}
              </select>
            </div>
          </div>
          <div className="flex justify-end gap-2 pt-1">
            <button onClick={onClose} className="px-3 py-1.5 bg-muted text-muted-foreground rounded-lg hover:opacity-80 text-[12px]">Hủy</button>
            <button onClick={onSave} className="px-4 py-1.5 bg-primary text-primary-foreground rounded-lg hover:opacity-90 text-[12px] font-semibold">{title.startsWith("Mở") ? "Mở lớp" : "Lưu thay đổi"}</button>
          </div>
        </div>
      </div>
    </div>
  );
}

function AISchedulingModal({ onClose, courses, faculties, majors, semFilter, onSuccess }: {
  onClose: () => void;
  courses: CourseDTO[];
  faculties: FacultyDTO[];
  majors: MajorDTO[];
  semFilter: string;
  onSuccess: () => void;
}) {
  const [selectedFaculty, setSelectedFaculty] = useState<number>(0);
  const [selectedMajor, setSelectedMajor] = useState<string>("");
  const [khoaHoc, setKhoaHoc] = useState<number>(2024);
  const [siSoToiDa, setSiSoToiDa] = useState<number>(40);
  const [selectedCourses, setSelectedCourses] = useState<Set<string>>(new Set());
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<any | null>(null);

  const filteredMajors = useMemo(() => {
    if (!selectedFaculty) return [];
    return majors.filter(m => m.faculty?.id === selectedFaculty || m.facultyId === selectedFaculty);
  }, [selectedFaculty, majors]);

  const filteredCourses = useMemo(() => {
    if (!selectedFaculty) return [];
    const fac = faculties.find(f => f.id === selectedFaculty);
    if (!fac) return [];
    return courses.filter(c => c.loaiMon === "DAI_CUONG" || c.faculty?.id === selectedFaculty || c.facultyName === fac.name);
  }, [selectedFaculty, faculties, courses]);

  const toggleCourse = (code: string) => {
    const next = new Set(selectedCourses);
    next.has(code) ? next.delete(code) : next.add(code);
    setSelectedCourses(next);
  };

  const selectAll = () => {
    setSelectedCourses(new Set(filteredCourses.map(c => c.maMH)));
  };

  const deselectAll = () => {
    setSelectedCourses(new Set());
  };

  const handleStart = async () => {
    if (!selectedFaculty) { toast.error("Vui lòng chọn khoa"); return; }
    if (selectedCourses.size === 0) { toast.error("Vui lòng chọn ít nhất 1 môn học cần xếp lịch"); return; }
    setLoading(true);
    try {
      const res = await scheduleAPI.autoSchedule({
        maHK: semFilter,
        maNganh: selectedMajor || undefined,
        facultyId: selectedFaculty,
        khoaHoc,
        siSoToiDa,
        courseCodes: Array.from(selectedCourses)
      });
      setResult(res);
      toast.success("AI xếp lịch thành công!");
      onSuccess();
    } catch (e: any) {
      toast.error(e.message ?? "Có lỗi khi xếp lịch");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div className="absolute inset-0 bg-black/60 backdrop-blur-sm" onClick={onClose} />
      <div className="relative bg-slate-950 border border-slate-800 text-slate-100 rounded-2xl shadow-2xl w-full max-w-2xl overflow-y-auto max-h-[90vh] flex flex-col">
        <div className="flex items-center justify-between px-5 py-4 border-b border-slate-800 sticky top-0 bg-slate-950">
          <div className="flex items-center gap-2">
            <Sparkles className="w-5 h-5 text-violet-400 animate-pulse" />
            <h3 className="font-bold text-[14px]">Xếp lịch học phần tự động bằng AI</h3>
          </div>
          <button onClick={onClose} className="p-1 rounded-lg hover:bg-slate-800 text-slate-400 hover:text-white"><X className="w-4 h-4" /></button>
        </div>

        <div className="p-5 space-y-4 overflow-y-auto flex-1">
          {!result ? (
            <>
              <p className="text-[11px] text-slate-400">
                AI sẽ tự động tính toán, phân phối các ca học (Thứ 2 đến Thứ 7, Tiết 1-3, 4-6, 7-9), chỉ định phòng học trống và tự động phân công giảng viên phù hợp thuộc khoa sao cho <strong>không bị trùng lịch</strong>.
              </p>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-slate-400 block mb-1 text-[11px] font-medium">Học kỳ áp dụng</label>
                  <input value={semFilter} className="w-full px-3 py-1.5 bg-slate-900 border border-slate-800 rounded-lg text-slate-400 text-[12px] font-semibold" disabled />
                </div>
                <div>
                  <label className="text-slate-400 block mb-1 text-[11px] font-medium">Khoa phụ trách <span className="text-red-400">*</span></label>
                  <select value={selectedFaculty} onChange={e => { setSelectedFaculty(Number(e.target.value)); setSelectedMajor(""); setSelectedCourses(new Set()); }} className="w-full px-3 py-1.5 bg-slate-900 border border-slate-800 rounded-lg text-slate-100 focus:outline-none focus:ring-1 focus:ring-violet-500 text-[12px]">
                    <option value={0}>— Chọn khoa —</option>
                    {faculties.map(f => <option key={f.id} value={f.id}>{f.name}</option>)}
                  </select>
                </div>
                <div>
                  <label className="text-slate-400 block mb-1 text-[11px] font-medium">Ngành học đăng ký (Lớp sinh viên)</label>
                  <select value={selectedMajor} onChange={e => setSelectedMajor(e.target.value)} className="w-full px-3 py-1.5 bg-slate-900 border border-slate-800 rounded-lg text-slate-100 focus:outline-none focus:ring-1 focus:ring-violet-500 text-[12px]" disabled={!selectedFaculty}>
                    <option value="">— Tất cả ngành của Khoa —</option>
                    {filteredMajors.map(m => <option key={m.id} value={m.maNganh}>{m.maNganh} - {m.tenNganh}</option>)}
                  </select>
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className="text-slate-400 block mb-1 text-[11px] font-medium">Khóa sinh viên</label>
                    <input type="number" value={khoaHoc} onChange={e => setKhoaHoc(Number(e.target.value))} className="w-full px-3 py-1.5 bg-slate-900 border border-slate-800 rounded-lg text-slate-100 focus:outline-none focus:ring-1 focus:ring-violet-500 text-[12px]" />
                  </div>
                  <div>
                    <label className="text-slate-400 block mb-1 text-[11px] font-medium">Sĩ số tối đa / lớp</label>
                    <input type="number" value={siSoToiDa} onChange={e => setSiSoToiDa(Number(e.target.value))} className="w-full px-3 py-1.5 bg-slate-900 border border-slate-800 rounded-lg text-slate-100 focus:outline-none focus:ring-1 focus:ring-violet-500 text-[12px]" />
                  </div>
                </div>
              </div>

              {selectedFaculty > 0 && (
                <div className="space-y-2 border-t border-slate-800 pt-3">
                  <div className="flex items-center justify-between">
                    <span className="text-slate-300 text-[11px] font-bold uppercase tracking-wider">Danh sách môn học ({filteredCourses.length})</span>
                    <div className="flex gap-2">
                      <button onClick={selectAll} className="text-[10px] text-violet-400 hover:underline">Chọn tất cả</button>
                      <button onClick={deselectAll} className="text-[10px] text-slate-400 hover:underline">Bỏ chọn tất cả</button>
                    </div>
                  </div>

                  <div className="max-h-48 overflow-y-auto border border-slate-800 rounded-lg divide-y divide-slate-900 bg-slate-900/40 px-2.5">
                    {filteredCourses.map(c => (
                      <label key={c.maMH} className="flex items-center gap-2.5 py-2 cursor-pointer text-slate-300 hover:text-white text-[12px]">
                        <input type="checkbox" checked={selectedCourses.has(c.maMH)} onChange={() => toggleCourse(c.maMH)} className="w-3.5 h-3.5 rounded text-violet-600 border-slate-700 bg-slate-900 focus:ring-0 focus:ring-offset-0" />
                        <span className="font-mono font-semibold text-violet-400 w-16 shrink-0">{c.maMH}</span>
                        <span className="truncate flex-1">{c.tenMH}</span>
                        {c.loaiMon === "DAI_CUONG" ? (
                          <span className="px-1.5 py-0.5 bg-blue-900/30 text-blue-400 text-[10px] font-medium rounded-full">Đại cương</span>
                        ) : c.loaiMon === "CO_SO_NGANH" ? (
                          <span className="px-1.5 py-0.5 bg-amber-900/30 text-amber-400 text-[10px] font-medium rounded-full">Cơ sở</span>
                        ) : (
                          <span className="px-1.5 py-0.5 bg-purple-900/30 text-purple-400 text-[10px] font-medium rounded-full">Chuyên ngành</span>
                        )}
                      </label>
                    ))}
                    {filteredCourses.length === 0 && (
                      <p className="text-xs text-slate-500 py-6 text-center italic">Không tìm thấy môn học nào thuộc khoa này</p>
                    )}
                  </div>
                </div>
              )}
            </>
          ) : (
            <div className="space-y-4">
              <div className="bg-emerald-950/20 border border-emerald-800/40 p-4 rounded-xl text-emerald-400">
                <p style={{ fontSize: "14px", fontWeight: 700 }}>🎉 AI Xếp lịch tự động thành công!</p>
                <p style={{ fontSize: "11px" }} className="mt-1 opacity-80">
                  Đã tạo thành công <strong>{result.successCount}</strong> lớp học phần không bị trùng lịch và tự động đồng bộ sang Thời khóa biểu học kỳ.
                  {result.failedCount > 0 && ` Có ${result.failedCount} môn không thể xếp lịch do xung đột.`}
                </p>
              </div>

              {result.scheduled.length > 0 && (
                <div className="space-y-2">
                  <p className="text-slate-300 text-[11px] font-bold uppercase tracking-wider">Lớp học phần đã được xếp lịch</p>
                  <div className="border border-slate-800 rounded-xl overflow-hidden max-h-48 overflow-y-auto">
                    <table className="w-full text-left" style={{ fontSize: "11px" }}>
                      <thead className="bg-slate-900 text-slate-400 sticky top-0">
                        <tr>
                          <th className="px-3 py-2 font-medium">Lớp học phần</th>
                          <th className="px-3 py-2 font-medium">Môn học</th>
                          <th className="px-3 py-2 font-medium">Giảng viên</th>
                          <th className="px-3 py-2 font-medium">Phòng</th>
                          <th className="px-3 py-2 font-medium">Lịch học</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-800 bg-slate-950/50">
                        {result.scheduled.map((s: any) => (
                          <tr key={s.maLHP} className="hover:bg-slate-900/30 text-slate-300">
                            <td className="px-3 py-2 font-mono font-semibold text-violet-400">{s.maLHP}</td>
                            <td className="px-3 py-2 font-medium text-white">{s.tenMH}</td>
                            <td className="px-3 py-2">{s.giangVien}</td>
                            <td className="px-3 py-2 text-slate-400">{s.phongHoc}</td>
                            <td className="px-3 py-2 text-violet-400 font-semibold">{s.thu} · {s.tietHoc}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}

              {result.failed.length > 0 && (
                <div className="space-y-2">
                  <p className="text-red-400 text-[11px] font-bold uppercase tracking-wider">Lớp học phần bị lỗi / Trùng lịch hoàn toàn</p>
                  <div className="bg-red-950/10 border border-red-900/30 rounded-xl p-3 space-y-1.5">
                    {result.failed.map((f: any) => (
                      <p key={f.courseCode} className="text-xs text-red-300 leading-normal">
                        • <strong>{f.courseName}</strong> ({f.courseCode}): {f.reason}
                      </p>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}
        </div>

        <div className="px-5 py-4 border-t border-slate-800 flex justify-end gap-2 bg-slate-950/85 sticky bottom-0">
          {!result ? (
            <>
              <button onClick={onClose} className="px-4 py-1.5 border border-slate-800 hover:bg-slate-900 rounded-lg text-slate-300 transition text-[12px] font-semibold" disabled={loading}>Hủy</button>
              <button onClick={handleStart} disabled={loading} className="flex items-center gap-1.5 px-4 py-1.5 bg-gradient-to-r from-violet-600 to-indigo-600 hover:from-violet-700 hover:to-indigo-700 text-white rounded-lg transition text-[12px] font-semibold shadow-lg hover:shadow-violet-900/20 disabled:opacity-50">
                <Sparkles className="w-4 h-4" /> {loading ? "AI đang xếp lịch..." : "🤖 Kích hoạt AI xếp lịch tự động"}
              </button>
            </>
          ) : (
            <button onClick={onClose} className="px-4 py-1.5 bg-violet-600 hover:bg-violet-700 text-white rounded-lg transition text-[12px] font-semibold">Hoàn tất & Đóng</button>
          )}
        </div>
      </div>
    </div>
  );
}

export function SectionManagement() {
  const [semesters, setSemesters] = useState<SemesterDTO[]>([]);
  const [semFilter, setSemFilter] = useState("");
  const [sections, setSections] = useState<ClassSectionDTO[]>([]);
  const [courses, setCourses] = useState<CourseDTO[]>([]);
  const [teachers, setTeachers] = useState<TeacherDTO[]>([]);
  const [faculties, setFaculties] = useState<FacultyDTO[]>([]);
  const [majors, setMajors] = useState<MajorDTO[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [modal, setModal] = useState<"add"|"edit"|null>(null);
  const [editId, setEditId] = useState<string|null>(null);
  const [form, setForm] = useState<SecForm>({...defSecForm});
  const [showAISchedule, setShowAISchedule] = useState(false);

  useEffect(() => {
    (async () => {
      try {
        const [sems, cur, allFaculties, allMajors] = await Promise.all([
          semesterAPI.getAll(), semesterAPI.getCurrent(),
          facultyAPI.getAll(), majorAPI.getAll(),
        ]);
        setSemesters(sems);
        setSemFilter(cur?.code ?? sems[0]?.code ?? "");
        setFaculties(allFaculties ?? []);
        setMajors(allMajors ?? []);
        const [allCourses, allTeachers] = await Promise.all([
          courseAPI.getAll({ size: 200 }).then(r=>r.content ?? []),
          teacherAPI.getAll({ size: 500 }).then(r=>r.content ?? []).catch(()=>[]),
        ]);
        setCourses(allCourses);
        setTeachers(Array.isArray(allTeachers) ? allTeachers : []);
      } catch (e) { console.error(e); } finally { setLoading(false); }
    })();
  }, []);

  useEffect(() => { if (semFilter) loadSections(); }, [semFilter]);

  const loadSections = async () => {
    setLoading(true);
    try { const data = await classSectionAPI.getAll({ maHK: semFilter }); setSections(data); }
    catch (e) { console.error(e); } finally { setLoading(false); }
  };

  const filtered = sections.filter(s => {
    const q = search.toLowerCase();
    return !q || (s.maLHP || "").toLowerCase().includes(q) || (s.maMH ?? "").toLowerCase().includes(q) || (s.maGV ?? "").toLowerCase().includes(q);
  });

  const openAdd = () => { setForm({...defSecForm}); setModal("add"); };
  const openEdit = (sec: ClassSectionDTO) => {
    // Tìm facultyId từ maNganh (nếu có)
    let facId = 0;
    if (sec.maNganh) {
      const major = majors.find(m => m.maNganh === sec.maNganh);
      facId = major?.faculty?.id ?? 0;
    }
    setForm({ maLHP:sec.maLHP, maMH:sec.maMH??"", maGV:sec.maGV??"", phongHoc:sec.phongHoc??"A101", thu:String(sec.thu??"2"), tietHoc:sec.tietHoc??"1-3", siSoToiDa:sec.siSoToiDa??40, facultyId:facId, maNganh:sec.maNganh??"", isRetake:sec.isRetake??false });
    setEditId(sec.maLHP); setModal("edit");
  };

  // Parse "1-3" → [1,3]
  const parsePeriod = (tiet: string): [number,number] => {
    const parts = tiet.split('-');
    return [Number(parts[0])||1, Number(parts[1])||Number(parts[0])||1];
  };
  const overlap = (a: string, b: string) => {
    const [s1,e1] = parsePeriod(a);
    const [s2,e2] = parsePeriod(b);
    return s1 <= e2 && s2 <= e1;
  };

  const handleSave = async () => {
    if (!form.maLHP || !form.maMH) { toast.error("Vui lòng điền mã lớp và chọn môn học"); return; }
    const isDC = courses.find(c => c.maMH === form.maMH)?.loaiMon === "DAI_CUONG";
    if (!isDC && !form.maNganh) { toast.error("Vui lòng chọn ngành (lớp được phép đăng ký)"); return; }

    // ── Kiểm tra trùng lịch ──
    const others = sections.filter(s => s.maLHP !== editId && String(s.thu) === String(form.thu) && overlap(s.tietHoc??"", form.tietHoc));
    // Trùng giáo viên
    if (form.maGV) {
      const tc = others.find(s => s.maGV === form.maGV);
      if (tc) { toast.error(`Giảng viên đã có lớp ${tc.maLHP} vào Thứ ${tc.thu} tiết ${tc.tietHoc}`); return; }
    }
    // Trùng phòng
    if (form.phongHoc) {
      const rc = others.find(s => s.phongHoc === form.phongHoc);
      if (rc) { toast.error(`Phòng ${form.phongHoc} đã có lớp ${rc.maLHP} vào Thứ ${rc.thu} tiết ${rc.tietHoc}`); return; }
    }

    const payload = { maLHP: form.maLHP, maMH: form.maMH, maGV: form.maGV, phongHoc: form.phongHoc, thu: form.thu, tietHoc: form.tietHoc, siSoToiDa: form.siSoToiDa, maNganh: isDC ? "*" : form.maNganh, isRetake: form.isRetake, maHK: semFilter };
    try {
      if (modal === "add") {
        await classSectionAPI.create(payload as ClassSectionDTO);
        toast.success("Đã mở lớp học phần mới!");
      } else if (editId) {
        await classSectionAPI.update(editId, payload as ClassSectionDTO);
        toast.success("Đã cập nhật lớp học phần!");
      }
      setModal(null); loadSections();
    } catch (e: any) { toast.error(e.message ?? "Có lỗi xảy ra"); }
  };

  const handleDelete = async (maLHP: string) => {
    if (!confirm(`Xóa lớp học phần ${maLHP}?`)) return;
    try { await classSectionAPI.delete(maLHP); toast.success("Đã xóa lớp học phần"); loadSections(); }
    catch (e: any) { toast.error(e.message ?? "Lỗi khi xóa"); }
  };

  const handleCloseSection = async (maLHP: string) => {
    try { await classSectionAPI.update(maLHP, { gradesLocked: true }); toast.success("Đã đóng lớp!"); loadSections(); }
    catch (e) { console.error(e); toast.error("Có lỗi xảy ra"); }
  };

  return (
    <div className="space-y-4">
      {modal && (
        <SectionModal title={modal==="add"?"Mở lớp học phần mới":"Chỉnh sửa lớp học phần"}
          form={form} setForm={setForm} onSave={handleSave} onClose={()=>setModal(null)}
          courses={courses} teachers={teachers} faculties={faculties} allMajors={majors} />
      )}

      {showAISchedule && (
        <AISchedulingModal onClose={() => setShowAISchedule(false)}
          courses={courses} faculties={faculties} majors={majors} semFilter={semFilter}
          onSuccess={() => loadSections()} />
      )}

      <div className="flex items-center justify-between">
        <h2 className="text-foreground font-bold text-[16px]">Quản lý lớp học phần</h2>
        <div className="flex gap-2">
          <button onClick={() => setShowAISchedule(true)} className="flex items-center gap-1.5 px-3 py-1.5 bg-gradient-to-r from-violet-600 to-indigo-600 hover:from-violet-700 hover:to-indigo-700 text-white rounded-lg transition text-[12px] font-semibold shadow-lg hover:shadow-violet-900/20">
            <Sparkles className="w-3.5 h-3.5 animate-pulse" /> Tự động xếp lớp bằng AI
          </button>
          <button onClick={openAdd} className="flex items-center gap-1.5 px-3 py-1.5 bg-primary text-primary-foreground rounded-lg hover:opacity-90 transition text-[12px] font-semibold">
            <Plus className="w-3.5 h-3.5" /> Mở lớp mới
          </button>
        </div>
      </div>

      <div className="flex gap-2">
        <select value={semFilter} onChange={e=>setSemFilter(e.target.value)} className="px-2.5 py-1.5 bg-background border border-border rounded-lg text-foreground text-[12px]">
          {[...semesters].reverse().map(s=><option key={s.id} value={s.code}>{s.name}</option>)}
        </select>
        <div className="relative flex-1 max-w-xs">
          <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-muted-foreground" />
          <input value={search} onChange={e=>setSearch(e.target.value)} placeholder="Tìm lớp học phần..."
            className="w-full pl-8 pr-3 py-1.5 bg-background border border-border rounded-lg text-foreground focus:outline-none focus:ring-1 focus:ring-ring text-[12px]" />
        </div>
        {(courses.length === 0 || teachers.length === 0) && (
          <span className="self-center text-[11px] text-amber-600 bg-amber-50 px-2.5 py-1 rounded-lg border border-amber-200">
            {courses.length === 0 ? "Chưa có môn học" : "Chưa có giảng viên"} — hãy thêm trước
          </span>
        )}
      </div>

      {loading ? <Spinner /> : (
        <div className="bg-card rounded-xl border border-border overflow-hidden">
          <table className="w-full">
            <thead>
              <tr className="border-b border-border bg-muted/30">
                {["Mã LHP","Môn học","Ngành","Giảng viên","Phòng","Lịch học","Học lại","SV đăng ký","Trạng thái","Hành động"].map(h=>(
                  <th key={h} className="px-3 py-2.5 text-left text-muted-foreground font-medium text-[11px]">{h}</th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {filtered.map(sec => {
                const pct = sec.siSoToiDa ? Math.round(((sec.siSoHienTai??0)/sec.siSoToiDa)*100) : 0;
                const locked = sec.gradesLocked;
                const course = courses.find(c=>c.maMH===sec.maMH);
                const teacher = teachers.find(t=>t.maGV===sec.maGV);
                return (
                  <tr key={sec.maLHP} className="hover:bg-muted/20 transition-colors">
                    <td className="px-3 py-2.5 text-foreground font-semibold text-[12px]">{sec.maLHP}</td>
                    <td className="px-3 py-2.5">
                      <p className="text-foreground text-[12px]">{sec.maMH}</p>
                      {course && <p className="text-muted-foreground text-[10px]">{course.tenMH}</p>}
                    </td>
                    <td className="px-3 py-2.5">
                      <span className="text-muted-foreground text-[11px]">{sec.maNganh || "—"}</span>
                    </td>
                    <td className="px-3 py-2.5">
                      <p className="text-muted-foreground text-[12px]">{sec.maGV || "—"}</p>
                      {teacher && <p className="text-muted-foreground text-[10px]">{teacher.hoTen}</p>}
                    </td>
                    <td className="px-3 py-2.5 text-muted-foreground text-[12px]">{sec.phongHoc || "—"}</td>
                    <td className="px-3 py-2.5">
                      {sec.thu && <p className="text-muted-foreground text-[11px]">Thứ {sec.thu}: Tiết {sec.tietHoc}</p>}
                    </td>
                    <td className="px-3 py-2.5">
                      {sec.isRetake ? <span className="px-2 py-0.5 bg-orange-100 text-orange-700 rounded-full text-[10px] font-medium">Học lại</span> : <span className="text-muted-foreground text-[11px]">—</span>}
                    </td>
                    <td className="px-3 py-2.5">
                      <div className="flex items-center gap-1.5">
                        <span className="text-foreground text-[12px]">{sec.siSoHienTai??0}/{sec.siSoToiDa??0}</span>
                        <div className="h-1.5 w-12 bg-muted rounded-full overflow-hidden">
                          <div className={`h-full rounded-full ${pct>=90?"bg-red-500":pct>=70?"bg-amber-500":"bg-emerald-500"}`} style={{width:`${pct}%`}} />
                        </div>
                      </div>
                    </td>
                    <td className="px-3 py-2.5">
                      <span className={`px-2 py-0.5 rounded-full font-medium text-[11px] ${locked?"bg-muted text-muted-foreground":"bg-emerald-100 text-emerald-700"}`}>
                        {locked ? "Đóng" : "Mở"}
                      </span>
                    </td>
                    <td className="px-3 py-2.5">
                      <div className="flex items-center gap-2">
                        <button onClick={()=>openEdit(sec)} className="flex items-center gap-1 text-primary hover:underline text-[11px]"><Pencil className="w-3 h-3" />Sửa</button>
                        {!locked && <button onClick={()=>handleCloseSection(sec.maLHP)} className="text-amber-600 hover:text-amber-700 text-[11px]">Đóng</button>}
                        <button onClick={()=>handleDelete(sec.maLHP)} className="flex items-center gap-1 text-red-600 hover:underline text-[11px]"><Trash2 className="w-3 h-3" />Xóa</button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
          {filtered.length === 0 && (
            <div className="py-10 text-center text-muted-foreground text-[13px]">Không có lớp học phần nào</div>
          )}
        </div>
      )}
    </div>
  );
}

// ─── Timetable View ────────────────────────────────────────────────────────────

const TT_DAYS = [2, 3, 4, 5, 6, 7];
const TT_DAY_LABELS: Record<number, string> = { 2:"Thứ 2", 3:"Thứ 3", 4:"Thứ 4", 5:"Thứ 5", 6:"Thứ 6", 7:"Thứ 7" };
const TT_PERIODS = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10];
const TT_PERIOD_TIMES: Record<number, string> = {
  1:"07:00", 2:"08:00", 3:"09:00", 4:"10:00", 5:"11:00",
  6:"12:30", 7:"13:30", 8:"14:30", 9:"15:30", 10:"16:30",
};
const TT_COLORS = [
  "bg-violet-100 text-violet-800 border-violet-300", "bg-blue-100 text-blue-800 border-blue-300",
  "bg-emerald-100 text-emerald-800 border-emerald-300", "bg-amber-100 text-amber-800 border-amber-300",
  "bg-rose-100 text-rose-800 border-rose-300", "bg-cyan-100 text-cyan-800 border-cyan-300",
];
const defaultSessionForm = { maLHP: "", dayIndex: 2, period: "1-3", room: "", weeks: "1-15", semester: "" };

export function TimetableView() {
  const [semesters, setSemesters] = useState<SemesterDTO[]>([]);
  const [sections, setSections] = useState<ClassSectionDTO[]>([]);
  const [semFilter, setSemFilter] = useState("");
  const [sessions, setSessions] = useState<ScheduleSessionDTO[]>([]);
  const [loading, setLoading] = useState(true);
  const [showAdd, setShowAdd] = useState(false);
  const [form, setForm] = useState({ ...defaultSessionForm });
  const [saving, setSaving] = useState(false);
  const [editId, setEditId] = useState<number | null>(null);

  useEffect(() => {
    (async () => {
      try {
        const [sems, cur] = await Promise.all([semesterAPI.getAll(), semesterAPI.getCurrent()]);
        setSemesters(sems);
        const code = cur?.code ?? sems[0]?.code ?? "";
        setSemFilter(code);
        setForm(f => ({ ...f, semester: code }));
      } catch (e) { console.error(e); } finally { setLoading(false); }
    })();
  }, []);

  useEffect(() => {
    if (semFilter) { loadSessions(); loadSections(); }
  }, [semFilter]);

  const loadSections = async () => {
    try { const data = await classSectionAPI.getAll({ maHK: semFilter }); setSections(data); } catch {}
  };

  const loadSessions = async () => {
    setLoading(true);
    try {
      const data = await scheduleAPI.getSessions({ semester: semFilter });
      setSessions(data);
    } catch (e) { console.error(e); } finally { setLoading(false); }
  };

  const { starts, occupied } = useMemo(() => {
    const starts = new Map<string, { session: ScheduleSessionDTO; numPeriods: number; colorIdx: number }>();
    const occupied = new Set<string>();
    sessions.forEach((session, idx) => {
      const dayIdx = session.dayIndex ?? 0;
      const parts = (session.period ?? "").split("-").map(Number).filter(n => !isNaN(n) && n > 0);
      const startP = parts[0] ?? 0;
      const endP = parts[1] ?? startP;
      if (!startP || !dayIdx) return;
      const key = `${dayIdx}:${startP}`;
      if (!starts.has(key)) {
        starts.set(key, { session, numPeriods: endP - startP + 1, colorIdx: idx % TT_COLORS.length });
        for (let p = startP + 1; p <= endP; p++) occupied.add(`${dayIdx}:${p}`);
      }
    });
    return { starts, occupied };
  }, [sessions]);

  const openAdd = () => { setEditId(null); setForm({ ...defaultSessionForm, semester: semFilter }); setShowAdd(true); };
  const openEdit = (s: ScheduleSessionDTO) => {
    setEditId(s.id ?? null);
    setForm({ maLHP: s.maLHP ?? "", dayIndex: s.dayIndex ?? 2, period: s.period ?? "1-3", room: s.room ?? "", weeks: s.weeks ?? "1-15", semester: semFilter });
    setShowAdd(true);
  };

  const handleSave = async () => {
    if (!form.maLHP) { toast.error("Chọn lớp học phần"); return; }
    setSaving(true);
    try {
      const sec = sections.find(s => s.maLHP === form.maLHP);
      const payload: Partial<ScheduleSessionDTO> = {
        maLHP: form.maLHP, dayIndex: Number(form.dayIndex),
        dayOfWeek: TT_DAY_LABELS[Number(form.dayIndex)],
        period: form.period, room: form.room, weeks: form.weeks,
        semester: form.semester || semFilter,
        course: sec?.maMH, teacher: sec?.maGV, teacherId: sec?.maGV,
      };
      if (editId != null) { await scheduleAPI.updateSession(editId, payload); toast.success("Cập nhật TKB thành công"); }
      else { await scheduleAPI.createSession(payload); toast.success("Thêm buổi học thành công"); }
      setShowAdd(false); loadSessions();
    } catch (e: any) { toast.error(e.message ?? "Lỗi khi lưu"); }
    finally { setSaving(false); }
  };

  const handleDelete = async (id: number) => {
    if (!confirm("Xóa buổi học này?")) return;
    try { await scheduleAPI.deleteSession(id); toast.success("Đã xóa"); loadSessions(); }
    catch (e: any) { toast.error(e.message ?? "Lỗi khi xóa"); }
  };

  const fldCls = "w-full px-2.5 py-1.5 bg-background border border-border rounded-lg text-foreground focus:outline-none focus:ring-1 focus:ring-ring";

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h2 style={{ fontSize: "16px", fontWeight: 700 }} className="text-foreground">Thời khóa biểu — Phòng Đào tạo sắp xếp</h2>
        <div className="flex gap-2">
          <select value={semFilter} onChange={e => { setSemFilter(e.target.value); setForm(f => ({ ...f, semester: e.target.value })); }} className="px-2.5 py-1.5 bg-background border border-border rounded-lg text-foreground" style={{ fontSize: "12px" }}>
            {[...semesters].reverse().map(s => <option key={s.id} value={s.code}>{s.name}</option>)}
          </select>
          <button onClick={openAdd} className="flex items-center gap-1.5 px-3 py-1.5 bg-primary text-primary-foreground rounded-lg hover:opacity-90" style={{ fontSize: "12px", fontWeight: 600 }}>
            <Plus className="w-3.5 h-3.5" /> Thêm buổi học
          </button>
        </div>
      </div>

      {showAdd && (
        <div className="bg-card border border-border rounded-xl p-4">
          <h3 style={{ fontSize: "13px", fontWeight: 600 }} className="text-foreground mb-3">{editId ? "Chỉnh sửa buổi học" : "Thêm buổi học vào TKB"}</h3>
          <div className="grid grid-cols-3 gap-3">
            <div>
              <label style={{ fontSize: "11px", fontWeight: 500 }} className="text-muted-foreground block mb-1">Lớp học phần</label>
              <select value={form.maLHP} onChange={e => setForm(f => ({ ...f, maLHP: e.target.value }))} className={fldCls} style={{ fontSize: "12px" }}>
                <option value="">— Chọn lớp —</option>
                {sections.map(s => <option key={s.maLHP} value={s.maLHP}>{s.maLHP} – {s.maMH}</option>)}
              </select>
            </div>
            <div>
              <label style={{ fontSize: "11px", fontWeight: 500 }} className="text-muted-foreground block mb-1">Thứ</label>
              <select value={form.dayIndex} onChange={e => setForm(f => ({ ...f, dayIndex: Number(e.target.value) }))} className={fldCls} style={{ fontSize: "12px" }}>
                {TT_DAYS.map(d => <option key={d} value={d}>{TT_DAY_LABELS[d]}</option>)}
              </select>
            </div>
            <div>
              <label style={{ fontSize: "11px", fontWeight: 500 }} className="text-muted-foreground block mb-1">Tiết (vd: 1-3)</label>
              <input value={form.period} onChange={e => setForm(f => ({ ...f, period: e.target.value }))} className={fldCls} style={{ fontSize: "12px" }} placeholder="1-3" />
            </div>
            <div>
              <label style={{ fontSize: "11px", fontWeight: 500 }} className="text-muted-foreground block mb-1">Phòng học</label>
              <input value={form.room} onChange={e => setForm(f => ({ ...f, room: e.target.value }))} className={fldCls} style={{ fontSize: "12px" }} placeholder="A101" />
            </div>
            <div>
              <label style={{ fontSize: "11px", fontWeight: 500 }} className="text-muted-foreground block mb-1">Tuần dạy</label>
              <input value={form.weeks} onChange={e => setForm(f => ({ ...f, weeks: e.target.value }))} className={fldCls} style={{ fontSize: "12px" }} placeholder="1-15" />
            </div>
          </div>
          <div className="flex gap-2 mt-3">
            <button onClick={handleSave} disabled={saving} className="px-3 py-1.5 bg-primary text-primary-foreground rounded-lg hover:opacity-90 disabled:opacity-50" style={{ fontSize: "12px", fontWeight: 600 }}>
              {saving ? "Đang lưu..." : editId ? "Cập nhật" : "Thêm vào TKB"}
            </button>
            <button onClick={() => setShowAdd(false)} className="px-3 py-1.5 bg-muted text-muted-foreground rounded-lg" style={{ fontSize: "12px" }}>Hủy</button>
          </div>
        </div>
      )}

      {loading ? <Spinner /> : (
        <>
          <div className="bg-card rounded-xl border border-border overflow-auto">
            <table className="w-full border-collapse min-w-[700px]">
              <thead>
                <tr className="bg-muted/40">
                  <th className="px-2 py-2.5 text-left text-muted-foreground font-medium border-r border-border w-20" style={{ fontSize: "11px" }}>Tiết</th>
                  {TT_DAYS.map(d => (
                    <th key={d} className="px-3 py-2.5 text-center text-foreground font-semibold border-r border-border last:border-r-0" style={{ fontSize: "12px" }}>{TT_DAY_LABELS[d]}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {TT_PERIODS.map(p => (
                  <tr key={p} className="border-t border-border hover:bg-muted/10">
                    <td className="px-2 py-1.5 border-r border-border bg-muted/20 text-center">
                      <div style={{ fontSize: "11px", fontWeight: 600 }} className="text-foreground">T{p}</div>
                      <div style={{ fontSize: "9px" }} className="text-muted-foreground">{TT_PERIOD_TIMES[p]}</div>
                    </td>
                    {TT_DAYS.map(d => {
                      const key = `${d}:${p}`;
                      if (occupied.has(key)) return null;
                      const cell = starts.get(key);
                      if (!cell) return <td key={d} className="border-r border-border last:border-r-0 p-1 min-w-[110px]" />;
                      const { session, numPeriods, colorIdx } = cell;
                      return (
                        <td key={d} rowSpan={numPeriods} className="border-r border-border last:border-r-0 p-1 align-top min-w-[110px]">
                          <div className={`rounded-lg p-1.5 border ${TT_COLORS[colorIdx]}`} style={{ minHeight: `${numPeriods * 40}px` }}>
                            <div className="flex items-start justify-between gap-1">
                              <p style={{ fontSize: "11px", fontWeight: 700 }}>{session.maLHP}</p>
                              <div className="flex gap-0.5 shrink-0">
                                <button onClick={() => openEdit(session)} className="opacity-50 hover:opacity-100"><Pencil className="w-3 h-3" /></button>
                                <button onClick={() => session.id != null && handleDelete(session.id)} className="opacity-50 hover:opacity-100 hover:text-red-600"><X className="w-3 h-3" /></button>
                              </div>
                            </div>
                            <p style={{ fontSize: "10px" }} className="opacity-80 truncate">{session.course}</p>
                            <p style={{ fontSize: "10px" }} className="opacity-70">{session.teacher}</p>
                            <p style={{ fontSize: "10px" }} className="opacity-60">{session.room}</p>
                          </div>
                        </td>
                      );
                    })}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {sessions.length === 0 && (
            <div className="py-10 text-center text-muted-foreground" style={{ fontSize: "13px" }}>
              Chưa có buổi học nào. Bấm "Thêm buổi học" để sắp xếp thời khóa biểu.
            </div>
          )}

          {sessions.length > 0 && (
            <div className="bg-card rounded-xl border border-border overflow-hidden">
              <div className="px-4 py-2.5 border-b border-border bg-muted/20">
                <p style={{ fontSize: "12px", fontWeight: 600 }} className="text-foreground">Danh sách TKB ({sessions.length})</p>
              </div>
              <table className="w-full" style={{ fontSize: "12px" }}>
                <thead><tr className="border-b border-border">
                  {["Lớp HP", "Môn học", "GV", "Thứ", "Tiết", "Phòng", "Tuần", ""].map(h => (
                    <th key={h} className="px-3 py-2 text-left text-muted-foreground font-medium" style={{ fontSize: "11px" }}>{h}</th>
                  ))}
                </tr></thead>
                <tbody className="divide-y divide-border/50">
                  {sessions.map(s => (
                    <tr key={s.id} className="hover:bg-muted/20">
                      <td className="px-3 py-2 font-mono text-primary font-semibold" style={{ fontSize: "11px" }}>{s.maLHP}</td>
                      <td className="px-3 py-2 text-foreground truncate max-w-[120px]">{s.course}</td>
                      <td className="px-3 py-2 text-muted-foreground">{s.teacher}</td>
                      <td className="px-3 py-2 text-muted-foreground">{TT_DAY_LABELS[s.dayIndex ?? 0] ?? "—"}</td>
                      <td className="px-3 py-2 text-muted-foreground">{s.period}</td>
                      <td className="px-3 py-2 text-muted-foreground">{s.room}</td>
                      <td className="px-3 py-2 text-muted-foreground">{s.weeks}</td>
                      <td className="px-3 py-2">
                        <div className="flex gap-2">
                          <button onClick={() => openEdit(s)} className="text-primary hover:underline flex items-center gap-1" style={{ fontSize: "11px" }}><Pencil className="w-3 h-3" />Sửa</button>
                          <button onClick={() => s.id != null && handleDelete(s.id)} className="text-red-600 hover:underline flex items-center gap-1" style={{ fontSize: "11px" }}><X className="w-3 h-3" />Xóa</button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </>
      )}
    </div>
  );
}

// ─── Registration Overview ─────────────────────────────────────────────────────

export function RegistrationOverview() {
  const [semesters, setSemesters] = useState<SemesterDTO[]>([]);
  const [semFilter, setSemFilter] = useState("");
  const [sections, setSections] = useState<ClassSectionDTO[]>([]);
  const [totalStudents, setTotalStudents] = useState(0);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    (async () => {
      try {
        const [sems, cur, stats] = await Promise.all([semesterAPI.getAll(), semesterAPI.getCurrent(), dashboardAPI.getStats()]);
        setSemesters(sems);
        setTotalStudents(stats?.totalStudents ?? 0);
        setSemFilter(cur?.code ?? "");
      } catch (e) { console.error(e); } finally { setLoading(false); }
    })();
  }, []);

  useEffect(() => {
    if (semFilter) loadSections();
  }, [semFilter]);

  const loadSections = async () => {
    setLoading(true);
    try {
      const data = await classSectionAPI.getAll({ maHK: semFilter });
      setSections(data);
    } catch (e) { console.error(e); } finally { setLoading(false); }
  };

  const registeredStudents = sections.reduce((sum, s) => sum + (s.siSoHienTai ?? 0), 0);
  const openSections = sections.filter(s => !s.gradesLocked).length;
  const registerOnBehalf = async (maLHP: string) => {
    const maSV = window.prompt(`Nhập mã sinh viên cần đăng ký lớp ${maLHP}:`)?.trim();
    if (!maSV) return;
    try {
      await registrationAPI.registerOnBehalf(maSV, maLHP);
      toast.success(`Đã đăng ký ${maSV} vào lớp ${maLHP}; học phí đã trừ từ ví sinh viên.`);
      await loadSections();
    } catch (e: any) {
      toast.error(e.message ?? "Không thể đăng ký hộ sinh viên");
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h2 style={{ fontSize: "16px", fontWeight: 700 }} className="text-foreground">Theo dõi đăng ký học phần</h2>
        <select value={semFilter} onChange={e => setSemFilter(e.target.value)} className="px-2.5 py-1.5 bg-background border border-border rounded-lg text-foreground" style={{ fontSize: "12px" }}>
          {[...semesters].reverse().map(s => <option key={s.id} value={s.code}>{s.name}</option>)}
        </select>
      </div>

      <div className="grid grid-cols-3 gap-4">
        {[
          { label: "Sinh viên đã đăng ký", val: registeredStudents, total: totalStudents, color: "bg-blue-500" },
          { label: "Lớp học phần", val: sections.length, total: sections.length, color: "bg-violet-500" },
          { label: "Lớp học phần mở", val: openSections, total: sections.length, color: "bg-emerald-500" },
        ].map(s => (
          <div key={s.label} className="bg-card border border-border rounded-xl p-4">
            <p style={{ fontSize: "12px" }} className="text-muted-foreground">{s.label}</p>
            <p style={{ fontSize: "28px", fontWeight: 800 }} className="text-foreground">{s.val}</p>
            <div className="mt-2 h-1.5 bg-muted rounded-full overflow-hidden">
              <div className={`h-full rounded-full ${s.color}`} style={{ width: s.total > 0 ? `${(s.val / s.total) * 100}%` : "0%" }} />
            </div>
          </div>
        ))}
      </div>

      {loading ? <Spinner /> : (
        <div className="bg-card rounded-xl border border-border overflow-hidden">
          <div className="px-4 py-3 border-b border-border">
            <h3 style={{ fontSize: "13px", fontWeight: 600 }} className="text-foreground">Tỷ lệ đăng ký theo lớp học phần</h3>
          </div>
          <div className="divide-y divide-border">
            {sections.map(sec => {
              const pct = sec.siSoToiDa ? Math.round(((sec.siSoHienTai ?? 0) / sec.siSoToiDa) * 100) : 0;
              return (
                <div key={sec.maLHP} className="px-4 py-3 flex items-center gap-4">
                  <div className="w-24 shrink-0">
                    <p style={{ fontSize: "12px", fontWeight: 600 }} className="text-foreground">{sec.maLHP}</p>
                  </div>
                  <div className="flex-1 min-w-0">
                    <p style={{ fontSize: "11px" }} className="text-muted-foreground truncate">{sec.maMH}</p>
                    <div className="mt-1 h-1.5 bg-muted rounded-full overflow-hidden">
                      <div className={`h-full rounded-full transition-all ${pct >= 90 ? "bg-red-500" : pct >= 70 ? "bg-amber-500" : "bg-emerald-500"}`} style={{ width: `${pct}%` }} />
                    </div>
                  </div>
                  <div className="text-right shrink-0">
                    <span style={{ fontSize: "12px", fontWeight: 600 }} className="text-foreground">{sec.siSoHienTai ?? 0}/{sec.siSoToiDa ?? 0}</span>
                    <p style={{ fontSize: "10px" }} className="text-muted-foreground">{pct}%</p>
                  </div>
                  <button onClick={() => registerOnBehalf(sec.maLHP)}
                    className="shrink-0 px-2.5 py-1 rounded border border-primary/30 text-primary hover:bg-primary/10"
                    style={{ fontSize: "11px" }}>Đăng ký hộ</button>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}

// ─── Grade Oversight ───────────────────────────────────────────────────────────

type GradeEditRow = { maSV: string; hoTen: string; diemQT: string; diemThi: string; originalThi: string; };

export function GradeOversight() {
  const [semesters, setSemesters] = useState<SemesterDTO[]>([]);
  const [semFilter, setSemFilter] = useState("");
  const [sections, setSections] = useState<ClassSectionDTO[]>([]);
  const [gradesMap, setGradesMap] = useState<Record<string, GradeDTO[]>>({});
  const [loading, setLoading] = useState(true);
  // Grade edit modal
  const [editSection, setEditSection] = useState<ClassSectionDTO | null>(null);
  const [editRows, setEditRows] = useState<GradeEditRow[]>([]);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    (async () => {
      try {
        const sems = await semesterAPI.getAll();
        const cur = sems.find(s => s.current && s.status !== "closed");
        setSemesters(sems);
        setSemFilter(cur?.code ?? "");
      } catch (e) { console.error(e); } finally { setLoading(false); }
    })();
  }, []);

  useEffect(() => { if (semFilter) loadSections(); }, [semFilter]);

  const loadSections = async () => {
    setLoading(true);
    try {
      const data = await classSectionAPI.getAll({ maHK: semFilter });
      setSections(data);
      const entries = await Promise.all(data.map(async sec => {
        try { return [sec.maLHP, await gradeAPI.getByClass(sec.maLHP)] as [string, GradeDTO[]]; }
        catch { return [sec.maLHP, []] as [string, GradeDTO[]]; }
      }));
      setGradesMap(Object.fromEntries(entries));
    } catch (e) { console.error(e); } finally { setLoading(false); }
  };

  const handleLockGrades = async (maLHP: string) => {
    try { await gradeAPI.lock(maLHP); toast.success(`Đã khóa điểm quá trình lớp ${maLHP}`); loadSections(); }
    catch (e) { console.error(e); toast.error("Có lỗi xảy ra"); }
  };

  const handleUnlockGrades = async (maLHP: string) => {
    if (!confirm(`Mở khóa điểm quá trình lớp ${maLHP}? Giảng viên có thể sửa điểm lại.`)) return;
    try { await gradeAPI.unlock(maLHP); toast.success(`Đã mở khóa điểm quá trình lớp ${maLHP}`); loadSections(); }
    catch (e) { console.error(e); toast.error("Có lỗi xảy ra"); }
  };

  const openGradeEdit = async (sec: ClassSectionDTO) => {
    setEditRows([]);
    setEditSection(sec);
    try {
      const [regs, grades] = await Promise.all([
        registrationAPI.getByClass(sec.maLHP),
        gradeAPI.getByClass(sec.maLHP),
      ]);
      const gradeByMaSV: Record<string, GradeDTO> = {};
      grades.forEach(g => { if (g.maSV) gradeByMaSV[g.maSV] = g; });
      const rows: GradeEditRow[] = await Promise.all(regs.map(async r => {
        let hoTen = r.maSV ?? "";
        try { const sv = await studentAPI.getById(r.maSV!); hoTen = sv.hoTen; } catch {}
        const g = gradeByMaSV[r.maSV!];
        return { maSV: r.maSV!, hoTen, diemQT: g?.diemQT != null ? String(g.diemQT) : "", diemThi: g?.diemThi != null ? String(g.diemThi) : "", originalThi: g?.diemThi != null ? String(g.diemThi) : "" };
      }));
      setEditRows(rows);
    } catch (e) { console.error(e); toast.error("Không tải được danh sách điểm"); }
  };

  const handleSaveGrades = async () => {
    if (!editSection) return;
    setSaving(true);
    try {
      const grades = editRows.filter(r=>r.diemThi!==r.originalThi).map(r => ({maSV:r.maSV,diemThi:r.diemThi.trim() === "" ? null : Number(r.diemThi)}));
      if (!grades.length) { toast.info("Chưa có thay đổi điểm thi"); return; }
      if (grades.some(r=>r.diemThi!==null && (!Number.isFinite(r.diemThi)||r.diemThi<0||r.diemThi>10))) throw new Error("Điểm thi phải từ 0 đến 10");
      await gradeAPI.saveExam(editSection.maLHP, grades);
      toast.success("Lưu điểm thành công");
      setEditSection(null);
      loadSections();
    } catch (e: any) { toast.error(e.message ?? "Có lỗi xảy ra"); }
    finally { setSaving(false); }
  };

  const currentSemester = semesters.some(s=>s.code===semFilter && s.current && s.status!=="closed");
  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h2 style={{ fontSize: "16px", fontWeight: 700 }} className="text-foreground">Quản lý điểm thi kết thúc học phần</h2>
        <select value={semFilter} onChange={e => setSemFilter(e.target.value)} className="px-2.5 py-1.5 bg-background border border-border rounded-lg text-foreground" style={{ fontSize: "12px" }}>
          <option value="" disabled>Chọn học kỳ</option>
          {[...semesters].reverse().map(s => <option key={s.id} value={s.code}>{s.name} {s.academicYear ?? ""} {s.current ? "(Hiện hành)" : ""}</option>)}
        </select>
      </div>

      {loading ? <Spinner /> : (
        <div className="bg-card rounded-xl border border-border overflow-hidden">
          <table className="w-full">
            <thead>
              <tr className="border-b border-border bg-muted/30">
                {["Lớp HP", "Môn học", "Giảng viên", "SV", "ĐQT", "ĐThi", "Khóa quá trình", "Hành động"].map(h => (
                  <th key={h} className="px-3 py-2.5 text-left text-muted-foreground font-medium" style={{ fontSize: "11px" }}>{h}</th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {sections.map(sec => {
                const grades = gradesMap[sec.maLHP] ?? [];
                const hasQT = grades.filter(g => g.diemQT != null).length;
                const hasThi = grades.filter(g => g.diemThi != null).length;
                const locked = sec.gradesLocked;
                return (
                  <tr key={sec.maLHP} className="hover:bg-muted/20">
                    <td className="px-3 py-2.5 text-foreground" style={{ fontSize: "12px", fontWeight: 600 }}>{sec.maLHP}</td>
                    <td className="px-3 py-2.5 text-muted-foreground" style={{ fontSize: "12px" }}>{sec.tenMH ?? sec.maMH}</td>
                    <td className="px-3 py-2.5 text-muted-foreground" style={{ fontSize: "12px" }}>{sec.tenGV ?? sec.maGV}</td>
                    <td className="px-3 py-2.5 text-center text-foreground" style={{ fontSize: "12px" }}>{sec.siSoHienTai ?? 0}</td>
                    <td className="px-3 py-2.5">
                      <div className="flex items-center gap-1.5">
                        <div className="h-1.5 w-14 bg-muted rounded-full overflow-hidden">
                          <div className="h-full bg-blue-500 rounded-full" style={{ width: grades.length ? `${(hasQT/grades.length)*100}%` : "0%" }} />
                        </div>
                        <span style={{ fontSize: "11px" }} className="text-muted-foreground">{hasQT}/{sec.siSoHienTai ?? 0}</span>
                      </div>
                    </td>
                    <td className="px-3 py-2.5">
                      <div className="flex items-center gap-1.5">
                        <div className="h-1.5 w-14 bg-muted rounded-full overflow-hidden">
                          <div className="h-full bg-emerald-500 rounded-full" style={{ width: grades.length ? `${(hasThi/grades.length)*100}%` : "0%" }} />
                        </div>
                        <span style={{ fontSize: "11px" }} className="text-muted-foreground">{hasThi}/{sec.siSoHienTai ?? 0}</span>
                      </div>
                    </td>
                    <td className="px-3 py-2.5">
                      <span className={`px-2 py-0.5 rounded-full font-medium ${locked ? "bg-muted text-muted-foreground" : hasThi === (sec.siSoHienTai ?? 0) && hasThi > 0 ? "bg-emerald-100 text-emerald-700" : "bg-amber-100 text-amber-700"}`} style={{ fontSize: "11px" }}>
                        {locked ? "Đã khóa QT" : hasThi === (sec.siSoHienTai ?? 0) && hasThi > 0 ? "Đủ điểm" : "Chưa đủ"}
                      </span>
                    </td>
                    <td className="px-3 py-2.5">
                      <div className="flex items-center gap-1.5 flex-wrap">
                        <button disabled={!currentSemester} onClick={() => openGradeEdit(sec)} className="flex items-center gap-1 px-2 py-1 bg-blue-100 text-blue-700 hover:bg-blue-200 rounded-lg transition" style={{ fontSize: "11px", fontWeight: 600 }}>
                          <Pencil className="w-3 h-3" /> Nhập điểm thi
                        </button>
                        {!locked ? (
                          <button disabled={!currentSemester} onClick={() => handleLockGrades(sec.maLHP)} className="flex items-center gap-1 px-2 py-1 bg-rose-100 text-rose-700 hover:bg-rose-200 rounded-lg transition" style={{ fontSize: "11px", fontWeight: 600 }}>
                            <Lock className="w-3 h-3" /> Khóa QT
                          </button>
                        ) : (
                          <button disabled={!currentSemester} onClick={() => handleUnlockGrades(sec.maLHP)} className="flex items-center gap-1 px-2 py-1 bg-amber-100 text-amber-700 hover:bg-amber-200 rounded-lg transition" style={{ fontSize: "11px", fontWeight: 600 }}>
                            <LockOpen className="w-3 h-3" /> Mở khóa QT
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      {/* Grade Edit Modal */}
      {editSection && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
          <div className="bg-card rounded-xl border border-border shadow-xl w-full max-w-2xl max-h-[90vh] flex flex-col">
            <div className="flex items-center justify-between px-5 py-4 border-b border-border">
              <div>
                <p style={{ fontSize: "15px", fontWeight: 700 }} className="text-foreground">Nhập điểm thi — {editSection.maLHP}</p>
                <p style={{ fontSize: "12px" }} className="text-muted-foreground">{editSection.tenMH ?? editSection.maMH} · {editSection.tenGV ?? editSection.maGV}</p>
              </div>
              <button onClick={() => setEditSection(null)} className="p-1.5 rounded-lg hover:bg-muted transition"><X className="w-4 h-4 text-muted-foreground" /></button>
            </div>
            <div className="overflow-auto flex-1">
              <table className="w-full">
                <thead className="sticky top-0 bg-muted/50">
                  <tr>
                    {["Mã SV", "Họ tên", "ĐQT (50%)", "ĐThi (50%)", "Tổng kết"].map(h => (
                      <th key={h} className="px-3 py-2 text-left text-muted-foreground font-medium" style={{ fontSize: "11px" }}>{h}</th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {editRows.map((row, i) => {
                    const qt = parseFloat(row.diemQT);
                    const thi = parseFloat(row.diemThi);
                    const tk = (!isNaN(qt) && !isNaN(thi)) ? (Math.round((qt * 0.5 + thi * 0.5)*10)/10).toFixed(1) : "—";
                    return (
                      <tr key={row.maSV} className="hover:bg-muted/20">
                        <td className="px-3 py-1.5 text-muted-foreground" style={{ fontSize: "12px" }}>{row.maSV}</td>
                        <td className="px-3 py-1.5 text-foreground" style={{ fontSize: "12px" }}>{row.hoTen}</td>
                        <td className="px-3 py-1.5">
                          <span className="text-muted-foreground">{row.diemQT || "Chưa đủ điểm"}</span>
                        </td>
                        <td className="px-3 py-1.5">
                          <input type="number" min="0" max="10" step="0.1" value={row.diemThi} placeholder="—"
                            onChange={e => { const r = [...editRows]; r[i] = { ...r[i], diemThi: e.target.value }; setEditRows(r); }}
                            className="w-16 px-2 py-1 bg-background border border-border rounded text-center text-foreground focus:outline-none focus:ring-1 focus:ring-primary" style={{ fontSize: "12px" }} />
                        </td>
                        <td className="px-3 py-1.5 text-foreground font-medium" style={{ fontSize: "12px" }}>{tk}</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
            <div className="px-5 py-3 border-t border-border flex justify-end gap-2">
              <button onClick={() => setEditSection(null)} className="px-4 py-1.5 border border-border rounded-lg text-foreground hover:bg-muted transition" style={{ fontSize: "13px" }}>Hủy</button>
              <button onClick={handleSaveGrades} disabled={saving || !editRows.some(r=>r.diemThi!==r.originalThi)} className="flex items-center gap-1.5 px-4 py-1.5 bg-primary text-primary-foreground rounded-lg hover:opacity-90 transition" style={{ fontSize: "13px", fontWeight: 600 }}>
                <Save className="w-3.5 h-3.5" /> {saving ? "Đang lưu..." : "Lưu điểm"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

// ─── Academic Warning ──────────────────────────────────────────────────────────

export function AcademicWarning() {
  const [warnedStudents, setWarnedStudents] = useState<StudentDTO[]>([]);
  const [allStudents, setAllStudents] = useState<StudentDTO[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => { loadStudents(); }, []);

  const loadStudents = async () => {
    try {
      const [warned, all] = await Promise.all([
        studentAPI.getAll({ status: "warned", page: 0, size: 100 }),
        studentAPI.getAll({ page: 0, size: 200 }),
      ]);
      const warnedList = warned.content ?? [];
      const allList = all.content ?? [];
      // Also include students with GPA < 2.0 that might not have status warned
      const lowGpa = allList.filter(s => (s.diemTBTichLuy ?? 99) < 2.0 && !warnedList.find(w => w.maSV === s.maSV));
      setWarnedStudents([...warnedList, ...lowGpa]);
      setAllStudents(allList);
    } catch (e) { console.error(e); } finally { setLoading(false); }
  };

  const atRisk = allStudents.filter(s => (s.diemTBTichLuy ?? 99) >= 2.0 && (s.diemTBTichLuy ?? 99) < 2.5 && !warnedStudents.find(w => w.maSV === s.maSV));

  return (
    <div className="space-y-4">
      <h2 style={{ fontSize: "16px", fontWeight: 700 }} className="text-foreground">Cảnh báo học tập</h2>

      <div className="grid grid-cols-3 gap-4">
        {[
          { label: "Bị cảnh báo", val: warnedStudents.length, color: "bg-red-100 text-red-700 border-red-200" },
          { label: "Có nguy cơ", val: atRisk.length, color: "bg-amber-100 text-amber-700 border-amber-200" },
          { label: "Tổng sinh viên", val: allStudents.length, color: "bg-card text-foreground border-border" },
        ].map(s => (
          <div key={s.label} className={`rounded-xl border p-4 ${s.color}`}>
            <p style={{ fontSize: "12px" }}>{s.label}</p>
            <p style={{ fontSize: "28px", fontWeight: 800 }}>{s.val}</p>
          </div>
        ))}
      </div>

      {loading ? <Spinner /> : (
        <div className="bg-card rounded-xl border border-border overflow-hidden">
          <div className="px-4 py-3 border-b border-border flex items-center gap-2">
            <AlertTriangle className="w-4 h-4 text-red-500" />
            <h3 style={{ fontSize: "13px", fontWeight: 600 }} className="text-foreground">Danh sách sinh viên bị cảnh báo</h3>
          </div>
          <table className="w-full">
            <thead>
              <tr className="border-b border-border bg-muted/30">
                {["MSSV", "Họ tên", "Lớp", "Khóa", "TC tích lũy", "GPA", "Trạng thái", "Hành động"].map(h => (
                  <th key={h} className="px-3 py-2.5 text-left text-muted-foreground font-medium" style={{ fontSize: "11px" }}>{h}</th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {[...warnedStudents, ...atRisk].map(s => {
                const gpa = s.diemTBTichLuy ?? 0;
                const isWarned = warnedStudents.find(w => w.maSV === s.maSV);
                return (
                  <tr key={s.maSV} className="hover:bg-muted/20">
                    <td className="px-3 py-2.5 text-foreground" style={{ fontSize: "12px", fontWeight: 600 }}>{s.maSV}</td>
                    <td className="px-3 py-2.5 text-foreground" style={{ fontSize: "12px" }}>{s.hoTen}</td>
                    <td className="px-3 py-2.5 text-muted-foreground" style={{ fontSize: "12px" }}>{s.maLop}</td>
                    <td className="px-3 py-2.5 text-muted-foreground" style={{ fontSize: "12px" }}>{s.khoaHoc}</td>
                    <td className="px-3 py-2.5 text-center" style={{ fontSize: "12px" }}>{s.tinChiTichLuy ?? 0}</td>
                    <td className="px-3 py-2.5">
                      <span className={`font-bold ${gpa < 2.0 ? "text-red-600" : "text-amber-600"}`} style={{ fontSize: "13px" }}>{gpa.toFixed(2)}</span>
                    </td>
                    <td className="px-3 py-2.5">
                      <span className={`px-2 py-0.5 rounded-full font-medium ${isWarned ? "bg-red-100 text-red-700" : "bg-amber-100 text-amber-700"}`} style={{ fontSize: "11px" }}>
                        {isWarned ? "Cảnh báo" : "Có nguy cơ"}
                      </span>
                    </td>
                    <td className="px-3 py-2.5">
                      <button onClick={() => toast.success(`Đã gửi thông báo cho ${s.hoTen}`)}
                        className="flex items-center gap-1 px-2.5 py-1 bg-blue-100 text-blue-700 hover:bg-blue-200 rounded-lg transition" style={{ fontSize: "11px" }}>
                        <Send className="w-3 h-3" /> Gửi TB
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}

// ─── Graduation Management ─────────────────────────────────────────────────────

export function GraduationManagement() {
  const [students, setStudents] = useState<StudentDTO[]>([]);
  const [loading, setLoading] = useState(true);
  const [cohortFilter, setCohortFilter] = useState<number | "">("");

  useEffect(() => { loadStudents(); }, []);

  const loadStudents = async () => {
    try {
      const result = await studentAPI.getAll({ page: 0, size: 200 });
      const list = result.content ?? [];
      setStudents(list);
      // Set default cohort filter to earliest cohort
      const cohorts = [...new Set(list.map(s => s.khoaHoc).filter(Boolean) as number[])].sort((a, b) => a - b);
      if (cohorts.length > 0) setCohortFilter(cohorts[0]);
    } catch (e) { console.error(e); } finally { setLoading(false); }
  };

  const cohorts = [...new Set(students.map(s => s.khoaHoc).filter(Boolean) as number[])].sort((a, b) => a - b);
  const candidates = cohortFilter ? students.filter(s => s.khoaHoc === cohortFilter) : students;
  const eligible = candidates.filter(s => (s.tinChiTichLuy ?? 0) >= 100 && (s.diemTBTichLuy ?? 0) >= 2.0 && s.trangThai === "active");
  const notEligible = candidates.filter(s => !eligible.includes(s));

  const gradeLabel = (gpa: number) =>
    gpa >= 3.6 ? "Xuất sắc" : gpa >= 3.2 ? "Giỏi" : gpa >= 2.5 ? "Khá" : gpa >= 2.0 ? "Trung bình" : "Không đạt";

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h2 style={{ fontSize: "16px", fontWeight: 700 }} className="text-foreground">Xét tốt nghiệp</h2>
        <select value={cohortFilter} onChange={e => setCohortFilter(e.target.value ? +e.target.value : "")} className="px-2.5 py-1.5 bg-background border border-border rounded-lg text-foreground" style={{ fontSize: "12px" }}>
          <option value="">Tất cả khóa</option>
          {cohorts.map(c => <option key={c} value={c}>Khóa {c}</option>)}
        </select>
      </div>

      <div className="grid grid-cols-3 gap-4">
        {[
          { label: "Ứng viên", val: candidates.length, color: "text-foreground" },
          { label: "Đủ điều kiện tốt nghiệp", val: eligible.length, color: "text-emerald-600" },
          { label: "Chưa đủ điều kiện", val: notEligible.length, color: "text-red-600" },
        ].map(s => (
          <div key={s.label} className="bg-card border border-border rounded-xl p-4">
            <p style={{ fontSize: "12px" }} className="text-muted-foreground">{s.label}</p>
            <p style={{ fontSize: "28px", fontWeight: 800 }} className={s.color}>{s.val}</p>
          </div>
        ))}
      </div>

      {loading ? <Spinner /> : (
        <div className="bg-card rounded-xl border border-border overflow-hidden">
          <div className="px-4 py-3 border-b border-border flex items-center gap-2">
            <GraduationCap className="w-4 h-4 text-emerald-500" />
            <h3 style={{ fontSize: "13px", fontWeight: 600 }} className="text-foreground">Danh sách xét tốt nghiệp{cohortFilter ? ` — Khóa ${cohortFilter}` : ""}</h3>
          </div>
          <table className="w-full">
            <thead>
              <tr className="border-b border-border bg-muted/30">
                {["MSSV", "Họ tên", "Lớp", "TC tích lũy", "TC yêu cầu", "GPA", "Xếp loại", "Kết quả"].map(h => (
                  <th key={h} className="px-3 py-2.5 text-left text-muted-foreground font-medium" style={{ fontSize: "11px" }}>{h}</th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {candidates.map(s => {
                const reqCredits = 100;
                const gpa = s.diemTBTichLuy ?? 0;
                const credits = s.tinChiTichLuy ?? 0;
                const ok = credits >= reqCredits && gpa >= 2.0 && s.trangThai === "active";
                return (
                  <tr key={s.maSV} className="hover:bg-muted/20">
                    <td className="px-3 py-2.5 text-foreground" style={{ fontSize: "12px", fontWeight: 600 }}>{s.maSV}</td>
                    <td className="px-3 py-2.5 text-foreground" style={{ fontSize: "12px" }}>{s.hoTen}</td>
                    <td className="px-3 py-2.5 text-muted-foreground" style={{ fontSize: "12px" }}>{s.maLop}</td>
                    <td className={`px-3 py-2.5 text-center font-semibold ${credits >= reqCredits ? "text-emerald-600" : "text-red-600"}`} style={{ fontSize: "12px" }}>{credits}</td>
                    <td className="px-3 py-2.5 text-center text-muted-foreground" style={{ fontSize: "12px" }}>{reqCredits}</td>
                    <td className="px-3 py-2.5">
                      <span className={`font-bold ${gpa >= 2.0 ? "text-emerald-600" : "text-red-600"}`} style={{ fontSize: "13px" }}>{gpa.toFixed(2)}</span>
                    </td>
                    <td className="px-3 py-2.5 text-muted-foreground" style={{ fontSize: "12px" }}>{gradeLabel(gpa)}</td>
                    <td className="px-3 py-2.5">
                      <span className={`px-2 py-0.5 rounded-full font-medium ${ok ? "bg-emerald-100 text-emerald-700" : "bg-red-100 text-red-700"}`} style={{ fontSize: "11px" }}>
                        {ok ? "✓ Đủ điều kiện" : "✗ Chưa đủ"}
                      </span>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}

// ─── Exam Management ───────────────────────────────────────────────────────────

const EMPTY_EXAM_FORM = { maLHP: "", course: "", date: "", time: "07:00", endTime: "09:00", room: "", supervisor: "", type: "Tự luận", duration: "90 phút" };

export function ExamManagement() {
  const [semesters, setSemesters] = useState<SemesterDTO[]>([]);
  const [semFilter, setSemFilter] = useState("");
  const [exams, setExams] = useState<ExamScheduleDTO[]>([]);
  const [sections, setSections] = useState<ClassSectionDTO[]>([]);
  const [loading, setLoading] = useState(true);
  const [showAdd, setShowAdd] = useState(false);
  const [editExam, setEditExam] = useState<ExamScheduleDTO | null>(null);
  const [form, setForm] = useState({ ...EMPTY_EXAM_FORM });
  const [rooms, setRooms] = useState<RoomDTO[]>([]);
  const [teachers, setTeachers] = useState<TeacherDTO[]>([]);
  const [allCourses, setAllCourses] = useState<CourseDTO[]>([]);
  const [allFaculties, setAllFaculties] = useState<FacultyDTO[]>([]);

  useEffect(() => {
    (async () => {
      try {
        const [sems, cur, roomData, teacherData, courseData, facData] = await Promise.all([
          semesterAPI.getAll(), semesterAPI.getCurrent(),
          roomAPI.getAll().catch(() => [] as RoomDTO[]),
          teacherAPI.getAll({ size: 500 }).then(r => (r as any).content ?? r),
          courseAPI.getAll({ size: 500 }).then(r => (r as any).content ?? r).catch(() => [] as CourseDTO[]),
          facultyAPI.getAll().catch(() => [] as FacultyDTO[]),
        ]);
        setSemesters(sems);
        setSemFilter(cur?.code ?? (sems[0]?.code ?? ""));
        setRooms(Array.isArray(roomData) ? roomData : []);
        setTeachers(Array.isArray(teacherData) ? teacherData : []);
        setAllCourses(Array.isArray(courseData) ? courseData : []);
        setAllFaculties(Array.isArray(facData) ? facData : []);
      } catch (e) { console.error(e); } finally { setLoading(false); }
    })();
  }, []);

  useEffect(() => { if (semFilter) loadData(); }, [semFilter]);

  const loadData = async () => {
    setLoading(true);
    try {
      const [examData, secData] = await Promise.all([
        scheduleAPI.getExams({ semester: semFilter }),
        classSectionAPI.getAll({ maHK: semFilter }),
      ]);
      setExams(Array.isArray(examData) ? examData : []);
      setSections(Array.isArray(secData) ? secData : []);
    } catch (e) { console.error(e); } finally { setLoading(false); }
  };

  // ── Helper: kiểm tra trùng lịch thi ──
  const checkExamConflict = (formData: typeof EMPTY_EXAM_FORM | ExamScheduleDTO, skipId?: number) => {
    if (!formData.date || !formData.time) return null;
    const fd = formData as any;
    const d = fd.date, t = fd.time, et = fd.endTime ?? "09:00";
    for (const ex of exams) {
      if (skipId != null && ex.id === skipId) continue;
      if (!ex.date || ex.date !== d) continue;
      // Kiểm tra trùng giờ
      const et2 = ex.endTime ?? "09:00";
      if (t < et2 && (ex.time ?? "07:00") < et) {
        if (fd.supervisor && ex.supervisor === fd.supervisor)
          return `Cán bộ ${fd.supervisor} đã coi thi vào ${d} ${ex.time}–${et2} (lớp ${ex.maLHP ?? ex.classGroup})`;
        if (fd.room && ex.room === fd.room)
          return `Phòng ${fd.room} đã có lịch thi vào ${d} ${ex.time}–${et2} (lớp ${ex.maLHP ?? ex.classGroup})`;
        if (fd.maLHP && (ex.maLHP === fd.maLHP || ex.classGroup === fd.maLHP))
          return `Lớp ${fd.maLHP} đã có lịch thi vào ${d} ${ex.time}–${et2}`;
      }
    }
    return null;
  };

  const handleSave = async () => {
    if (!form.maLHP) { toast.error("Chọn lớp học phần"); return; }
    if (!form.date)  { toast.error("Nhập ngày thi"); return; }
    const conflict = checkExamConflict(form);
    if (conflict) { toast.error("❌ Trùng lịch! " + conflict); return; }
    const sec = sections.find(s => s.maLHP === form.maLHP);
    const payload = { ...form, course: sec?.tenMH ?? form.course, semester: semFilter };
    try {
      const saved = await scheduleAPI.createExam(payload);
      setExams(prev => [...prev, saved]);
      setForm({ ...EMPTY_EXAM_FORM });
      setShowAdd(false);
      toast.success("Đã thêm lịch thi");
    } catch (e: any) { toast.error(e.message); }
  };

  const handleUpdate = async () => {
    if (!editExam?.id) return;
    const conflict = checkExamConflict(editExam, editExam.id);
    if (conflict) { toast.error("❌ Trùng lịch! " + conflict); return; }
    try {
      const updated = await scheduleAPI.updateExam(editExam.id!, editExam);
      setExams(prev => prev.map(e => e.id === updated.id ? updated : e));
      setEditExam(null);
      toast.success("Đã cập nhật lịch thi");
    } catch (e: any) { toast.error(e.message); }
  };

  const handleDelete = async (id: number) => {
    if (!confirm("Xóa lịch thi này?")) return;
    try {
      await scheduleAPI.deleteExam(id);
      setExams(prev => prev.filter(e => e.id !== id));
      toast.success("Đã xóa lịch thi");
    } catch (e: any) {
      toast.error(e.message ?? "Lỗi khi xóa lịch thi");
    }
  };

  const ExamFormFields = ({ val, onChange }: { val: typeof EMPTY_EXAM_FORM | ExamScheduleDTO; onChange: (patch: any) => void }) => {
    // ── Lọc cán bộ coi thi theo hình thức thi ──
    const selectedSection = sections.find(s => s.maLHP === ((val as any).maLHP ?? ""));
    const selectedCourse = selectedSection ? allCourses.find(c => c.maMH === selectedSection.maMH) : undefined;
    const courseFacultyId = selectedCourse?.facultyId ?? selectedCourse?.faculty?.id;
    
    const examType = (val as any).type ?? "Tự luận";
    const isGeneralExam = examType === "Tự luận" || examType === "Trắc nghiệm";
    const isDaiCuong2 = selectedCourse?.loaiMon === "DAI_CUONG";
    
    const availableSupervisors = (isGeneralExam || isDaiCuong2)
      ? teachers
      : teachers.filter(t => {
          const tfid = t.faculty?.id;
          return tfid != null && courseFacultyId != null && tfid === courseFacultyId;
        });

    return (
    <div className="grid grid-cols-3 gap-3">
      <div>
        <label style={{ fontSize: "11px", fontWeight: 500 }} className="text-muted-foreground block mb-1">Lớp học phần</label>
        <select value={(val as any).maLHP ?? ""} onChange={e => onChange({ maLHP: e.target.value, course: sections.find(s => s.maLHP === e.target.value)?.tenMH ?? "" })}
          className="w-full px-2.5 py-1.5 bg-background border border-border rounded-lg text-foreground" style={{ fontSize: "12px" }}>
          <option value="">— Chọn lớp —</option>
          {sections.map(s => <option key={s.maLHP} value={s.maLHP}>{s.maLHP} — {s.tenMH}</option>)}
        </select>
      </div>
      <div>
        <label style={{ fontSize: "11px", fontWeight: 500 }} className="text-muted-foreground block mb-1">Ngày thi</label>
        <input type="date" value={(val as any).date ?? ""} onChange={e => onChange({ date: e.target.value })}
          className="w-full px-2.5 py-1.5 bg-background border border-border rounded-lg text-foreground" style={{ fontSize: "12px" }} />
      </div>
      <div>
        <label style={{ fontSize: "11px", fontWeight: 500 }} className="text-muted-foreground block mb-1">Giờ bắt đầu / Kết thúc</label>
        <div className="flex gap-2">
          <input type="time" value={(val as any).time ?? "07:00"} onChange={e => onChange({ time: e.target.value })}
            className="flex-1 px-2.5 py-1.5 bg-background border border-border rounded-lg text-foreground" style={{ fontSize: "12px" }} />
          <input type="time" value={(val as any).endTime ?? "09:00"} onChange={e => onChange({ endTime: e.target.value })}
            className="flex-1 px-2.5 py-1.5 bg-background border border-border rounded-lg text-foreground" style={{ fontSize: "12px" }} />
        </div>
      </div>
      <div>
        <label style={{ fontSize: "11px", fontWeight: 500 }} className="text-muted-foreground block mb-1">Phòng thi</label>
        <select value={(val as any).room ?? ""} onChange={e => onChange({ room: e.target.value })}
          className="w-full px-2.5 py-1.5 bg-background border border-border rounded-lg text-foreground" style={{ fontSize: "12px" }}>
          <option value="">— Chọn phòng —</option>
          {(rooms.length > 0 ? rooms.map(r => r.maPhong) : ROOMS_LIST).map(r => <option key={r} value={r}>{r}</option>)}
        </select>
      </div>
      <div>
        <label style={{ fontSize: "11px", fontWeight: 500 }} className="text-muted-foreground block mb-1">Hình thức thi</label>
        <select value={(val as any).type ?? "Tự luận"} onChange={e => onChange({ type: e.target.value, supervisor: "" })}
          className="w-full px-2.5 py-1.5 bg-background border border-border rounded-lg text-foreground" style={{ fontSize: "12px" }}>
          {["Tự luận","Trắc nghiệm","Máy tính","Vấn đáp","Thực hành"].map(t => <option key={t}>{t}</option>)}
        </select>
      </div>
      <div>
        <label style={{ fontSize: "11px", fontWeight: 500 }} className="text-muted-foreground block mb-1">
          Cán bộ coi thi
          {!isGeneralExam && !isDaiCuong2 && <span className="ml-1 text-orange-500 text-[10px]">(cùng khoa)</span>}
        </label>
        <select value={(val as any).supervisor ?? ""} onChange={e => onChange({ supervisor: e.target.value })}
          className="w-full px-2.5 py-1.5 bg-background border border-border rounded-lg text-foreground" style={{ fontSize: "12px" }}>
          <option value="">— Chọn cán bộ —</option>
          {availableSupervisors.map(t => <option key={t.maGV} value={t.maGV}>{t.maGV} — {t.hoTen}</option>)}
        </select>
        {!isGeneralExam && !isDaiCuong2 && availableSupervisors.length === 0 && selectedSection && (
          <p style={{ fontSize: "9px" }} className="text-amber-500 mt-0.5">Chưa có GV trong khoa của môn này</p>
        )}
      </div>
    </div>
  );}

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h2 style={{ fontSize: "16px", fontWeight: 700 }} className="text-foreground">Quản lý lịch thi</h2>
        <div className="flex gap-2">
          <select value={semFilter} onChange={e => { setSemFilter(e.target.value); }} className="px-2.5 py-1.5 bg-background border border-border rounded-lg text-foreground" style={{ fontSize: "12px" }}>
            {[...semesters].reverse().map(s => <option key={s.id} value={s.code}>{s.name}</option>)}
          </select>
          <button onClick={() => { setShowAdd(v => !v); setForm({ ...EMPTY_EXAM_FORM }); }}
            className="flex items-center gap-1.5 px-3 py-1.5 bg-primary text-primary-foreground rounded-lg hover:opacity-90 transition" style={{ fontSize: "12px", fontWeight: 600 }}>
            <Plus className="w-3.5 h-3.5" /> Thêm lịch thi
          </button>
        </div>
      </div>

      {showAdd && (
        <div className="bg-card border border-border rounded-xl p-4">
          <h3 style={{ fontSize: "13px", fontWeight: 600 }} className="text-foreground mb-3">Thêm lịch thi</h3>
          <ExamFormFields val={form} onChange={patch => setForm(f => ({ ...f, ...patch }))} />
          <div className="flex gap-2 mt-3">
            <button onClick={handleSave} className="px-3 py-1.5 bg-primary text-primary-foreground rounded-lg hover:opacity-90" style={{ fontSize: "12px", fontWeight: 600 }}>Lưu</button>
            <button onClick={() => setShowAdd(false)} className="px-3 py-1.5 bg-muted text-muted-foreground rounded-lg" style={{ fontSize: "12px" }}>Hủy</button>
          </div>
        </div>
      )}

      {loading ? <Spinner /> : (
        <div className="bg-card rounded-xl border border-border overflow-hidden">
          <table className="w-full">
            <thead>
              <tr className="border-b border-border bg-muted/30">
                {["Lớp HP", "Môn học", "Ngày thi", "Giờ thi", "Phòng", "Hình thức", "Cán bộ coi thi", ""].map(h => (
                  <th key={h} className="px-3 py-2.5 text-left text-muted-foreground font-medium" style={{ fontSize: "11px" }}>{h}</th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {exams.map(e => (
                <tr key={e.id} className="hover:bg-muted/20">
                  <td className="px-3 py-2.5 text-primary font-mono font-semibold" style={{ fontSize: "12px" }}>{e.maLHP ?? e.classGroup}</td>
                  <td className="px-3 py-2.5 text-foreground" style={{ fontSize: "12px" }}>{e.course}</td>
                  <td className="px-3 py-2.5 text-foreground" style={{ fontSize: "12px" }}>{e.date}</td>
                  <td className="px-3 py-2.5 text-muted-foreground" style={{ fontSize: "12px" }}>{e.time} – {e.endTime}</td>
                  <td className="px-3 py-2.5 text-muted-foreground" style={{ fontSize: "12px" }}>{e.room}</td>
                  <td className="px-3 py-2.5"><span className="px-2 py-0.5 bg-blue-100 text-blue-700 rounded-full" style={{ fontSize: "11px" }}>{e.type}</span></td>
                  <td className="px-3 py-2.5 text-muted-foreground" style={{ fontSize: "12px" }}>{e.supervisor}</td>
                  <td className="px-3 py-2.5">
                    <div className="flex gap-2">
                      <button onClick={() => setEditExam({ ...e })} className="text-primary hover:opacity-70"><Pencil className="w-3.5 h-3.5" /></button>
                      <button onClick={() => handleDelete(e.id!)} className="text-rose-500 hover:opacity-70"><Trash2 className="w-3.5 h-3.5" /></button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          {exams.length === 0 && (
            <div className="py-10 text-center text-muted-foreground" style={{ fontSize: "13px" }}>Chưa có lịch thi nào trong học kỳ này</div>
          )}
        </div>
      )}

      {/* Edit modal */}
      {editExam && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-card border border-border rounded-2xl shadow-xl w-full max-w-2xl">
            <div className="flex items-center justify-between p-4 border-b border-border">
              <h3 style={{ fontSize: "14px", fontWeight: 700 }} className="text-foreground">Sửa lịch thi</h3>
              <button onClick={() => setEditExam(null)}><X className="w-4 h-4 text-muted-foreground" /></button>
            </div>
            <div className="p-4">
              <ExamFormFields val={editExam} onChange={patch => setEditExam(ex => ex ? { ...ex, ...patch } : ex)} />
            </div>
            <div className="flex gap-2 p-4 border-t border-border">
              <button onClick={() => setEditExam(null)} className="flex-1 px-3 py-2 bg-muted text-muted-foreground rounded-lg" style={{ fontSize: "12px" }}>Hủy</button>
              <button onClick={handleUpdate} className="flex-1 px-3 py-2 bg-primary text-primary-foreground rounded-lg" style={{ fontSize: "12px", fontWeight: 600 }}>Lưu thay đổi</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

// ─── Training Faculty Management ───────────────────────────────────────────────

export function TrainingFacultyManagement() {
  const [faculties, setFaculties] = useState<FacultyDTO[]>([]);
  const [teachers, setTeachers] = useState<TeacherDTO[]>([]);
  const [loading, setLoading] = useState(true);
  const [modal, setModal] = useState<"add" | "edit" | null>(null);
  const [editId, setEditId] = useState<number | null>(null);
  const [form, setForm] = useState({ name: "", code: "", headId: "" });

  useEffect(() => { load(); }, []);
  const load = async () => {
    setLoading(true);
    try {
      const [fRes, tRes] = await Promise.all([facultyAPI.getAll(), teacherAPI.getAll({ page: 0, size: 200 })]);
      setFaculties(Array.isArray(fRes) ? fRes : []);
      setTeachers(tRes.content ?? []);
    } catch (e) { console.error(e); } finally { setLoading(false); }
  };

  const openAdd = () => { setForm({ name: "", code: "", headId: "" }); setEditId(null); setModal("add"); };
  const openEdit = (f: FacultyDTO & { code?: string }) => { setForm({ name: f.name ?? "", code: f.code ?? "", headId: String(f.headTeacherId ?? "") }); setEditId(f.id ?? null); setModal("edit"); };

  const handleSave = async () => {
    if (!form.name) { toast.error("Vui lòng nhập tên khoa"); return; }
    try {
      const payload = { name: form.name, code: form.code, headTeacherId: form.headId ? Number(form.headId) : undefined };
      if (modal === "add") { await facultyAPI.create(payload as any); toast.success("Thêm khoa thành công"); }
      else if (editId != null) { await facultyAPI.update(editId, payload as any); toast.success("Cập nhật thành công"); }
      setModal(null); load();
    } catch (e: any) { toast.error(e.message ?? "Lỗi khi lưu"); }
  };

  const handleDelete = async (id: number) => {
    if (!confirm("Xóa khoa này?")) return;
    try { await facultyAPI.delete(id); toast.success("Đã xóa"); load(); }
    catch (e: any) { toast.error(e.message ?? "Lỗi khi xóa"); }
  };

  const fldCls = "w-full px-2.5 py-1.5 bg-background border border-border rounded-lg text-foreground focus:outline-none focus:ring-1 focus:ring-ring text-[12px]";

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h2 style={{ fontSize: "16px", fontWeight: 700 }} className="text-foreground">Quản lý Khoa / Bộ môn</h2>
        <button onClick={openAdd} className="flex items-center gap-1.5 px-3 py-1.5 bg-primary text-primary-foreground rounded-lg hover:opacity-90" style={{ fontSize: "12px", fontWeight: 600 }}>
          <Plus className="w-3.5 h-3.5" /> Thêm khoa
        </button>
      </div>

      {modal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="bg-card rounded-2xl shadow-2xl w-full max-w-md p-6">
            <div className="flex items-center justify-between mb-4">
              <h3 style={{ fontSize: "14px", fontWeight: 700 }} className="text-foreground">{modal === "add" ? "Thêm khoa mới" : "Chỉnh sửa khoa"}</h3>
              <button onClick={() => setModal(null)} className="text-muted-foreground hover:text-foreground"><X className="w-4 h-4" /></button>
            </div>
            <div className="space-y-3">
              <div><label className="block text-[11px] font-medium text-muted-foreground mb-1">Tên khoa</label><input value={form.name} onChange={e => setForm(f => ({ ...f, name: e.target.value }))} className={fldCls} placeholder="Khoa Công nghệ thông tin" /></div>
              <div><label className="block text-[11px] font-medium text-muted-foreground mb-1">Mã khoa</label><input value={form.code} onChange={e => setForm(f => ({ ...f, code: e.target.value }))} className={fldCls} placeholder="CNTT" /></div>
              <div>
                <label className="block text-[11px] font-medium text-muted-foreground mb-1">Trưởng khoa</label>
                <select value={form.headId} onChange={e => setForm(f => ({ ...f, headId: e.target.value }))} className={fldCls}>
                  <option value="">— Chưa chỉ định —</option>
                  {teachers.map(t => <option key={t.maGV} value={t.maGV}>{t.hoTen} ({t.maGV})</option>)}
                </select>
              </div>
            </div>
            <div className="flex justify-end gap-2 mt-5">
              <button onClick={() => setModal(null)} className="px-3 py-1.5 bg-muted text-muted-foreground rounded-lg text-[12px]">Hủy</button>
              <button onClick={handleSave} className="px-4 py-1.5 bg-primary text-primary-foreground rounded-lg text-[12px] font-semibold">{modal === "add" ? "Thêm" : "Lưu"}</button>
            </div>
          </div>
        </div>
      )}

      {loading ? <Spinner /> : (
        <div className="bg-card rounded-xl border border-border overflow-hidden">
          <table className="w-full text-[12px]">
            <thead><tr className="border-b border-border bg-muted/20">
              {["Mã khoa", "Tên khoa", "Trưởng khoa", "Số GV", "Số SV", ""].map(h => (
                <th key={h} className="px-4 py-2.5 text-left text-muted-foreground font-medium text-[11px]">{h}</th>
              ))}
            </tr></thead>
            <tbody className="divide-y divide-border">
              {faculties.map(f => (
                <tr key={f.id} className="hover:bg-muted/20">
                  <td className="px-4 py-2.5 font-mono text-primary font-semibold">{f.code ?? "—"}</td>
                  <td className="px-4 py-2.5 font-medium text-foreground">{f.name}</td>
                  <td className="px-4 py-2.5 text-muted-foreground">{teachers.find(t => t.maGV === String(f.headTeacherId))?.hoTen ?? "Chưa có"}</td>
                  <td className="px-4 py-2.5 text-center text-muted-foreground">{f.teacherCount ?? 0}</td>
                  <td className="px-4 py-2.5 text-center text-muted-foreground">{f.studentCount ?? 0}</td>
                  <td className="px-4 py-2.5">
                    <div className="flex gap-2">
                      <button onClick={() => openEdit(f)} className="text-primary hover:underline flex items-center gap-1"><Pencil className="w-3 h-3" />Sửa</button>
                      <button onClick={() => f.id != null && handleDelete(f.id)} className="text-red-600 hover:underline flex items-center gap-1"><Trash2 className="w-3 h-3" />Xóa</button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          {faculties.length === 0 && <div className="py-10 text-center text-muted-foreground text-[13px]">Chưa có khoa nào. Bấm "Thêm khoa" để bắt đầu.</div>}
        </div>
      )}
    </div>
  );
}

// ─── Training Major Management ─────────────────────────────────────────────────

export function TrainingMajorManagement() {
  const [majors, setMajors] = useState<any[]>([]);
  const [faculties, setFaculties] = useState<FacultyDTO[]>([]);
  const [loading, setLoading] = useState(true);
  const [modal, setModal] = useState<"add" | "edit" | null>(null);
  const [editId, setEditId] = useState<number | null>(null);
  const [form, setForm] = useState({ name: "", code: "", facultyId: "", soTinChi: "130", moTa: "" });

  useEffect(() => { load(); }, []);
  const load = async () => {
    setLoading(true);
    try {
      const fRes = await facultyAPI.getAll();
      setFaculties(Array.isArray(fRes) ? fRes : []);
      const mRes = await majorAPI.getAll();
      setMajors(Array.isArray(mRes) ? mRes : []);
    } catch (e) { console.error(e); } finally { setLoading(false); }
  };

  const openAdd = () => { setForm({ name: "", code: "", facultyId: "", soTinChi: "130", moTa: "" }); setEditId(null); setModal("add"); };
  const openEdit = (m: any) => {
    setForm({
      name: m.tenNganh ?? m.name ?? "",
      code: m.maNganh ?? m.code ?? "",
      facultyId: String(m.faculty?.id ?? ""),
      soTinChi: String(m.soTinChiTotNghiep ?? m.soTinChi ?? 130),
      moTa: m.moTa ?? ""
    });
    setEditId(m.id ?? null); setModal("edit");
  };

  const handleSave = async () => {
    if (!form.name) { toast.error("Vui lòng nhập tên ngành"); return; }
    const payload = { tenNganh: form.name, maNganh: form.code, faculty: form.facultyId ? { id: Number(form.facultyId) } : undefined, soTinChiTotNghiep: Number(form.soTinChi), moTa: form.moTa };
    try {
      if (modal === "add") { await majorAPI.create(payload); toast.success("Thêm ngành thành công"); }
      else if (editId != null) { await majorAPI.update(editId, payload); toast.success("Cập nhật thành công"); }
      setModal(null); load();
    } catch (e: any) { toast.error(e.message); }
  };

  const handleDelete = async (id: number) => {
    if (!confirm("Xóa ngành này?")) return;
    try {
      await majorAPI.delete(id);
      toast.success("Đã xóa ngành học");
      load();
    } catch (e: any) {
      toast.error(e.message ?? "Lỗi khi xóa ngành học");
    }
  };

  const fldCls = "w-full px-2.5 py-1.5 bg-background border border-border rounded-lg text-foreground focus:outline-none focus:ring-1 focus:ring-ring text-[12px]";

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h2 style={{ fontSize: "16px", fontWeight: 700 }} className="text-foreground">Quản lý Ngành học</h2>
        <button onClick={openAdd} className="flex items-center gap-1.5 px-3 py-1.5 bg-primary text-primary-foreground rounded-lg hover:opacity-90 text-[12px] font-semibold">
          <Plus className="w-3.5 h-3.5" /> Thêm ngành
        </button>
      </div>

      {modal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="bg-card rounded-2xl shadow-2xl w-full max-w-md p-6">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-foreground font-bold text-[14px]">{modal === "add" ? "Thêm ngành mới" : "Chỉnh sửa ngành"}</h3>
              <button onClick={() => setModal(null)} className="text-muted-foreground hover:text-foreground"><X className="w-4 h-4" /></button>
            </div>
            <div className="space-y-3">
              <div><label className="block text-[11px] font-medium text-muted-foreground mb-1">Tên ngành</label><input value={form.name} onChange={e => setForm(f => ({ ...f, name: e.target.value }))} className={fldCls} placeholder="Kỹ thuật phần mềm" /></div>
              <div><label className="block text-[11px] font-medium text-muted-foreground mb-1">Mã ngành</label><input value={form.code} onChange={e => setForm(f => ({ ...f, code: e.target.value }))} className={fldCls} placeholder="KTPM" /></div>
              <div>
                <label className="block text-[11px] font-medium text-muted-foreground mb-1">Khoa</label>
                <select value={form.facultyId} onChange={e => setForm(f => ({ ...f, facultyId: e.target.value }))} className={fldCls}>
                  <option value="">— Chọn khoa —</option>
                  {faculties.map(f => <option key={f.id} value={String(f.id)}>{f.name}</option>)}
                </select>
              </div>
              <div><label className="block text-[11px] font-medium text-muted-foreground mb-1">Số tín chỉ yêu cầu</label><input type="number" value={form.soTinChi} onChange={e => setForm(f => ({ ...f, soTinChi: e.target.value }))} className={fldCls} /></div>
              <div><label className="block text-[11px] font-medium text-muted-foreground mb-1">Mô tả</label><textarea value={form.moTa} onChange={e => setForm(f => ({ ...f, moTa: e.target.value }))} className={`${fldCls} min-h-[60px] resize-y`} /></div>
            </div>
            <div className="flex justify-end gap-2 mt-5">
              <button onClick={() => setModal(null)} className="px-3 py-1.5 bg-muted text-muted-foreground rounded-lg text-[12px]">Hủy</button>
              <button onClick={handleSave} className="px-4 py-1.5 bg-primary text-primary-foreground rounded-lg text-[12px] font-semibold">{modal === "add" ? "Thêm" : "Lưu"}</button>
            </div>
          </div>
        </div>
      )}

      {loading ? <Spinner /> : (
        <div className="bg-card rounded-xl border border-border overflow-hidden">
          <table className="w-full text-[12px]">
            <thead><tr className="border-b border-border bg-muted/20">
              {["Mã ngành", "Tên ngành", "Khoa", "Tín chỉ", "Mô tả", ""].map(h => (
                <th key={h} className="px-4 py-2.5 text-left text-muted-foreground font-medium text-[11px]">{h}</th>
              ))}
            </tr></thead>
            <tbody className="divide-y divide-border">
              {majors.map(m => (
                <tr key={m.id} className="hover:bg-muted/20">
                  <td className="px-4 py-2.5 font-mono text-primary font-semibold">{m.maNganh ?? m.code ?? "—"}</td>
                  <td className="px-4 py-2.5 font-medium text-foreground">{m.tenNganh ?? m.name}</td>
                  <td className="px-4 py-2.5 text-muted-foreground">{m.faculty?.name ?? faculties.find(f => f.id === m.faculty?.id)?.name ?? "—"}</td>
                  <td className="px-4 py-2.5 text-center text-muted-foreground">{m.soTinChiTotNghiep ?? m.soTinChi ?? "—"}</td>
                  <td className="px-4 py-2.5 text-muted-foreground max-w-[200px] truncate">{m.moTa ?? "—"}</td>
                  <td className="px-4 py-2.5">
                    <div className="flex gap-2">
                      <button onClick={() => openEdit(m)} className="text-primary hover:underline flex items-center gap-1"><Pencil className="w-3 h-3" />Sửa</button>
                      <button onClick={() => m.id != null && handleDelete(m.id)} className="text-red-600 hover:underline flex items-center gap-1"><Trash2 className="w-3 h-3" />Xóa</button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          {majors.length === 0 && <div className="py-10 text-center text-muted-foreground text-[13px]">Chưa có ngành học nào.</div>}
        </div>
      )}
    </div>
  );
}

// ─── Training Teacher Management ───────────────────────────────────────────────

export function TrainingTeacherManagement() {
  const [teachers, setTeachers] = useState<TeacherDTO[]>([]);
  const [faculties, setFaculties] = useState<FacultyDTO[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [modal, setModal] = useState<"add" | "edit" | null>(null);
  const [editId, setEditId] = useState<string | null>(null);
  const [form, setForm] = useState({ maGV: "", hoTen: "", hocVi: "ThS", email: "", sdt: "", facultyId: "", trangThai: "active" });
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [importing, setImporting] = useState(false);

  useEffect(() => { load(); }, []);

  const loadFaculties = async () => {
    try { const fRes = await facultyAPI.getAll(); setFaculties(Array.isArray(fRes) ? fRes : []); }
    catch { /* non-critical */ }
  };

  const load = async (q = "") => {
    setLoading(true);
    try {
      const tRes = await teacherAPI.getAll({ search: q, page: 0, size: 200 });
      setTeachers(tRes.content ?? []);
    } catch (e: any) {
      toast.error(e.message ?? "Không tải được danh sách giảng viên");
    } finally { setLoading(false); }
    loadFaculties();
  };

  const openAdd = () => { setForm({ maGV: "", hoTen: "", hocVi: "ThS", email: "", sdt: "", facultyId: "", trangThai: "active" }); setEditId(null); setModal("add"); };
  const openEdit = (t: TeacherDTO) => { setForm({ maGV: t.maGV, hoTen: t.hoTen, hocVi: t.hocVi ?? "ThS", email: t.email ?? "", sdt: t.sdt ?? "", facultyId: String(t.faculty?.id ?? ""), trangThai: t.trangThai ?? "active" }); setEditId(t.maGV); setModal("edit"); };

  const handleSave = async () => {
    if (!form.maGV || !form.hoTen) { toast.error("Vui lòng điền mã và tên giảng viên"); return; }
    try {
      const payload: TeacherDTO = { maGV: form.maGV, hoTen: form.hoTen, hocVi: form.hocVi, email: form.email, sdt: form.sdt, trangThai: form.trangThai, faculty: form.facultyId ? { id: Number(form.facultyId) } as any : undefined };
      if (modal === "add") { await teacherAPI.create(payload); toast.success("Thêm giảng viên thành công — tài khoản đã được tạo tự động (mật khẩu: 123456)"); }
      else if (editId) { await teacherAPI.update(editId, payload); toast.success("Cập nhật thành công"); }
      setModal(null); load(search);
    } catch (e: any) { toast.error(e.message ?? "Lỗi khi lưu"); }
  };

  const handleDelete = async (id: string) => {
    if (!confirm("Xóa giảng viên này?")) return;
    try { await teacherAPI.delete(id); toast.success("Đã xóa giảng viên"); load(search); }
    catch (e: any) { toast.error(e.message ?? "Lỗi khi xóa"); }
  };

  // Import/Export Excel
  const handleImportExcel = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setImporting(true);
    try { const res = await teacherAPI.importExcel(file); toast.success(res?.message ?? 'Import thanh cong!'); load(search); }
    catch (err: any) { toast.error(err.message ?? 'Loi import file'); }
    finally { setImporting(false); if (fileInputRef.current) fileInputRef.current.value = ''; }
  };
  const handleExportExcel = async () => {
    try { await teacherAPI.exportExcel(); toast.success('Da xuat file Excel!'); }
    catch (err: any) { toast.error(err.message ?? 'Loi xuat file'); }
  };

  const fldCls = "w-full px-2.5 py-1.5 bg-background border border-border rounded-lg text-foreground focus:outline-none focus:ring-1 focus:ring-ring text-[12px]";

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h2 style={{ fontSize: "16px", fontWeight: 700 }} className="text-foreground">Quản lý Giảng viên</h2>
        <div className="flex items-center gap-2">
          <input type="file" ref={fileInputRef} accept=".xlsx,.xls" onChange={handleImportExcel} className="hidden" />
          <button onClick={() => fileInputRef.current?.click()} disabled={importing}
            className="flex items-center gap-1.5 px-3 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg text-[12px] font-medium disabled:opacity-60">
            <Upload className="w-3.5 h-3.5" /> {importing ? "Đang nhập..." : "Nhập Excel"}
          </button>
          <button onClick={handleExportExcel}
            className="flex items-center gap-1.5 px-3 py-1.5 bg-blue-600 hover:bg-blue-700 text-white rounded-lg text-[12px] font-medium">
            <FileSpreadsheet className="w-3.5 h-3.5" /> Xuất Excel
          </button>
          <button onClick={openAdd} className="flex items-center gap-1.5 px-3 py-1.5 bg-primary text-primary-foreground rounded-lg hover:opacity-90 text-[12px] font-semibold">
            <Plus className="w-3.5 h-3.5" /> Thêm GV
          </button>
        </div>
      </div>
      <div className="relative max-w-xs">
        <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-muted-foreground" />
        <input value={search} onChange={e => { setSearch(e.target.value); load(e.target.value); }} placeholder="Tìm giảng viên..." className="w-full pl-8 pr-3 py-1.5 bg-background border border-border rounded-lg text-foreground focus:outline-none focus:ring-1 focus:ring-ring text-[12px]" />
      </div>

      {modal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="bg-card rounded-2xl shadow-2xl w-full max-w-lg p-6">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-foreground font-bold text-[14px]">{modal === "add" ? "Thêm giảng viên" : "Chỉnh sửa giảng viên"}</h3>
              <button onClick={() => setModal(null)} className="text-muted-foreground hover:text-foreground"><X className="w-4 h-4" /></button>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div><label className="block text-[11px] font-medium text-muted-foreground mb-1">Mã GV</label><input value={form.maGV} onChange={e => setForm(f => ({ ...f, maGV: e.target.value }))} className={fldCls} placeholder="GV001" disabled={modal === "edit"} /></div>
              <div><label className="block text-[11px] font-medium text-muted-foreground mb-1">Họ tên</label><input value={form.hoTen} onChange={e => setForm(f => ({ ...f, hoTen: e.target.value }))} className={fldCls} placeholder="TS. Nguyễn Văn A" /></div>
              <div>
                <label className="block text-[11px] font-medium text-muted-foreground mb-1">Học vị</label>
                <select value={form.hocVi} onChange={e => setForm(f => ({ ...f, hocVi: e.target.value }))} className={fldCls}>
                  {["GS.TS", "PGS.TS", "TS", "ThS", "CN"].map(d => <option key={d} value={d}>{d}</option>)}
                </select>
              </div>
              <div>
                <label className="block text-[11px] font-medium text-muted-foreground mb-1">Khoa</label>
                <select value={form.facultyId} onChange={e => setForm(f => ({ ...f, facultyId: e.target.value }))} className={fldCls}>
                  <option value="">— Chọn khoa —</option>
                  {faculties.map(fc => <option key={fc.id} value={String(fc.id)}>{fc.name}</option>)}
                </select>
              </div>
              <div><label className="block text-[11px] font-medium text-muted-foreground mb-1">Email</label><input value={form.email} onChange={e => setForm(f => ({ ...f, email: e.target.value }))} className={fldCls} placeholder="gv@edu.vn" /></div>
              <div><label className="block text-[11px] font-medium text-muted-foreground mb-1">SĐT</label><input value={form.sdt} onChange={e => setForm(f => ({ ...f, sdt: e.target.value }))} className={fldCls} placeholder="09xxxxxxxx" /></div>
              <div>
                <label className="block text-[11px] font-medium text-muted-foreground mb-1">Trạng thái</label>
                <select value={form.trangThai} onChange={e => setForm(f => ({ ...f, trangThai: e.target.value }))} className={fldCls}>
                  <option value="active">Đang công tác</option>
                  <option value="inactive">Ngừng công tác</option>
                </select>
              </div>
            </div>
            <div className="flex justify-end gap-2 mt-5">
              <button onClick={() => setModal(null)} className="px-3 py-1.5 bg-muted text-muted-foreground rounded-lg text-[12px]">Hủy</button>
              <button onClick={handleSave} className="px-4 py-1.5 bg-primary text-primary-foreground rounded-lg text-[12px] font-semibold">{modal === "add" ? "Thêm" : "Lưu"}</button>
            </div>
          </div>
        </div>
      )}

      {loading ? <Spinner /> : (
        <div className="bg-card rounded-xl border border-border overflow-hidden">
          <table className="w-full text-[12px]">
            <thead><tr className="border-b border-border bg-muted/20">
              {["Mã GV", "Họ tên", "Học vị", "Khoa", "Email", "SĐT", "Trạng thái", ""].map(h => (
                <th key={h} className="px-3 py-2.5 text-left text-muted-foreground font-medium text-[11px]">{h}</th>
              ))}
            </tr></thead>
            <tbody className="divide-y divide-border">
              {teachers.map(t => (
                <tr key={t.maGV} className="hover:bg-muted/20">
                  <td className="px-3 py-2.5 font-mono text-primary font-semibold">{t.maGV}</td>
                  <td className="px-3 py-2.5 font-medium text-foreground">{t.hoTen}</td>
                  <td className="px-3 py-2.5 text-muted-foreground">{t.hocVi ?? "—"}</td>
                  <td className="px-3 py-2.5 text-muted-foreground">{t.faculty?.name ?? "—"}</td>
                  <td className="px-3 py-2.5 text-muted-foreground">{t.email ?? "—"}</td>
                  <td className="px-3 py-2.5 text-muted-foreground">{t.sdt ?? "—"}</td>
                  <td className="px-3 py-2.5">
                    <span className={`px-2 py-0.5 rounded-full text-[11px] font-medium ${t.trangThai === "active" ? "bg-emerald-100 text-emerald-700" : "bg-muted text-muted-foreground"}`}>
                      {t.trangThai === "active" ? "Đang công tác" : "Ngừng công tác"}
                    </span>
                  </td>
                  <td className="px-3 py-2.5">
                    <div className="flex gap-2">
                      <button onClick={() => openEdit(t)} className="text-primary hover:underline flex items-center gap-1"><Pencil className="w-3 h-3" />Sửa</button>
                      <button onClick={() => handleDelete(t.maGV)} className="text-red-600 hover:underline flex items-center gap-1"><Trash2 className="w-3 h-3" />Xóa</button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          {teachers.length === 0 && <div className="py-10 text-center text-muted-foreground text-[13px]">Chưa có giảng viên nào.</div>}
        </div>
      )}
    </div>
  );
}

// ─── Training Student Management ───────────────────────────────────────────────

export function TrainingStudentManagement() {
  const [students, setStudents] = useState<StudentDTO[]>([]);
  const [faculties, setFaculties] = useState<FacultyDTO[]>([]);
  const [majors, setMajors] = useState<MajorDTO[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [modal, setModal] = useState<"add" | "edit" | null>(null);
  const [editId, setEditId] = useState<string | null>(null);
  const [form, setForm] = useState({ maSV: "", hoTen: "", ngaySinh: "", gioiTinh: "Nam", email: "", sdt: "", maLop: "", khoaHoc: "2024", trangThai: "active", facultyId: "", majorId: "" });
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [importing, setImporting] = useState(false);

  useEffect(() => { load(); }, []);

  const loadFacultiesAndMajors = async () => {
    try {
      const fRes = await facultyAPI.getAll();
      setFaculties(Array.isArray(fRes) ? fRes : []);
    } catch { /* non-critical */ }
    try {
      const mRes = await majorAPI.getAll();
      setMajors(Array.isArray(mRes) ? mRes : []);
    } catch { /* non-critical */ }
  };

  // Lọc ngành theo khoa được chọn
  const filteredMajors = form.facultyId
    ? majors.filter(m => m.faculty?.id === Number(form.facultyId))
    : majors;

  const load = async (q = "") => {
    setLoading(true);
    try {
      const sRes = await studentAPI.getAll({ search: q, page: 0, size: 200 });
      setStudents(sRes.content ?? []);
    } catch (e: any) {
      toast.error(e.message ?? "Không tải được danh sách sinh viên");
    } finally { setLoading(false); }
    loadFacultiesAndMajors();
  };

  const openAdd = () => { setForm({ maSV: "", hoTen: "", ngaySinh: "", gioiTinh: "Nam", email: "", sdt: "", maLop: "", khoaHoc: "2024", trangThai: "active", facultyId: "", majorId: "" }); setEditId(null); setModal("add"); };
  const openEdit = (s: StudentDTO) => {
    setForm({
      maSV: s.maSV, hoTen: s.hoTen, ngaySinh: s.ngaySinh ?? "", gioiTinh: s.gioiTinh ?? "Nam",
      email: s.email ?? "", sdt: s.sdt ?? "", maLop: s.maLop ?? "",
      khoaHoc: String(s.khoaHoc ?? 2024), trangThai: s.trangThai ?? "active",
      facultyId: (s.faculty?.id != null) ? String(s.faculty.id) : "",
      majorId: (s as any).major?.id != null ? String((s as any).major.id) : "",
    });
    setEditId(s.maSV); setModal("edit");
  };
  // Khi đổi khoa thì reset ngành
  const handleFacultyChange = (facultyId: string) => {
    setForm(f => ({ ...f, facultyId, majorId: "" }));
  };

  const handleSave = async () => {
    if (!form.maSV || !form.hoTen) { toast.error("Vui lòng điền mã và tên sinh viên"); return; }
    if (!form.facultyId) { toast.error("Vui lòng chọn khoa"); return; }
    if (!form.majorId) { toast.error("Vui lòng chọn ngành học"); return; }
    try {
      // Lấy tên ngành từ danh sách majors
      const selectedMajor = majors.find(m => m.id === Number(form.majorId));
      const payload: StudentDTO = {
        maSV: form.maSV, hoTen: form.hoTen,
        ngaySinh: form.ngaySinh || undefined,
        gioiTinh: form.gioiTinh,
        email: form.email, sdt: form.sdt,
        maLop: form.maLop,
        khoaHoc: Number(form.khoaHoc),
        trangThai: form.trangThai,
        faculty: { id: Number(form.facultyId) },
        major: { id: Number(form.majorId) } as any,
        nganh: selectedMajor?.tenNganh ?? "",
      };
      if (modal === "add") { await studentAPI.create(payload as any); toast.success("Thêm sinh viên thành công — tài khoản đã được tạo tự động (mật khẩu: 123456)"); }
      else if (editId) { await studentAPI.update(editId, payload as any); toast.success("Cập nhật thành công"); }
      setModal(null); load(search);
    } catch (e: any) { toast.error(e.message ?? "Lỗi khi lưu"); }
  };

  const handleDelete = async (id: string) => {
    if (!confirm("Xóa sinh viên này? Toàn bộ điểm và đăng ký học phần của sinh viên cũng sẽ bị xóa.")) return;
    try { await studentAPI.delete(id); toast.success("Đã xóa sinh viên"); load(search); }
    catch (e: any) { toast.error(e.message ?? "Lỗi khi xóa"); }
  };

  // Import/Export Excel
  const handleImportExcel = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setImporting(true);
    try { const res = await studentAPI.importExcel(file); toast.success(res?.message ?? 'Import thanh cong!'); load(search); }
    catch (err: any) { toast.error(err.message ?? 'Loi import file'); }
    finally { setImporting(false); if (fileInputRef.current) fileInputRef.current.value = ''; }
  };
  const handleExportExcel = async () => {
    try { await studentAPI.exportExcel(); toast.success('Da xuat file Excel!'); }
    catch (err: any) { toast.error(err.message ?? 'Loi xuat file'); }
  };

  const STATUS_LABELS: Record<string, { label: string; cls: string }> = {
    active:    { label: "Đang học",   cls: "bg-emerald-100 text-emerald-700" },
    warned:    { label: "Cảnh báo",   cls: "bg-amber-100 text-amber-700" },
    suspended: { label: "Đình chỉ",   cls: "bg-red-100 text-red-700" },
    graduated: { label: "Tốt nghiệp", cls: "bg-blue-100 text-blue-700" },
    dropped:   { label: "Thôi học",   cls: "bg-gray-100 text-gray-600" },
  };

  const fldCls = "w-full px-2.5 py-1.5 bg-background border border-border rounded-lg text-foreground focus:outline-none focus:ring-1 focus:ring-ring text-[12px]";

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h2 style={{ fontSize: "16px", fontWeight: 700 }} className="text-foreground">Quản lý Sinh viên ({students.length})</h2>
        <div className="flex items-center gap-2">
          <input type="file" ref={fileInputRef} accept=".xlsx,.xls" onChange={handleImportExcel} className="hidden" />
          <button onClick={() => fileInputRef.current?.click()} disabled={importing}
            className="flex items-center gap-1.5 px-3 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg text-[12px] font-medium disabled:opacity-60">
            <Upload className="w-3.5 h-3.5" /> {importing ? "Đang nhập..." : "Nhập Excel"}
          </button>
          <button onClick={handleExportExcel}
            className="flex items-center gap-1.5 px-3 py-1.5 bg-blue-600 hover:bg-blue-700 text-white rounded-lg text-[12px] font-medium">
            <FileSpreadsheet className="w-3.5 h-3.5" /> Xuất Excel
          </button>
          <button onClick={openAdd} className="flex items-center gap-1.5 px-3 py-1.5 bg-primary text-primary-foreground rounded-lg hover:opacity-90 text-[12px] font-semibold">
            <Plus className="w-3.5 h-3.5" /> Thêm SV
          </button>
        </div>
      </div>
      <div className="relative max-w-xs">
        <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-muted-foreground" />
        <input value={search} onChange={e => { setSearch(e.target.value); load(e.target.value); }} placeholder="Tìm sinh viên..." className="w-full pl-8 pr-3 py-1.5 bg-background border border-border rounded-lg text-foreground focus:outline-none focus:ring-1 focus:ring-ring text-[12px]" />
      </div>

      {modal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="bg-card rounded-2xl shadow-2xl w-full max-w-lg p-6">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-foreground font-bold text-[14px]">{modal === "add" ? "Thêm sinh viên" : "Chỉnh sửa sinh viên"}</h3>
              <button onClick={() => setModal(null)} className="text-muted-foreground hover:text-foreground"><X className="w-4 h-4" /></button>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div><label className="block text-[11px] font-medium text-muted-foreground mb-1">Mã SV</label><input value={form.maSV} onChange={e => setForm(f => ({ ...f, maSV: e.target.value }))} className={fldCls} placeholder="SV2024001" disabled={modal === "edit"} /></div>
              <div><label className="block text-[11px] font-medium text-muted-foreground mb-1">Họ tên</label><input value={form.hoTen} onChange={e => setForm(f => ({ ...f, hoTen: e.target.value }))} className={fldCls} placeholder="Nguyễn Văn A" /></div>
              <div><label className="block text-[11px] font-medium text-muted-foreground mb-1">Ngày sinh</label><input type="date" value={form.ngaySinh} onChange={e => setForm(f => ({ ...f, ngaySinh: e.target.value }))} className={fldCls} /></div>
              <div>
                <label className="block text-[11px] font-medium text-muted-foreground mb-1">Giới tính</label>
                <select value={form.gioiTinh} onChange={e => setForm(f => ({ ...f, gioiTinh: e.target.value }))} className={fldCls}>
                  <option value="Nam">Nam</option><option value="Nữ">Nữ</option>
                </select>
              </div>
              <div><label className="block text-[11px] font-medium text-muted-foreground mb-1">Email</label><input value={form.email} onChange={e => setForm(f => ({ ...f, email: e.target.value }))} className={fldCls} placeholder="sv@student.edu.vn" /></div>
              <div><label className="block text-[11px] font-medium text-muted-foreground mb-1">SĐT</label><input value={form.sdt} onChange={e => setForm(f => ({ ...f, sdt: e.target.value }))} className={fldCls} placeholder="09xxxxxxxx" /></div>
              <div><label className="block text-[11px] font-medium text-muted-foreground mb-1">Mã lớp</label><input value={form.maLop} onChange={e => setForm(f => ({ ...f, maLop: e.target.value }))} className={fldCls} placeholder="CNTT01" /></div>
              <div><label className="block text-[11px] font-medium text-muted-foreground mb-1">Khóa</label><input type="number" value={form.khoaHoc} onChange={e => setForm(f => ({ ...f, khoaHoc: e.target.value }))} className={fldCls} /></div>
              <div>
                <label className="block text-[11px] font-medium text-muted-foreground mb-1">Khoa <span className="text-red-400">*</span></label>
                <select value={form.facultyId} onChange={e => handleFacultyChange(e.target.value)} className={fldCls}>
                  <option value="">— Chọn khoa —</option>
                  {faculties.map(f => <option key={f.id} value={String(f.id)}>{f.name}</option>)}
                </select>
              </div>
              <div>
                <label className="block text-[11px] font-medium text-muted-foreground mb-1">Ngành <span className="text-red-400">*</span></label>
                <select value={form.majorId} onChange={e => setForm(f => ({ ...f, majorId: e.target.value }))} className={fldCls} disabled={!form.facultyId}>
                  <option value="">— Chọn ngành —</option>
                  {filteredMajors.map(m => <option key={m.id} value={String(m.id)}>{m.tenNganh} ({m.maNganh})</option>)}
                </select>
                {!form.facultyId && <p style={{ fontSize: "9px" }} className="text-muted-foreground mt-0.5">Chọn khoa trước</p>}
              </div>
              <div>
                <label className="block text-[11px] font-medium text-muted-foreground mb-1">Trạng thái</label>
                <select value={form.trangThai} onChange={e => setForm(f => ({ ...f, trangThai: e.target.value }))} className={fldCls}>
                  <option value="active">Đang học</option>
                  <option value="warned">Cảnh báo</option>
                  <option value="suspended">Đình chỉ</option>
                  <option value="graduated">Tốt nghiệp</option>
                  <option value="dropped">Thôi học</option>
                </select>
              </div>
            </div>
            <div className="flex justify-end gap-2 mt-5">
              <button onClick={() => setModal(null)} className="px-3 py-1.5 bg-muted text-muted-foreground rounded-lg text-[12px]">Hủy</button>
              <button onClick={handleSave} className="px-4 py-1.5 bg-primary text-primary-foreground rounded-lg text-[12px] font-semibold">{modal === "add" ? "Thêm" : "Lưu"}</button>
            </div>
          </div>
        </div>
      )}

      {loading ? <Spinner /> : (
        <div className="bg-card rounded-xl border border-border overflow-hidden">
          <table className="w-full text-[12px]">
            <thead><tr className="border-b border-border bg-muted/20">
              {["MSSV", "Họ tên", "Khoa", "Ngành", "Lớp", "Khóa", "Email", "GPA TL", "Trạng thái", ""].map(h => (
                <th key={h} className="px-3 py-2.5 text-left text-muted-foreground font-medium text-[11px]">{h}</th>
              ))}
            </tr></thead>
            <tbody className="divide-y divide-border">
              {students.map(s => {
                const st = STATUS_LABELS[s.trangThai ?? "active"] ?? STATUS_LABELS.active;
                return (
                  <tr key={s.maSV} className="hover:bg-muted/20">
                    <td className="px-3 py-2.5 font-mono text-primary font-semibold">{s.maSV}</td>
                    <td className="px-3 py-2.5 font-medium text-foreground">{s.hoTen}</td>
                    <td className="px-3 py-2.5 text-muted-foreground">{s.faculty?.name ?? "—"}</td>
                    <td className="px-3 py-2.5 text-muted-foreground">{(s as any).major?.tenNganh ?? s.nganh ?? "—"}</td>
                    <td className="px-3 py-2.5 text-muted-foreground">{s.maLop ?? "—"}</td>
                    <td className="px-3 py-2.5 text-muted-foreground">{s.khoaHoc ?? "—"}</td>
                    <td className="px-3 py-2.5 text-muted-foreground">{s.email ?? "—"}</td>
                    <td className="px-3 py-2.5 font-semibold">
                      <span className={s.diemTBTichLuy != null ? (s.diemTBTichLuy >= 3.0 ? "text-emerald-600" : s.diemTBTichLuy >= 2.0 ? "text-amber-600" : "text-red-600") : "text-muted-foreground"}>
                        {s.diemTBTichLuy != null ? s.diemTBTichLuy.toFixed(2) : "—"}
                      </span>
                    </td>
                    <td className="px-3 py-2.5"><span className={`px-2 py-0.5 rounded-full text-[11px] font-medium ${st.cls}`}>{st.label}</span></td>
                    <td className="px-3 py-2.5">
                      <div className="flex gap-2">
                        <button onClick={() => openEdit(s)} className="text-primary hover:underline flex items-center gap-1"><Pencil className="w-3 h-3" />Sửa</button>
                        <button onClick={() => handleDelete(s.maSV)} className="text-red-600 hover:underline flex items-center gap-1"><Trash2 className="w-3 h-3" />Xóa</button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
          {students.length === 0 && <div className="py-10 text-center text-muted-foreground text-[13px]">Chưa có sinh viên nào.</div>}
        </div>
      )}
    </div>
  );
}

// ═══════════════════════════════════════════════════════════════════════════════
//  TUITION CONFIG — Cấu hình giá/tín chỉ theo khoa & Chính sách giảm trừ
// ═══════════════════════════════════════════════════════════════════════════════

const DIEN_CHINH_SACH_OPTIONS = [
  { value: "HO_NGHEO", label: "Hộ nghèo" },
  { value: "CAN_NGHEO", label: "Hộ cận nghèo" },
  { value: "DAN_TOC", label: "Dân tộc thiểu số" },
  { value: "KHUYET_TAT", label: "Khuyết tật" },
  { value: "CON_THUONG_BINH", label: "Con thương binh/liệt sĩ" },
  { value: "MOC_COI", label: "Mồ côi" },
  { value: "HO_NGHEO_VUOT_KHO", label: "Hộ nghèo vượt khó" },
  { value: "KHAC", label: "Khác" },
];

function getChinhSachLabel(code?: string) {
  if (!code) return "—";
  return DIEN_CHINH_SACH_OPTIONS.find(c => c.value === code)?.label ?? code;
}

export function TuitionConfigManagement() {
  const [semesters, setSemesters] = useState<SemesterDTO[]>([]);
  const [semFilter, setSemFilter] = useState("");
  const [configs, setConfigs] = useState<TuitionConfigDTO[]>([]);
  const [policies, setPolicies] = useState<SubsidyPolicyDTO[]>([]);
  const [faculties, setFaculties] = useState<FacultyDTO[]>([]);
  const [loading, setLoading] = useState(true);
  const [tab, setTab] = useState<"price" | "subsidy">("price");
  
  // Modal state
  const [modal, setModal] = useState<null | { type: "price"; config?: TuitionConfigDTO } | { type: "subsidy"; policy?: SubsidyPolicyDTO }>(null);
  const [form, setForm] = useState({ facultyId: 0, donGiaMotTC: 500000 });
  const [policyForm, setPolicyForm] = useState({ dienChinhSach: "HO_NGHEO", tenChinhSach: "", mucGiam: 100, moTa: "", active: true });

  useEffect(() => {
    (async () => {
      try {
        const [sems, facs, pols] = await Promise.all([
          semesterAPI.getAll(),
          facultyAPI.getAll().catch(() => [] as FacultyDTO[]),
          subsidyPolicyAPI.getAll().catch(() => [] as SubsidyPolicyDTO[]),
        ]);
        setSemesters(sems);
        setSemFilter(sems[0]?.code ?? "");
        setFaculties(Array.isArray(facs) ? facs : []);
        setPolicies(Array.isArray(pols) ? pols : []);
      } catch (e) { console.error(e); } finally { setLoading(false); }
    })();
  }, []);

  useEffect(() => { if (semFilter && tab === "price") loadConfigs(); }, [semFilter]);

  const loadConfigs = async () => {
    try {
      const data = await tuitionConfigAPI.getBySemester(semFilter);
      setConfigs(Array.isArray(data) ? data : []);
    } catch (e) { console.error(e); }
  };

  const handleSaveConfig = async () => {
    if (!form.facultyId) { toast.error("Chọn khoa"); return; }
    if (!form.donGiaMotTC || form.donGiaMotTC < 100000) { toast.error("Giá tối thiểu 100,000đ/tín chỉ"); return; }
    try {
      if (modal?.type === "price" && modal.config?.id) {
        await tuitionConfigAPI.update(modal.config.id, { ...form, maHK: semFilter });
        toast.success("Đã cập nhật giá");
      } else {
        await tuitionConfigAPI.save({ ...form, maHK: semFilter });
        toast.success("Đã thêm cấu hình");
      }
      setModal(null);
      loadConfigs();
    } catch (e: any) { toast.error(e.message); }
  };

  const handleDeleteConfig = async (id: number) => {
    if (!confirm("Xóa cấu hình này?")) return;
    try { await tuitionConfigAPI.delete(id); loadConfigs(); toast.success("Đã xóa"); }
    catch (e: any) { toast.error(e.message); }
  };

  const handleSavePolicy = async () => {
    if (!policyForm.tenChinhSach) { toast.error("Nhập tên chính sách"); return; }
    try {
      if (modal?.type === "subsidy" && modal.policy?.id) {
        await subsidyPolicyAPI.update(modal.policy.id, policyForm);
        toast.success("Đã cập nhật chính sách");
      } else {
        await subsidyPolicyAPI.create(policyForm);
        toast.success("Đã thêm chính sách");
      }
      setModal(null);
      const data = await subsidyPolicyAPI.getAll();
      setPolicies(Array.isArray(data) ? data : []);
    } catch (e: any) { toast.error(e.message); }
  };

  const handleDeletePolicy = async (id: number) => {
    if (!confirm("Xóa chính sách này?")) return;
    try { await subsidyPolicyAPI.delete(id); setPolicies(prev => prev.filter(p => p.id !== id)); toast.success("Đã xóa"); }
    catch (e: any) { toast.error(e.message); }
  };

  const fldCls3 = "w-full px-2.5 py-1.5 bg-background border border-border rounded-lg text-foreground focus:outline-none focus:ring-1 focus:ring-ring text-[12px]";

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h2 style={{ fontSize: "16px", fontWeight: 700 }} className="text-foreground">Cấu hình Học phí</h2>
        <select value={semFilter} onChange={e => setSemFilter(e.target.value)}
          className="px-2.5 py-1.5 bg-background border border-border rounded-lg text-foreground text-[12px]">
          {[...semesters].reverse().map(s => <option key={s.id} value={s.code}>{s.name}</option>)}
        </select>
      </div>

      {/* Tabs: Giá / Chính sách */}
      <div className="flex gap-1 bg-muted/40 rounded-lg p-1 w-fit">
        <button onClick={() => setTab("price")} className={`px-4 py-1.5 rounded-md text-[12px] font-semibold transition ${tab === "price" ? "bg-card text-foreground shadow-sm" : "text-muted-foreground hover:text-foreground"}`}>
          💰 Giá / tín chỉ
        </button>
        <button onClick={() => setTab("subsidy")} className={`px-4 py-1.5 rounded-md text-[12px] font-semibold transition ${tab === "subsidy" ? "bg-card text-foreground shadow-sm" : "text-muted-foreground hover:text-foreground"}`}>
          🎗️ Chính sách giảm trừ
        </button>
      </div>

      {/* ── Tab: Giá / tín chỉ ── */}
      {tab === "price" && (
        <>
          <div className="flex items-center justify-between">
            <p className="text-[11px] text-muted-foreground">Giá được áp dụng tự động khi tạo hóa đơn học phí cho học kỳ <strong>{semFilter}</strong></p>
            <button onClick={() => { setForm({ facultyId: 0, donGiaMotTC: 500000 }); setModal({ type: "price" }); }}
              className="flex items-center gap-1.5 px-3 py-1.5 bg-primary text-primary-foreground rounded-lg hover:opacity-90 text-[12px] font-semibold">
              <Plus className="w-3.5 h-3.5" /> Thêm cấu hình
            </button>
          </div>
          <div className="bg-card rounded-xl border border-border overflow-hidden">
            <table className="w-full text-[12px]">
              <thead><tr className="border-b border-border bg-muted/20">
                {["Khoa", "Giá / tín chỉ", "Học kỳ", ""].map(h => (
                  <th key={h} className="px-3 py-2.5 text-left text-muted-foreground font-medium text-[11px]">{h}</th>
                ))}
              </tr></thead>
              <tbody className="divide-y divide-border">
                {configs.map(c => (
                  <tr key={c.id} className="hover:bg-muted/20">
                    <td className="px-3 py-2.5 font-medium text-foreground">{c.facultyName ?? `Khoa #${c.facultyId}`}</td>
                    <td className="px-3 py-2.5 font-semibold text-emerald-600">{(c.donGiaMotTC ?? 0).toLocaleString()}đ</td>
                    <td className="px-3 py-2.5 text-muted-foreground">{c.maHK}</td>
                    <td className="px-3 py-2.5">
                      <div className="flex gap-2">
                        <button onClick={() => { setForm({ facultyId: c.facultyId, donGiaMotTC: c.donGiaMotTC }); setModal({ type: "price", config: c }); }}
                          className="text-primary hover:underline flex items-center gap-1"><Pencil className="w-3 h-3" />Sửa</button>
                        <button onClick={() => handleDeleteConfig(c.id)}
                          className="text-red-600 hover:underline flex items-center gap-1"><Trash2 className="w-3 h-3" />Xóa</button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
            {configs.length === 0 && <div className="py-10 text-center text-muted-foreground text-[13px]">Chưa có cấu hình giá cho học kỳ này</div>}
          </div>
        </>
      )}

      {/* ── Tab: Chính sách giảm trừ ── */}
      {tab === "subsidy" && (
        <>
          <div className="flex items-center justify-between">
            <p className="text-[11px] text-muted-foreground">Giảm trừ được áp dụng tự động dựa trên diện chính sách của sinh viên</p>
            <button onClick={() => { setPolicyForm({ dienChinhSach: "HO_NGHEO", tenChinhSach: "", mucGiam: 100, moTa: "", active: true }); setModal({ type: "subsidy" }); }}
              className="flex items-center gap-1.5 px-3 py-1.5 bg-primary text-primary-foreground rounded-lg hover:opacity-90 text-[12px] font-semibold">
              <Plus className="w-3.5 h-3.5" /> Thêm chính sách
            </button>
          </div>
          <div className="bg-card rounded-xl border border-border overflow-hidden">
            <table className="w-full text-[12px]">
              <thead><tr className="border-b border-border bg-muted/20">
                {["Diện chính sách", "Tên", "Giảm (%)", "Mô tả", "Active", ""].map(h => (
                  <th key={h} className="px-3 py-2.5 text-left text-muted-foreground font-medium text-[11px]">{h}</th>
                ))}
              </tr></thead>
              <tbody className="divide-y divide-border">
                {policies.map(p => (
                  <tr key={p.id} className="hover:bg-muted/20">
                    <td className="px-3 py-2.5"><span className="px-2 py-0.5 bg-violet-100 text-violet-700 rounded-full text-[11px] font-medium">{getChinhSachLabel(p.dienChinhSach)}</span></td>
                    <td className="px-3 py-2.5 font-medium text-foreground">{p.tenChinhSach}</td>
                    <td className="px-3 py-2.5 font-semibold text-orange-600">{p.mucGiam}%</td>
                    <td className="px-3 py-2.5 text-muted-foreground text-[11px] max-w-[200px] truncate">{p.moTa ?? "—"}</td>
                    <td className="px-3 py-2.5"><span className={`px-2 py-0.5 rounded-full text-[11px] font-medium ${p.active ? "bg-emerald-100 text-emerald-700" : "bg-muted text-muted-foreground"}`}>{p.active ? "Bật" : "Tắt"}</span></td>
                    <td className="px-3 py-2.5">
                      <div className="flex gap-2">
                        <button onClick={() => { setPolicyForm({ dienChinhSach: p.dienChinhSach, tenChinhSach: p.tenChinhSach, mucGiam: p.mucGiam, moTa: p.moTa ?? "", active: p.active }); setModal({ type: "subsidy", policy: p }); }}
                          className="text-primary hover:underline flex items-center gap-1"><Pencil className="w-3 h-3" />Sửa</button>
                        <button onClick={() => handleDeletePolicy(p.id)}
                          className="text-red-600 hover:underline flex items-center gap-1"><Trash2 className="w-3 h-3" />Xóa</button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
            {policies.length === 0 && <div className="py-10 text-center text-muted-foreground text-[13px]">Chưa có chính sách giảm trừ nào</div>}
          </div>
        </>
      )}

      {/* ── Modal: Thêm/Sửa cấu hình giá ── */}
      {modal?.type === "price" && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="bg-card rounded-2xl shadow-2xl w-full max-w-md p-6">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-foreground font-bold text-[14px]">{modal.config ? "Sửa cấu hình giá" : "Thêm cấu hình giá"}</h3>
              <button onClick={() => setModal(null)} className="text-muted-foreground hover:text-foreground"><X className="w-4 h-4" /></button>
            </div>
            <div className="space-y-3">
              <div>
                <label className="block text-[11px] font-medium text-muted-foreground mb-1">Khoa</label>
                <select value={form.facultyId} onChange={e => setForm(f => ({ ...f, facultyId: Number(e.target.value) }))} className={fldCls3}
                  disabled={!!modal.config}>
                  <option value={0}>— Chọn khoa —</option>
                  {faculties.map(f => <option key={f.id} value={f.id}>{f.name}</option>)}
                </select>
              </div>
              <div>
                <label className="block text-[11px] font-medium text-muted-foreground mb-1">Giá / 1 tín chỉ (VND)</label>
                <input type="number" value={form.donGiaMotTC} onChange={e => setForm(f => ({ ...f, donGiaMotTC: Number(e.target.value) }))}
                  className={fldCls3} min={100000} step={10000} />
                <p className="text-[10px] text-muted-foreground mt-0.5">VD: 500,000đ/tín chỉ</p>
              </div>
            </div>
            <div className="flex justify-end gap-2 mt-5">
              <button onClick={() => setModal(null)} className="px-3 py-1.5 bg-muted text-muted-foreground rounded-lg text-[12px]">Hủy</button>
              <button onClick={handleSaveConfig} className="px-4 py-1.5 bg-primary text-primary-foreground rounded-lg text-[12px] font-semibold">{modal.config ? "Cập nhật" : "Thêm"}</button>
            </div>
          </div>
        </div>
      )}

      {/* ── Modal: Thêm/Sửa chính sách giảm trừ ── */}
      {modal?.type === "subsidy" && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="bg-card rounded-2xl shadow-2xl w-full max-w-md p-6">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-foreground font-bold text-[14px]">{modal.policy ? "Sửa chính sách" : "Thêm chính sách"}</h3>
              <button onClick={() => setModal(null)} className="text-muted-foreground hover:text-foreground"><X className="w-4 h-4" /></button>
            </div>
            <div className="space-y-3">
              <div>
                <label className="block text-[11px] font-medium text-muted-foreground mb-1">Diện chính sách</label>
                <select value={policyForm.dienChinhSach} onChange={e => setPolicyForm(f => ({ ...f, dienChinhSach: e.target.value }))} className={fldCls3}
                  disabled={!!modal.policy}>
                  {DIEN_CHINH_SACH_OPTIONS.map(d => <option key={d.value} value={d.value}>{d.label}</option>)}
                </select>
              </div>
              <div>
                <label className="block text-[11px] font-medium text-muted-foreground mb-1">Tên chính sách</label>
                <input value={policyForm.tenChinhSach} onChange={e => setPolicyForm(f => ({ ...f, tenChinhSach: e.target.value }))}
                  className={fldCls3} placeholder="VD: Miễn 100% học phí" />
              </div>
              <div>
                <label className="block text-[11px] font-medium text-muted-foreground mb-1">Mức giảm (%)</label>
                <input type="number" value={policyForm.mucGiam} onChange={e => setPolicyForm(f => ({ ...f, mucGiam: Number(e.target.value) }))}
                  className={fldCls3} min={0} max={100} />
              </div>
              <div>
                <label className="block text-[11px] font-medium text-muted-foreground mb-1">Mô tả</label>
                <textarea value={policyForm.moTa} onChange={e => setPolicyForm(f => ({ ...f, moTa: e.target.value }))}
                  className={fldCls3} rows={2} placeholder="Mô tả chính sách..." />
              </div>
              <div className="flex items-center gap-2">
                <input type="checkbox" checked={policyForm.active} onChange={e => setPolicyForm(f => ({ ...f, active: e.target.checked }))}
                  className="w-4 h-4 rounded" />
                <span className="text-[12px] text-foreground">Đang áp dụng</span>
              </div>
            </div>
            <div className="flex justify-end gap-2 mt-5">
              <button onClick={() => setModal(null)} className="px-3 py-1.5 bg-muted text-muted-foreground rounded-lg text-[12px]">Hủy</button>
              <button onClick={handleSavePolicy} className="px-4 py-1.5 bg-primary text-primary-foreground rounded-lg text-[12px] font-semibold">{modal.policy ? "Cập nhật" : "Thêm"}</button>
            </div>
          </div>
        </div>
      )}

    </div>
  );
}


// ═══════════════════════════════════════════════════════════════════════════════
//  TUITION MANAGEMENT — Quản lý học phí sinh viên
// ═══════════════════════════════════════════════════════════════════════════════

export function TuitionManagement() {
  const [semesters, setSemesters] = useState<SemesterDTO[]>([]);
  const [semFilter, setSemFilter] = useState("");
  const [tuitions, setTuitions] = useState<TuitionDTO[]>([]);
  const [students, setStudents] = useState<StudentDTO[]>([]);
  const [policies, setPolicies] = useState<SubsidyPolicyDTO[]>([]);
  const [configs, setConfigs] = useState<TuitionConfigDTO[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [showDetail, setShowDetail] = useState<TuitionDTO | null>(null);
  const [paymentModal, setPaymentModal] = useState<TuitionDTO | null>(null);
  const [payAmount, setPayAmount] = useState(0);

  useEffect(() => {
    (async () => {
      try {
        const [sems, pols] = await Promise.all([
          semesterAPI.getAll(),
          subsidyPolicyAPI.getAll().catch(() => [] as SubsidyPolicyDTO[]),
        ]);
        setSemesters(sems);
        setSemFilter(sems[0]?.code ?? "");
        setPolicies(Array.isArray(pols) ? pols : []);
      } catch (e) { console.error(e); } finally { setLoading(false); }
    })();
  }, []);

  useEffect(() => { if (semFilter) loadData(); }, [semFilter]);

  const loadData = async () => {
    setLoading(true);
    try {
      const [tData, sData, cData] = await Promise.all([
        tuitionAPI.synchronizeForSemester(semFilter),
        studentAPI.getAll({ size: 500 }).then(r => (r as any).content ?? r),
        tuitionConfigAPI.getBySemester(semFilter).catch(() => [] as TuitionConfigDTO[]),
      ]);
      setTuitions(Array.isArray(tData) ? tData : []);
      setStudents(Array.isArray(sData) ? sData : []);
      setConfigs(Array.isArray(cData) ? cData : []);
    } catch (e) { console.error(e); toast.error(e instanceof Error ? e.message : "Không thể đồng bộ học phí"); } finally { setLoading(false); }
  };

  const handlePay = async () => {
    if (!paymentModal) return;
    if (payAmount <= 0) { toast.error("Nhập số tiền > 0"); return; }
    try {
      await tuitionAPI.pay({ maHK: semFilter, maSV: paymentModal.maSV, soTien: payAmount });
      toast.success("Đã ghi nhận thanh toán");
      setPaymentModal(null);
      loadData();
    } catch (e: any) { toast.error(e.message); }
  };

  // Filter & merge with student info
  const filtered = useMemo(() => {
    let list = tuitions;
    // Merge with student names
    list = list.map(t => {
      const sv = students.find(s => s.maSV === t.maSV);
      return { ...t, hoTen: t.hoTen ?? sv?.hoTen ?? "", dienChinhSach: t.dienChinhSach ?? sv?.dienChinhSach, maLop: t.maLop ?? sv?.maLop };
    });
    if (search) {
      const q = search.toLowerCase();
      list = list.filter(t => (t.maSV || "").toLowerCase().includes(q) || (t.hoTen ?? "").toLowerCase().includes(q));
    }
    return list;
  }, [tuitions, students, search]);

  // Stats
  const stats = useMemo(() => ({
    total: filtered.length,
    paid: filtered.filter(t => t.trangThai === "paid").length,
    partial: filtered.filter(t => t.trangThai === "partial").length,
    unpaid: filtered.filter(t => t.trangThai === "unpaid").length,
    totalAmount: filtered.reduce((s, t) => s + (t.tongHocPhi ?? 0), 0),
    totalPaid: filtered.reduce((s, t) => s + (t.soTienDaDong ?? 0), 0),
    totalDiscount: filtered.reduce((s, t) => s + (t.giamTru ?? 0), 0),
    rate: filtered.length > 0 ? Math.round((filtered.filter(t => t.trangThai === "paid").length / filtered.length) * 100) : 0,
  }), [filtered]);

  const getPolicyForStudent = (dienChinhSach?: string) => {
    if (!dienChinhSach) return null;
    return policies.find(p => p.dienChinhSach === dienChinhSach && p.active);
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <div>
          <h2 style={{ fontSize: "16px", fontWeight: 700 }} className="text-foreground">Quản lý Học phí</h2>
          <p className="text-[11px] text-muted-foreground">Theo dõi và quản lý học phí sinh viên</p>
        </div>
        <div className="flex items-center gap-2">
          <select value={semFilter} onChange={e => setSemFilter(e.target.value)}
            className="px-2.5 py-1.5 bg-background border border-border rounded-lg text-foreground text-[12px]">
            {[...semesters].reverse().map(s => <option key={s.id} value={s.code}>{s.name}</option>)}
          </select>
          <button onClick={() => { /* export excel */ }}
            className="flex items-center gap-1.5 px-3 py-1.5 bg-blue-600 hover:bg-blue-700 text-white rounded-lg text-[12px] font-medium">
            <FileSpreadsheet className="w-3.5 h-3.5" /> Xuất Excel
          </button>
        </div>
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-6 gap-3">
        {[
          { label: "Tổng SV", val: stats.total, cls: "bg-blue-50 border-blue-200 text-blue-800" },
          { label: "Đã đóng đủ", val: stats.paid, cls: "bg-emerald-50 border-emerald-200 text-emerald-800" },
          { label: "Đã đóng một phần", val: stats.partial, cls: "bg-amber-50 border-amber-200 text-amber-800" },
          { label: "Chưa đóng", val: stats.unpaid, cls: "bg-rose-50 border-rose-200 text-rose-800" },
          { label: "Tổng tiền", val: `${stats.totalAmount.toLocaleString()}đ`, cls: "bg-violet-50 border-violet-200 text-violet-800" },
          { label: "Giảm trừ", val: `${stats.totalDiscount.toLocaleString()}đ`, cls: "bg-orange-50 border-orange-200 text-orange-800" },
        ].map((c, i) => (
          <div key={i} className={`rounded-xl border p-3 ${c.cls}`}>
            <div className="text-[10px] opacity-70 uppercase tracking-wide">{c.label}</div>
            <div className="text-[18px] font-bold">{c.val}</div>
          </div>
        ))}
      </div>

      {/* Progress bar */}
      <div className="bg-card border border-border rounded-xl p-3">
        <div className="flex items-center justify-between mb-1">
          <span className="text-[11px] text-muted-foreground">Tỷ lệ đóng học phí</span>
          <span className="text-[11px] font-semibold text-foreground">{stats.rate}%</span>
        </div>
        <div className="w-full h-2 bg-muted rounded-full overflow-hidden">
          <div className="h-full bg-emerald-500 rounded-full transition-all" style={{ width: `${stats.rate}%` }} />
        </div>
      </div>

      {/* Search */}
      <div className="relative max-w-xs">
        <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-muted-foreground" />
        <input value={search} onChange={e => setSearch(e.target.value)} placeholder="Tìm kiếm theo mã SV, họ tên..."
          className="w-full pl-8 pr-3 py-1.5 bg-background border border-border rounded-lg text-foreground focus:outline-none focus:ring-1 focus:ring-ring text-[12px]" />
      </div>

      {/* Table */}
      {loading ? <Spinner /> : (
        <div className="bg-card rounded-xl border border-border overflow-hidden">
          <table className="w-full text-[12px]">
            <thead><tr className="border-b border-border bg-muted/20">
              {["Mã SV", "Họ tên", "Lớp", "TC", "Học phí", "Giảm trừ", "Chính sách", "Phải đóng", "Đã đóng", "Hạn", "Trạng thái", ""].map(h => (
                <th key={h} className="px-3 py-2.5 text-left text-muted-foreground font-medium text-[11px]">{h}</th>
              ))}
            </tr></thead>
            <tbody className="divide-y divide-border">
              {filtered.map(t => {
                const policy = getPolicyForStudent(t.dienChinhSach);
                return (
                  <tr key={t.id} className="hover:bg-muted/20">
                    <td className="px-3 py-2.5 font-mono text-primary font-semibold">{t.maSV}</td>
                    <td className="px-3 py-2.5 font-medium text-foreground">{t.hoTen ?? "—"}</td>
                    <td className="px-3 py-2.5 text-muted-foreground">{t.maLop ?? "—"}</td>
                    <td className="px-3 py-2.5 font-semibold">{t.soTinChi}</td>
                    <td className="px-3 py-2.5">{(t.tongHocPhi ?? 0).toLocaleString()}đ</td>
                    <td className="px-3 py-2.5 text-orange-600">-{(t.giamTru ?? 0).toLocaleString()}đ</td>
                    <td className="px-3 py-2.5">
                      {policy ? (
                        <span className="px-2 py-0.5 bg-violet-100 text-violet-700 rounded-full text-[10px] font-medium">{getChinhSachLabel(t.dienChinhSach)} ({policy.mucGiam}%)</span>
                      ) : (
                        <span className="text-muted-foreground text-[11px]">—</span>
                      )}
                    </td>
                    <td className="px-3 py-2.5 font-semibold text-foreground">{(t.soTienPhaiDong ?? 0).toLocaleString()}đ</td>
                    <td className="px-3 py-2.5 text-emerald-600">{(t.soTienDaDong ?? 0).toLocaleString()}đ</td>
                    <td className="px-3 py-2.5 text-muted-foreground text-[11px]">{t.hanDong ?? "—"}</td>
                    <td className="px-3 py-2.5">
                      <span className={`px-2 py-0.5 rounded-full text-[11px] font-medium ${
                        t.trangThai === "paid" ? "bg-emerald-100 text-emerald-700" :
                        t.trangThai === "partial" ? "bg-amber-100 text-amber-700" :
                        "bg-rose-100 text-rose-700"
                      }`}>
                        {t.trangThai === "paid" ? "Đã đóng" : t.trangThai === "partial" ? "Một phần" : "Chưa đóng"}
                      </span>
                    </td>
                    <td className="px-3 py-2.5">
                      <div className="flex gap-2">
                        <button onClick={() => setShowDetail(t)}
                          className="text-primary hover:underline flex items-center gap-1"><Eye className="w-3 h-3" />Xem</button>
                        {t.trangThai !== "paid" && (
                          <button onClick={() => { setPaymentModal(t); setPayAmount(t.soTienPhaiDong - t.soTienDaDong); }}
                            className="text-emerald-600 hover:underline flex items-center gap-1"><Save className="w-3 h-3" />Thu</button>
                        )}
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
          {filtered.length === 0 && <div className="py-10 text-center text-muted-foreground text-[13px]">Chưa có dữ liệu học phí cho học kỳ này.</div>}
        </div>
      )}

      {/* Detail Modal */}
      {showDetail && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="bg-card rounded-2xl shadow-2xl w-full max-w-lg p-6">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-foreground font-bold text-[14px]">Chi tiết học phí — {showDetail.maSV}</h3>
              <button onClick={() => setShowDetail(null)} className="text-muted-foreground hover:text-foreground"><X className="w-4 h-4" /></button>
            </div>
            <div className="grid grid-cols-2 gap-3 text-[12px]">
              {[
                ["Sinh viên", `${showDetail.maSV} — ${showDetail.hoTen ?? ""}`],
                ["Học kỳ", showDetail.maHK],
                ["Số tín chỉ", showDetail.soTinChi],
                ["Đơn giá", `${(showDetail.hocPhiMotTC ?? 0).toLocaleString()}đ/tín chỉ`],
                ["Tổng học phí", `${(showDetail.tongHocPhi ?? 0).toLocaleString()}đ`],
                ["Giảm trừ", `-${(showDetail.giamTru ?? 0).toLocaleString()}đ`],
                ["Phải đóng", `${(showDetail.soTienPhaiDong ?? 0).toLocaleString()}đ`],
                ["Đã đóng", `${(showDetail.soTienDaDong ?? 0).toLocaleString()}đ`],
                ["Hạn đóng", showDetail.hanDong ?? "—"],
                ["Trạng thái", showDetail.trangThai === "paid" ? "✅ Đã đóng" : showDetail.trangThai === "partial" ? "⚠️ Một phần" : "❌ Chưa đóng"],
                ["Ghi chú", showDetail.ghiChu ?? "—"],
                ["Cập nhật", showDetail.thoiGianCapNhat ? new Date(showDetail.thoiGianCapNhat).toLocaleString("vi-VN") : "—"],
              ].map(([label, val], i) => (
                <div key={i} className={i >= 8 ? "col-span-2" : ""}>
                  <div className="text-muted-foreground text-[10px]">{label}</div>
                  <div className="font-medium text-foreground">{val}</div>
                </div>
              ))}
            </div>
            <div className="flex justify-end mt-4">
              <button onClick={() => setShowDetail(null)} className="px-4 py-1.5 bg-muted text-muted-foreground rounded-lg text-[12px]">Đóng</button>
            </div>
          </div>
        </div>
      )}

      {/* Payment Modal */}
      {paymentModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="bg-card rounded-2xl shadow-2xl w-full max-w-md p-6">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-foreground font-bold text-[14px]">Thu học phí — {paymentModal.maSV}</h3>
              <button onClick={() => setPaymentModal(null)} className="text-muted-foreground hover:text-foreground"><X className="w-4 h-4" /></button>
            </div>
            <div className="space-y-3">
              <div className="bg-muted/20 rounded-lg p-3 text-[12px]">
                <div className="flex justify-between"><span className="text-muted-foreground">Phải đóng:</span><span className="font-semibold">{(paymentModal.soTienPhaiDong ?? 0).toLocaleString()}đ</span></div>
                <div className="flex justify-between"><span className="text-muted-foreground">Đã đóng:</span><span className="text-emerald-600 font-semibold">{(paymentModal.soTienDaDong ?? 0).toLocaleString()}đ</span></div>
                <div className="flex justify-between border-t border-border mt-1 pt-1"><span className="text-muted-foreground">Còn thiếu:</span><span className="text-rose-600 font-semibold">{((paymentModal.soTienPhaiDong ?? 0) - (paymentModal.soTienDaDong ?? 0)).toLocaleString()}đ</span></div>
              </div>
              <div>
                <label className="block text-[11px] font-medium text-muted-foreground mb-1">Số tiền thu (VND)</label>
                <input type="number" value={payAmount} onChange={e => setPayAmount(Number(e.target.value))}
                  className={fldCls3} min={1000} step={1000} />
              </div>
            </div>
            <div className="flex justify-end gap-2 mt-5">
              <button onClick={() => setPaymentModal(null)} className="px-3 py-1.5 bg-muted text-muted-foreground rounded-lg text-[12px]">Hủy</button>
              <button onClick={handlePay} className="px-4 py-1.5 bg-emerald-600 text-white rounded-lg text-[12px] font-semibold">Xác nhận thu</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}


// ─── Chương trình đào tạo ───────────────────────────────────────────────────────
function MultipleCourseSelect({ courses, onAdd }: { courses: CourseDTO[]; onAdd: (list: string[]) => void }) {
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const toggle = (maMH: string) => {
    const next = new Set(selected);
    next.has(maMH) ? next.delete(maMH) : next.add(maMH);
    setSelected(next);
  };
  return (
    <div>
      <div className="max-h-40 overflow-y-auto border border-border rounded-lg mb-2">
        {courses.map(c => (
          <label key={c.maMH} className="flex items-center gap-2 px-3 py-1.5 hover:bg-muted/30 cursor-pointer text-[12px]">
            <input type="checkbox" checked={selected.has(c.maMH)} onChange={() => toggle(c.maMH)} className="w-3.5 h-3.5" />
            {c.maMH} - {c.tenMH} ({c.facultyName ?? "—"})
          </label>
        ))}
        {courses.length === 0 && <p className="px-3 py-2 text-muted-foreground text-[12px]">Tất cả môn đã là đại cương hoặc đã được thêm</p>}
      </div>
      <button onClick={() => { if (selected.size > 0) { onAdd(Array.from(selected)); setSelected(new Set()); } }}
        disabled={selected.size === 0}
        className="px-3 py-1.5 bg-emerald-600 text-white rounded-lg text-[12px] font-semibold disabled:opacity-50">
        Thêm {selected.size} môn vào đại cương
      </button>
    </div>
  );
}
