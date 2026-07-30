import { useState, useEffect } from "react";
import {
  dashboardAPI, teacherAPI, classSectionAPI, profileAPI,
  studentAPI, courseAPI,
  type TeacherDTO, type ClassSectionDTO, type GeneralStats,
  type StudentDTO, type CourseDTO
} from "./services/api";
import {
  Users, School, BookMarked, BarChart3, TrendingUp, Sparkles, Clock, Award, Building,
  Pencil, X, Plus, Trash2
} from "lucide-react";
import {
  ResponsiveContainer, BarChart, Bar, XAxis, YAxis, Tooltip, CartesianGrid,
  PieChart, Pie, Cell
} from "recharts";

import { toast } from "sonner";

// ─── Spinner ──────────────────────────────────────────────────────────────────

function Spinner() {
  return (
    <div className="flex items-center justify-center py-20">
      <div className="animate-spin w-8 h-8 border-2 border-primary border-t-transparent rounded-full" />
    </div>
  );
}

// ─── Head Dashboard ────────────────────────────────────────────────────────────

export function HeadDashboard() {
  const [stats, setStats] = useState<GeneralStats | null>(null);
  const [teachers, setTeachers] = useState<TeacherDTO[]>([]);
  const [sections, setSections] = useState<ClassSectionDTO[]>([]);
  const [loading, setLoading] = useState(true);
  const [facultyId, setFacultyId] = useState<number | null>(null);
  const [facultyName, setFacultyName] = useState<string>("");

  useEffect(() => { loadData(); }, []);

  const loadData = async () => {
    try {
      // Lấy thông tin khoa của Trưởng khoa
      const profile = await profileAPI.get();
      const fid = profile.facultyId ?? null;
      const fname = profile.facultyName ?? "";
      setFacultyId(fid);
      setFacultyName(fname);

      const [sRes, tRes, secRes] = await Promise.all([
        dashboardAPI.getStats(),
        teacherAPI.getAll({ page: 0, size: 500 }),
        classSectionAPI.getAll(),
      ]);
      setStats(sRes);
      // Lọc giảng viên theo khoa
      const allTeachers = tRes.content ?? [];
      const filteredTeachers = fid ? allTeachers.filter(t => t.faculty?.id === fid) : allTeachers;
      setTeachers(filteredTeachers);
      // Lọc lớp HP: chỉ hiện lớp của giảng viên trong khoa
      const teacherIds = new Set(filteredTeachers.map(t => t.maGV));
      const allSecs = Array.isArray(secRes) ? secRes : [];
      setSections(allSecs.filter(s => s.maGV && teacherIds.has(s.maGV)));
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  if (loading) return <Spinner />;

  const activeTeachers = teachers.filter(t => t.trangThai === "active");

  // Biểu đồ lớp học phần trong khoa
  const sectionDistribution = sections.map(s => ({
    name: s.maLHP,
    SinhVien: s.siSoHienTai ?? 0,
  })).slice(0, 8);

  // Biểu đồ phân bổ trạng thái nhân lực khoa
  const teacherStatusData = [
    { name: "Đang công tác", value: activeTeachers.length, color: "#10B981" },
    { name: "Nghỉ phép/Không hoạt động", value: Math.max(0, teachers.length - activeTeachers.length), color: "#94A3B8" },
  ];

  return (
    <div className="space-y-6">
      {/* Welcome Banner */}
      <div className="bg-gradient-to-r from-amber-500 via-orange-500 to-rose-600 rounded-2xl p-6 text-white shadow-lg relative overflow-hidden">
        <div className="absolute right-0 bottom-0 opacity-10 transform translate-x-12 translate-y-12">
          <Building className="w-64 h-64" />
        </div>
        <div className="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-2 bg-white/20 px-3 py-1 rounded-full w-fit mb-3">
              <Sparkles className="w-4 h-4 text-amber-200 animate-pulse" />
              <span style={{ fontSize: "11px", fontWeight: 600 }} className="text-white">Khu vực Lãnh đạo Khoa</span>
            </div>
            <h2 style={{ fontSize: "24px", fontWeight: 800 }} className="tracking-tight">Khoa: {facultyName || "Tổng quan Khoa"}</h2>
            <p style={{ fontSize: "12px" }} className="text-amber-100 mt-1">
              Trưởng khoa phụ trách điều hành chuyên môn, sắp xếp nhân sự giảng dạy và giám sát lớp học phần
            </p>
          </div>
          <div className="bg-white/10 backdrop-blur-md rounded-xl p-3 border border-white/20 flex flex-col items-center justify-center text-center shrink-0 min-w-[150px]">
            <Clock className="w-5 h-5 text-amber-200 mb-1" />
            <span style={{ fontSize: "10px" }} className="text-amber-100 uppercase tracking-wider">Kỳ vận hành</span>
            <span style={{ fontSize: "15px", fontWeight: 700 }} className="text-white mt-0.5">Học kỳ I - 2026</span>
          </div>
        </div>

        <div className="mt-6 grid grid-cols-2 md:grid-cols-4 gap-4">
          {[
            { label: "Giảng Viên Trong Khoa", val: teachers.length, icon: <Users className="w-4 h-4 text-amber-200" /> },
            { label: "Lớp Học Phần Quản Lý", val: sections.length, icon: <School className="w-4 h-4 text-amber-200" /> },
            { label: "Môn Học Trực Thuộc", val: stats?.totalCourses ?? 0, icon: <BookMarked className="w-4 h-4 text-amber-200" /> },
            { label: "Tổng Số Sinh Viên Khoa", val: stats?.totalStudents ?? 0, icon: <Users className="w-4 h-4 text-amber-200" /> },
          ].map(s => (
            <div key={s.label} className="bg-white/10 hover:bg-white/15 transition-all border border-white/10 rounded-xl p-3.5">
              <div className="flex items-center justify-between gap-2 mb-1">
                <p style={{ fontSize: "10.5px" }} className="text-amber-100">{s.label}</p>
                {s.icon}
              </div>
              <p style={{ fontSize: "22px", fontWeight: 800 }} className="text-white">{s.val}</p>
            </div>
          ))}
        </div>
      </div>

      {/* Charts section */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Student distribution chart */}
        <div className="bg-card rounded-xl border border-border p-5 lg:col-span-2">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h3 style={{ fontSize: "14px", fontWeight: 700 }} className="text-foreground">Quy Mô Sinh Viên Các Lớp Học Phần</h3>
              <p style={{ fontSize: "11px" }} className="text-muted-foreground">Số lượng học viên đăng ký thực tế trên các lớp học phần trực thuộc khoa quản lý</p>
            </div>
            <BarChart3 className="w-5 h-5 text-amber-500" />
          </div>
          <div className="h-[240px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={sectionDistribution} margin={{ top: 10, right: 10, left: -25, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" className="stroke-border/50" />
                <XAxis dataKey="name" tickLine={false} axisLine={false} className="text-[11px] fill-muted-foreground" />
                <YAxis tickLine={false} axisLine={false} className="text-[11px] fill-muted-foreground" />
                <Tooltip contentStyle={{ background: "hsl(var(--card))", borderColor: "hsl(var(--border))", borderRadius: "8px" }} />
                <Bar dataKey="SinhVien" fill="#F59E0B" radius={[4, 4, 0, 0]} name="Học viên" />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Faculty Personnel State Pie chart */}
        <div className="bg-card rounded-xl border border-border p-5">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h3 style={{ fontSize: "14px", fontWeight: 700 }} className="text-foreground">Trạng Thái Nhân Sự Khoa</h3>
              <p style={{ fontSize: "11px" }} className="text-muted-foreground">Tỷ lệ trạng thái giảng viên thuộc biên chế khoa</p>
            </div>
            <Award className="w-5 h-5 text-amber-500" />
          </div>
          <div className="h-[180px] w-full flex items-center justify-center">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={teacherStatusData.filter(v => v.value > 0)}
                  cx="50%"
                  cy="50%"
                  innerRadius={50}
                  outerRadius={70}
                  paddingAngle={5}
                  dataKey="value"
                >
                  {teacherStatusData.filter(v => v.value > 0).map((entry, index) => (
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
                <span className="w-2.5 h-2.5 rounded-full bg-emerald-500" />
                Đang công tác
              </span>
              <span className="font-bold text-foreground">{activeTeachers.length} giảng viên</span>
            </div>
            <div className="flex items-center justify-between text-xs">
              <span className="flex items-center gap-1.5 text-muted-foreground">
                <span className="w-2.5 h-2.5 rounded-full bg-slate-400" />
                Khác (Nghỉ phép/Nghỉ việc)
              </span>
              <span className="font-bold text-foreground">{Math.max(0, teachers.length - activeTeachers.length)} giảng viên</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

export function HeadTeacherManagement() {
  const [teachers, setTeachers] = useState<TeacherDTO[]>([]);
  const [sections, setSections] = useState<ClassSectionDTO[]>([]);
  const [loading, setLoading] = useState(true);
  const [facultyName, setFacultyName] = useState<string>("");

  useEffect(() => { loadData(); }, []);

  const loadData = async () => {
    try {
      const profile = await profileAPI.get();
      const fid = profile.facultyId ?? null;
      const fname = profile.facultyName ?? "";
      setFacultyName(fname);

      const [tRes, secRes] = await Promise.all([
        teacherAPI.getAll({ page: 0, size: 500 }),
        classSectionAPI.getAll(),
      ]);
      const allTeachers = tRes.content ?? [];
      setTeachers(fid ? allTeachers.filter(t => t.faculty?.id === fid) : allTeachers);
      setSections(Array.isArray(secRes) ? secRes : []);
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  if (loading) return <Spinner />;

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h2 style={{ fontSize: "15px", fontWeight: 700 }} className="text-foreground">Giảng viên Khoa {facultyName && `— ${facultyName}`}</h2>
      </div>
      <div className="grid grid-cols-2 gap-3">
        {teachers.map(t => {
          const teacherSections = sections.filter(s => s.maGV === t.maGV);
          const totalSV = teacherSections.reduce((sum, sec) => sum + (sec.siSoHienTai ?? 0), 0);
          return (
            <div key={t.maGV} className="bg-card rounded-xl border border-border p-4">
              <div className="flex items-start gap-3">
                <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-amber-400 to-orange-500 flex items-center justify-center shrink-0">
                  <span style={{ fontSize: "14px", fontWeight: 700, color: "white" }}>
                    {(t.hoTen || "").split(" ").slice(-1)[0]?.slice(0, 2).toUpperCase() || "?"}
                  </span>
                </div>
                <div className="flex-1 min-w-0">
                  <p style={{ fontSize: "13px", fontWeight: 600 }} className="text-foreground">{t.hoTen}</p>
                  <p style={{ fontSize: "11px" }} className="text-muted-foreground">
                    {[t.hocVi ?? t.chucDanh, t.chuyenNganh, t.email].filter(Boolean).join(" · ")}
                  </p>
                  <div className="mt-2 flex gap-3">
                    <span style={{ fontSize: "11px" }} className="text-muted-foreground">{teacherSections.length} lớp HP</span>
                    <span style={{ fontSize: "11px" }} className="text-muted-foreground">{totalSV} sinh viên</span>
                    <span className={`px-1.5 py-0.5 rounded text-xs font-medium ${t.trangThai === "active" ? "bg-emerald-100 text-emerald-700" : "bg-muted text-muted-foreground"}`}>
                      {t.trangThai === "active" ? "Đang công tác" : "Nghỉ phép"}
                    </span>
                  </div>
                </div>
              </div>
            </div>
          );
        })}
      </div>
      {teachers.length === 0 && (
        <div className="py-8 text-center text-muted-foreground" style={{ fontSize: "12px" }}>Không có giảng viên</div>
      )}
    </div>
  );
}

// ─── Teaching Assignment ──────────────────────────────────────────────────────

export function TeachingAssignment() {
  const [sections, setSections] = useState<ClassSectionDTO[]>([]);
  const [teachers, setTeachers] = useState<TeacherDTO[]>([]);
  const [loading, setLoading] = useState(true);
  const [editSec, setEditSec] = useState<string | null>(null); // maLHP being edited
  const [editGV, setEditGV] = useState<string>("");
  const [saving, setSaving] = useState(false);

  useEffect(() => { loadData(); }, []);

  const loadData = async () => {
    try {
      const profile = await profileAPI.get();
      const fid = profile.facultyId ?? null;

      const [secRes, tRes] = await Promise.all([
        classSectionAPI.getAll(),
        teacherAPI.getAll({ page: 0, size: 500 }),
      ]);
      const allTeachers = tRes.content ?? [];
      const facultyTeachers = fid ? allTeachers.filter(t => t.faculty?.id === fid) : allTeachers;
      const facultyTeacherIds = new Set(facultyTeachers.map(t => t.maGV));

      setTeachers(facultyTeachers);
      const allSections = Array.isArray(secRes) ? secRes : [];
      setSections(allSections.filter(s => s.maGV && facultyTeacherIds.has(s.maGV)));
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  const startEdit = (sec: ClassSectionDTO) => {
    setEditSec(sec.maLHP ?? null);
    setEditGV(sec.maGV ?? "");
  };

  const saveAssignment = async (sec: ClassSectionDTO) => {
    if (!editGV) { toast.error("Chọn giảng viên"); return; }
    setSaving(true);
    try {
      const newTeacher = teachers.find(t => t.maGV === editGV);
      await classSectionAPI.update(sec.maLHP!, { maGV: editGV, tenGV: newTeacher?.hoTen });
      setSections(prev => prev.map(s => s.maLHP === sec.maLHP ? { ...s, maGV: editGV, tenGV: newTeacher?.hoTen } : s));
      setEditSec(null);
      toast.success(`Đã phân công ${newTeacher?.hoTen} dạy ${sec.maLHP}`);
    } catch (e: any) {
      toast.error(e.message ?? "Không thể lưu");
    } finally {
      setSaving(false);
    }
  };

  const teacherMap = Object.fromEntries(teachers.map(t => [t.maGV, t]));

  if (loading) return <Spinner />;

  return (
    <div className="space-y-4">
      <h2 style={{ fontSize: "15px", fontWeight: 700 }} className="text-foreground">Phân công Giảng dạy</h2>
      <div className="bg-card rounded-xl border border-border overflow-hidden">
        <table className="w-full" style={{ fontSize: "12px" }}>
          <thead>
            <tr className="border-b border-border bg-muted/20">
              {["Lớp HP", "Môn học", "Giảng viên phụ trách", "Học vị", "Phòng", "Sĩ số", ""].map(h => (
                <th key={h} className="py-2.5 px-4 text-left text-muted-foreground font-medium">{h}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {sections.map(sec => {
              const teacher = sec.maGV ? teacherMap[sec.maGV] : null;
              const isEditing = editSec === sec.maLHP;
              return (
                <tr key={sec.maLHP} className="border-b border-border/40 hover:bg-muted/20">
                  <td className="py-2.5 px-4 font-mono font-medium text-primary">{sec.maLHP}</td>
                  <td className="py-2.5 px-4 font-medium text-foreground">{sec.tenMH ?? sec.maMH ?? "—"}</td>
                  <td className="py-2.5 px-4">
                    {isEditing ? (
                      <select value={editGV} onChange={e => setEditGV(e.target.value)}
                        className="px-2 py-1 bg-background border border-border rounded text-foreground w-52" style={{ fontSize: "12px" }}>
                        <option value="">— Chọn GV —</option>
                        {teachers.map(t => <option key={t.maGV} value={t.maGV}>{t.hoTen}</option>)}
                      </select>
                    ) : (
                      <span>{teacher?.hoTen ?? sec.tenGV ?? sec.maGV ?? "—"}</span>
                    )}
                  </td>
                  <td className="py-2.5 px-4 text-muted-foreground">{teacher?.hocVi ?? teacher?.chucDanh ?? "—"}</td>
                  <td className="py-2.5 px-4 text-muted-foreground">{sec.phongHoc ?? "—"}</td>
                  <td className="py-2.5 px-4 text-muted-foreground">{sec.siSoHienTai ?? 0}/{sec.siSoToiDa ?? "—"}</td>
                  <td className="py-2.5 px-4">
                    {isEditing ? (
                      <div className="flex gap-1">
                        <button onClick={() => saveAssignment(sec)} disabled={saving}
                          className="px-2 py-1 bg-primary text-primary-foreground rounded hover:opacity-90 disabled:opacity-50" style={{ fontSize: "11px" }}>
                          {saving ? "..." : "Lưu"}
                        </button>
                        <button onClick={() => setEditSec(null)}
                          className="px-2 py-1 bg-muted text-muted-foreground rounded" style={{ fontSize: "11px" }}>Hủy</button>
                      </div>
                    ) : (
                      <button onClick={() => startEdit(sec)} className="text-primary hover:opacity-70">
                        <Pencil className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
        {sections.length === 0 && (
          <div className="py-8 text-center text-muted-foreground" style={{ fontSize: "12px" }}>Không có lớp học phần</div>
        )}
      </div>
    </div>
  );
}

// ─── Training Results ─────────────────────────────────────────────────────────

export function TrainingResults() {
  const [students, setStudents] = useState<StudentDTO[]>([]);
  const [loading, setLoading] = useState(true);
  const [facultyName, setFacultyName] = useState<string>("");

  useEffect(() => { loadData(); }, []);

  const loadData = async () => {
    try {
      const profile = await profileAPI.get();
      const fid = profile.facultyId ?? null;
      setFacultyName(profile.facultyName ?? "");

      const res = await studentAPI.getAll({ page: 0, size: 500 });
      const allStudents = res.content ?? [];
      // Lọc sinh viên theo khoa
      setStudents(fid ? allStudents.filter(s => s.faculty?.id === fid) : allStudents);
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  if (loading) return <Spinner />;

  const withGPA = students.filter(s => s.diemTBTichLuy != null);
  const total = withGPA.length;
  const avgGPA = total ? withGPA.reduce((sum, s) => sum + (s.diemTBTichLuy ?? 0), 0) / total : 0;
  const passRate = total ? Math.round((withGPA.filter(s => (s.diemTBTichLuy ?? 0) >= 2.0).length / total) * 100) : 0;

  const byXL: Record<string, number> = { "Xuất sắc": 0, "Giỏi": 0, "Khá": 0, "TB khá": 0, "Yếu": 0 };
  withGPA.forEach(s => {
    const g = s.diemTBTichLuy ?? 0;
    if (g >= 3.6) byXL["Xuất sắc"]++;
    else if (g >= 3.2) byXL["Giỏi"]++;
    else if (g >= 2.5) byXL["Khá"]++;
    else if (g >= 2.0) byXL["TB khá"]++;
    else byXL["Yếu"]++;
  });

  const XL_COLORS: Record<string, string> = { "Xuất sắc": "bg-emerald-500", "Giỏi": "bg-blue-500", "Khá": "bg-violet-500", "TB khá": "bg-amber-400", "Yếu": "bg-red-500" };

  return (
    <div className="space-y-4">
      <h2 style={{ fontSize: "15px", fontWeight: 700 }} className="text-foreground">Kết quả Đào tạo {facultyName && `— ${facultyName}`}</h2>
      <div className="grid grid-cols-3 gap-3">
        {[
          { label: "Tổng sinh viên", val: students.length, color: "text-primary" },
          { label: "GPA trung bình", val: avgGPA.toFixed(2), color: "text-foreground" },
          { label: "Tỷ lệ đạt (≥2.0)", val: `${passRate}%`, color: "text-emerald-600" },
        ].map(item => (
          <div key={item.label} className="bg-card rounded-xl border border-border p-4">
            <p style={{ fontSize: "11px" }} className="text-muted-foreground">{item.label}</p>
            <p style={{ fontSize: "26px", fontWeight: 800 }} className={item.color}>{item.val}</p>
          </div>
        ))}
      </div>

      <div className="bg-card rounded-xl border border-border p-4">
        <h3 style={{ fontSize: "13px", fontWeight: 600 }} className="text-foreground mb-4">Phân bố Học lực</h3>
        <div className="flex items-end gap-3 h-28">
          {Object.entries(byXL).map(([xl, count]) => {
            const maxC = Math.max(...Object.values(byXL), 1);
            const h = count > 0 ? Math.max(12, (count / maxC) * 90) : 6;
            return (
              <div key={xl} className="flex-1 flex flex-col items-center gap-1">
                <span style={{ fontSize: "11px", fontWeight: 700 }} className="text-muted-foreground">{count}</span>
                <div className={`w-full rounded-t-lg ${XL_COLORS[xl]}`} style={{ height: `${h}px` }} />
                <span style={{ fontSize: "10px", fontWeight: 600 }} className="text-muted-foreground text-center leading-tight">{xl}</span>
              </div>
            );
          })}
        </div>
      </div>

      <div className="bg-card rounded-xl border border-border overflow-hidden">
        <div className="px-4 py-3 border-b border-border bg-muted/20">
          <h3 style={{ fontSize: "13px", fontWeight: 600 }} className="text-foreground">Kết quả theo sinh viên</h3>
        </div>
        <table className="w-full" style={{ fontSize: "12px" }}>
          <thead>
            <tr className="border-b border-border">
              {["Mã SV", "Họ và tên", "Lớp", "GPA", "TC tích lũy", "Học lực", "Trạng thái"].map(h => (
                <th key={h} className="py-2 px-4 text-left text-muted-foreground font-medium">{h}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {students.map(sv => {
              const gpa = sv.diemTBTichLuy ?? 0;
              const hocLuc = gpa >= 3.6 ? "Xuất sắc" : gpa >= 3.2 ? "Giỏi" : gpa >= 2.5 ? "Khá" : gpa >= 2.0 ? "TB khá" : "Yếu";
              const hocLucColor = gpa >= 3.6 ? "bg-emerald-100 text-emerald-700" : gpa >= 3.2 ? "bg-blue-100 text-blue-700" : gpa >= 2.5 ? "bg-violet-100 text-violet-700" : gpa >= 2.0 ? "bg-amber-100 text-amber-700" : "bg-red-100 text-red-700";
              return (
                <tr key={sv.maSV} className="border-b border-border/40 hover:bg-muted/20">
                  <td className="py-2 px-4 font-mono text-primary font-medium">{sv.maSV}</td>
                  <td className="py-2 px-4 font-medium">{sv.hoTen}</td>
                  <td className="py-2 px-4 text-muted-foreground">{sv.maLop ?? "—"}</td>
                  <td className="py-2 px-4 font-bold">{sv.diemTBTichLuy != null ? sv.diemTBTichLuy.toFixed(2) : "—"}</td>
                  <td className="py-2 px-4">{sv.tinChiTichLuy ?? "—"}</td>
                  <td className="py-2 px-4">
                    {sv.diemTBTichLuy != null ? (
                      <span className={`px-2 py-0.5 rounded-md font-medium ${hocLucColor}`} style={{ fontSize: "11px" }}>{hocLuc}</span>
                    ) : <span className="text-muted-foreground">—</span>}
                  </td>
                  <td className="py-2 px-4">
                    <span className={`px-2 py-0.5 rounded-md font-medium ${sv.trangThai === "active" ? "bg-emerald-100 text-emerald-700" : sv.trangThai === "warned" ? "bg-amber-100 text-amber-700" : "bg-red-100 text-red-700"}`} style={{ fontSize: "11px" }}>
                      {sv.trangThai === "active" ? "Đang học" : sv.trangThai === "warned" ? "Cảnh báo" : sv.trangThai ?? "—"}
                    </span>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
        {students.length === 0 && (
          <div className="py-8 text-center text-muted-foreground" style={{ fontSize: "12px" }}>Không có dữ liệu sinh viên</div>
        )}
      </div>
    </div>
  );
}

// ─── Program Overview (Course CRUD managed by Head) ───────────────────────────

const EMPTY_COURSE: Partial<CourseDTO> = { maMH: "", tenMH: "", soTinChi: 3, moTa: "", hocPhanTienQuyet: "" };

export function ProgramOverview() {
  const [courses, setCourses] = useState<CourseDTO[]>([]);
  const [loading, setLoading] = useState(true);
  const [modal, setModal] = useState<"add" | "edit" | null>(null);
  const [form, setForm] = useState<Partial<CourseDTO>>({ ...EMPTY_COURSE });
  const [saving, setSaving] = useState(false);
  const [facultyName, setFacultyName] = useState<string>("");

  useEffect(() => { loadData(); }, []);

  const loadData = async () => {
    setLoading(true);
    try {
      const profile = await profileAPI.get();
      const fname = profile.facultyName ?? "";
      setFacultyName(fname);

      const res = await courseAPI.getAll({ page: 0, size: 500 });
      const allCourses = res.content ?? (Array.isArray(res) ? res as CourseDTO[] : []);
      // Lọc môn học theo tên khoa (Course.facultyName)
      setCourses(fname ? allCourses.filter(c => c.facultyName === fname) : allCourses);
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  const openAdd = () => { setForm({ ...EMPTY_COURSE }); setModal("add"); };
  const openEdit = (c: CourseDTO) => { setForm({ ...c }); setModal("edit"); };

  const handleSave = async () => {
    if (!form.maMH?.trim()) { toast.error("Nhập mã môn học"); return; }
    if (!form.tenMH?.trim()) { toast.error("Nhập tên môn học"); return; }
    setSaving(true);
    try {
      if (modal === "add") {
        // Tự động gán facultyName của trưởng khoa
        const payload = { ...form, facultyName: facultyName || form.facultyName } as CourseDTO;
        const created = await courseAPI.create(payload);
        setCourses(prev => [...prev, created]);
        toast.success("Đã thêm môn học vào " + (facultyName || "khoa"));
      } else {
        const updated = await courseAPI.update(form.maMH!, form);
        setCourses(prev => prev.map(c => c.maMH === form.maMH ? { ...c, ...updated } : c));
        toast.success("Đã cập nhật môn học");
      }
      setModal(null);
    } catch (e: any) {
      toast.error(e.message ?? "Lỗi khi lưu");
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (maMH: string) => {
    if (!confirm(`Xóa môn học ${maMH}?`)) return;
    try {
      await courseAPI.delete(maMH);
      setCourses(prev => prev.filter(c => c.maMH !== maMH));
      toast.success("Đã xóa môn học");
    } catch (e: any) {
      toast.error(e.message ?? "Không thể xóa");
    }
  };

  if (loading) return <Spinner />;

  const totalCredits = courses.reduce((sum, c) => sum + (c.soTinChi ?? 0), 0);

  const CourseModal = () => (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
      <div className="bg-card border border-border rounded-2xl shadow-xl w-full max-w-lg">
        <div className="flex items-center justify-between p-4 border-b border-border">
          <h3 style={{ fontSize: "14px", fontWeight: 700 }} className="text-foreground">
            {modal === "add" ? "Thêm môn học" : "Sửa môn học"}
          </h3>
          <button onClick={() => setModal(null)}><X className="w-4 h-4 text-muted-foreground" /></button>
        </div>
        <div className="p-4 space-y-3">
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label style={{ fontSize: "11px", fontWeight: 500 }} className="text-muted-foreground block mb-1">Mã môn học *</label>
              <input value={form.maMH ?? ""} onChange={e => setForm(f => ({ ...f, maMH: e.target.value }))}
                disabled={modal === "edit"}
                className="w-full px-2.5 py-1.5 bg-background border border-border rounded-lg text-foreground disabled:opacity-60" style={{ fontSize: "12px" }} placeholder="VD: IT101" />
            </div>
            <div>
              <label style={{ fontSize: "11px", fontWeight: 500 }} className="text-muted-foreground block mb-1">Số tín chỉ *</label>
              <input type="number" min={1} max={10} value={form.soTinChi ?? 3} onChange={e => setForm(f => ({ ...f, soTinChi: Number(e.target.value) }))}
                className="w-full px-2.5 py-1.5 bg-background border border-border rounded-lg text-foreground" style={{ fontSize: "12px" }} />
            </div>
          </div>
          <div>
            <label style={{ fontSize: "11px", fontWeight: 500 }} className="text-muted-foreground block mb-1">Tên môn học *</label>
            <input value={form.tenMH ?? ""} onChange={e => setForm(f => ({ ...f, tenMH: e.target.value }))}
              className="w-full px-2.5 py-1.5 bg-background border border-border rounded-lg text-foreground" style={{ fontSize: "12px" }} placeholder="VD: Lập trình căn bản" />
          </div>
          <div>
            <label style={{ fontSize: "11px", fontWeight: 500 }} className="text-muted-foreground block mb-1">Mô tả</label>
            <textarea value={form.moTa ?? ""} onChange={e => setForm(f => ({ ...f, moTa: e.target.value }))} rows={2}
              className="w-full px-2.5 py-1.5 bg-background border border-border rounded-lg text-foreground resize-none" style={{ fontSize: "12px" }} />
          </div>
          <div>
            <label style={{ fontSize: "11px", fontWeight: 500 }} className="text-muted-foreground block mb-1">Học phần tiên quyết</label>
            <input value={form.hocPhanTienQuyet ?? ""} onChange={e => setForm(f => ({ ...f, hocPhanTienQuyet: e.target.value }))}
              className="w-full px-2.5 py-1.5 bg-background border border-border rounded-lg text-foreground" style={{ fontSize: "12px" }} placeholder="VD: IT101, IT102" />
          </div>
        </div>
        <div className="flex gap-2 p-4 border-t border-border">
          <button onClick={() => setModal(null)} className="flex-1 px-3 py-2 bg-muted text-muted-foreground rounded-lg" style={{ fontSize: "12px" }}>Hủy</button>
          <button onClick={handleSave} disabled={saving} className="flex-1 px-3 py-2 bg-primary text-primary-foreground rounded-lg disabled:opacity-50" style={{ fontSize: "12px", fontWeight: 600 }}>
            {saving ? "Đang lưu..." : modal === "add" ? "Thêm môn học" : "Lưu thay đổi"}
          </button>
        </div>
      </div>
    </div>
  );

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <div>
          <h2 style={{ fontSize: "15px", fontWeight: 700 }} className="text-foreground">Chương trình Đào tạo {facultyName && `— ${facultyName}`}</h2>
          <p style={{ fontSize: "11px" }} className="text-muted-foreground mt-0.5">{courses.length} môn học · {totalCredits} tín chỉ</p>
        </div>
        <button onClick={openAdd} className="flex items-center gap-1.5 px-3 py-1.5 bg-primary text-primary-foreground rounded-lg hover:opacity-90" style={{ fontSize: "12px", fontWeight: 600 }}>
          <Plus className="w-3.5 h-3.5" /> Thêm môn học
        </button>
      </div>

      <div className="bg-card rounded-xl border border-border overflow-hidden">
        <table className="w-full" style={{ fontSize: "12px" }}>
          <thead>
            <tr className="border-b border-border bg-muted/20">
              {["Mã MH", "Tên môn học", "Số TC", "Tiên quyết", "Mô tả", ""].map(h => (
                <th key={h} className="py-2.5 px-4 text-left text-muted-foreground font-medium">{h}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {courses.map(c => (
              <tr key={c.maMH} className="border-b border-border/40 hover:bg-muted/20">
                <td className="py-2.5 px-4 font-mono font-semibold text-primary">{c.maMH}</td>
                <td className="py-2.5 px-4 font-medium text-foreground">{c.tenMH}</td>
                <td className="py-2.5 px-4 text-muted-foreground">{c.soTinChi ?? "—"}</td>
                <td className="py-2.5 px-4 text-muted-foreground">{c.hocPhanTienQuyet ?? "—"}</td>
                <td className="py-2.5 px-4 text-muted-foreground truncate max-w-xs">{c.moTa ?? "—"}</td>
                <td className="py-2.5 px-4">
                  <div className="flex gap-2">
                    <button onClick={() => openEdit(c)} className="text-primary hover:opacity-70"><Pencil className="w-3.5 h-3.5" /></button>
                    <button onClick={() => handleDelete(c.maMH!)} className="text-rose-500 hover:opacity-70"><Trash2 className="w-3.5 h-3.5" /></button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        {courses.length === 0 && (
          <div className="py-10 text-center text-muted-foreground" style={{ fontSize: "12px" }}>
            Chưa có môn học nào. Nhấn "+ Thêm môn học" để bắt đầu.
          </div>
        )}
      </div>

      {modal && <CourseModal />}
    </div>
  );
}
