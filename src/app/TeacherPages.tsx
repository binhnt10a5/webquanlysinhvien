import { useState, useEffect, useMemo } from "react";
import {
  AppUser, dashboardAPI, TeacherStats,
  classSectionAPI, ClassSectionDTO,
  scheduleAPI, ScheduleSessionDTO, ExamScheduleDTO,
  profileAPI, ProfileDTO, gradeAPI,
  registrationAPI, studentAPI, attendanceAPI, notificationAPI,
  type StudentDTO, type AttendanceDTO, type GradeDTO, type NotificationDTO
} from "./services/api";
import { CheckCircle2, XCircle, AlertCircle, Clock, BookOpen, Award, BarChart3,
  CalendarCheck, Bell, TrendingUp, ChevronDown, ChevronRight, Info,
  User, Phone, Mail, MapPin, Edit3, Save, FileText, Download, Eye,
  GraduationCap, Lock, Users, Calendar, HelpCircle, CheckCircle, Flame, Search } from "lucide-react";
import { toast } from "sonner";
import {
  ResponsiveContainer, BarChart, Bar, XAxis, YAxis, Tooltip, CartesianGrid,
  PieChart, Pie, Cell, Legend
} from "recharts";

// ─── Helpers ──────────────────────────────────────────────────────────────────

const DAY_LABELS: Record<number, string> = { 2:"Thứ 2", 3:"Thứ 3", 4:"Thứ 4", 5:"Thứ 5", 6:"Thứ 6", 7:"Thứ 7" };

function xlBadge(xl: string | null | undefined): string {
  const map: Record<string, string> = {
    "A": "bg-emerald-100 text-emerald-700",
    "B+": "bg-blue-100 text-blue-700",
    "B": "bg-violet-100 text-violet-700",
    "C+": "bg-amber-100 text-amber-700",
    "C": "bg-orange-100 text-orange-700",
    "D": "bg-red-100 text-red-700",
    "F": "bg-red-200 text-red-800",
  };
  return xl ? (map[xl] ?? "") : "";
}

function Spinner() {
  return (
    <div className="flex items-center justify-center py-20">
      <div className="animate-spin w-8 h-8 border-2 border-primary border-t-transparent rounded-full" />
    </div>
  );
}

// ─── Teacher Dashboard ─────────────────────────────────────────────────────────

