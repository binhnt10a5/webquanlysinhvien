import { useState, useEffect, useRef } from "react";
import {
  dashboardAPI, studentAPI, teacherAPI, facultyAPI, courseAPI,
  notificationAPI, accountAPI, systemConfigAPI, profileAPI,
} from "./services/api";
import type { StudentDTO, TeacherDTO, FacultyDTO, CourseDTO, NotificationDTO, AccountDTO, AppUser } from "./services/api";
import { Users, Building2, School, BookMarked, Bell, Shield, Plus, Pencil, Trash2, Search, X, Check, ChevronDown, Lock, Unlock, KeyRound, UserCog } from "lucide-react";
import { toast } from "sonner";

// ─── Spinner ──────────────────────────────────────────────────────────────────

function Spinner() {
  return (
    <div className="flex items-center justify-center py-20">
      <div className="animate-spin w-8 h-8 border-2 border-primary border-t-transparent rounded-full" />
    </div>
  );
}

// ─── Modal helper ──────────────────────────────────────────────────────────────

function Modal({ title, onClose, children }: { title: string; onClose: () => void; children: React.ReactNode }) {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center">
      <div className="absolute inset-0 bg-black/50 backdrop-blur-sm" onClick={onClose} />
      <div className="relative bg-card border border-border rounded-2xl shadow-2xl w-full max-w-lg mx-4 max-h-[90vh] overflow-y-auto">
        <div className="flex items-center justify-between px-5 py-4 border-b border-border sticky top-0 bg-card">
          <h3 style={{ fontSize: "14px", fontWeight: 700 }} className="text-foreground">{title}</h3>
          <button onClick={onClose} className="w-7 h-7 flex items-center justify-center rounded-lg hover:bg-muted text-muted-foreground">
            <X className="w-4 h-4" />
          </button>
        </div>
        <div className="p-5">{children}</div>
      </div>
    </div>
  );
}

function FormField({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div>
      <label style={{ fontSize: "11px", fontWeight: 500 }} className="text-muted-foreground block mb-1">{label}</label>
      {children}
    </div>
  );
}

const inputClass = "w-full px-3 py-1.5 bg-background border border-border rounded-lg text-foreground focus:outline-none focus:ring-1 focus:ring-ring";
const selectClass = "w-full px-3 py-1.5 bg-background border border-border rounded-lg text-foreground focus:outline-none focus:ring-1 focus:ring-ring";

// ─── Admin Dashboard ──────────────────────────────────────────────────────────

