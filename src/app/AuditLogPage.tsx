import { useState, useEffect, useMemo } from "react";
import { BASE_URL, getToken } from "./services/api";
import { Search, ChevronLeft, ChevronRight, Trash2, Shield, LogIn, LogOut, Plus, Edit2, X } from "lucide-react";
import { toast } from "sonner";

// ─── HTTP helper ───────────────────────────────────────────────────────────────
function buildHeaders(): HeadersInit {
  const token = getToken();
  const h: Record<string, string> = { "Content-Type": "application/json" };
  if (token) h["Authorization"] = `Bearer ${token}`;
  return h;
}
async function handleResp<T>(res: Response): Promise<T> {
  if (!res.ok) { const e = await res.json().catch(() => ({ message: `Lỗi ${res.status}` })); throw new Error(e.message ?? "Lỗi server"); }
  if (res.status === 204) return undefined as T;
  const b = await res.json();
  if (b && typeof b === "object" && "data" in b) return b.data as T;
  return b as T;
}
const http = {
  get:    <T,>(path: string) => fetch(`${BASE_URL}${path}`, { headers: buildHeaders() }).then(r => handleResp<T>(r)),
  delete: <T,>(path: string) => fetch(`${BASE_URL}${path}`, { method: "DELETE", headers: buildHeaders() }).then(r => handleResp<T>(r)),
};

// ─── Types ─────────────────────────────────────────────────────────────────────
interface AuditLogDTO {
  id?: number;
  username?: string;
  role?: string;
  action?: string;
  module?: string;
  detail?: string;
  ip?: string;
  result?: "success" | "failed";
  createdAt?: string;
}

interface PageResult<T> {
  content: T[];
  totalElements: number;
  totalPages: number;
  page: number;
}

// ─── Sample data ───────────────────────────────────────────────────────────────
function generateSampleLogs(): AuditLogDTO[] {
  const users = [
    { username: "admin01", role: "ADMIN" },
    { username: "gv_nguyen", role: "TEACHER" },
    { username: "sv_tran_anh", role: "STUDENT" },
    { username: "dt_le_mai", role: "TRAINING" },
    { username: "sv_pham_duc", role: "STUDENT" },
    { username: "gv_hoang_lan", role: "TEACHER" },
  ];
  const actions = [
    { action: "LOGIN", module: "Auth", detail: "Đăng nhập thành công", result: "success" as const },
    { action: "LOGOUT", module: "Auth", detail: "Đăng xuất", result: "success" as const },
    { action: "CREATE", module: "Students", detail: "Tạo sinh viên mới: SV2024001", result: "success" as const },
    { action: "UPDATE", module: "Grades", detail: "Cập nhật điểm môn IT001", result: "success" as const },
    { action: "DELETE", module: "ClassSections", detail: "Xóa lớp học phần IT301-01", result: "success" as const },
    { action: "REGISTER", module: "Registration", detail: "Đăng ký học phần IT101", result: "success" as const },
    { action: "GRADE", module: "Grades", detail: "Khóa điểm lớp IT201-02", result: "success" as const },
    { action: "LOGIN", module: "Auth", detail: "Sai mật khẩu", result: "failed" as const },
    { action: "ATTEND", module: "Attendance", detail: "Điểm danh phiên 5 lớp IT101-01", result: "success" as const },
    { action: "PAYMENT", module: "Tuition", detail: "Thanh toán học phí HK2024A: 5,400,000 đ", result: "success" as const },
    { action: "UPDATE", module: "Profile", detail: "Cập nhật thông tin cá nhân", result: "success" as const },
    { action: "CREATE", module: "Notifications", detail: "Gửi thông báo cho sinh viên", result: "success" as const },
    { action: "DELETE", module: "Documents", detail: "Xóa tài liệu bài giảng chương 3", result: "success" as const },
    { action: "GRADE", module: "Assignments", detail: "Chấm bài tập Lập trình OOP", result: "success" as const },
    { action: "UPDATE", module: "Semesters", detail: "Cập nhật trạng thái học kỳ HK2024B", result: "success" as const },
    { action: "REGISTER", module: "Registration", detail: "Hủy đăng ký học phần IT201", result: "success" as const },
    { action: "CREATE", module: "Courses", detail: "Thêm môn học mới: Trí tuệ nhân tạo", result: "success" as const },
    { action: "LOGIN", module: "Auth", detail: "Phiên đã hết hạn", result: "failed" as const },
    { action: "ATTEND", module: "Attendance", detail: "Điểm danh phiên 8 lớp IT301-01", result: "success" as const },
    { action: "UPDATE", module: "Tuition", detail: "Điều chỉnh học phí SV: giảm trừ 500,000 đ", result: "success" as const },
  ];
  const ips = ["192.168.1.10", "10.0.0.5", "172.16.0.100", "192.168.0.1", "10.10.0.55"];
  const now = Date.now();

  return actions.map((a, i) => {
    const u = users[i % users.length];
    return {
      id: 1000 + i,
      username: u.username,
      role: u.role,
      action: a.action,
      module: a.module,
      detail: a.detail,
      ip: ips[i % ips.length],
      result: a.result,
      createdAt: new Date(now - i * 12 * 60000 - Math.random() * 3600000).toISOString(),
    };
  });
}

