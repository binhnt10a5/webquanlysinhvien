import { useState, useEffect } from "react";
import { AppUser, semesterAPI, SemesterDTO, BASE_URL, getToken } from "./services/api";
import {
  CreditCard, AlertTriangle,
  X, Download, Search, Plus, Edit2, ChevronLeft, ChevronRight
} from "lucide-react";
import { toast } from "sonner";

// ─── HTTP helper ──────────────────────────────────────────────────────────────
function buildHeaders(): HeadersInit {
  const token = getToken();
  const h: Record<string, string> = { "Content-Type": "application/json" };
  if (token) h["Authorization"] = `Bearer ${token}`;
  return h;
}
async function handleResp<T>(res: Response): Promise<T> {
  if (res.status === 401) { localStorage.removeItem("auth_token"); window.location.href = "/"; throw new Error("Phiên đăng nhập hết hạn"); }
  if (!res.ok) { const e = await res.json().catch(() => ({ message: `Lỗi ${res.status}` })); throw new Error(e.message ?? "Lỗi server"); }
  if (res.status === 204) return undefined as T;
  const b = await res.json();
  if (b && typeof b === "object" && "data" in b) return b.data as T;
  return b as T;
}
const http = {
  get:    <T,>(path: string): Promise<T> =>
    fetch(`${BASE_URL}${path}`, { headers: buildHeaders() }).then(r => handleResp<T>(r)),
  post:   <T,>(path: string, body?: unknown): Promise<T> =>
    fetch(`${BASE_URL}${path}`, { method: "POST", headers: buildHeaders(), body: JSON.stringify(body) }).then(r => handleResp<T>(r)),
  put:    <T,>(path: string, body?: unknown): Promise<T> =>
    fetch(`${BASE_URL}${path}`, { method: "PUT", headers: buildHeaders(), body: JSON.stringify(body) }).then(r => handleResp<T>(r)),
  delete: <T,>(path: string): Promise<T> =>
    fetch(`${BASE_URL}${path}`, { method: "DELETE", headers: buildHeaders() }).then(r => handleResp<T>(r)),
};

// ─── Types ─────────────────────────────────────────────────────────────────────
interface TuitionDTO {
  id?: number;
  maSV?: string;
  hoTen?: string;
  maHK?: string;
  tenHK?: string;
  soTC?: number;
  hocPhi?: number;
  giamTru?: number;
  soTienPhaiDong?: number;
  soTienDaDong?: number;
  hanDong?: string;
  trangThai?: string; // "paid" | "partial" | "unpaid"
}

function fmtMoney(n: number | undefined | null) {
  if (n == null) return "0 đ";
  return n.toLocaleString("vi-VN") + " đ";
}

function statusBadge(s: string | undefined) {
  if (s === "paid")    return <span className="px-3 py-1 rounded-full text-sm font-semibold bg-emerald-100 text-emerald-700">Đã đóng đủ</span>;
  if (s === "partial") return <span className="px-3 py-1 rounded-full text-sm font-semibold bg-amber-100 text-amber-700">Đã đóng một phần</span>;
  return <span className="px-3 py-1 rounded-full text-sm font-semibold bg-red-100 text-red-700">Chưa đóng</span>;
}

function Spinner() {
  return (
    <div className="flex items-center justify-center py-20">
      <div className="animate-spin w-8 h-8 border-2 border-violet-500 border-t-transparent rounded-full" />
    </div>
  );
}