export function AdminDashboard() {
  const [stats, setStats] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => { loadData(); }, []);

  const loadData = async () => {
    try {
      const s = await dashboardAPI.getAdminStats();
      setStats(s);
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  if (loading) return <Spinner />;

  return (
    <div className="space-y-5">
      <div className="bg-gradient-to-r from-rose-600 to-red-700 rounded-2xl p-6 text-white">
        <h2 style={{ fontSize: "20px", fontWeight: 800 }}>Quản trị Hệ thống</h2>
        <p style={{ fontSize: "12px" }} className="text-rose-100 mt-0.5">EduLMS — Hệ thống Quản lý Đào tạo theo học chế tín chỉ</p>
        <div className="mt-4 grid grid-cols-4 gap-3">
          {[
            { label: "Sinh viên", val: stats?.totalStudents ?? 0 },
            { label: "Giảng viên", val: stats?.totalTeachers ?? 0 },
            { label: "Môn học", val: stats?.totalCourses ?? 0 },
            { label: "Lớp học phần", val: stats?.totalClassSections ?? 0 },
          ].map(s => (
            <div key={s.label} className="bg-white/15 rounded-xl p-3">
              <p style={{ fontSize: "10px" }} className="text-rose-100">{s.label}</p>
              <p style={{ fontSize: "22px", fontWeight: 700 }}>{s.val}</p>
            </div>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-4 gap-4">
        {[
          { label: "TC đã đăng ký", val: stats?.totalCreditsRegistered ?? 0, icon: <BookMarked className="w-5 h-5" />, color: "text-violet-600 bg-violet-50 dark:bg-violet-900/30" },
          { label: "SV mới HK này", val: stats?.newStudentsThisSemester ?? 0, icon: <Users className="w-5 h-5" />, color: "text-blue-600 bg-blue-50 dark:bg-blue-900/30" },
          { label: "Tỷ lệ tốt nghiệp", val: stats?.graduationRate != null ? `${stats.graduationRate}%` : "—", icon: <Shield className="w-5 h-5" />, color: "text-emerald-600 bg-emerald-50 dark:bg-emerald-900/30" },
          { label: "Tỷ lệ đăng ký", val: stats?.registrationRate != null ? `${stats.registrationRate}%` : "—", icon: <School className="w-5 h-5" />, color: "text-amber-600 bg-amber-50 dark:bg-amber-900/30" },
        ].map(item => (
          <div key={item.label} className="bg-card rounded-xl border border-border p-4 flex items-center gap-3">
            <div className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${item.color}`}>{item.icon}</div>
            <div>
              <p style={{ fontSize: "11px" }} className="text-muted-foreground">{item.label}</p>
              <p style={{ fontSize: "22px", fontWeight: 800 }} className="text-foreground">{item.val}</p>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

// ─── User Management (Login Account Management) ────────────────────────────────

const ROLE_LABEL: Record<string, string> = {
  admin: "Quản trị viên", ADMIN: "Quản trị viên",
  training: "Phòng Đào tạo", TRAINING: "Phòng Đào tạo",
  head: "Trưởng khoa", HEAD: "Trưởng khoa",
  teacher: "Giảng viên", TEACHER: "Giảng viên",
  student: "Sinh viên", STUDENT: "Sinh viên",
};
const ROLE_COLOR: Record<string, string> = {
  admin: "bg-rose-100 text-rose-700", ADMIN: "bg-rose-100 text-rose-700",
  training: "bg-blue-100 text-blue-700", TRAINING: "bg-blue-100 text-blue-700",
  head: "bg-amber-100 text-amber-700", HEAD: "bg-amber-100 text-amber-700",
  teacher: "bg-emerald-100 text-emerald-700", TEACHER: "bg-emerald-100 text-emerald-700",
  student: "bg-violet-100 text-violet-700", STUDENT: "bg-violet-100 text-violet-700",
};

type AccForm = { username: string; role: string; refId: string; password: string; facultyId: string };
const defAccForm: AccForm = { username: "", role: "STUDENT", refId: "", password: "", facultyId: "" };

// Xác định role nào cần dropdown từ DB
const ROLE_NEEDS_REF: Record<string, "student" | "teacher" | "none"> = {
  STUDENT: "student", student: "student",
  TEACHER: "teacher", teacher: "teacher",
  HEAD: "teacher", head: "teacher",
  ADMIN: "none", admin: "none",
  TRAINING: "none", training: "none",
};

export function UserManagement() {
  const [accounts, setAccounts] = useState<AccountDTO[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [roleFilter, setRoleFilter] = useState("");
  const [modal, setModal] = useState<"add"|"edit"|null>(null);
  const [editId, setEditId] = useState<number|null>(null);
  const [form, setForm] = useState<AccForm>(defAccForm);
  // Danh sách sinh viên/giảng viên để chọn refId
  const [refStudents, setRefStudents] = useState<StudentDTO[]>([]);
  const [refTeachers, setRefTeachers] = useState<TeacherDTO[]>([]);
  const [refLoading, setRefLoading] = useState(false);
  const [faculties, setFaculties] = useState<FacultyDTO[]>([]);

  useEffect(() => { loadAccounts(); loadFaculties(); }, []);

  const loadFaculties = async () => {
    try { const f = await facultyAPI.getAll(); setFaculties(Array.isArray(f) ? f : []); } catch {}
  };

  // Khi role thay đổi, load danh sách tương ứng
  useEffect(() => {
    const kind = ROLE_NEEDS_REF[form.role] ?? "none";
    if (kind === "none") return;
    setRefLoading(true);
    const load = kind === "student"
      ? studentAPI.getAll({ page: 0, size: 500 }).then(r => { setRefStudents(r.content ?? []); })
      : teacherAPI.getAll({ page: 0, size: 500 }).then(r => { setRefTeachers(r.content ?? []); });
    load.catch(() => {}).finally(() => setRefLoading(false));
  }, [form.role, modal]);

  const loadAccounts = async () => {
    setLoading(true);
    try {
      const data = await accountAPI.getAll();
      setAccounts(Array.isArray(data) ? data : []);
    } catch (e: any) { toast.error(e.message ?? "Không tải được danh sách tài khoản"); }
    finally { setLoading(false); }
  };

  const filtered = accounts.filter(a => {
    const q = search.toLowerCase();
    const matchQ = !q || a.username.toLowerCase().includes(q) || (a.refId ?? "").toLowerCase().includes(q);
    const matchR = !roleFilter || a.role === roleFilter || a.role.toLowerCase() === roleFilter.toLowerCase();
    return matchQ && matchR;
  });

  const openAdd = () => { setForm(defAccForm); setModal("add"); };
  const openEdit = async (a: AccountDTO) => {
    let fid = "";
    // Với HEAD: lấy facultyId từ Teacher
    const isHead = a.role === "HEAD" || a.role === "head";
    if (isHead && a.refId) {
      try {
        const t = await teacherAPI.getById(a.refId);
        if (t.faculty?.id) fid = String(t.faculty.id);
      } catch {}
    }
    setForm({ username: a.username, role: a.role, refId: a.refId ?? "", password: "", facultyId: fid });
    setEditId(a.id); setModal("edit");
  };

  // Auto-fill username khi chọn refId từ dropdown
  const handleRefIdChange = (val: string) => {
    const update: Partial<AccForm> = { refId: val };
    if (modal === "add" && !form.username) update.username = val;
    setForm(f => ({ ...f, ...update }));
  };

  const handleSave = async () => {
    if (!form.username.trim()) { toast.error("Vui lòng điền tên đăng nhập"); return; }
    if (modal === "add" && !form.password.trim()) { toast.error("Vui lòng nhập mật khẩu"); return; }
    const isHeadRole = form.role === "HEAD" || form.role === "head";
    if (isHeadRole && !form.facultyId) { toast.error("Vui lòng chọn khoa phụ trách cho Trưởng khoa"); return; }
    try {
      if (modal === "add") {
        await accountAPI.create({ username: form.username, password: form.password, role: form.role, refId: form.refId || undefined });
        toast.success(`Đã tạo tài khoản ${form.username}`);
      } else if (editId) {
        await accountAPI.update(editId, { role: form.role as any, refId: form.refId || undefined, password: form.password || undefined });
        toast.success(`Đã cập nhật tài khoản`);
      }
      // Nếu là HEAD, cập nhật Faculty.headTeacherId + Teacher.faculty
      if (isHeadRole && form.facultyId) {
        const teacher = refTeachers.find(t => t.maGV === form.refId);
        const fid = Number(form.facultyId);
        const fname = faculties.find(f => f.id === fid)?.name ?? "";
        // Cập nhật Faculty: set headTeacher
        await facultyAPI.update(fid, {
          name: fname,
          headTeacherId: form.refId,
          headTeacherName: teacher?.hoTen ?? ""
        } as any);
        // Cập nhật Teacher: gán faculty cho giáo viên
        if (form.refId) {
          await teacherAPI.update(form.refId, { faculty: { id: fid } } as any);
        }
        toast.success(`Đã chỉ định ${teacher?.hoTen ?? form.refId} làm Trưởng khoa ${fname}`);
      }
      setModal(null); loadAccounts();
    } catch (e: any) { toast.error(e.message); }
  };

  const handleDelete = async (a: AccountDTO) => {
    if (!confirm(`Xóa tài khoản ${a.username}?`)) return;
    try {
      await accountAPI.delete(a.id);
      toast.success("Đã xóa tài khoản"); loadAccounts();
    } catch (e: any) { toast.error(e.message); }
  };

  const handleToggleLock = async (a: AccountDTO) => {
    try {
      if (a.enabled) { await accountAPI.lock(a.id); toast.success("Đã khóa tài khoản"); }
      else { await accountAPI.unlock(a.id); toast.success("Đã mở khóa tài khoản"); }
      loadAccounts();
    } catch (e: any) { toast.error(e.message); }
  };

  const handleResetPassword = async (a: AccountDTO) => {
    try {
      await accountAPI.resetPassword(a.id, "123456");
      toast.success(`Đã đặt lại mật khẩu → 123456`);
    } catch (e: any) { toast.error(e.message); }
  };

  const refKind = ROLE_NEEDS_REF[form.role] ?? "none";

  return (
    <div className="space-y-4">
      {modal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center">
          <div className="absolute inset-0 bg-black/50 backdrop-blur-sm" onClick={() => setModal(null)} />
          <div className="relative bg-card border border-border rounded-2xl shadow-2xl w-full max-w-md mx-4">
            <div className="flex items-center justify-between px-5 py-4 border-b border-border">
              <h3 className="text-foreground font-bold text-[14px]">{modal === "add" ? "Tạo tài khoản mới" : "Chỉnh sửa tài khoản"}</h3>
              <button onClick={() => setModal(null)} className="w-7 h-7 flex items-center justify-center rounded-lg hover:bg-muted text-muted-foreground"><X className="w-4 h-4" /></button>
            </div>
            <div className="p-5 space-y-3">
              <div className="grid grid-cols-2 gap-3">
                <FormField label="Tên đăng nhập">
                  <input value={form.username} onChange={e => setForm(f => ({ ...f, username: e.target.value }))} className={inputClass} style={{ fontSize: "12px" }} placeholder="GV001 / SV001" disabled={modal === "edit"} />
                </FormField>
                <FormField label="Vai trò">
                  <select value={form.role} onChange={e => setForm(f => ({ ...f, role: e.target.value, refId: "" }))} className={selectClass} style={{ fontSize: "12px" }}>
                    <option value="STUDENT">Sinh viên</option>
                    <option value="TEACHER">Giảng viên</option>
                    <option value="HEAD">Trưởng khoa</option>
                    <option value="TRAINING">Phòng Đào tạo</option>
                    <option value="ADMIN">Quản trị viên</option>
                  </select>
                </FormField>
              </div>

              {/* RefID — dropdown nếu role là STUDENT/TEACHER/HEAD, input nếu role khác */}
              {refKind === "student" && (
                <FormField label="Sinh viên (mã SV)">
                  <select
                    value={form.refId}
                    onChange={e => handleRefIdChange(e.target.value)}
                    className={selectClass} style={{ fontSize: "12px" }}
                    disabled={refLoading}
                  >
                    <option value="">{refLoading ? "Đang tải..." : "— Chọn sinh viên —"}</option>
                    {refStudents.map(s => (
                      <option key={s.maSV} value={s.maSV}>{s.maSV} — {s.hoTen}</option>
                    ))}
                  </select>
                </FormField>
              )}
              {/* Với HEAD: Khoa trước, rồi mới chọn GV (chỉ GV trong khoa đó) */}
              {(form.role === "HEAD" || form.role === "head") && (
                <>
                  <FormField label="Khoa phụ trách">
                    <select
                      value={form.facultyId}
                      onChange={e => setForm(f => ({ ...f, facultyId: e.target.value, refId: "" }))}
                      className={selectClass} style={{ fontSize: "12px" }}
                    >
                      <option value="">— Chọn khoa —</option>
                      {faculties.map(fc => <option key={fc.id} value={String(fc.id)}>{fc.name}</option>)}
                    </select>
                  </FormField>
                  {form.facultyId && (
                    <FormField label="Trưởng khoa (mã GV)">
                      <select
                        value={form.refId}
                        onChange={e => handleRefIdChange(e.target.value)}
                        className={selectClass} style={{ fontSize: "12px" }}
                        disabled={refLoading}
                      >
                        <option value="">{refLoading ? "Đang tải..." : "— Chọn giảng viên —"}</option>
                        {refTeachers
                          .filter(t => t.faculty && t.faculty.id === Number(form.facultyId))
                          .map(t => (
                            <option key={t.maGV} value={t.maGV}>{t.maGV} — {t.hoTen} ({t.hocVi ?? ""})</option>
                          ))}
                      </select>
                    </FormField>
                  )}
                </>
              )}
              {/* TEACHER thường: dropdown GV không cần chọn khoa */}
              {refKind === "teacher" && form.role !== "HEAD" && form.role !== "head" && (
                <FormField label={form.role === "HEAD" || form.role === "head" ? "Trưởng khoa (mã GV)" : "Giảng viên (mã GV)"}>
                  <select
                    value={form.refId}
                    onChange={e => handleRefIdChange(e.target.value)}
                    className={selectClass} style={{ fontSize: "12px" }}
                    disabled={refLoading}
                  >
                    <option value="">{refLoading ? "Đang tải..." : "— Chọn giảng viên —"}</option>
                    {refTeachers.map(t => (
                      <option key={t.maGV} value={t.maGV}>{t.maGV} — {t.hoTen} ({t.hocVi ?? ""})</option>
                    ))}
                  </select>
                </FormField>
              )}
              {refKind === "none" && (
                <FormField label="Mã tham chiếu (refId — để trống nếu không cần)">
                  <input value={form.refId} onChange={e => setForm(f => ({ ...f, refId: e.target.value }))} className={inputClass} style={{ fontSize: "12px" }} placeholder="Không bắt buộc" />
                </FormField>
              )}

              <FormField label={modal === "add" ? "Mật khẩu" : "Mật khẩu mới (để trống = không đổi)"}>
                <input type="password" value={form.password} onChange={e => setForm(f => ({ ...f, password: e.target.value }))} className={inputClass} style={{ fontSize: "12px" }} placeholder={modal === "add" ? "••••••••" : "Để trống = giữ nguyên"} />
              </FormField>
              <div className="flex justify-end gap-2 pt-1">
                <button onClick={() => setModal(null)} className="px-3 py-1.5 bg-muted text-muted-foreground rounded-lg hover:opacity-80 text-[12px]">Hủy</button>
                <button onClick={handleSave} className="px-4 py-1.5 bg-primary text-primary-foreground rounded-lg hover:opacity-90 text-[12px] font-semibold">{modal === "add" ? "Tạo tài khoản" : "Lưu thay đổi"}</button>
              </div>
            </div>
          </div>
        </div>
      )}

      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-foreground font-bold text-[16px]">Quản lý tài khoản đăng nhập</h2>
          <p className="text-muted-foreground text-[11px] mt-0.5">Quản lý tài khoản và phân quyền truy cập hệ thống</p>
        </div>
        <button onClick={openAdd} className="flex items-center gap-1.5 px-3 py-1.5 bg-primary text-primary-foreground rounded-lg hover:opacity-90 transition text-[12px] font-semibold">
          <Plus className="w-3.5 h-3.5" /> Tạo tài khoản
        </button>
      </div>

      <div className="bg-blue-50 dark:bg-blue-900/20 border border-blue-200 dark:border-blue-800 rounded-xl px-4 py-2.5 flex items-center gap-2">
        <Shield className="w-4 h-4 text-blue-600 shrink-0" />
        <p className="text-blue-700 dark:text-blue-300 text-[11px]">
          Mật khẩu mặc định khi tạo mới tài khoản: <code className="font-mono">123456</code>.
          Tài khoản sinh viên/giảng viên được tự động tạo khi thêm vào hệ thống.
        </p>
      </div>

      <div className="flex gap-2 flex-wrap">
        <div className="relative">
          <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-muted-foreground" />
          <input value={search} onChange={e => setSearch(e.target.value)} placeholder="Tìm tài khoản..."
            className="pl-8 pr-3 py-1.5 bg-background border border-border rounded-lg text-foreground focus:outline-none focus:ring-1 focus:ring-ring text-[12px] w-52" />
        </div>
        <select value={roleFilter} onChange={e => setRoleFilter(e.target.value)} className="px-2.5 py-1.5 bg-background border border-border rounded-lg text-foreground text-[12px]">
          <option value="">Tất cả vai trò</option>
          {Object.entries(ROLE_LABEL).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
        </select>
        <span className="self-center text-muted-foreground text-[11px] ml-auto">{filtered.length} tài khoản</span>
      </div>

      {loading ? <Spinner /> : (
        <div className="bg-card rounded-xl border border-border overflow-hidden">
          <table className="w-full">
            <thead>
              <tr className="border-b border-border bg-muted/30">
                {["Tên đăng nhập","Vai trò","RefID","Trạng thái","Hành động"].map(h => (
                  <th key={h} className="px-3 py-2.5 text-left text-muted-foreground font-medium text-[11px]">{h}</th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {filtered.map(a => (
                <tr key={a.id} className={`hover:bg-muted/20 transition-colors ${!a.enabled ? "opacity-60" : ""}`}>
                  <td className="px-3 py-2.5">
                    <div className="flex items-center gap-2">
                      <div className="w-6 h-6 rounded-lg bg-gradient-to-br from-primary/60 to-primary flex items-center justify-center shrink-0">
                        <UserCog className="w-3 h-3 text-white" />
                      </div>
                      <span className="font-mono font-semibold text-foreground text-[12px]">{a.username}</span>
                      {a.firstLogin && <span className="px-1 py-0 rounded text-[9px] bg-amber-100 text-amber-700 font-medium">Mới</span>}
                    </div>
                  </td>
                  <td className="px-3 py-2.5">
                    <span className={`px-2 py-0.5 rounded-full font-medium text-[10px] ${ROLE_COLOR[a.role] ?? "bg-muted text-muted-foreground"}`}>{ROLE_LABEL[a.role] ?? a.role}</span>
                  </td>
                  <td className="px-3 py-2.5 font-mono text-muted-foreground text-[11px]">{a.refId || "—"}</td>
                  <td className="px-3 py-2.5">
                    {!a.enabled
                      ? <span className="flex items-center gap-1 text-rose-600 text-[11px]"><Lock className="w-3 h-3" /> Đã khóa</span>
                      : <span className="flex items-center gap-1 text-emerald-600 text-[11px]"><Check className="w-3 h-3" /> Hoạt động</span>
                    }
                  </td>
                  <td className="px-3 py-2.5">
                    <div className="flex items-center gap-2">
                      <button onClick={() => openEdit(a)} className="flex items-center gap-0.5 text-primary hover:underline text-[11px]"><Pencil className="w-3 h-3" />Sửa</button>
                      <button onClick={() => handleToggleLock(a)} className={`flex items-center gap-0.5 hover:underline text-[11px] ${!a.enabled ? "text-emerald-600" : "text-amber-600"}`}>
                        {!a.enabled ? <><Unlock className="w-3 h-3" />Mở</> : <><Lock className="w-3 h-3" />Khóa</>}
                      </button>
                      <button onClick={() => handleResetPassword(a)} className="flex items-center gap-0.5 text-blue-600 hover:underline text-[11px]"><KeyRound className="w-3 h-3" />Reset</button>
                      <button onClick={() => handleDelete(a)} className="flex items-center gap-0.5 text-red-600 hover:underline text-[11px]"><Trash2 className="w-3 h-3" />Xóa</button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          {filtered.length === 0 && (
            <div className="py-8 text-center text-muted-foreground text-[12px]">Không tìm thấy tài khoản</div>
          )}
        </div>
      )}
    </div>
  );
}

// ─── Department Management ─────────────────────────────────────────────────────

export function DepartmentManagement() {
  const [faculties, setFaculties] = useState<FacultyDTO[]>([]);
  const [teachers, setTeachers] = useState<TeacherDTO[]>([]);
  const [loading, setLoading] = useState(true);
  const [showAdd, setShowAdd] = useState(false);
  const [form, setForm] = useState({ name: "", headTeacherId: "" });

  useEffect(() => { loadData(); }, []);

  const loadData = async () => {
    try {
      const [fRes, tRes] = await Promise.all([
        facultyAPI.getAll(),
        teacherAPI.getAll({ page: 0, size: 200 }),
      ]);
      setFaculties(Array.isArray(fRes) ? fRes : []);
      setTeachers(tRes.content ?? []);
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  const handleAdd = async () => {
    if (!form.name.trim()) { toast.error("Vui lòng nhập tên khoa"); return; }
    try {
      await facultyAPI.create({ name: form.name.trim(), headTeacherId: form.headTeacherId || undefined });
      toast.success("Thêm khoa thành công!");
      setShowAdd(false);
      setForm({ name: "", headTeacherId: "" });
      loadData();
    } catch (e: any) {
      toast.error(e.message ?? "Lỗi khi thêm khoa");
    }
  };

  if (loading) return <Spinner />;

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h2 style={{ fontSize: "16px", fontWeight: 700 }} className="text-foreground">Khoa / Bộ môn</h2>
        <button onClick={() => setShowAdd(v => !v)} className="flex items-center gap-1.5 px-3 py-1.5 bg-primary text-primary-foreground rounded-lg hover:opacity-90" style={{ fontSize: "12px", fontWeight: 600 }}>
          <Plus className="w-3.5 h-3.5" /> Thêm khoa
        </button>
      </div>

      {showAdd && (
        <div className="bg-card border border-border rounded-xl p-4">
          <div className="grid grid-cols-2 gap-3">
            <FormField label="Tên khoa">
              <input value={form.name} onChange={e => setForm(f => ({ ...f, name: e.target.value }))} className={inputClass} style={{ fontSize: "12px" }} placeholder="Công nghệ Thông tin" />
            </FormField>
            <FormField label="Trưởng khoa">
              <select value={form.headTeacherId} onChange={e => setForm(f => ({ ...f, headTeacherId: e.target.value }))} className={selectClass} style={{ fontSize: "12px" }}>
                <option value="">— Chọn —</option>
                {teachers.map(t => <option key={t.maGV} value={t.maGV}>{t.hoTen}</option>)}
              </select>
            </FormField>
          </div>
          <div className="flex gap-2 mt-3">
            <button onClick={handleAdd} className="px-3 py-1.5 bg-primary text-primary-foreground rounded-lg" style={{ fontSize: "12px", fontWeight: 600 }}>Lưu</button>
            <button onClick={() => setShowAdd(false)} className="px-3 py-1.5 bg-muted text-muted-foreground rounded-lg" style={{ fontSize: "12px" }}>Hủy</button>
          </div>
        </div>
      )}

      <div className="grid grid-cols-3 gap-4">
        {faculties.map(d => (
          <div key={d.id} className="bg-card rounded-xl border border-border p-4">
            <div className="flex items-start justify-between mb-3">
              <div>
                <h3 style={{ fontSize: "13px", fontWeight: 700 }} className="text-foreground mt-1.5">{d.name}</h3>
                <p style={{ fontSize: "11px" }} className="text-muted-foreground">Trưởng khoa: {d.headTeacherName || "—"}</p>
              </div>
              <button className="text-muted-foreground hover:text-foreground"><Pencil className="w-4 h-4" /></button>
            </div>
            <div className="grid grid-cols-2 gap-2">
              {[
                { label: "Giảng viên", val: d.teacherCount ?? 0 },
                { label: "Sinh viên", val: d.studentCount ?? 0 },
              ].map(s => (
                <div key={s.label} className="bg-muted/30 rounded-lg p-2 text-center">
                  <p style={{ fontSize: "16px", fontWeight: 700 }} className="text-foreground">{s.val}</p>
                  <p style={{ fontSize: "10px" }} className="text-muted-foreground">{s.label}</p>
                </div>
              ))}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

// ─── Room Management ───────────────────────────────────────────────────────────

export function RoomManagement() {
  const [showAdd, setShowAdd] = useState(false);

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h2 style={{ fontSize: "16px", fontWeight: 700 }} className="text-foreground">Phòng học</h2>
        <button onClick={() => { toast.info("Tính năng đang phát triển"); }} className="flex items-center gap-1.5 px-3 py-1.5 bg-primary text-primary-foreground rounded-lg hover:opacity-90" style={{ fontSize: "12px", fontWeight: 600 }}>
          <Plus className="w-3.5 h-3.5" /> Thêm phòng
        </button>
      </div>

      <div className="bg-card rounded-xl border border-border p-8 flex flex-col items-center justify-center gap-3">
        <div className="w-14 h-14 rounded-2xl bg-muted flex items-center justify-center">
          <School className="w-7 h-7 text-muted-foreground" />
        </div>
        <p style={{ fontSize: "14px", fontWeight: 600 }} className="text-foreground">Quản lý phòng học chưa có trong hệ thống</p>
        <p style={{ fontSize: "12px" }} className="text-muted-foreground text-center max-w-sm">Tính năng quản lý phòng học đang được phát triển và sẽ sớm được tích hợp vào hệ thống.</p>
      </div>
    </div>
  );
}

// ─── Program Management ────────────────────────────────────────────────────────

export function ProgramManagement() {
  const [courses, setCourses] = useState<CourseDTO[]>([]);
  const [faculties, setFaculties] = useState<FacultyDTO[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const searchTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => { loadData(); }, []);

  const loadData = async (q = "") => {
    try {
      const [cRes, fRes] = await Promise.all([
        courseAPI.getAll({ search: q, page: 0, size: 200 }),
        facultyAPI.getAll(),
      ]);
      setCourses(cRes.content ?? (Array.isArray(cRes) ? cRes : []));
      setFaculties(Array.isArray(fRes) ? fRes : []);
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  const handleSearchChange = (val: string) => {
    setSearch(val);
    if (searchTimer.current) clearTimeout(searchTimer.current);
    searchTimer.current = setTimeout(() => loadData(val), 300);
  };

  if (loading) return <Spinner />;

  // Group courses by facultyName
  const grouped: Record<string, CourseDTO[]> = {};
  courses.forEach(c => {
    const key = c.facultyName ?? "Khác";
    if (!grouped[key]) grouped[key] = [];
    grouped[key].push(c);
  });

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h2 style={{ fontSize: "16px", fontWeight: 700 }} className="text-foreground">Chương trình đào tạo — Danh sách môn học</h2>
        <div className="relative">
          <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-muted-foreground" />
          <input value={search} onChange={e => handleSearchChange(e.target.value)} placeholder="Tìm môn học..."
            className="pl-8 pr-3 py-1.5 bg-background border border-border rounded-lg text-foreground focus:outline-none focus:ring-1 focus:ring-ring" style={{ fontSize: "12px" }} />
        </div>
      </div>

      {Object.entries(grouped).map(([faculty, list]) => (
        <div key={faculty} className="bg-card rounded-xl border border-border overflow-hidden">
          <div className="px-4 py-3 border-b border-border bg-muted/20">
            <h3 style={{ fontSize: "13px", fontWeight: 600 }} className="text-foreground">{faculty} <span className="text-muted-foreground font-normal">({list.length} môn)</span></h3>
          </div>
          <table className="w-full" style={{ fontSize: "12px" }}>
            <thead>
              <tr className="border-b border-border">
                {["Mã MH", "Tên môn học", "Tín chỉ", "Số tiết", "Học phí", "MH tiên quyết"].map(h => (
                  <th key={h} className="py-2 px-4 text-left text-muted-foreground font-medium" style={{ fontSize: "11px" }}>{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {list.map(c => (
                <tr key={c.maMH} className="border-b border-border/40 hover:bg-muted/20">
                  <td className="py-2 px-4 font-mono text-primary font-medium">{c.maMH}</td>
                  <td className="py-2 px-4 font-medium text-foreground">{c.tenMH}</td>
                  <td className="py-2 px-4 text-center text-muted-foreground">{c.soTinChi ?? "—"}</td>
                  <td className="py-2 px-4 text-center text-muted-foreground">{c.soTiet ?? "—"}</td>
                  <td className="py-2 px-4 text-muted-foreground">{c.hocPhi != null ? c.hocPhi.toLocaleString("vi-VN") + "đ" : "—"}</td>
                  <td className="py-2 px-4 text-muted-foreground" style={{ fontSize: "11px" }}>{c.hocPhanTienQuyet || "—"}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ))}

      {courses.length === 0 && (
        <div className="py-8 text-center text-muted-foreground" style={{ fontSize: "12px" }}>Không tìm thấy môn học</div>
      )}
    </div>
  );
}

// ─── Admin Notifications ───────────────────────────────────────────────────────

export function AdminNotifications() {
  const [notifications, setNotifications] = useState<NotificationDTO[]>([]);
  const [loading, setLoading] = useState(true);
  const [form, setForm] = useState({ title: "", content: "", targetRole: "STUDENT" as "STUDENT" | "TEACHER", type: "info" as "info" | "warning", important: false });

  const roleOptions = [
    { val: "STUDENT", label: "Sinh viên" },
    { val: "TEACHER", label: "Giảng viên" },
    { val: "ALL", label: "Tất cả" },
  ];

  useEffect(() => { loadData(); }, []);

  const loadData = async () => {
    try {
      const res = await notificationAPI.getAll();
      setNotifications(Array.isArray(res) ? res : []);
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  const handleSend = async () => {
    if (!form.title || !form.content) {
      toast.error("Vui lòng điền đầy đủ thông tin");
      return;
    }
    try {
      await notificationAPI.create({
        title: form.title,
        content: form.content,
        type: form.important ? "warning" : form.type,
        targetRole: form.targetRole,
      });
      toast.success("Gửi thông báo thành công!");
      setForm({ title: "", content: "", targetRole: "STUDENT", type: "info", important: false });
      loadData();
    } catch (e: any) {
      toast.error(e.message ?? "Lỗi khi gửi thông báo");
    }
  };

  const handleDelete = async (id: number) => {
    try {
      await notificationAPI.delete(id);
      toast.success("Đã xoá thông báo");
      loadData();
    } catch (e: any) {
      toast.error(e.message ?? "Lỗi khi xoá thông báo");
    }
  };

  return (
    <div className="space-y-4">
      <h2 style={{ fontSize: "16px", fontWeight: 700 }} className="text-foreground">Gửi thông báo hệ thống</h2>

      <div className="bg-card rounded-xl border border-border p-4 space-y-3">
        <FormField label="Tiêu đề thông báo">
          <input value={form.title} onChange={e => setForm(f => ({ ...f, title: e.target.value }))} placeholder="Nhập tiêu đề..." className={inputClass} style={{ fontSize: "12px" }} />
        </FormField>
        <FormField label="Nội dung">
          <textarea value={form.content} onChange={e => setForm(f => ({ ...f, content: e.target.value }))} placeholder="Nhập nội dung thông báo..."
            className={`${inputClass} min-h-[80px] resize-y`} style={{ fontSize: "12px" }} />
        </FormField>
        <div className="grid grid-cols-2 gap-3">
          <FormField label="Gửi đến">
            <select value={form.targetRole} onChange={e => setForm(f => ({ ...f, targetRole: e.target.value as any }))} className={selectClass} style={{ fontSize: "12px" }}>
              {roleOptions.map(r => <option key={r.val} value={r.val}>{r.label}</option>)}
            </select>
          </FormField>
          <FormField label="Loại thông báo">
            <select value={form.type} onChange={e => setForm(f => ({ ...f, type: e.target.value as "info" | "warning" }))} className={selectClass} style={{ fontSize: "12px" }}>
              <option value="info">Thông tin</option>
              <option value="warning">Cảnh báo</option>
            </select>
          </FormField>
        </div>
        <div className="flex items-center gap-2">
          <input type="checkbox" id="important" checked={form.important} onChange={e => setForm(f => ({ ...f, important: e.target.checked }))} className="w-4 h-4" />
          <label htmlFor="important" style={{ fontSize: "12px" }} className="text-foreground cursor-pointer">Đánh dấu quan trọng</label>
        </div>
        <div className="flex justify-end">
          <button onClick={handleSend} className="flex items-center gap-1.5 px-4 py-1.5 bg-primary text-primary-foreground rounded-lg hover:opacity-90" style={{ fontSize: "12px", fontWeight: 600 }}>
            <Bell className="w-3.5 h-3.5" /> Gửi thông báo
          </button>
        </div>
      </div>

      {loading ? <Spinner /> : notifications.length > 0 && (
        <div className="bg-card rounded-xl border border-border overflow-hidden">
          <div className="px-4 py-3 border-b border-border">
            <h3 style={{ fontSize: "13px", fontWeight: 600 }} className="text-foreground">Lịch sử thông báo</h3>
          </div>
          <div className="divide-y divide-border">
            {notifications.map(n => (
              <div key={n.id} className="px-4 py-3">
                <div className="flex items-start justify-between">
                  <div className="flex-1">
                    <p style={{ fontSize: "13px", fontWeight: 600 }} className="text-foreground">{n.title}</p>
                    <p style={{ fontSize: "12px" }} className="text-muted-foreground mt-0.5">{n.content}</p>
                    <div className="flex gap-2 mt-1.5">
                      {n.targetRole && (
                        <span className="px-1.5 py-0.5 bg-muted rounded text-muted-foreground" style={{ fontSize: "10px" }}>
                          {n.targetRole === "STUDENT" ? "Sinh viên" : n.targetRole === "TEACHER" ? "Giảng viên" : n.targetRole}
                        </span>
                      )}
                      {n.type && (
                        <span className={`px-1.5 py-0.5 rounded font-medium ${n.type === "warning" ? "bg-amber-100 text-amber-700" : "bg-blue-100 text-blue-700"}`} style={{ fontSize: "10px" }}>
                          {n.type === "warning" ? "Cảnh báo" : "Thông tin"}
                        </span>
                      )}
                      {n.createdAt && (
                        <span style={{ fontSize: "10px" }} className="text-muted-foreground">{new Date(n.createdAt).toLocaleDateString("vi-VN")}</span>
                      )}
                    </div>
                  </div>
                  <button onClick={() => n.id != null && handleDelete(n.id)} className="ml-3 text-muted-foreground hover:text-red-600 transition-colors">
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

// ─── System Config Page ────────────────────────────────────────────────────────

export function SystemConfigPage() {
  const [config, setConfig] = useState<Record<string, any>>({});
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    systemConfigAPI.get().then(d => { setConfig(d ?? {}); }).catch(() => {}).finally(() => setLoading(false));
  }, []);

  const handleSave = async () => {
    setSaving(true);
    try { await systemConfigAPI.update(config); toast.success("Đã lưu cấu hình hệ thống"); }
    catch (e: any) { toast.error(e.message ?? "Lỗi khi lưu"); }
    finally { setSaving(false); }
  };

  const cfgFields: { key: string; label: string; type?: string; hint?: string }[] = [
    { key: "schoolName",               label: "Tên trường" },
    { key: "currentSemester",          label: "Học kỳ hiện tại" },
    { key: "maxCreditsPerSemester",    label: "Số TC tối đa/HK", type: "number", hint: "TC" },
    { key: "minCreditsPerSemester",    label: "Số TC tối thiểu/HK", type: "number", hint: "TC" },
    { key: "gpaPassThreshold",         label: "GPA đạt yêu cầu tốt nghiệp", type: "number", hint: "/4.0" },
    { key: "gpaWarningThreshold",      label: "GPA cảnh báo học tập", type: "number", hint: "/4.0" },
    { key: "maxAbsencePercent",        label: "Tỷ lệ vắng tối đa", type: "number", hint: "%" },
    { key: "registrationDeadlineDays", label: "Hạn đăng ký học phần", type: "number", hint: "ngày" },
    { key: "tuitionDeadlineDays",      label: "Hạn nộp học phí", type: "number", hint: "ngày" },
  ];

  if (loading) return <Spinner />;

  return (
    <div className="space-y-4 max-w-2xl">
      <div>
        <h2 className="text-foreground font-bold text-[16px]">Cấu hình hệ thống</h2>
        <p className="text-muted-foreground text-[11px] mt-0.5">Điều chỉnh các tham số vận hành của hệ thống đào tạo</p>
      </div>
      <div className="bg-card border border-border rounded-xl p-5 space-y-3">
        {cfgFields.map(f => (
          <div key={f.key} className="flex items-center gap-4">
            <label className="text-muted-foreground text-[11px] font-medium w-52 shrink-0">{f.label}</label>
            <div className="flex items-center gap-1.5 flex-1">
              <input
                type={f.type ?? "text"}
                value={config[f.key] ?? ""}
                onChange={e => setConfig(c => ({ ...c, [f.key]: e.target.value }))}
                className="flex-1 px-3 py-1.5 bg-background border border-border rounded-lg text-foreground focus:outline-none focus:ring-1 focus:ring-ring text-[12px]"
              />
              {f.hint && <span className="text-muted-foreground text-[11px] shrink-0">{f.hint}</span>}
            </div>
          </div>
        ))}
      </div>
      <div className="flex justify-end">
        <button onClick={handleSave} disabled={saving} className="px-4 py-2 bg-primary text-primary-foreground rounded-lg hover:opacity-90 text-[12px] font-semibold disabled:opacity-50">
          {saving ? "Đang lưu..." : "Lưu cấu hình"}
        </button>
      </div>
    </div>
  );
}