const LS_SAMPLE_KEY = "audit_sample_logs";
function getSampleLogs(): AuditLogDTO[] {
  try {
    const raw = localStorage.getItem(LS_SAMPLE_KEY);
    if (raw) return JSON.parse(raw);
    const samples = generateSampleLogs();
    localStorage.setItem(LS_SAMPLE_KEY, JSON.stringify(samples));
    return samples;
  } catch { return generateSampleLogs(); }
}

// ─── Helpers ───────────────────────────────────────────────────────────────────
const ACTION_CONFIG: Record<string, { label: string; color: string; icon: React.ReactNode }> = {
  LOGIN:    { label: "Đăng nhập", color: "bg-emerald-100 text-emerald-700", icon: <LogIn className="w-3 h-3" /> },
  LOGOUT:   { label: "Đăng xuất", color: "bg-gray-100 text-gray-600", icon: <LogOut className="w-3 h-3" /> },
  CREATE:   { label: "Tạo mới", color: "bg-purple-100 text-purple-700", icon: <Plus className="w-3 h-3" /> },
  UPDATE:   { label: "Cập nhật", color: "bg-amber-100 text-amber-700", icon: <Edit2 className="w-3 h-3" /> },
  DELETE:   { label: "Xóa", color: "bg-red-100 text-red-700", icon: <Trash2 className="w-3 h-3" /> },
  REGISTER: { label: "Đăng ký", color: "bg-blue-100 text-blue-700", icon: <Plus className="w-3 h-3" /> },
  GRADE:    { label: "Chấm điểm", color: "bg-indigo-100 text-indigo-700", icon: <Shield className="w-3 h-3" /> },
  ATTEND:   { label: "Điểm danh", color: "bg-teal-100 text-teal-700", icon: <Shield className="w-3 h-3" /> },
  PAYMENT:  { label: "Thanh toán", color: "bg-green-100 text-green-700", icon: <Shield className="w-3 h-3" /> },
};

function ActionBadge({ action }: { action?: string }) {
  const cfg = ACTION_CONFIG[action ?? ""] ?? { label: action ?? "—", color: "bg-gray-100 text-gray-600", icon: null };
  return (
    <span className={`inline-flex items-center gap-1 px-2 py-1 rounded-full text-xs font-medium ${cfg.color}`}>
      {cfg.icon} {cfg.label}
    </span>
  );
}

function Spinner() {
  return (
    <div className="flex items-center justify-center py-16">
      <div className="animate-spin w-7 h-7 border-2 border-violet-500 border-t-transparent rounded-full" />
    </div>
  );
}

const ACTIONS = ["", "LOGIN", "LOGOUT", "CREATE", "UPDATE", "DELETE", "REGISTER", "GRADE", "ATTEND", "PAYMENT"];
const ROLES = ["", "ADMIN", "TRAINING", "HEAD", "TEACHER", "STUDENT"];
const PAGE_SIZE = 20;