// ─── Student Tuition ───────────────────────────────────────────────────────────
export function StudentTuition({ user }: { user: AppUser }) {
  const [tuitions, setTuitions] = useState<TuitionDTO[]>([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [selected, setSelected] = useState<TuitionDTO | null>(null);
  const [payAmount, setPayAmount] = useState<number>(0);
  const [payMethod, setPayMethod] = useState<"vnpay" | "momo" | "bank">("vnpay");
  const [paying, setPaying] = useState(false);

  const load = () => {
    setLoading(true);
    http.get<TuitionDTO[]>("/tuition/my")
      .then(setTuitions)
      .catch(() => toast.error("Không thể tải dữ liệu học phí"))
      .finally(() => setLoading(false));
  };

  useEffect(() => { load(); }, []);

  const latest = tuitions[0];
  const totalFee   = tuitions.reduce((s, t) => s + (t.soTienPhaiDong ?? 0), 0);
  const totalPaid  = tuitions.reduce((s, t) => s + (t.soTienDaDong ?? 0), 0);
  const totalOwed  = totalFee - totalPaid;
  const hasDebt    = totalOwed > 0;

  const openPayModal = (t: TuitionDTO) => {
    setSelected(t);
    setPayAmount((t.soTienPhaiDong ?? 0) - (t.soTienDaDong ?? 0));
    setPayMethod("vnpay");
    setShowModal(true);
  };

  const handlePay = async () => {
    if (!selected) return;
    if (payAmount <= 0) { toast.error("Số tiền thanh toán phải lớn hơn 0"); return; }
    const max = (selected.soTienPhaiDong ?? 0) - (selected.soTienDaDong ?? 0);
    if (payAmount > max) { toast.error("Số tiền vượt quá số tiền còn lại"); return; }
    setPaying(true);
    try {
      await http.post("/tuition/pay", { maHK: selected.maHK, soTien: payAmount, phuongThuc: payMethod });
      toast.success("Thanh toán thành công!");
      setShowModal(false);
      load();
    } catch (e: any) {
      toast.error(e.message ?? "Thanh toán thất bại");
    } finally {
      setPaying(false);
    }
  };

  if (loading) return <Spinner />;

  return (
    <div className="p-6 space-y-6 max-w-6xl mx-auto">
      {/* Header */}
      <div>
        <h1 className="text-2xl font-bold text-gray-900">Học phí</h1>
        <p className="text-gray-500 mt-1">{latest?.tenHK ?? "Học kỳ hiện tại"}</p>
      </div>

      {/* Debt warning */}
      {hasDebt && (
        <div className="flex items-center gap-3 bg-red-50 border border-red-200 rounded-xl p-4">
          <AlertTriangle className="w-5 h-5 text-red-500 flex-shrink-0" />
          <p className="text-red-700 font-medium">Bạn đang nợ học phí. Không thể đăng ký học phần mới đến khi hoàn thành thanh toán.</p>
        </div>
      )}

      {/* Summary cards */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <div className="bg-white rounded-xl border p-4">
          <p className="text-xs text-gray-500 mb-1">Tổng học phí</p>
          <p className="text-lg font-bold text-gray-900">{fmtMoney(totalFee)}</p>
        </div>
        <div className="bg-white rounded-xl border p-4">
          <p className="text-xs text-gray-500 mb-1">Đã đóng</p>
          <p className="text-lg font-bold text-emerald-600">{fmtMoney(totalPaid)}</p>
        </div>
        <div className="bg-white rounded-xl border p-4">
          <p className="text-xs text-gray-500 mb-1">Còn lại</p>
          <p className="text-lg font-bold text-red-600">{fmtMoney(totalOwed)}</p>
        </div>
        <div className="bg-white rounded-xl border p-4">
          <p className="text-xs text-gray-500 mb-1">Hạn đóng</p>
          <p className="text-lg font-bold text-gray-900">{latest?.hanDong ? new Date(latest.hanDong).toLocaleDateString("vi-VN") : "—"}</p>
        </div>
      </div>

      {/* Status badge */}
      <div className="flex items-center gap-3">
        <span className="text-sm text-gray-600">Trạng thái:</span>
        <div className="text-base">{statusBadge(latest?.trangThai)}</div>
        {latest?.trangThai !== "paid" && (
          <button onClick={() => latest && openPayModal(latest)} className="ml-auto flex items-center gap-2 bg-violet-600 hover:bg-violet-700 text-white px-4 py-2 rounded-lg text-sm font-medium transition-colors">
            <CreditCard className="w-4 h-4" /> Thanh toán ngay
          </button>
        )}
      </div>

      {/* Table */}
      <div className="bg-white rounded-xl border overflow-hidden">
        <div className="p-4 border-b"><h2 className="font-semibold text-gray-800">Lịch sử học phí</h2></div>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-gray-50">
              <tr>
                {["Học kỳ","Số TC","Học phí","Giảm trừ","Phải đóng","Đã đóng","Hạn đóng","Trạng thái",""].map(h => (
                  <th key={h} className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">{h}</th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {tuitions.length === 0 && (
                <tr><td colSpan={9} className="px-4 py-8 text-center text-gray-400">Chưa có dữ liệu học phí</td></tr>
              )}
              {tuitions.map((t, i) => (
                <tr key={i} className={t.trangThai === "unpaid" ? "bg-red-50" : t.trangThai === "partial" ? "bg-amber-50" : ""}>
                  <td className="px-4 py-3 font-medium">{t.tenHK ?? t.maHK}</td>
                  <td className="px-4 py-3">{t.soTC}</td>
                  <td className="px-4 py-3">{fmtMoney(t.hocPhi)}</td>
                  <td className="px-4 py-3 text-emerald-600">-{fmtMoney(t.giamTru)}</td>
                  <td className="px-4 py-3 font-medium">{fmtMoney(t.soTienPhaiDong)}</td>
                  <td className="px-4 py-3 text-emerald-600">{fmtMoney(t.soTienDaDong)}</td>
                  <td className="px-4 py-3">{t.hanDong ? new Date(t.hanDong).toLocaleDateString("vi-VN") : "—"}</td>
                  <td className="px-4 py-3">{statusBadge(t.trangThai)}</td>
                  <td className="px-4 py-3">
                    {t.trangThai !== "paid" && (
                      <button onClick={() => openPayModal(t)} className="text-violet-600 hover:text-violet-800 text-xs font-medium">Thanh toán</button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Payment Modal */}
      {showModal && selected && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-2xl shadow-xl w-full max-w-md">
            <div className="flex items-center justify-between p-5 border-b">
              <h3 className="font-semibold text-gray-900">Thanh toán học phí</h3>
              <button onClick={() => setShowModal(false)}><X className="w-5 h-5 text-gray-400 hover:text-gray-600" /></button>
            </div>
            <div className="p-5 space-y-4">
              <div>
                <label className="text-xs text-gray-500">Số tiền cần đóng</label>
                <p className="text-xl font-bold text-red-600">{fmtMoney((selected.soTienPhaiDong ?? 0) - (selected.soTienDaDong ?? 0))}</p>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Số tiền thanh toán (đ)</label>
                <input
                  type="number"
                  value={payAmount}
                  onChange={e => setPayAmount(Number(e.target.value))}
                  max={(selected.soTienPhaiDong ?? 0) - (selected.soTienDaDong ?? 0)}
                  min={0}
                  className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-violet-500"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Phương thức thanh toán</label>
                <div className="space-y-2">
                  {([
                    { val: "vnpay", label: "VNPay", color: "text-blue-600" },
                    { val: "momo",  label: "MoMo",  color: "text-pink-600" },
                    { val: "bank",  label: "Chuyển khoản ngân hàng", color: "text-green-600" },
                  ] as const).map(m => (
                    <label key={m.val} className={`flex items-center gap-3 p-3 rounded-lg border cursor-pointer transition-colors ${payMethod === m.val ? "border-violet-500 bg-violet-50" : "border-gray-200 hover:border-gray-300"}`}>
                      <input type="radio" name="method" value={m.val} checked={payMethod === m.val} onChange={() => setPayMethod(m.val)} className="accent-violet-600" />
                      <CreditCard className={`w-5 h-5 ${m.color}`} />
                      <span className="text-sm font-medium">{m.label}</span>
                    </label>
                  ))}
                </div>
              </div>
              {payMethod === "bank" && (
                <div className="bg-gray-50 rounded-lg p-4 text-sm space-y-1">
                  <p><span className="font-medium">Ngân hàng:</span> Vietcombank</p>
                  <p><span className="font-medium">STK:</span> 0123456789012</p>
                  <p><span className="font-medium">Chủ TK:</span> Trường Đại học ABC</p>
                  <p><span className="font-medium">Nội dung:</span> {user.refId} {selected.maHK}</p>
                </div>
              )}
            </div>
            <div className="flex gap-3 p-5 border-t">
              <button onClick={() => setShowModal(false)} className="flex-1 border border-gray-300 text-gray-700 py-2 rounded-lg text-sm hover:bg-gray-50">Hủy</button>
              <button onClick={handlePay} disabled={paying} className="flex-1 bg-violet-600 hover:bg-violet-700 disabled:opacity-50 text-white py-2 rounded-lg text-sm font-medium transition-colors">
                {paying ? "Đang xử lý..." : "Xác nhận thanh toán"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

// ─── Training Tuition Management ───────────────────────────────────────────────
export function TrainingTuitionManagement() {
  const [semesters, setSemesters] = useState<SemesterDTO[]>([]);
  const [selectedHK, setSelectedHK] = useState<string>("");
  const [tuitions, setTuitions] = useState<TuitionDTO[]>([]);
  const [loading, setLoading] = useState(false);
  const [search, setSearch] = useState("");
  const [showCreate, setShowCreate] = useState(false);
  const [editItem, setEditItem] = useState<TuitionDTO | null>(null);
  const [createForm, setCreateForm] = useState({ maHK: "", giamTru: 0, hanDong: "" });
  const [page, setPage] = useState(0);
  const PAGE_SIZE = 15;

  useEffect(() => {
    semesterAPI.getAll().then(list => {
      setSemesters(list);
      const cur = list.find(s => s.current) ?? list[0];
      if (cur) { setSelectedHK(cur.code); setCreateForm(f => ({ ...f, maHK: cur.code })); }
    }).catch(console.error);
  }, []);

  useEffect(() => {
    if (!selectedHK) return;
    setLoading(true);
    http.get<TuitionDTO[]>(`/tuition/semester/${selectedHK}`)
      .then(setTuitions)
      .catch(() => toast.error("Không thể tải dữ liệu học phí"))
      .finally(() => setLoading(false));
  }, [selectedHK]);

  const filtered = tuitions.filter(t =>
    !search || (t.maSV?.toLowerCase().includes(search.toLowerCase()) || t.hoTen?.toLowerCase().includes(search.toLowerCase()))
  );
  const paged = filtered.slice(page * PAGE_SIZE, (page + 1) * PAGE_SIZE);
  const totalPages = Math.ceil(filtered.length / PAGE_SIZE);

  const stats = {
    total:   tuitions.length,
    paid:    tuitions.filter(t => t.trangThai === "paid").length,
    partial: tuitions.filter(t => t.trangThai === "partial").length,
    unpaid:  tuitions.filter(t => t.trangThai === "unpaid").length,
  };
  const paidPct = stats.total ? Math.round((stats.paid / stats.total) * 100) : 0;

  const handleCreate = async () => {
    try {
      await http.post("/tuition/bulk-create", createForm);
      toast.success("Tạo học phí thành công!");
      setShowCreate(false);
      setSelectedHK(s => s); // trigger reload
    } catch (e: any) { toast.error(e.message); }
  };

  const handleEdit = async () => {
    if (!editItem?.id) return;
    try {
      await http.put(`/tuition/${editItem.id}`, { giamTru: editItem.giamTru, hanDong: editItem.hanDong });
      toast.success("Cập nhật thành công!");
      setEditItem(null);
      setTuitions(prev => prev.map(t => t.id === editItem.id ? { ...t, ...editItem } : t));
    } catch (e: any) { toast.error(e.message); }
  };

  return (
    <div className="p-6 space-y-6 max-w-7xl mx-auto">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Quản lý Học phí</h1>
          <p className="text-gray-500 mt-1">Theo dõi và quản lý học phí sinh viên</p>
        </div>
        <div className="flex gap-2">
          <button onClick={() => toast.info("Tính năng xuất Excel đang phát triển")} className="flex items-center gap-2 border border-gray-300 text-gray-700 px-4 py-2 rounded-lg text-sm hover:bg-gray-50">
            <Download className="w-4 h-4" /> Xuất Excel
          </button>
          <button onClick={() => setShowCreate(true)} className="flex items-center gap-2 bg-violet-600 hover:bg-violet-700 text-white px-4 py-2 rounded-lg text-sm font-medium">
            <Plus className="w-4 h-4" /> Tạo học phí
          </button>
        </div>
      </div>

      {/* Semester selector */}
      <div className="flex items-center gap-3">
        <label className="text-sm font-medium text-gray-700">Học kỳ:</label>
        <select value={selectedHK} onChange={e => { setSelectedHK(e.target.value); setPage(0); }} className="border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-violet-500">
          {semesters.map(s => <option key={s.code} value={s.code}>{s.name}</option>)}
        </select>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        {[
          { label: "Tổng SV", val: stats.total, color: "text-gray-900" },
          { label: "Đã đóng đủ", val: stats.paid, color: "text-emerald-600" },
          { label: "Đã đóng một phần", val: stats.partial, color: "text-amber-600" },
          { label: "Chưa đóng", val: stats.unpaid, color: "text-red-600" },
        ].map(c => (
          <div key={c.label} className="bg-white rounded-xl border p-4">
            <p className="text-xs text-gray-500 mb-1">{c.label}</p>
            <p className={`text-2xl font-bold ${c.color}`}>{c.val}</p>
          </div>
        ))}
      </div>

      {/* Progress */}
      <div className="bg-white rounded-xl border p-4">
        <div className="flex justify-between text-sm mb-2">
          <span className="font-medium">Tỷ lệ đóng học phí</span>
          <span className="text-gray-500">{paidPct}%</span>
        </div>
        <div className="w-full bg-gray-200 rounded-full h-3">
          <div className="bg-emerald-500 h-3 rounded-full transition-all" style={{ width: `${paidPct}%` }} />
        </div>
      </div>

      {/* Search */}
      <div className="relative">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
        <input value={search} onChange={e => { setSearch(e.target.value); setPage(0); }} placeholder="Tìm kiếm theo mã SV, họ tên..." className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-violet-500" />
      </div>

      {/* Table */}
      <div className="bg-white rounded-xl border overflow-hidden">
        {loading ? <Spinner /> : (
          <>
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead className="bg-gray-50">
                  <tr>
                    {["Mã SV","Họ tên","TC","Học phí","Giảm trừ","Phải đóng","Đã đóng","Hạn","Trạng thái","Thao tác"].map(h => (
                      <th key={h} className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase whitespace-nowrap">{h}</th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100">
                  {paged.length === 0 && <tr><td colSpan={10} className="px-4 py-8 text-center text-gray-400">Không có dữ liệu</td></tr>}
                  {paged.map((t, i) => (
                    <tr key={i} className={t.trangThai === "unpaid" ? "bg-red-50" : t.trangThai === "partial" ? "bg-amber-50" : ""}>
                      <td className="px-4 py-3 font-mono text-xs">{t.maSV}</td>
                      <td className="px-4 py-3 font-medium">{t.hoTen}</td>
                      <td className="px-4 py-3">{t.soTC}</td>
                      <td className="px-4 py-3">{fmtMoney(t.hocPhi)}</td>
                      <td className="px-4 py-3 text-emerald-600">-{fmtMoney(t.giamTru)}</td>
                      <td className="px-4 py-3 font-medium">{fmtMoney(t.soTienPhaiDong)}</td>
                      <td className="px-4 py-3">{fmtMoney(t.soTienDaDong)}</td>
                      <td className="px-4 py-3 whitespace-nowrap">{t.hanDong ? new Date(t.hanDong).toLocaleDateString("vi-VN") : "—"}</td>
                      <td className="px-4 py-3">{statusBadge(t.trangThai)}</td>
                      <td className="px-4 py-3">
                        <button onClick={() => setEditItem({ ...t })} className="text-violet-600 hover:text-violet-800">
                          <Edit2 className="w-4 h-4" />
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            {/* Pagination */}
            {totalPages > 1 && (
              <div className="flex items-center justify-between px-4 py-3 border-t">
                <span className="text-sm text-gray-500">Hiển thị {page * PAGE_SIZE + 1}–{Math.min((page + 1) * PAGE_SIZE, filtered.length)} / {filtered.length}</span>
                <div className="flex gap-1">
                  <button disabled={page === 0} onClick={() => setPage(p => p - 1)} className="p-2 rounded hover:bg-gray-100 disabled:opacity-40"><ChevronLeft className="w-4 h-4" /></button>
                  {Array.from({ length: Math.min(totalPages, 5) }, (_, i) => (
                    <button key={i} onClick={() => setPage(i)} className={`px-3 py-1 rounded text-sm ${page === i ? "bg-violet-600 text-white" : "hover:bg-gray-100"}`}>{i + 1}</button>
                  ))}
                  <button disabled={page >= totalPages - 1} onClick={() => setPage(p => p + 1)} className="p-2 rounded hover:bg-gray-100 disabled:opacity-40"><ChevronRight className="w-4 h-4" /></button>
                </div>
              </div>
            )}
          </>
        )}
      </div>

      {/* Create modal */}
      {showCreate && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-2xl shadow-xl w-full max-w-md">
            <div className="flex items-center justify-between p-5 border-b">
              <h3 className="font-semibold">Tạo học phí cho học kỳ</h3>
              <button onClick={() => setShowCreate(false)}><X className="w-5 h-5 text-gray-400" /></button>
            </div>
            <div className="p-5 space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Học kỳ</label>
                <select value={createForm.maHK} onChange={e => setCreateForm(f => ({ ...f, maHK: e.target.value }))} className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-violet-500">
                  {semesters.map(s => <option key={s.code} value={s.code}>{s.name}</option>)}
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Giảm trừ mặc định (đ)</label>
                <input type="number" value={createForm.giamTru} onChange={e => setCreateForm(f => ({ ...f, giamTru: Number(e.target.value) }))} className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-violet-500" />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Hạn đóng</label>
                <input type="date" value={createForm.hanDong} onChange={e => setCreateForm(f => ({ ...f, hanDong: e.target.value }))} className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-violet-500" />
              </div>
            </div>
            <div className="flex gap-3 p-5 border-t">
              <button onClick={() => setShowCreate(false)} className="flex-1 border border-gray-300 text-gray-700 py-2 rounded-lg text-sm hover:bg-gray-50">Hủy</button>
              <button onClick={handleCreate} className="flex-1 bg-violet-600 hover:bg-violet-700 text-white py-2 rounded-lg text-sm font-medium">Tạo học phí</button>
            </div>
          </div>
        </div>
      )}

      {/* Edit modal */}
      {editItem && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-2xl shadow-xl w-full max-w-md">
            <div className="flex items-center justify-between p-5 border-b">
              <h3 className="font-semibold">Chỉnh sửa học phí - {editItem.maSV}</h3>
              <button onClick={() => setEditItem(null)}><X className="w-5 h-5 text-gray-400" /></button>
            </div>
            <div className="p-5 space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Giảm trừ (đ)</label>
                <input type="number" value={editItem.giamTru ?? 0} onChange={e => setEditItem(it => it ? { ...it, giamTru: Number(e.target.value) } : it)} className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-violet-500" />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Hạn đóng</label>
                <input type="date" value={editItem.hanDong?.slice(0, 10) ?? ""} onChange={e => setEditItem(it => it ? { ...it, hanDong: e.target.value } : it)} className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-violet-500" />
              </div>
            </div>
            <div className="flex gap-3 p-5 border-t">
              <button onClick={() => setEditItem(null)} className="flex-1 border border-gray-300 text-gray-700 py-2 rounded-lg text-sm hover:bg-gray-50">Hủy</button>
              <button onClick={handleEdit} className="flex-1 bg-violet-600 hover:bg-violet-700 text-white py-2 rounded-lg text-sm font-medium">Lưu thay đổi</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