export function TeacherDashboard({ user }: { user: AppUser }) {
  const [stats, setStats] = useState<TeacherStats | null>(null);
  const [sections, setSections] = useState<ClassSectionDTO[]>([]);
  const [schedule, setSchedule] = useState<ScheduleSessionDTO[]>([]);
  const [profile, setProfile] = useState<ProfileDTO | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    Promise.all([
      dashboardAPI.getTeacherStats().then(setStats).catch(console.error),
      classSectionAPI.getAll({ maGV: user.refId }).then(setSections).catch(console.error),
      scheduleAPI.getMySchedule().then(setSchedule).catch(console.error),
      profileAPI.get().then(setProfile).catch(console.error),
    ]).finally(() => setLoading(false));
  }, [user.refId]);

  if (loading) return <Spinner />;

  // Thống kê phân bố sinh viên thực tế trong các lớp giảng dạy
  const classData = sections.map(sec => ({
    name: sec.maLHP,
    SinhVien: sec.siSoHienTai ?? 0,
    ToiDa: sec.siSoToiDa ?? 40,
  }));

  const summaryCards = [
    { label: "Lớp Học Phần Đang Dạy", val: stats?.classCount ?? sections.length, icon: <BookOpen className="w-5 h-5" />, color: "text-emerald-600 bg-emerald-50 dark:bg-emerald-950/40 dark:text-emerald-400 border-emerald-100 dark:border-emerald-900/50" },
    { label: "Tổng Số Học Viên", val: stats?.totalStudents ?? "—", icon: <Users className="w-5 h-5" />, color: "text-blue-600 bg-blue-50 dark:bg-blue-950/40 dark:text-blue-400 border-blue-100 dark:border-blue-900/50" },
    { label: "Lịch Giảng Hôm Nay", val: stats?.todaySessionCount ?? 0, icon: <Calendar className="w-5 h-5" />, color: "text-orange-600 bg-orange-50 dark:bg-orange-950/40 dark:text-orange-400 border-orange-100 dark:border-orange-900/50" },
    { label: "Điểm Chờ Phê Duyệt", val: stats?.pendingGradeCount ?? 0, icon: <Award className="w-5 h-5" />, color: "text-amber-600 bg-amber-50 dark:bg-amber-950/40 dark:text-amber-400 border-amber-100 dark:border-amber-900/50" },
  ];

  return (
    <div className="space-y-6">
      {/* Welcome Banner */}
      <div className="bg-gradient-to-r from-emerald-600 via-teal-600 to-cyan-700 rounded-2xl p-6 text-white shadow-lg relative overflow-hidden">
        <div className="absolute right-0 bottom-0 opacity-10 transform translate-x-12 translate-y-12">
          <Users className="w-64 h-64" />
        </div>
        <div className="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-2 bg-white/20 px-3 py-1 rounded-full w-fit mb-3">
              <Flame className="w-4 h-4 text-amber-200 animate-pulse" />
              <span style={{ fontSize: "11px", fontWeight: 600 }} className="text-white">Cổng Nghiệp Vụ Giảng Viên</span>
            </div>
            <h2 style={{ fontSize: "24px", fontWeight: 800 }} className="tracking-tight">Thầy/Cô: {profile?.hoTen ?? user.name ?? user.username}</h2>
            <p style={{ fontSize: "12px" }} className="text-emerald-100 mt-1">
              Học vị: <strong className="text-white font-semibold">{profile?.hocVi ?? "Giảng viên"}</strong> · Chuyên ngành: <strong className="text-white font-semibold">{profile?.chuyenNganh ?? "Khoa học máy tính"}</strong> · Email: <strong className="text-white font-semibold">{profile?.email ?? user.email ?? "—"}</strong>
            </p>
          </div>
          <div className="text-right shrink-0">
            <p style={{ fontSize: "11px" }} className="text-emerald-200">Học kỳ công tác</p>
            <span className="mt-1.5 inline-block px-3 py-1 bg-white/20 text-white rounded-full text-xs font-semibold border border-white/20">
              Học kỳ I - 2026
            </span>
          </div>
        </div>

        <div className="mt-6 grid grid-cols-2 md:grid-cols-4 gap-4">
          {summaryCards.map(s => (
            <div key={s.label} className="bg-white/10 hover:bg-white/15 transition-all border border-white/10 rounded-xl p-3.5">
              <div className="flex items-center justify-between gap-2 mb-1">
                <p style={{ fontSize: "10.5px" }} className="text-emerald-100">{s.label}</p>
                {s.icon}
              </div>
              <p style={{ fontSize: "22px", fontWeight: 800 }} className="text-white">{s.val}</p>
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
              <h3 style={{ fontSize: "14px", fontWeight: 700 }} className="text-foreground">Tỷ Lệ Sinh Viên Đăng Ký Lớp</h3>
              <p style={{ fontSize: "11px" }} className="text-muted-foreground">So sánh sĩ số hiện tại so với sức chứa tối đa của lớp học phần</p>
            </div>
            <BarChart3 className="w-5 h-5 text-emerald-500" />
          </div>
          <div className="h-[240px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={classData} margin={{ top: 10, right: 10, left: -25, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" className="stroke-border/50" />
                <XAxis dataKey="name" tickLine={false} axisLine={false} className="text-[11px] fill-muted-foreground" />
                <YAxis tickLine={false} axisLine={false} className="text-[11px] fill-muted-foreground" />
                <Tooltip contentStyle={{ background: "hsl(var(--card))", borderColor: "hsl(var(--border))", borderRadius: "8px" }} />
                <Bar dataKey="SinhVien" fill="#10B981" radius={[4, 4, 0, 0]} name="Đã đăng ký" />
                <Bar dataKey="ToiDa" fill="#E2E8F0" radius={[4, 4, 0, 0]} name="Sức chứa" />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Grades lock status Pie chart */}
        <div className="bg-card rounded-xl border border-border p-5">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h3 style={{ fontSize: "14px", fontWeight: 700 }} className="text-foreground">Trạng Thái Điểm Số</h3>
              <p style={{ fontSize: "11px" }} className="text-muted-foreground">Phân chia tỷ lệ khóa điểm các lớp giảng dạy</p>
            </div>
            <Award className="w-5 h-5 text-emerald-500" />
          </div>
          <div className="h-[180px] w-full flex items-center justify-center">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={[
                    { name: "Đã khóa điểm", value: sections.filter(s => s.gradesLocked).length, color: "#EF4444" },
                    { name: "Đang mở điểm", value: sections.filter(s => !s.gradesLocked).length, color: "#10B981" },
                  ].filter(v => v.value > 0)}
                  cx="50%"
                  cy="50%"
                  innerRadius={50}
                  outerRadius={70}
                  paddingAngle={5}
                  dataKey="value"
                >
                  {[
                    { name: "Đã khóa điểm", value: sections.filter(s => s.gradesLocked).length, color: "#EF4444" },
                    { name: "Đang mở điểm", value: sections.filter(s => !s.gradesLocked).length, color: "#10B981" },
                  ].filter(v => v.value > 0).map((entry, index) => (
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
              <span className="font-bold text-foreground">{sections.filter(s => s.gradesLocked).length} lớp</span>
            </div>
            <div className="flex items-center justify-between text-xs">
              <span className="flex items-center gap-1.5 text-muted-foreground">
                <span className="w-2.5 h-2.5 rounded-full bg-emerald-500" />
                Đang cập nhật (Mở)
              </span>
              <span className="font-bold text-foreground">{sections.filter(s => !s.gradesLocked).length} lớp</span>
            </div>
          </div>
        </div>
      </div>

      {/* Class List & Schedule Row */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {/* Class list with status */}
        <div className="bg-card rounded-xl border border-border p-5">
          <h3 style={{ fontSize: "14px", fontWeight: 700 }} className="text-foreground mb-4 flex items-center gap-2">
            <BookOpen className="w-4 h-4 text-emerald-500" /> Lớp Học Phần Đang Trực Tiếp
          </h3>
          <div className="space-y-3">
            {sections.map(sec => (
              <div key={sec.maLHP} className="p-3.5 bg-muted/20 hover:bg-muted/40 border border-border/50 rounded-xl transition-all flex items-center justify-between gap-4">
                <div>
                  <div className="flex items-center gap-2 mb-1">
                    <span style={{ fontSize: "13px", fontWeight: 700 }} className="text-foreground">{sec.maLHP}</span>
                    <span className="px-1.5 py-0.5 bg-muted text-muted-foreground rounded text-[10px] font-mono">{sec.maMH}</span>
                  </div>
                  <div className="flex items-center gap-3 text-[11px] text-muted-foreground">
                    <span>Sĩ số: <strong className="text-foreground font-semibold">{sec.siSoHienTai ?? 0}/{sec.siSoToiDa ?? 40} SV</strong></span>
                    <span>Phòng học: <strong className="text-foreground font-semibold">{sec.phongHoc ?? "—"}</strong></span>
                  </div>
                </div>
                <span className={`px-2.5 py-1 rounded-full text-xs font-semibold ${sec.gradesLocked ? "bg-red-500/10 text-red-600 dark:text-red-400" : "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400"}`}>
                  {sec.gradesLocked ? "Đã đóng điểm" : "Mở điểm"}
                </span>
              </div>
            ))}
            {sections.length === 0 && (
              <p style={{ fontSize: "12px" }} className="text-muted-foreground text-center py-8">Không có lớp học phần giảng dạy</p>
            )}
          </div>
        </div>

        {/* Weekly schedule of lecturer */}
        <div className="bg-card rounded-xl border border-border p-5">
          <h3 style={{ fontSize: "14px", fontWeight: 700 }} className="text-foreground mb-4 flex items-center gap-2">
            <Clock className="w-4 h-4 text-emerald-500" /> Lịch Giảng Dạy Tuần Này
          </h3>
          <div className="space-y-3 max-h-[300px] overflow-y-auto pr-1">
            {[2, 3, 4, 5, 6, 7].map(day => {
              const daySessions = schedule.filter(s => s.dayIndex === day);
              if (daySessions.length === 0) return null;
              return (
                <div key={day} className="p-3 bg-muted/20 border border-border/50 rounded-xl">
                  <p style={{ fontSize: "12px", fontWeight: 700 }} className="text-foreground mb-2 flex items-center gap-1.5">
                    <Calendar className="w-3.5 h-3.5 text-emerald-500" /> {DAY_LABELS[day]}
                  </p>
                  <div className="space-y-2">
                    {daySessions.map(sess => (
                      <div key={sess.id ?? sess.maLHP} className="flex items-center justify-between text-xs py-1.5 border-b border-border/40 last:border-0">
                        <div className="min-w-0 pr-3">
                          <p style={{ fontSize: "11.5px", fontWeight: 600 }} className="text-foreground truncate">{sess.maLHP}</p>
                          <p style={{ fontSize: "10px" }} className="text-muted-foreground truncate">Môn: {sess.course}</p>
                        </div>
                        <div className="text-right shrink-0">
                          <span className="font-mono font-bold text-foreground bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 px-1.5 py-0.5 rounded text-[10px]">
                            {sess.startTime}–{sess.endTime}
                          </span>
                          <p style={{ fontSize: "9.5px" }} className="text-muted-foreground mt-1">Phòng: {sess.room}</p>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              );
            })}
            {schedule.length === 0 && (
              <p style={{ fontSize: "12px" }} className="text-muted-foreground text-center py-8">Không có lịch dạy trong tuần</p>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

// ─── My Classes (Enter & Edit Grades) ──────────────────────────────────────────


export function MyClasses({ user }: { user: AppUser }) {
  const [sections, setSections] = useState<ClassSectionDTO[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedSection, setSelectedSection] = useState<string | null>(null);
  const [search, setSearch] = useState("");
  const [students, setStudents] = useState<StudentDTO[]>([]);
  const [studentsLoading, setStudentsLoading] = useState(false);

  useEffect(() => {
    classSectionAPI.getAll({ maGV: user.refId })
      .then(secs => { setSections(secs); })
      .catch(console.error)
      .finally(() => setLoading(false));
  }, [user.refId]);

  useEffect(() => {
    if (!selectedSection) return;
    setStudentsLoading(true);
    // Load registrations for this class, then load student details
    registrationAPI.getByClass(selectedSection)
      .then(regs => {
        const ids = regs.map(r => r.maSV).filter(Boolean) as string[];
        return Promise.all(ids.map(id => studentAPI.getById(id)));
      })
      .then(setStudents)
      .catch(console.error)
      .finally(() => setStudentsLoading(false));
  }, [selectedSection]);

  if (loading) return <Spinner />;

  const filteredStudents = students.filter(s => {
    const q = search.toLowerCase();
    return !q || (s.hoTen || "").toLowerCase().includes(q) || (s.maSV || "").toLowerCase().includes(q);
  });

  const sec = sections.find(s => s.maLHP === selectedSection);

  return (
    <div className="space-y-4">
      <h2 style={{ fontSize: "15px", fontWeight: 700 }} className="text-foreground">Lớp học phần của tôi</h2>

      <div className="grid grid-cols-3 gap-4">
        {/* Section list */}
        <div className="col-span-1 space-y-2">
          {sections.map(s => {
            const active = s.maLHP === selectedSection;
            return (
              <button key={s.maLHP} onClick={() => { setSelectedSection(s.maLHP); setSearch(""); setStudents([]); }}
                className={`w-full text-left p-3 rounded-xl border transition-all ${active ? "border-emerald-400 bg-emerald-50 dark:bg-emerald-900/20" : "border-border bg-card hover:border-emerald-200"}`}>
                <p style={{ fontSize: "13px", fontWeight: 700 }} className="text-foreground">{s.maLHP}</p>
                <p style={{ fontSize: "11px" }} className="text-muted-foreground">{s.maMH}</p>
                <p style={{ fontSize: "10px" }} className="text-muted-foreground mt-0.5">{s.siSoHienTai ?? 0} SV · {s.phongHoc ?? "—"}</p>
              </button>
            );
          })}
        </div>

        {/* Student list */}
        <div className="col-span-2">
          {!sec ? (
            <div className="h-full bg-card rounded-xl border border-border flex items-center justify-center p-10">
              <p style={{ fontSize: "13px" }} className="text-muted-foreground">Chọn lớp học phần để xem danh sách sinh viên</p>
            </div>
          ) : (
            <div className="bg-card rounded-xl border border-border overflow-hidden">
              <div className="px-4 py-3 border-b border-border flex items-center justify-between">
                <div>
                  <h3 style={{ fontSize: "13px", fontWeight: 600 }} className="text-foreground">{sec.maLHP}</h3>
                  <p style={{ fontSize: "11px" }} className="text-muted-foreground">{sec.maMH} · {sec.siSoHienTai ?? 0} sinh viên</p>
                </div>
                <div className="relative">
                  <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 w-3 h-3 text-muted-foreground" />
                  <input value={search} onChange={e => setSearch(e.target.value)} placeholder="Tìm sinh viên..."
                    className="pl-7 pr-3 py-1.5 bg-background border border-border rounded-lg text-foreground focus:outline-none focus:ring-1 focus:ring-ring" style={{ fontSize: "12px", width: "160px" }} />
                </div>
              </div>
              {studentsLoading ? (
                <div className="py-10 flex justify-center">
                  <div className="animate-spin w-6 h-6 border-2 border-primary border-t-transparent rounded-full" />
                </div>
              ) : (
                <table className="w-full">
                  <thead>
                    <tr className="border-b border-border bg-muted/20">
                      {["#", "MSSV", "Họ tên", "Lớp", "Email", "Trạng thái"].map(h => (
                        <th key={h} className="px-3 py-2 text-left text-muted-foreground font-medium" style={{ fontSize: "11px" }}>{h}</th>
                      ))}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-border">
                    {filteredStudents.map((s, i) => (
                      <tr key={s.maSV} className="hover:bg-muted/20">
                        <td className="px-3 py-2 text-muted-foreground" style={{ fontSize: "12px" }}>{i + 1}</td>
                        <td className="px-3 py-2 font-mono text-primary" style={{ fontSize: "11px" }}>{s.maSV}</td>
                        <td className="px-3 py-2 font-medium text-foreground" style={{ fontSize: "12px" }}>{s.hoTen}</td>
                        <td className="px-3 py-2 text-muted-foreground" style={{ fontSize: "12px" }}>{s.maLop ?? "—"}</td>
                        <td className="px-3 py-2 text-muted-foreground" style={{ fontSize: "11px" }}>{s.email ?? "—"}</td>
                        <td className="px-3 py-2">
                          <span className={`px-2 py-0.5 rounded-full font-medium ${s.trangThai === "active" || s.trangThai === "ACTIVE" ? "bg-emerald-100 text-emerald-700" : "bg-amber-100 text-amber-700"}`} style={{ fontSize: "10px" }}>
                            {s.trangThai === "active" || s.trangThai === "ACTIVE" ? "Đang học" : s.trangThai ?? "—"}
                          </span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
              {!studentsLoading && filteredStudents.length === 0 && (
                <div className="py-8 text-center text-muted-foreground" style={{ fontSize: "12px" }}>Không tìm thấy sinh viên</div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

// ─── Attendance Manager ────────────────────────────────────────────────────────

export function AttendanceManager({ user }: { user: AppUser }) {
  const [sections, setSections] = useState<ClassSectionDTO[]>([]);
  const [sectionId, setSectionId] = useState("");
  const [date, setDate] = useState(new Date().toISOString().slice(0, 10));
  const [students, setStudents] = useState<StudentDTO[]>([]);
  const [attendances, setAttendances] = useState<AttendanceDTO[]>([]);
  const [localStatus, setLocalStatus] = useState<Record<string, string>>({});
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    classSectionAPI.getAll({ maGV: user.refId })
      .then(secs => {
        setSections(secs);
        if (secs.length > 0) setSectionId(secs[0].maLHP);
      })
      .catch(console.error)
      .finally(() => setLoading(false));
  }, [user.refId]);

  useEffect(() => {
    if (!sectionId) return;
    setStudents([]);
    setAttendances([]);
    setLocalStatus({});
    // Load registrations → student details + attendance
    Promise.all([
      registrationAPI.getByClass(sectionId)
        .then(regs => {
          const ids = regs.map(r => r.maSV).filter(Boolean) as string[];
          return Promise.all(ids.map(id => studentAPI.getById(id)));
        })
        .then(setStudents),
      attendanceAPI.getByClass(sectionId).then(att => {
        setAttendances(att);
        // Pre-populate localStatus from fetched attendance for today's date
        const todayAtt: Record<string, string> = {};
        att.filter(a => a.sessionDate === date).forEach(a => {
          todayAtt[a.maSV] = a.status ?? "";
        });
        setLocalStatus(todayAtt);
      }),
    ]).catch(console.error);
  }, [sectionId]);

  // Reload attendance when date changes
  useEffect(() => {
    const todayAtt: Record<string, string> = {};
    attendances.filter(a => a.sessionDate === date).forEach(a => {
      todayAtt[a.maSV] = a.status ?? "";
    });
    setLocalStatus(todayAtt);
  }, [date, attendances]);

  if (loading) return <Spinner />;

  const getStatus = (maSV: string) => localStatus[maSV] ?? null;

  const setStatus = (maSV: string, status: string) => {
    setLocalStatus(prev => ({ ...prev, [maSV]: status }));
  };

  const markAll = (status: "present" | "absent") => {
    const newStatus: Record<string, string> = {};
    students.forEach(s => { newStatus[s.maSV] = status; });
    setLocalStatus(newStatus);
    toast.success(`Đã điểm danh ${status === "present" ? "có mặt" : "vắng"} cho tất cả`);
  };

  const handleSave = async () => {
    const list: AttendanceDTO[] = students.map(s => ({
      maLHP: sectionId,
      maSV: s.maSV,
      sessionDate: date,
      status: localStatus[s.maSV] ?? "absent",
    }));
    try {
      await attendanceAPI.saveBatch(list);
      toast.success(`Lưu điểm danh ngày ${date} thành công!`);
      // Refresh
      attendanceAPI.getByClass(sectionId).then(setAttendances).catch(console.error);
    } catch (e: any) {
      toast.error(e.message ?? "Không thể lưu điểm danh");
    }
  };

  const stats = {
    present: students.filter(s => getStatus(s.maSV) === "present").length,
    absent: students.filter(s => getStatus(s.maSV) === "absent").length,
    late: students.filter(s => getStatus(s.maSV) === "late").length,
    excused: students.filter(s => getStatus(s.maSV) === "excused").length,
  };

  const statusConfig = [
    { key: "present", label: "Có mặt", color: "bg-emerald-100 text-emerald-700 border-emerald-300 hover:bg-emerald-200" },
    { key: "late", label: "Trễ", color: "bg-amber-100 text-amber-700 border-amber-300 hover:bg-amber-200" },
    { key: "excused", label: "Phép", color: "bg-blue-100 text-blue-700 border-blue-300 hover:bg-blue-200" },
    { key: "absent", label: "Vắng", color: "bg-red-100 text-red-700 border-red-300 hover:bg-red-200" },
  ];

  return (
    <div className="space-y-4">
      <h2 style={{ fontSize: "15px", fontWeight: 700 }} className="text-foreground">Điểm danh</h2>

      <div className="flex items-center gap-3 flex-wrap">
        <select value={sectionId} onChange={e => setSectionId(e.target.value)} className="px-2.5 py-1.5 bg-background border border-border rounded-lg text-foreground" style={{ fontSize: "12px" }}>
          {sections.map(s => <option key={s.maLHP} value={s.maLHP}>{s.maLHP}</option>)}
        </select>
        <input type="date" value={date} onChange={e => setDate(e.target.value)}
          className="px-2.5 py-1.5 bg-background border border-border rounded-lg text-foreground" style={{ fontSize: "12px" }} />
        <div className="flex gap-2">
          <button onClick={() => markAll("present")} className="px-2.5 py-1.5 bg-emerald-100 text-emerald-700 hover:bg-emerald-200 rounded-lg transition" style={{ fontSize: "12px", fontWeight: 600 }}>✓ Tất cả có mặt</button>
          <button onClick={() => markAll("absent")} className="px-2.5 py-1.5 bg-red-100 text-red-700 hover:bg-red-200 rounded-lg transition" style={{ fontSize: "12px", fontWeight: 600 }}>✗ Tất cả vắng</button>
        </div>
        <div className="ml-auto flex gap-3">
          {[
            { label: "Có mặt", val: stats.present, color: "text-emerald-600" },
            { label: "Trễ", val: stats.late, color: "text-amber-600" },
            { label: "Phép", val: stats.excused, color: "text-blue-600" },
            { label: "Vắng", val: stats.absent, color: "text-red-600" },
          ].map(s => (
            <div key={s.label} className="text-center">
              <p style={{ fontSize: "16px", fontWeight: 700 }} className={s.color}>{s.val}</p>
              <p style={{ fontSize: "10px" }} className="text-muted-foreground">{s.label}</p>
            </div>
          ))}
        </div>
      </div>

      <div className="bg-card rounded-xl border border-border overflow-hidden">
        <table className="w-full">
          <thead>
            <tr className="border-b border-border bg-muted/20">
              <th className="px-3 py-2.5 text-left text-muted-foreground font-medium" style={{ fontSize: "11px" }}>#</th>
              <th className="px-3 py-2.5 text-left text-muted-foreground font-medium" style={{ fontSize: "11px" }}>MSSV</th>
              <th className="px-3 py-2.5 text-left text-muted-foreground font-medium" style={{ fontSize: "11px" }}>Họ tên</th>
              <th className="px-3 py-2.5 text-center text-muted-foreground font-medium" style={{ fontSize: "11px" }}>Trạng thái</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border">
            {students.map((s, i) => {
              const status = getStatus(s.maSV);
              return (
                <tr key={s.maSV} className="hover:bg-muted/10">
                  <td className="px-3 py-2.5 text-muted-foreground" style={{ fontSize: "12px" }}>{i + 1}</td>
                  <td className="px-3 py-2.5 font-mono text-muted-foreground" style={{ fontSize: "11px" }}>{s.maSV}</td>
                  <td className="px-3 py-2.5 font-medium text-foreground" style={{ fontSize: "12px" }}>{s.hoTen}</td>
                  <td className="px-3 py-2.5">
                    <div className="flex items-center gap-1 justify-center">
                      {statusConfig.map(cfg => (
                        <button key={cfg.key} onClick={() => setStatus(s.maSV, cfg.key)}
                          className={`px-2.5 py-1 rounded-lg border transition font-medium ${status === cfg.key ? cfg.color : "bg-background border-border text-muted-foreground hover:border-foreground/30"}`}
                          style={{ fontSize: "11px" }}>
                          {cfg.label}
                        </button>
                      ))}
                    </div>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
        {students.length === 0 && (
          <div className="py-8 text-center text-muted-foreground" style={{ fontSize: "12px" }}>Không có sinh viên trong lớp</div>
        )}
      </div>

      <div className="flex justify-end">
        <button onClick={handleSave}
          className="flex items-center gap-1.5 px-4 py-2 bg-emerald-600 text-white rounded-lg hover:opacity-90 transition" style={{ fontSize: "12px", fontWeight: 600 }}>
          <Save className="w-3.5 h-3.5" /> Lưu điểm danh
        </button>
      </div>
    </div>
  );
}

// ─── Grade Input ───────────────────────────────────────────────────────────────

export function GradeInput({ user }: { user: AppUser }) {
  const [sections, setSections] = useState<ClassSectionDTO[]>([]);
  const [sectionId, setSectionId] = useState("");
  const [grades, setGrades] = useState<GradeDTO[]>([]);
  const [students, setStudents] = useState<StudentDTO[]>([]);
  const [localGrades, setLocalGrades] = useState<Record<string, { qt: string; thi: string }>>({});
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    classSectionAPI.getAll({ maGV: user.refId })
      .then(secs => {
        setSections(secs);
        if (secs.length > 0) setSectionId(secs[0].maLHP);
      })
      .catch(console.error)
      .finally(() => setLoading(false));
  }, [user.refId]);

  useEffect(() => {
    if (!sectionId) return;
    setLocalGrades({});
    Promise.all([
      gradeAPI.getByClass(sectionId).then(setGrades),
      registrationAPI.getByClass(sectionId)
        .then(regs => {
          const ids = regs.map(r => r.maSV).filter(Boolean) as string[];
          return Promise.all(ids.map(id => studentAPI.getById(id)));
        })
        .then(setStudents),
    ]).catch(console.error);
  }, [sectionId]);

  if (loading) return <Spinner />;

  const sec = sections.find(s => s.maLHP === sectionId);
  const locked = sec?.gradesLocked ?? false;

  const getQT = (g: GradeDTO) => localGrades[g.maSV]?.qt ?? (g.diemQT != null ? String(g.diemQT) : "");
  const getThi = (g: GradeDTO) => localGrades[g.maSV]?.thi ?? (g.diemThi != null ? String(g.diemThi) : "");

  const previewTK = (g: GradeDTO): number | null => {
    const qt = parseFloat(localGrades[g.maSV]?.qt ?? String(g.diemQT ?? ""));
    const thi = parseFloat(localGrades[g.maSV]?.thi ?? String(g.diemThi ?? ""));
    if (isNaN(qt) || isNaN(thi)) return null;
    return Math.round((qt * 0.4 + thi * 0.6) * 10) / 10;
  };

  const handleInput = (maSV: string, field: "qt" | "thi", raw: string) => {
    const val = raw.replace(/[^0-9.]/g, "");
    if (val !== "" && (parseFloat(val) < 0 || parseFloat(val) > 10)) return;
    setLocalGrades(prev => ({ ...prev, [maSV]: { ...prev[maSV] ?? {}, [field]: val } }));
  };

  const handleTabKey = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "Tab") {
      e.preventDefault();
      const allInputs = document.querySelectorAll<HTMLInputElement>(".grade-input-field");
      const currentIdx = Array.from(allInputs).findIndex(el => el === e.currentTarget);
      const nextEl = allInputs[currentIdx + 1];
      if (nextEl) nextEl.focus();
    }
  };

  const handleSave = async () => {
    const batchGrades = students.map(student => {
      const g = grades.find(grade => grade.maSV === student.maSV) || {};
      const qtStr = localGrades[student.maSV]?.qt ?? (g.diemQT != null ? String(g.diemQT) : "");
      const thiStr = localGrades[student.maSV]?.thi ?? (g.diemThi != null ? String(g.diemThi) : "");
      const qt = parseFloat(qtStr);
      const thi = parseFloat(thiStr);
      return {
        maSV: student.maSV,
        diemQT: !isNaN(qt) ? qt : g.diemQT,
        diemThi: !isNaN(thi) ? thi : g.diemThi,
      };
    });
    try {
      await gradeAPI.saveBatch(sectionId, batchGrades);
      setLocalGrades({});
      const updated = await gradeAPI.getByClass(sectionId);
      setGrades(updated);
      toast.success(`Đã lưu điểm cho ${batchGrades.length} sinh viên!`);
    } catch (e: any) {
      toast.error(e.message ?? "Không thể lưu điểm");
    }
  };

  const handleLock = async () => {
    if (!confirm(`Xác nhận khóa điểm lớp ${sec?.maLHP}? Sau khi khóa không thể sửa.`)) return;
    try {
      await handleSave();
      await gradeAPI.lock(sectionId);
      const secs = await classSectionAPI.getAll({ maGV: user.refId });
      setSections(secs);
      toast.success(`Đã khóa điểm lớp ${sec?.maLHP}`);
    } catch (e: any) {
      toast.error(e.message ?? "Không thể khóa điểm");
    }
  };

  const stats = {
    total: students.length,
    hasQT: grades.filter(g => g.diemQT != null).length,
    hasThi: grades.filter(g => g.diemThi != null).length,
    hasTK: grades.filter(g => g.diemTongKet != null).length,
  };

  const studentMap = Object.fromEntries(students.map(s => [s.maSV, s]));

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h2 style={{ fontSize: "15px", fontWeight: 700 }} className="text-foreground">Nhập điểm</h2>
        {!locked && (
          <div className="flex items-center gap-2">
            <button onClick={handleSave} className="flex items-center gap-1.5 px-3 py-1.5 bg-primary text-primary-foreground rounded-lg hover:opacity-90 transition" style={{ fontSize: "12px", fontWeight: 600 }}>
              <Save className="w-3.5 h-3.5" /> Lưu điểm
            </button>
            <button onClick={handleLock} className="flex items-center gap-1.5 px-3 py-1.5 bg-rose-600 text-white rounded-lg hover:opacity-90 transition" style={{ fontSize: "12px", fontWeight: 600 }}>
              <Lock className="w-3.5 h-3.5" /> Khóa điểm
            </button>
          </div>
        )}
      </div>

      <div className="flex items-center gap-3">
        <select value={sectionId} onChange={e => { setSectionId(e.target.value); setLocalGrades({}); }}
          className="px-2.5 py-1.5 bg-background border border-border rounded-lg text-foreground" style={{ fontSize: "12px" }}>
          {sections.map(s => <option key={s.maLHP} value={s.maLHP}>{s.maLHP} — {s.maMH}</option>)}
        </select>
        {locked && (
          <span className="flex items-center gap-1.5 px-2.5 py-1.5 bg-muted rounded-lg text-muted-foreground" style={{ fontSize: "12px" }}>
            <Lock className="w-3.5 h-3.5" /> Đã khóa điểm
          </span>
        )}
      </div>

      {/* Stats bar */}
      <div className="grid grid-cols-4 gap-3">
        {[
          { label: "Tổng SV", val: stats.total },
          { label: "Có ĐQT", val: stats.hasQT },
          { label: "Có ĐThi", val: stats.hasThi },
          { label: "Có ĐTK", val: stats.hasTK },
        ].map(s => (
          <div key={s.label} className="bg-card border border-border rounded-lg px-3 py-2 flex items-center justify-between">
            <span style={{ fontSize: "12px" }} className="text-muted-foreground">{s.label}</span>
            <span style={{ fontSize: "16px", fontWeight: 700 }} className="text-foreground">{s.val}</span>
          </div>
        ))}
      </div>

      <div className="bg-card rounded-xl border border-border overflow-hidden">
        <div className="px-4 py-2.5 border-b border-border bg-muted/20 flex items-center gap-2">
          <p style={{ fontSize: "11px" }} className="text-muted-foreground">
            {sec?.maMH} · ĐTK = ĐQT × 40% + ĐThi × 60%
          </p>
          {!locked && (
            <span style={{ fontSize: "10px" }} className="text-muted-foreground ml-auto">Tab để chuyển ô</span>
          )}
        </div>
        <div className="overflow-x-auto">
          <table className="w-full" style={{ fontSize: "12px" }}>
            <thead>
              <tr className="border-b border-border">
                {["#", "MSSV", "Họ tên", "Lớp", "ĐQT (40%)", "ĐThi (60%)", "ĐTK", "Xếp loại"].map(h => (
                  <th key={h} className="px-3 py-2.5 text-left text-muted-foreground font-medium" style={{ fontSize: "11px" }}>{h}</th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {students.map((student, i) => {
                const g = grades.find(grade => grade.maSV === student.maSV) || {
                  maSV: student.maSV,
                  maLHP: sectionId,
                  diemQT: null,
                  diemThi: null,
                  diemTongKet: null,
                  xepLoai: null
                };
                const tk = previewTK(g);
                const displayTK = tk ?? g.diemTongKet;
                const qtVal = getQT(g);
                const thiVal = getThi(g);
                return (
                  <tr key={student.maSV} className="hover:bg-muted/10">
                    <td className="px-3 py-2 text-muted-foreground" style={{ fontSize: "11px" }}>{i + 1}</td>
                    <td className="px-3 py-2 font-mono text-muted-foreground" style={{ fontSize: "11px" }}>{student.maSV}</td>
                    <td className="px-3 py-2 font-medium text-foreground">{student.hoTen}</td>
                    <td className="px-3 py-2 text-muted-foreground">{student.maLop ?? "—"}</td>
                    <td className="px-3 py-2">
                      {locked ? (
                        <span className={`font-medium ${g.diemQT != null && g.diemQT < 5 ? "text-red-600" : "text-foreground"}`}>{g.diemQT?.toFixed(1) ?? "—"}</span>
                      ) : (
                        <input
                          type="text" inputMode="decimal"
                          value={qtVal}
                          onChange={e => handleInput(student.maSV, "qt", e.target.value)}
                          onKeyDown={handleTabKey}
                          placeholder="0–10"
                          className="grade-input-field w-16 px-2 py-1 bg-background border border-border rounded text-foreground text-center focus:outline-none focus:ring-1 focus:ring-primary"
                          style={{ fontSize: "12px" }}
                        />
                      )}
                    </td>
                    <td className="px-3 py-2">
                      {locked ? (
                        <span className={`font-medium ${g.diemThi != null && g.diemThi < 5 ? "text-red-600" : "text-foreground"}`}>{g.diemThi?.toFixed(1) ?? "—"}</span>
                      ) : (
                        <input
                          type="text" inputMode="decimal"
                          value={thiVal}
                          onChange={e => handleInput(student.maSV, "thi", e.target.value)}
                          onKeyDown={handleTabKey}
                          placeholder="0–10"
                          className="grade-input-field w-16 px-2 py-1 bg-background border border-border rounded text-foreground text-center focus:outline-none focus:ring-1 focus:ring-primary"
                          style={{ fontSize: "12px" }}
                        />
                      )}
                    </td>
                    <td className="px-3 py-2 text-center">
                      {displayTK != null ? (
                        <span className={`font-bold text-sm ${displayTK < 5 ? "text-red-600" : displayTK >= 8 ? "text-emerald-600" : "text-foreground"}`}>{displayTK.toFixed(1)}</span>
                      ) : (
                        <span className="text-muted-foreground">—</span>
                      )}
                    </td>
                    <td className="px-3 py-2">
                      {g.xepLoai && <span className={`px-2 py-0.5 rounded font-bold text-xs ${xlBadge(g.xepLoai)}`}>{g.xepLoai}</span>}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
          {students.length === 0 && (
            <div className="py-8 text-center text-muted-foreground" style={{ fontSize: "12px" }}>Không có sinh viên trong lớp</div>
          )}
        </div>
      </div>
    </div>
  );
}

// ─── Student Results ───────────────────────────────────────────────────────────

export function SVResults({ user }: { user: AppUser }) {
  const [sections, setSections] = useState<ClassSectionDTO[]>([]);
  const [sectionId, setSectionId] = useState("");
  const [grades, setGrades] = useState<GradeDTO[]>([]);
  const [students, setStudents] = useState<StudentDTO[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    classSectionAPI.getAll({ maGV: user.refId })
      .then(secs => {
        setSections(secs);
        if (secs.length > 0) setSectionId(secs[0].maLHP);
      })
      .catch(console.error)
      .finally(() => setLoading(false));
  }, [user.refId]);

  useEffect(() => {
    if (!sectionId) return;
    Promise.all([
      gradeAPI.getByClass(sectionId).then(setGrades),
      registrationAPI.getByClass(sectionId)
        .then(regs => {
          const ids = regs.map(r => r.maSV).filter(Boolean) as string[];
          return Promise.all(ids.map(id => studentAPI.getById(id)));
        })
        .then(setStudents),
    ]).catch(console.error);
  }, [sectionId]);

  if (loading) return <Spinner />;

  const graded = grades.filter(g => g.diemTongKet != null);
  const sec = sections.find(s => s.maLHP === sectionId);

  const distribution = ["A", "B+", "B", "C+", "C", "D", "F"].map(xl => ({
    xl,
    count: graded.filter(g => g.xepLoai === xl).length,
  }));

  const avg = graded.length > 0 ? (graded.reduce((s, g) => s + (g.diemTongKet ?? 0), 0) / graded.length).toFixed(2) : "—";
  const max = graded.length > 0 ? Math.max(...graded.map(g => g.diemTongKet!)).toFixed(1) : "—";
  const min = graded.length > 0 ? Math.min(...graded.map(g => g.diemTongKet!)).toFixed(1) : "—";
  const passRate = graded.length > 0 ? Math.round((graded.filter(g => (g.diemTongKet ?? 0) >= 5).length / graded.length) * 100) : 0;

  const COLORS: Record<string, string> = { "A": "#10b981", "B+": "#3b82f6", "B": "#6366f1", "C+": "#f59e0b", "C": "#f97316", "D": "#ef4444", "F": "#dc2626" };

  const studentMap = Object.fromEntries(students.map(s => [s.maSV, s]));

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h2 style={{ fontSize: "15px", fontWeight: 700 }} className="text-foreground">Kết quả sinh viên</h2>
        <select value={sectionId} onChange={e => setSectionId(e.target.value)} className="px-2.5 py-1.5 bg-background border border-border rounded-lg text-foreground" style={{ fontSize: "12px" }}>
          {sections.map(s => <option key={s.maLHP} value={s.maLHP}>{s.maLHP}</option>)}
        </select>
      </div>

      <div className="grid grid-cols-4 gap-3">
        {[
          { label: "Số sinh viên có điểm TK", val: graded.length, sub: "bản ghi" },
          { label: "ĐTK trung bình", val: avg, sub: "/10" },
          { label: "Tỷ lệ qua môn", val: `${passRate}%`, sub: "≥ 5.0" },
          { label: "Cao nhất / Thấp nhất", val: `${max}/${min}`, sub: "điểm TK" },
        ].map(s => (
          <div key={s.label} className="bg-card border border-border rounded-xl p-3">
            <p style={{ fontSize: "11px" }} className="text-muted-foreground">{s.label}</p>
            <p style={{ fontSize: "18px", fontWeight: 800 }} className="text-foreground">{s.val}</p>
            <p style={{ fontSize: "10px" }} className="text-muted-foreground">{s.sub}</p>
          </div>
        ))}
      </div>

      <div className="grid grid-cols-2 gap-4">
        {/* Chart */}
        <div className="bg-card rounded-xl border border-border p-4">
          <h3 style={{ fontSize: "13px", fontWeight: 600 }} className="text-foreground mb-3">Phân phối xếp loại</h3>
          {graded.length > 0 ? (
            <ResponsiveContainer width="100%" height={160}>
              <BarChart data={distribution} margin={{ top: 0, right: 0, bottom: 0, left: -20 }}>
                <XAxis dataKey="xl" tick={{ fontSize: 11 }} />
                <YAxis tick={{ fontSize: 11 }} allowDecimals={false} />
                <Tooltip formatter={(v: number) => [`${v} SV`, "Số lượng"]} />
                <Bar dataKey="count" radius={[4, 4, 0, 0]}>
                  {distribution.map(d => <Cell key={d.xl} fill={COLORS[d.xl]} />)}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          ) : (
            <div className="h-40 flex items-center justify-center text-muted-foreground" style={{ fontSize: "12px" }}>Chưa có điểm tổng kết</div>
          )}
        </div>

        {/* Table */}
        <div className="bg-card rounded-xl border border-border overflow-hidden">
          <div className="px-4 py-3 border-b border-border">
            <h3 style={{ fontSize: "13px", fontWeight: 600 }} className="text-foreground">Chi tiết điểm — {sec?.maMH}</h3>
          </div>
          <div className="overflow-y-auto max-h-52">
            <table className="w-full">
              <thead>
                <tr className="border-b border-border bg-muted/20">
                  {["Họ tên", "ĐQT", "ĐThi", "ĐTK", "XL"].map(h => (
                    <th key={h} className="px-3 py-2 text-left text-muted-foreground font-medium" style={{ fontSize: "11px" }}>{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {graded.sort((a, b) => (b.diemTongKet ?? 0) - (a.diemTongKet ?? 0)).map(g => {
                  const student = studentMap[g.maSV];
                  return (
                    <tr key={g.maSV} className="hover:bg-muted/20">
                      <td className="px-3 py-2 text-foreground" style={{ fontSize: "12px" }}>{student?.hoTen ?? g.maSV}</td>
                      <td className="px-3 py-2 text-center text-muted-foreground" style={{ fontSize: "12px" }}>{g.diemQT?.toFixed(1) ?? "—"}</td>
                      <td className="px-3 py-2 text-center text-muted-foreground" style={{ fontSize: "12px" }}>{g.diemThi?.toFixed(1) ?? "—"}</td>
                      <td className={`px-3 py-2 text-center font-bold ${(g.diemTongKet ?? 0) >= 5 ? "text-foreground" : "text-red-600"}`} style={{ fontSize: "13px" }}>
                        {g.diemTongKet?.toFixed(1) ?? "—"}
                      </td>
                      <td className="px-3 py-2">
                        <span className={`px-1.5 py-0.5 rounded font-bold text-xs ${xlBadge(g.xepLoai)}`}>{g.xepLoai ?? "—"}</span>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
            {graded.length === 0 && (
              <div className="py-6 text-center text-muted-foreground" style={{ fontSize: "12px" }}>Chưa có điểm tổng kết</div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

// ─── Teacher Schedule ──────────────────────────────────────────────────────────

const PERIOD_TIMES: Record<number, string> = {
  1:"07:00", 2:"08:00", 3:"09:00", 4:"10:00", 5:"11:00",
  6:"12:30", 7:"13:30", 8:"14:30", 9:"15:30", 10:"16:30"
};
const PERIOD_END: Record<number, string> = {
  1:"07:50", 2:"08:50", 3:"09:50", 4:"10:50", 5:"11:50",
  6:"13:20", 7:"14:20", 8:"15:20", 9:"16:20", 10:"17:10"
};
const SCH_DAY_LABELS: Record<number, string> = { 2:"Thứ 2", 3:"Thứ 3", 4:"Thứ 4", 5:"Thứ 5", 6:"Thứ 6", 7:"Thứ 7" };
const SCH_DAYS = [2, 3, 4, 5, 6];
const SCH_PERIODS = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10];
const SCH_COLORS = ["bg-violet-100 border-violet-200 text-violet-800", "bg-blue-100 border-blue-200 text-blue-800", "bg-emerald-100 border-emerald-200 text-emerald-800", "bg-amber-100 border-amber-200 text-amber-800", "bg-rose-100 border-rose-200 text-rose-800"];

export function TeacherSchedule({ user: _ }: { user: AppUser }) {
  const [sessions, setSessions] = useState<ScheduleSessionDTO[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    scheduleAPI.getMySchedule().then(setSessions).catch(console.error).finally(() => setLoading(false));
  }, []);

  const { starts, occupied } = useMemo(() => {
    const starts = new Map<string, { sess: ScheduleSessionDTO; colorIdx: number }>();
    const occupied = new Set<string>();
    sessions.forEach((sess, idx) => {
      const dayIdx = sess.dayIndex ?? 0;
      if (!dayIdx) return;
      const parts = (sess.period ?? "").split("-").map(Number).filter(n => !isNaN(n));
      const startP = parts[0] ?? 0;
      const endP = parts[1] ?? startP;
      if (!startP) return;
      const key = `${dayIdx}:${startP}`;
      if (!starts.has(key)) {
        starts.set(key, { sess, colorIdx: idx % SCH_COLORS.length });
        for (let p = startP + 1; p <= endP; p++) occupied.add(`${dayIdx}:${p}`);
      }
    });
    return { starts, occupied };
  }, [sessions]);

  if (loading) return <Spinner />;

  return (
    <div className="space-y-4">
      <div>
        <h2 style={{ fontSize: "15px", fontWeight: 700 }} className="text-foreground">Lịch dạy</h2>
        <p style={{ fontSize: "12px" }} className="text-muted-foreground">{sessions[0]?.semester ?? "Học kỳ hiện tại"}</p>
      </div>
      <div className="bg-card rounded-xl border border-border overflow-auto">
        <table className="w-full border-collapse min-w-[640px]" style={{ fontSize: "11px" }}>
          <thead>
            <tr className="bg-muted/30 border-b border-border">
              <th className="py-2.5 px-3 text-left text-muted-foreground font-medium w-20 border-r border-border">Tiết</th>
              {SCH_DAYS.map(d => (
                <th key={d} className="py-2.5 px-3 text-center text-foreground font-semibold border-r border-border last:border-r-0">{SCH_DAY_LABELS[d]}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {SCH_PERIODS.map(p => (
              <tr key={p} className="border-t border-border">
                <td className="py-2 px-3 border-r border-border bg-muted/10">
                  <div style={{ fontSize: "11px", fontWeight: 600 }} className="text-foreground font-mono">T{p}</div>
                  <div style={{ fontSize: "9px" }} className="text-muted-foreground">{PERIOD_TIMES[p]}–{PERIOD_END[p]}</div>
                </td>
                {SCH_DAYS.map(d => {
                  const key = `${d}:${p}`;
                  if (occupied.has(key)) return null;
                  const cell = starts.get(key);
                  if (!cell) return <td key={d} className="py-1 px-1 border-r border-border last:border-r-0 min-w-[110px]" />;
                  const { sess, colorIdx } = cell;
                  const parts = (sess.period ?? "").split("-").map(Number).filter(n => !isNaN(n));
                  const numPeriods = parts.length === 2 ? parts[1] - parts[0] + 1 : 1;
                  return (
                    <td key={d} rowSpan={numPeriods} className="py-1 px-1 border-r border-border last:border-r-0 align-top min-w-[110px]">
                      <div className={`rounded-lg border p-1.5 ${SCH_COLORS[colorIdx]}`} style={{ minHeight: `${numPeriods * 44}px` }}>
                        <p className="font-bold leading-tight">{sess.courseCode ?? sess.maLHP}</p>
                        <p style={{ fontSize: "10px" }} className="leading-tight mt-0.5 opacity-80">{sess.course}</p>
                        <p style={{ fontSize: "9px" }} className="opacity-70 mt-0.5">{sess.room}</p>
                        <p style={{ fontSize: "9px" }} className="opacity-60">{sess.weeks}</p>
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
        <div className="text-center py-10 text-muted-foreground" style={{ fontSize: "13px" }}>Chưa có lịch dạy nào được phân công</div>
      )}
    </div>
  );
}

// ─── Teacher / Head Notifications ─────────────────────────────────────────────

export function RoleNotifications({ user }: { user: AppUser }) {
  const [notifs, setNotifs] = useState<NotificationDTO[]>([]);
  const [loading, setLoading] = useState(true);

  const load = () => {
    notificationAPI.getAll()
      .then(setNotifs)
      .catch(console.error)
      .finally(() => setLoading(false));
  };

  useEffect(() => { load(); }, []);

  const markAllRead = async () => {
    await notificationAPI.markAllRead().catch(console.error);
    setNotifs(prev => prev.map(n => ({ ...n, read: true, daDoc: true })));
  };

  const markRead = async (id: number) => {
    await notificationAPI.markRead(id).catch(console.error);
    setNotifs(prev => prev.map(n => n.id === id ? { ...n, read: true, daDoc: true } : n));
  };

  const unread = notifs.filter(n => !n.read && !(n as any).daDoc).length;

  if (loading) return <Spinner />;

  return (
    <div className="space-y-4 max-w-3xl">
      <div className="flex items-center justify-between">
        <div>
          <h2 style={{ fontSize: "15px", fontWeight: 700 }} className="text-foreground flex items-center gap-2">
            <Bell className="w-5 h-5 text-primary" /> Thông báo
          </h2>
          <p style={{ fontSize: "12px" }} className="text-muted-foreground">{unread} chưa đọc</p>
        </div>
        {unread > 0 && (
          <button onClick={markAllRead} className="text-xs text-primary hover:underline">Đánh dấu tất cả đã đọc</button>
        )}
      </div>
      <div className="space-y-2">
        {notifs.length === 0 && (
          <div className="bg-card border border-border rounded-xl p-10 text-center text-muted-foreground" style={{ fontSize: "13px" }}>Không có thông báo nào</div>
        )}
        {notifs.map(n => {
          const nn = n as any;
          const isRead = n.read || nn.daDoc;
          return (
            <div key={n.id} onClick={() => !isRead && n.id && markRead(n.id)}
              className={`bg-card border rounded-xl p-4 cursor-pointer transition-all hover:shadow-sm ${isRead ? "border-border opacity-70" : "border-primary/30 shadow-sm"}`}>
              <div className="flex items-start gap-3">
                <div className={`mt-1 w-2 h-2 rounded-full shrink-0 ${isRead ? "bg-muted" : "bg-primary"}`} />
                <div className="flex-1 min-w-0">
                  <p style={{ fontSize: "13px", fontWeight: isRead ? 400 : 600 }} className="text-foreground">{nn.tieuDe ?? n.title}</p>
                  <p style={{ fontSize: "12px" }} className="text-muted-foreground mt-1 line-clamp-2">{nn.noiDung ?? n.content}</p>
                  <p style={{ fontSize: "10px" }} className="text-muted-foreground mt-1">{nn.ngayTao ?? n.createdAt ?? ""}</p>
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