// ─── Component ────────────────────────────────────────────────────────────────
export function AuditLogPage() {
  const [logs, setLogs] = useState<AuditLogDTO[]>([]);
  const [loading, setLoading] = useState(true);
  const [totalElements, setTotalElements] = useState(0);
  const [page, setPage] = useState(0);
  const [usingSample, setUsingSample] = useState(false);

  // Filters
  const [search, setSearch] = useState("");
  const [filterAction, setFilterAction] = useState("");
  const [filterRole, setFilterRole] = useState("");
  const [filterFrom, setFilterFrom] = useState("");
  const [filterTo, setFilterTo] = useState("");

  const fetchLogs = async (pg: number) => {
    setLoading(true);
    try {
      const params = new URLSearchParams({ page: String(pg), size: String(PAGE_SIZE) });
      if (search) params.set("username", search);
      if (filterAction) params.set("action", filterAction);
      if (filterRole) params.set("role", filterRole);
      if (filterFrom) params.set("from", filterFrom);
      if (filterTo) params.set("to", filterTo);
      const res = await http.get<PageResult<AuditLogDTO>>(`/audit-logs?${params.toString()}`);
      if (res && res.content?.length > 0) {
        setLogs(res.content);
        setTotalElements(res.totalElements);
        setUsingSample(false);
      } else {
        throw new Error("no data");
      }
    } catch {
      // Fallback to sample
      const samples = getSampleLogs();
      setLogs(samples);
      setTotalElements(samples.length);
      setUsingSample(true);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { fetchLogs(0); setPage(0); }, [search, filterAction, filterRole, filterFrom, filterTo]);
  useEffect(() => { fetchLogs(page); }, [page]);

  // Client-side filter for sample data
  const displayedLogs = useMemo(() => {
    if (!usingSample) return logs;
    return logs.filter(l => {
      if (search && !l.username?.toLowerCase().includes(search.toLowerCase())) return false;
      if (filterAction && l.action !== filterAction) return false;
      if (filterRole && l.role !== filterRole) return false;
      if (filterFrom && l.createdAt && new Date(l.createdAt) < new Date(filterFrom)) return false;
      if (filterTo && l.createdAt && new Date(l.createdAt) > new Date(filterTo + "T23:59:59")) return false;
      return true;
    });
  }, [logs, usingSample, search, filterAction, filterRole, filterFrom, filterTo]);

  const pagedLogs = usingSample ? displayedLogs.slice(page * PAGE_SIZE, (page + 1) * PAGE_SIZE) : displayedLogs;
  const totalPages = Math.ceil((usingSample ? displayedLogs.length : totalElements) / PAGE_SIZE);

  // Stats (today)
  const today = new Date().toDateString();
  const todayLogs = displayedLogs.filter(l => l.createdAt && new Date(l.createdAt).toDateString() === today);
  const stats = {
    total: todayLogs.length,
    login: todayLogs.filter(l => l.action === "LOGIN").length,
    data: todayLogs.filter(l => ["CREATE","UPDATE","DELETE","GRADE"].includes(l.action ?? "")).length,
    failed: todayLogs.filter(l => l.result === "failed").length,
  };

  const handleDeleteOld = async () => {
    if (!confirm("Xóa tất cả log cũ hơn 30 ngày? Thao tác này không thể hoàn tác.")) return;
    try {
      await http.delete("/audit-logs/cleanup");
      toast.success("Đã xóa logs cũ thành công");
      fetchLogs(0);
    } catch {
      if (usingSample) {
        const cutoff = new Date();
        cutoff.setDate(cutoff.getDate() - 30);
        const newLogs = logs.filter(l => l.createdAt && new Date(l.createdAt) > cutoff);
        localStorage.setItem(LS_SAMPLE_KEY, JSON.stringify(newLogs));
        setLogs(newLogs);
        toast.success("Đã xóa logs cũ");
      } else {
        toast.error("Không thể xóa logs");
      }
    }
  };

  return (
    <div className="p-6 space-y-6 max-w-7xl mx-auto">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900 flex items-center gap-2">
            <Shield className="w-6 h-6 text-violet-600" /> Nhật ký hệ thống
          </h1>
          <p className="text-gray-500 mt-1">
            Theo dõi mọi thao tác trong hệ thống
            {usingSample && <span className="ml-2 text-xs bg-amber-100 text-amber-700 px-2 py-0.5 rounded-full">Dữ liệu mẫu</span>}
          </p>
        </div>
        <button onClick={handleDeleteOld} className="flex items-center gap-2 border border-red-200 text-red-600 hover:bg-red-50 px-4 py-2 rounded-lg text-sm font-medium transition-colors">
          <Trash2 className="w-4 h-4" /> Xóa logs cũ (&gt;30 ngày)
        </button>
      </div>

      {/* Stats bar */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        {[
          { label: "Tổng log hôm nay", val: stats.total, color: "text-gray-900" },
          { label: "Đăng nhập", val: stats.login, color: "text-emerald-600" },
          { label: "Thao tác dữ liệu", val: stats.data, color: "text-violet-600" },
          { label: "Lỗi / Thất bại", val: stats.failed, color: "text-red-600" },
        ].map(s => (
          <div key={s.label} className="bg-white rounded-xl border p-4">
            <p className="text-xs text-gray-500 mb-1">{s.label}</p>
            <p className={`text-2xl font-bold ${s.color}`}>{s.val}</p>
          </div>
        ))}
      </div>

      {/* Filters */}
      <div className="bg-white rounded-xl border p-4">
        <div className="grid grid-cols-1 md:grid-cols-3 lg:grid-cols-5 gap-3">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
            <input value={search} onChange={e => setSearch(e.target.value)} placeholder="Tìm người dùng..." className="w-full pl-9 pr-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-violet-500" />
          </div>
          <select value={filterAction} onChange={e => setFilterAction(e.target.value)} className="border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-violet-500">
            <option value="">Tất cả hành động</option>
            {ACTIONS.filter(Boolean).map(a => <option key={a} value={a}>{ACTION_CONFIG[a]?.label ?? a}</option>)}
          </select>
          <select value={filterRole} onChange={e => setFilterRole(e.target.value)} className="border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-violet-500">
            <option value="">Tất cả vai trò</option>
            {ROLES.filter(Boolean).map(r => <option key={r} value={r}>{r}</option>)}
          </select>
          <input type="date" value={filterFrom} onChange={e => setFilterFrom(e.target.value)} className="border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-violet-500" placeholder="Từ ngày" />
          <div className="flex gap-2">
            <input type="date" value={filterTo} onChange={e => setFilterTo(e.target.value)} className="flex-1 border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-violet-500" placeholder="Đến ngày" />
            {(search || filterAction || filterRole || filterFrom || filterTo) && (
              <button onClick={() => { setSearch(""); setFilterAction(""); setFilterRole(""); setFilterFrom(""); setFilterTo(""); }} className="px-3 py-2 border border-gray-300 rounded-lg hover:bg-gray-50 text-gray-500">
                <X className="w-4 h-4" />
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Table */}
      <div className="bg-white rounded-xl border overflow-hidden">
        {loading ? <Spinner /> : (
          <>
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead className="bg-gray-50">
                  <tr>
                    {["Thời gian","Người dùng","Vai trò","Hành động","Chức năng","Chi tiết","IP","Kết quả"].map(h => (
                      <th key={h} className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase whitespace-nowrap">{h}</th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100">
                  {pagedLogs.length === 0 && (
                    <tr><td colSpan={8} className="px-4 py-8 text-center text-gray-400">Không có dữ liệu log</td></tr>
                  )}
                  {pagedLogs.map((log, i) => (
                    <tr key={log.id ?? i} className={log.result === "failed" ? "bg-red-50" : "hover:bg-gray-50"}>
                      <td className="px-4 py-3 whitespace-nowrap text-xs text-gray-500">
                        {log.createdAt ? new Date(log.createdAt).toLocaleString("vi-VN") : "—"}
                      </td>
                      <td className="px-4 py-3 font-medium text-gray-900">{log.username ?? "—"}</td>
                      <td className="px-4 py-3">
                        <span className="text-xs font-medium text-gray-500 bg-gray-100 px-2 py-0.5 rounded">{log.role ?? "—"}</span>
                      </td>
                      <td className="px-4 py-3"><ActionBadge action={log.action} /></td>
                      <td className="px-4 py-3 text-gray-600">{log.module ?? "—"}</td>
                      <td className="px-4 py-3 max-w-xs truncate text-gray-600" title={log.detail}>{log.detail ?? "—"}</td>
                      <td className="px-4 py-3 font-mono text-xs text-gray-400">{log.ip ?? "—"}</td>
                      <td className="px-4 py-3">
                        {log.result === "success"
                          ? <span className="text-xs text-emerald-600 font-medium">Thành công</span>
                          : <span className="text-xs text-red-600 font-medium">Thất bại</span>}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* Pagination */}
            {totalPages > 1 && (
              <div className="flex items-center justify-between px-4 py-3 border-t bg-gray-50">
                <span className="text-sm text-gray-500">
                  Hiển thị {page * PAGE_SIZE + 1}–{Math.min((page + 1) * PAGE_SIZE, usingSample ? displayedLogs.length : totalElements)} / {usingSample ? displayedLogs.length : totalElements} logs
                </span>
                <div className="flex gap-1">
                  <button disabled={page === 0} onClick={() => setPage(p => p - 1)} className="p-2 rounded hover:bg-white disabled:opacity-40 border border-gray-200">
                    <ChevronLeft className="w-4 h-4" />
                  </button>
                  {Array.from({ length: Math.min(totalPages, 7) }, (_, i) => (
                    <button key={i} onClick={() => setPage(i)} className={`px-3 py-1 rounded text-sm border ${page === i ? "bg-violet-600 text-white border-violet-600" : "hover:bg-white border-gray-200"}`}>{i + 1}</button>
                  ))}
                  {totalPages > 7 && <span className="px-2 py-1 text-gray-400">...</span>}
                  <button disabled={page >= totalPages - 1} onClick={() => setPage(p => p + 1)} className="p-2 rounded hover:bg-white disabled:opacity-40 border border-gray-200">
                    <ChevronRight className="w-4 h-4" />
                  </button>
                </div>
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
}
