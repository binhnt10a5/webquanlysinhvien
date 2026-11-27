import { useState, useEffect, useMemo } from "react";
import { AppUser, classSectionAPI, ClassSectionDTO, registrationAPI, RegistrationDTO, semesterAPI, BASE_URL, getToken, expireSession } from "./services/api";
import {
  BookOpen, Plus, Edit2, Trash2, X, ChevronLeft, ChevronRight,
  Clock, CheckCircle2, AlertCircle, Award, Send, Eye, Star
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
  if (res.status === 401) { expireSession(); throw new Error("Phiên đăng nhập hết hạn"); }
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
interface AssignmentDTO {
  id?: number;
  maLHP?: string;
  tieuDe?: string;
  moTa?: string;
  deadline?: string;
  diemToiDa?: number;
  fileUrl?: string;
  maGV?: string;
  trangThai?: string; // "open" | "closed"
  soLuongNop?: number;
  tongSV?: number;
}

interface SubmissionDTO {
  id?: number;
  maSV?: string;
  hoTen?: string;
  maLHP?: string;
  tieuDeBaiTap?: string;
  assignmentId?: number;
  fileUrl?: string;
  nhanXetCuaSV?: string;
  nopLuc?: string;
  trangThai?: string; // "submitted" | "late" | "graded"
  diem?: number;
  nhanXetCuaGV?: string;
}

function Spinner() {
  return (
    <div className="flex items-center justify-center py-14">
      <div className="animate-spin w-7 h-7 border-2 border-violet-500 border-t-transparent rounded-full" />
    </div>
  );
}

function isLate(deadline: string | undefined, nopLuc: string | undefined): boolean {
  if (!deadline || !nopLuc) return false;
  return new Date(nopLuc) > new Date(deadline);
}

function countdown(deadline: string): string {
  const diff = new Date(deadline).getTime() - Date.now();
  if (diff <= 0) return "Đã hết hạn";
  const hours = Math.floor(diff / 3600000);
  if (hours < 72) return `Còn ${hours} giờ`;
  const days = Math.floor(diff / 86400000);
  return `Còn ${days} ngày`;
}

// ─── Teacher Assignments ────────────────────────────────────────────────────────
export function TeacherAssignments({ user }: { user: AppUser }) {
  const [activeTab, setActiveTab] = useState<"manage" | "grade">("manage");
  const [classes, setClasses] = useState<ClassSectionDTO[]>([]);
  const [selectedClass, setSelectedClass] = useState<string>("");
  const [assignments, setAssignments] = useState<AssignmentDTO[]>([]);
  const [loadingClasses, setLoadingClasses] = useState(true);
  const [loadingAssignments, setLoadingAssignments] = useState(false);

  // Grade tab
  const [gradeClass, setGradeClass] = useState<string>("");
  const [gradeAssignments, setGradeAssignments] = useState<AssignmentDTO[]>([]);
  const [selectedAssignment, setSelectedAssignment] = useState<AssignmentDTO | null>(null);
  const [submissions, setSubmissions] = useState<SubmissionDTO[]>([]);
  const [loadingSubs, setLoadingSubs] = useState(false);

  // Modals
  const [showCreate, setShowCreate] = useState(false);
  const [editItem, setEditItem] = useState<AssignmentDTO | null>(null);
  const [gradeModal, setGradeModal] = useState<SubmissionDTO | null>(null);
  const [gradeForm, setGradeForm] = useState({ diem: 0, nhanXetCuaGV: "" });
  const [createForm, setCreateForm] = useState({ tieuDe: "", moTa: "", deadline: "", diemToiDa: 10, fileUrl: "" });
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    classSectionAPI.getAll({ maGV: user.refId })
      .then(setClasses)
      .catch(() => toast.error("Không thể tải danh sách lớp"))
      .finally(() => setLoadingClasses(false));
  }, [user.refId]);

  const loadAssignments = (maLHP: string) => {
    setLoadingAssignments(true);
    http.get<AssignmentDTO[]>(`/assignments/section/${maLHP}`)
      .then(setAssignments)
      .catch(() => toast.error("Không thể tải bài tập"))
      .finally(() => setLoadingAssignments(false));
  };

  const loadGradeAssignments = (maLHP: string) => {
    http.get<AssignmentDTO[]>(`/assignments/section/${maLHP}`)
      .then(setGradeAssignments)
      .catch(() => toast.error("Không thể tải bài tập"));
  };

  const loadSubmissions = (aid: number) => {
    setLoadingSubs(true);
    http.get<SubmissionDTO[]>(`/assignments/${aid}/submissions`)
      .then(setSubmissions)
      .catch(() => toast.error("Không thể tải bài nộp"))
      .finally(() => setLoadingSubs(false));
  };

  const handleCreate = async () => {
    if (!createForm.tieuDe.trim()) { toast.error("Vui lòng nhập tiêu đề"); return; }
    setSaving(true);
    try {
      await http.post("/assignments", { maLHP: selectedClass, ...createForm, maGV: user.refId });
      toast.success("Tạo bài tập thành công!");
      setShowCreate(false);
      setCreateForm({ tieuDe: "", moTa: "", deadline: "", diemToiDa: 10, fileUrl: "" });
      loadAssignments(selectedClass);
    } catch (e: any) { toast.error(e.message); }
    finally { setSaving(false); }
  };

  const handleEdit = async () => {
    if (!editItem?.id) return;
    setSaving(true);
    try {
      await http.put(`/assignments/${editItem.id}`, editItem);
      toast.success("Cập nhật thành công!");
      setEditItem(null);
      loadAssignments(selectedClass);
    } catch (e: any) { toast.error(e.message); }
    finally { setSaving(false); }
  };

  const handleDelete = async (a: AssignmentDTO) => {
    if (!confirm(`Xóa bài tập "${a.tieuDe}"?`)) return;
    try {
      await http.delete(`/assignments/${a.id}`);
      toast.success("Đã xóa bài tập");
      setAssignments(prev => prev.filter(x => x.id !== a.id));
    } catch (e: any) { toast.error(e.message); }
  };

  const handleClose = async (a: AssignmentDTO) => {
    try {
      await http.put(`/assignments/${a.id}`, { ...a, trangThai: "closed" });
      toast.success("Đã đóng bài tập");
      setAssignments(prev => prev.map(x => x.id === a.id ? { ...x, trangThai: "closed" } : x));
    } catch (e: any) { toast.error(e.message); }
  };

  const handleGrade = async () => {
    if (!gradeModal?.id) return;
    setSaving(true);
    try {
      await http.put(`/assignments/submissions/${gradeModal.id}/grade`, gradeForm);
      toast.success("Chấm bài thành công!");
      setGradeModal(null);
      if (selectedAssignment?.id) loadSubmissions(selectedAssignment.id);
    } catch (e: any) { toast.error(e.message); }
    finally { setSaving(false); }
  };

  const subStats = useMemo(() => {
    const graded = submissions.filter(s => s.trangThai === "graded");
    const scores = graded.map(s => s.diem ?? 0);
    return {
      total: submissions.length,
      graded: graded.length,
      avg: scores.length ? (scores.reduce((a, b) => a + b, 0) / scores.length).toFixed(1) : "—",
      max: scores.length ? Math.max(...scores) : "—",
      min: scores.length ? Math.min(...scores) : "—",
    };
  }, [submissions]);

  return (
    <div className="p-6 space-y-6 max-w-7xl mx-auto">
      <div>
        <h1 className="text-2xl font-bold text-gray-900">Quản lý Bài tập</h1>
        <p className="text-gray-500 mt-1">Tạo và chấm điểm bài tập sinh viên</p>
      </div>

      {/* Tabs */}
      <div className="flex gap-1 bg-gray-100 p-1 rounded-xl w-fit">
        {[{ key: "manage", label: "Quản lý bài tập" }, { key: "grade", label: "Chấm bài" }].map(t => (
          <button key={t.key} onClick={() => setActiveTab(t.key as any)} className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors ${activeTab === t.key ? "bg-white shadow text-violet-700" : "text-gray-600 hover:text-gray-900"}`}>{t.label}</button>
        ))}
      </div>

      {/* Tab 1: Manage */}
      {activeTab === "manage" && (
        <div className="flex gap-6">
          {/* Left: class list */}
          <div className="w-64 flex-shrink-0">
            <div className="bg-white rounded-xl border overflow-hidden">
              <div className="p-3 border-b bg-gray-50 text-sm font-medium text-gray-700">Lớp học phần</div>
              {loadingClasses ? <Spinner /> : (
                <div className="p-2">
                  {classes.map(c => (
                    <button key={c.maLHP} onClick={() => { setSelectedClass(c.maLHP); loadAssignments(c.maLHP); }} className={`w-full text-left px-3 py-2 rounded-lg mb-1 text-sm transition-colors ${selectedClass === c.maLHP ? "bg-violet-50 text-violet-700 border border-violet-200" : "hover:bg-gray-50"}`}>
                      <p className="font-medium">{c.maLHP}</p>
                      <p className="text-xs text-gray-400">{c.maMH}</p>
                    </button>
                  ))}
                </div>
              )}
            </div>
          </div>

          {/* Right: assignments */}
          <div className="flex-1">
            {!selectedClass ? (
              <div className="flex flex-col items-center justify-center h-48 bg-white rounded-xl border text-gray-400">
                <BookOpen className="w-12 h-12 mb-3" />
                <p>Chọn lớp học phần</p>
              </div>
            ) : (
              <>
                <div className="flex items-center justify-between mb-4">
                  <h2 className="font-semibold text-gray-800">Bài tập lớp {selectedClass}</h2>
                  <button onClick={() => setShowCreate(true)} className="flex items-center gap-2 bg-violet-600 hover:bg-violet-700 text-white px-4 py-2 rounded-lg text-sm font-medium">
                    <Plus className="w-4 h-4" /> Tạo bài tập mới
                  </button>
                </div>
                {loadingAssignments ? <Spinner /> : (
                  <div className="bg-white rounded-xl border overflow-hidden">
                    <table className="w-full text-sm">
                      <thead className="bg-gray-50">
                        <tr>
                          {["Tiêu đề","Hạn nộp","Điểm tối đa","Đã nộp","Trạng thái","Thao tác"].map(h => (
                            <th key={h} className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">{h}</th>
                          ))}
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-gray-100">
                        {assignments.length === 0 && <tr><td colSpan={6} className="px-4 py-8 text-center text-gray-400">Chưa có bài tập nào</td></tr>}
                        {assignments.map(a => (
                          <tr key={a.id} className="hover:bg-gray-50">
                            <td className="px-4 py-3 font-medium">{a.tieuDe}</td>
                            <td className="px-4 py-3 text-gray-500">{a.deadline ? new Date(a.deadline).toLocaleDateString("vi-VN") : "—"}</td>
                            <td className="px-4 py-3">{a.diemToiDa}</td>
                            <td className="px-4 py-3">{a.soLuongNop ?? 0} / {a.tongSV ?? "?"}</td>
                            <td className="px-4 py-3">
                              <span className={`px-2 py-1 rounded-full text-xs font-medium ${a.trangThai === "closed" ? "bg-gray-100 text-gray-600" : "bg-emerald-100 text-emerald-700"}`}>
                                {a.trangThai === "closed" ? "Đã đóng" : "Đang mở"}
                              </span>
                            </td>
                            <td className="px-4 py-3">
                              <div className="flex items-center gap-2">
                                <button onClick={() => setEditItem({ ...a })} className="text-violet-600 hover:text-violet-800"><Edit2 className="w-4 h-4" /></button>
                                {a.trangThai !== "closed" && (
                                  <button onClick={() => handleClose(a)} className="text-amber-600 hover:text-amber-800 text-xs">Đóng</button>
                                )}
                                <button onClick={() => handleDelete(a)} className="text-red-500 hover:text-red-700"><Trash2 className="w-4 h-4" /></button>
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
        </div>
      )}

      {/* Tab 2: Grade */}
      {activeTab === "grade" && (
        <div className="space-y-4">
          <div className="flex gap-4 flex-wrap">
            <div>
              <label className="text-sm font-medium text-gray-700 block mb-1">Chọn lớp</label>
              <select value={gradeClass} onChange={e => { setGradeClass(e.target.value); setSelectedAssignment(null); setSubmissions([]); if (e.target.value) loadGradeAssignments(e.target.value); }} className="border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-violet-500">
                <option value="">-- Chọn lớp --</option>
                {classes.map(c => <option key={c.maLHP} value={c.maLHP}>{c.maLHP} - {c.maMH}</option>)}
              </select>
            </div>
            {gradeClass && (
              <div>
                <label className="text-sm font-medium text-gray-700 block mb-1">Chọn bài tập</label>
                <select value={selectedAssignment?.id ?? ""} onChange={e => {
                  const a = gradeAssignments.find(x => x.id === Number(e.target.value));
                  setSelectedAssignment(a ?? null);
                  if (a?.id) loadSubmissions(a.id);
                }} className="border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-violet-500">
                  <option value="">-- Chọn bài tập --</option>
                  {gradeAssignments.map(a => <option key={a.id} value={a.id}>{a.tieuDe}</option>)}
                </select>
              </div>
            )}
          </div>

          {selectedAssignment && (
            <>
              {/* Stats */}
              <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                {[
                  { label: "Đã chấm / Tổng", val: `${subStats.graded} / ${subStats.total}`, color: "text-violet-600" },
                  { label: "Điểm trung bình", val: subStats.avg, color: "text-blue-600" },
                  { label: "Điểm cao nhất", val: subStats.max, color: "text-emerald-600" },
                  { label: "Điểm thấp nhất", val: subStats.min, color: "text-red-600" },
                ].map(s => (
                  <div key={s.label} className="bg-white rounded-xl border p-4">
                    <p className="text-xs text-gray-500 mb-1">{s.label}</p>
                    <p className={`text-xl font-bold ${s.color}`}>{s.val}</p>
                  </div>
                ))}
              </div>

              {/* Submissions table */}
              {loadingSubs ? <Spinner /> : (
                <div className="bg-white rounded-xl border overflow-hidden">
                  <table className="w-full text-sm">
                    <thead className="bg-gray-50">
                      <tr>
                        {["Mã SV","Họ tên","Thời gian nộp","Trạng thái","Điểm","Nhận xét","Thao tác"].map(h => (
                          <th key={h} className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">{h}</th>
                        ))}
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-100">
                      {submissions.length === 0 && <tr><td colSpan={7} className="px-4 py-8 text-center text-gray-400">Chưa có bài nộp</td></tr>}
                      {submissions.map(s => {
                        const late = isLate(selectedAssignment.deadline, s.nopLuc);
                        return (
                          <tr key={s.id} className="hover:bg-gray-50">
                            <td className="px-4 py-3 font-mono text-xs">{s.maSV}</td>
                            <td className="px-4 py-3 font-medium">{s.hoTen}</td>
                            <td className="px-4 py-3 text-gray-500">
                              {s.nopLuc ? new Date(s.nopLuc).toLocaleString("vi-VN") : "—"}
                              {late && <span className="ml-2 px-1.5 py-0.5 bg-red-100 text-red-600 text-xs rounded">Muộn</span>}
                            </td>
                            <td className="px-4 py-3">
                              <span className={`px-2 py-1 rounded-full text-xs font-medium ${s.trangThai === "graded" ? "bg-purple-100 text-purple-700" : s.trangThai === "late" ? "bg-red-100 text-red-600" : "bg-blue-100 text-blue-700"}`}>
                                {s.trangThai === "graded" ? "Đã chấm" : s.trangThai === "late" ? "Nộp muộn" : "Đã nộp"}
                              </span>
                            </td>
                            <td className="px-4 py-3 font-bold">{s.diem != null ? `${s.diem}/${selectedAssignment.diemToiDa}` : "—"}</td>
                            <td className="px-4 py-3 text-gray-500 max-w-32 truncate">{s.nhanXetCuaGV ?? "—"}</td>
                            <td className="px-4 py-3">
                              <button onClick={() => { setGradeModal(s); setGradeForm({ diem: s.diem ?? 0, nhanXetCuaGV: s.nhanXetCuaGV ?? "" }); }} className="flex items-center gap-1 text-violet-600 hover:text-violet-800 text-xs font-medium">
                                <Award className="w-3.5 h-3.5" /> Chấm điểm
                              </button>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              )}
            </>
          )}
        </div>
      )}

      {/* Create Modal */}
      {showCreate && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-2xl shadow-xl w-full max-w-lg">
            <div className="flex items-center justify-between p-5 border-b">
              <h3 className="font-semibold">Tạo bài tập mới</h3>
              <button onClick={() => setShowCreate(false)}><X className="w-5 h-5 text-gray-400" /></button>
            </div>
            <div className="p-5 space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Tiêu đề <span className="text-red-500">*</span></label>
                <input value={createForm.tieuDe} onChange={e => setCreateForm(f => ({ ...f, tieuDe: e.target.value }))} className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-violet-500" />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Mô tả</label>
                <textarea value={createForm.moTa} onChange={e => setCreateForm(f => ({ ...f, moTa: e.target.value }))} rows={3} className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-violet-500 resize-none" />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Hạn nộp</label>
                  <input type="datetime-local" value={createForm.deadline} onChange={e => setCreateForm(f => ({ ...f, deadline: e.target.value }))} className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-violet-500" />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Điểm tối đa</label>
                  <input type="number" value={createForm.diemToiDa} onChange={e => setCreateForm(f => ({ ...f, diemToiDa: Number(e.target.value) }))} className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-violet-500" />
                </div>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">URL file đính kèm (tùy chọn)</label>
                <input value={createForm.fileUrl} onChange={e => setCreateForm(f => ({ ...f, fileUrl: e.target.value }))} className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-violet-500" placeholder="https://drive.google.com/..." />
              </div>
            </div>
            <div className="flex gap-3 p-5 border-t">
              <button onClick={() => setShowCreate(false)} className="flex-1 border border-gray-300 text-gray-700 py-2 rounded-lg text-sm hover:bg-gray-50">Hủy</button>
              <button onClick={handleCreate} disabled={saving} className="flex-1 bg-violet-600 hover:bg-violet-700 disabled:opacity-50 text-white py-2 rounded-lg text-sm font-medium">
                {saving ? "Đang tạo..." : "Tạo bài tập"}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Edit Modal */}
      {editItem && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-2xl shadow-xl w-full max-w-lg">
            <div className="flex items-center justify-between p-5 border-b">
              <h3 className="font-semibold">Sửa bài tập</h3>
              <button onClick={() => setEditItem(null)}><X className="w-5 h-5 text-gray-400" /></button>
            </div>
            <div className="p-5 space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Tiêu đề</label>
                <input value={editItem.tieuDe ?? ""} onChange={e => setEditItem(it => it ? { ...it, tieuDe: e.target.value } : it)} className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-violet-500" />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Mô tả</label>
                <textarea value={editItem.moTa ?? ""} onChange={e => setEditItem(it => it ? { ...it, moTa: e.target.value } : it)} rows={3} className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-violet-500 resize-none" />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Hạn nộp</label>
                  <input type="datetime-local" value={editItem.deadline?.slice(0, 16) ?? ""} onChange={e => setEditItem(it => it ? { ...it, deadline: e.target.value } : it)} className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-violet-500" />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Điểm tối đa</label>
                  <input type="number" value={editItem.diemToiDa ?? 10} onChange={e => setEditItem(it => it ? { ...it, diemToiDa: Number(e.target.value) } : it)} className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-violet-500" />
                </div>
              </div>
            </div>
            <div className="flex gap-3 p-5 border-t">
              <button onClick={() => setEditItem(null)} className="flex-1 border border-gray-300 text-gray-700 py-2 rounded-lg text-sm hover:bg-gray-50">Hủy</button>
              <button onClick={handleEdit} disabled={saving} className="flex-1 bg-violet-600 hover:bg-violet-700 disabled:opacity-50 text-white py-2 rounded-lg text-sm font-medium">
                {saving ? "Đang lưu..." : "Lưu thay đổi"}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Grade Modal */}
      {gradeModal && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-2xl shadow-xl w-full max-w-md">
            <div className="flex items-center justify-between p-5 border-b">
              <h3 className="font-semibold">Chấm bài - {gradeModal.hoTen}</h3>
              <button onClick={() => setGradeModal(null)}><X className="w-5 h-5 text-gray-400" /></button>
            </div>
            <div className="p-5 space-y-4">
              {gradeModal.fileUrl && (
                <a href={gradeModal.fileUrl} target="_blank" rel="noopener noreferrer" className="flex items-center gap-2 text-violet-600 hover:text-violet-800 text-sm">
                  <Eye className="w-4 h-4" /> Xem file bài nộp
                </a>
              )}
              {gradeModal.nhanXetCuaSV && (
                <div className="bg-gray-50 rounded-lg p-3 text-sm text-gray-700">
                  <p className="text-xs text-gray-400 mb-1">Nhận xét của sinh viên:</p>
                  <p>{gradeModal.nhanXetCuaSV}</p>
                </div>
              )}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Điểm (0 – {selectedAssignment?.diemToiDa ?? 10})</label>
                <input type="number" min={0} max={selectedAssignment?.diemToiDa ?? 10} value={gradeForm.diem} onChange={e => setGradeForm(f => ({ ...f, diem: Number(e.target.value) }))} className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-violet-500" />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Nhận xét</label>
                <textarea value={gradeForm.nhanXetCuaGV} onChange={e => setGradeForm(f => ({ ...f, nhanXetCuaGV: e.target.value }))} rows={3} className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-violet-500 resize-none" placeholder="Nhập nhận xét cho sinh viên..." />
              </div>
            </div>
            <div className="flex gap-3 p-5 border-t">
              <button onClick={() => setGradeModal(null)} className="flex-1 border border-gray-300 text-gray-700 py-2 rounded-lg text-sm hover:bg-gray-50">Hủy</button>
              <button onClick={handleGrade} disabled={saving} className="flex-1 bg-violet-600 hover:bg-violet-700 disabled:opacity-50 text-white py-2 rounded-lg text-sm font-medium">
                {saving ? "Đang lưu..." : "Xác nhận chấm điểm"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

// ─── Student Assignments ────────────────────────────────────────────────────────
type AssignFilter = "all" | "pending" | "submitted" | "overdue";

interface EnrichedAssignment extends AssignmentDTO {
  maLHP: string;
  maHK: string;
  isArchived: boolean;
  submission?: SubmissionDTO;
}

export function StudentAssignments({ user: _ }: { user: AppUser }) {
  const [assignments, setAssignments] = useState<EnrichedAssignment[]>([]);
  const [mySubmissions, setMySubmissions] = useState<SubmissionDTO[]>([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState<AssignFilter>("all");
  const [showHistory, setShowHistory] = useState(false);
  const [submitModal, setSubmitModal] = useState<EnrichedAssignment | null>(null);
  const [viewModal, setViewModal] = useState<EnrichedAssignment | null>(null);
  const [submitForm, setSubmitForm] = useState({ fileUrl: "", nhanXetCuaSV: "" });
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    const fetchAll = async () => {
      try {
        const [regs, subs, semesters] = await Promise.all([
          registrationAPI.getMy(),
          http.get<SubmissionDTO[]>("/assignments/my-submissions").catch(() => [] as SubmissionDTO[]),
          semesterAPI.getAll(),
        ]);
        setMySubmissions(subs);
        const currentSemesterCode = semesters.find(semester => semester.current)?.code;

        const results = await Promise.allSettled(
          regs.filter(r => r.maLHP && r.maHK).map(r => http.get<AssignmentDTO[]>(`/assignments/section/${r.maLHP}`).then(list => ({ list, maLHP: r.maLHP!, maHK: r.maHK! })))
        );

        const all: EnrichedAssignment[] = [];
        for (const res of results) {
          if (res.status === "fulfilled") {
            for (const a of res.value.list) {
              all.push({
                ...a,
                maLHP: res.value.maLHP,
                maHK: res.value.maHK,
                isArchived: res.value.maHK !== currentSemesterCode,
                submission: subs.find(s => s.assignmentId === a.id),
              });
            }
          }
        }
        all.sort((a, b) => {
          if (!a.deadline) return 1;
          if (!b.deadline) return -1;
          return new Date(a.deadline).getTime() - new Date(b.deadline).getTime();
        });
        setAssignments(all);
      } catch (e) {
        toast.error("Không thể tải danh sách bài tập");
      } finally {
        setLoading(false);
      }
    };
    fetchAll();
  }, []);

  const now = new Date();
  const visibleAssignments = assignments.filter(a => a.isArchived === showHistory);

  const filtered = visibleAssignments.filter(a => {
    const sub = a.submission;
    const overdue = a.deadline && new Date(a.deadline) < now && !sub;
    if (filter === "pending") return !sub && !overdue;
    if (filter === "submitted") return !!sub;
    if (filter === "overdue") return !!overdue;
    return true;
  });

  const handleSubmit = async () => {
    if (!submitModal?.id) return;
    setSubmitting(true);
    try {
      await http.post(`/assignments/${submitModal.id}/submit`, submitForm);
      toast.success("Nộp bài thành công!");
      setSubmitModal(null);
      setSubmitForm({ fileUrl: "", nhanXetCuaSV: "" });
      // Refresh
      const subs = await http.get<SubmissionDTO[]>("/assignments/my-submissions").catch(() => [] as SubmissionDTO[]);
      setMySubmissions(subs);
      setAssignments(prev => prev.map(a => ({ ...a, submission: subs.find(s => s.assignmentId === a.id) })));
    } catch (e: any) { toast.error(e.message); }
    finally { setSubmitting(false); }
  };

  if (loading) return <Spinner />;

  return (
    <div className="p-4 space-y-4">
      <div>
        <h1 className="text-2xl font-bold text-gray-900">Bài tập</h1>
        <p className="text-gray-500 mt-1">Bài tập cũ được lưu trong lịch sử, không bị xóa khi kết thúc học kỳ.</p>
      </div>

      <div className="flex gap-2 border-b">
        <button
          onClick={() => { setShowHistory(false); setFilter("all"); }}
          className={`px-4 py-2 text-sm font-medium border-b-2 ${!showHistory ? "border-violet-600 text-violet-700" : "border-transparent text-gray-500 hover:text-gray-700"}`}
        >
          Đang học ({assignments.filter(a => !a.isArchived).length})
        </button>
        <button
          onClick={() => { setShowHistory(true); setFilter("all"); }}
          className={`px-4 py-2 text-sm font-medium border-b-2 ${showHistory ? "border-violet-600 text-violet-700" : "border-transparent text-gray-500 hover:text-gray-700"}`}
        >
          Lịch sử ({assignments.filter(a => a.isArchived).length})
        </button>
      </div>

      {/* Filter tabs */}
      <div className="flex gap-2">
        {[
          { key: "all", label: "Tất cả", count: visibleAssignments.length },
          { key: "pending", label: "Chưa nộp", count: visibleAssignments.filter(a => !a.submission && !(a.deadline && new Date(a.deadline) < now)).length },
          { key: "submitted", label: "Đã nộp", count: visibleAssignments.filter(a => !!a.submission).length },
          { key: "overdue", label: "Quá hạn", count: visibleAssignments.filter(a => a.deadline && new Date(a.deadline) < now && !a.submission).length },
        ].map(t => (
          <button key={t.key} onClick={() => setFilter(t.key as AssignFilter)} className={`px-4 py-2 rounded-full text-sm font-medium transition-colors ${filter === t.key ? "bg-violet-600 text-white" : "bg-white border text-gray-600 hover:border-violet-300"}`}>
            {t.label} <span className={`ml-1 px-1.5 rounded-full text-xs ${filter === t.key ? "bg-white/20" : "bg-gray-100"}`}>{t.count}</span>
          </button>
        ))}
      </div>

      {/* Cards */}
      <div className="space-y-3">
        {filtered.length === 0 && (
          <div className="flex flex-col items-center justify-center h-48 bg-white rounded-xl border text-gray-400">
            <BookOpen className="w-12 h-12 mb-3" />
            <p>Không có bài tập nào</p>
          </div>
        )}
        {filtered.map(a => {
          const sub = a.submission;
          const overdue = a.deadline && new Date(a.deadline) < now;
          const nearDeadline = a.deadline && !overdue && (new Date(a.deadline).getTime() - now.getTime()) < 3 * 24 * 3600000;
          let statusEl;
          if (sub?.trangThai === "graded") statusEl = <span className="px-3 py-1 rounded-full text-xs font-medium bg-purple-100 text-purple-700">Đã chấm · {sub.diem}/{a.diemToiDa}</span>;
          else if (sub) statusEl = <span className="px-3 py-1 rounded-full text-xs font-medium bg-emerald-100 text-emerald-700">Đã nộp</span>;
          else if (overdue) statusEl = <span className="px-3 py-1 rounded-full text-xs font-medium bg-gray-100 text-gray-500">Quá hạn</span>;
          else statusEl = <span className="px-3 py-1 rounded-full text-xs font-medium bg-red-100 text-red-600">Chưa nộp</span>;

          return (
            <div key={a.id} className="bg-white rounded-xl border p-5 hover:shadow-md transition-shadow">
              <div className="flex items-start justify-between gap-4">
                <div className="flex-1">
                  <div className="flex items-center gap-2 mb-1">
                    <span className="text-xs text-gray-400 font-mono">{a.maLHP}</span>
                    {a.isArchived && <span className="px-2 py-0.5 rounded-full text-xs bg-gray-100 text-gray-600">Lịch sử · {a.maHK}</span>}
                    {statusEl}
                  </div>
                  <h3 className="font-semibold text-gray-900">{a.tieuDe}</h3>
                  <div className="flex items-center gap-4 mt-2 text-sm text-gray-500">
                    <span className="flex items-center gap-1">
                      <Clock className="w-3.5 h-3.5" />
                      {a.deadline ? new Date(a.deadline).toLocaleString("vi-VN") : "Không có hạn"}
                    </span>
                    {nearDeadline && a.deadline && (
                      <span className="text-amber-600 font-medium">{countdown(a.deadline)}</span>
                    )}
                    <span className="flex items-center gap-1">
                      <Star className="w-3.5 h-3.5" /> {a.diemToiDa} điểm
                    </span>
                  </div>
                  {sub?.trangThai === "graded" && sub.nhanXetCuaGV && (
                    <p className="mt-2 text-sm text-purple-700 bg-purple-50 rounded-lg px-3 py-2">Nhận xét: {sub.nhanXetCuaGV}</p>
                  )}
                </div>
                <div className="flex gap-2 flex-shrink-0">
                  {sub ? (
                    <button onClick={() => setViewModal(a)} className="flex items-center gap-1 text-sm text-violet-600 hover:text-violet-800 border border-violet-200 px-3 py-1.5 rounded-lg hover:bg-violet-50">
                      <Eye className="w-3.5 h-3.5" /> Xem bài
                    </button>
                  ) : !a.isArchived && !overdue ? (
                    <button onClick={() => { setSubmitModal(a); setSubmitForm({ fileUrl: "", nhanXetCuaSV: "" }); }} className="flex items-center gap-1 text-sm text-white bg-violet-600 hover:bg-violet-700 px-3 py-1.5 rounded-lg">
                      <Send className="w-3.5 h-3.5" /> Nộp bài
                    </button>
                  ) : a.isArchived ? (
                    <span className="text-xs text-gray-400">Đã lưu trữ</span>
                  ) : null}
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {/* Submit Modal */}
      {submitModal && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-2xl shadow-xl w-full max-w-lg">
            <div className="flex items-center justify-between p-5 border-b">
              <h3 className="font-semibold">Nộp bài - {submitModal.tieuDe}</h3>
              <button onClick={() => setSubmitModal(null)}><X className="w-5 h-5 text-gray-400" /></button>
            </div>
            <div className="p-5 space-y-4">
              {submitModal.moTa && (
                <div className="bg-gray-50 rounded-lg p-3 text-sm text-gray-700">
                  <p className="text-xs text-gray-400 mb-1">Đề bài:</p>
                  <p>{submitModal.moTa}</p>
                </div>
              )}
              {submitModal.deadline && new Date(submitModal.deadline) < now && (
                <div className="flex items-center gap-2 bg-red-50 border border-red-200 rounded-lg p-3 text-sm text-red-700">
                  <AlertCircle className="w-4 h-4 flex-shrink-0" />
                  Bài tập đã quá hạn. Bài nộp sẽ bị đánh dấu là muộn.
                </div>
              )}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">URL file bài làm (Google Drive)</label>
                <input value={submitForm.fileUrl} onChange={e => setSubmitForm(f => ({ ...f, fileUrl: e.target.value }))} className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-violet-500" placeholder="https://drive.google.com/..." />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Nhận xét (tùy chọn)</label>
                <textarea value={submitForm.nhanXetCuaSV} onChange={e => setSubmitForm(f => ({ ...f, nhanXetCuaSV: e.target.value }))} rows={3} className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-violet-500 resize-none" placeholder="Ghi chú cho giảng viên..." />
              </div>
            </div>
            <div className="flex gap-3 p-5 border-t">
              <button onClick={() => setSubmitModal(null)} className="flex-1 border border-gray-300 text-gray-700 py-2 rounded-lg text-sm hover:bg-gray-50">Hủy</button>
              <button onClick={handleSubmit} disabled={submitting} className="flex-1 bg-violet-600 hover:bg-violet-700 disabled:opacity-50 text-white py-2 rounded-lg text-sm font-medium">
                {submitting ? "Đang nộp..." : "Nộp bài"}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* View Modal */}
      {viewModal && viewModal.submission && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-2xl shadow-xl w-full max-w-lg">
            <div className="flex items-center justify-between p-5 border-b">
              <h3 className="font-semibold">Bài đã nộp - {viewModal.tieuDe}</h3>
              <button onClick={() => setViewModal(null)}><X className="w-5 h-5 text-gray-400" /></button>
            </div>
            <div className="p-5 space-y-4 text-sm">
              <div><span className="font-medium">Thời gian nộp:</span> {viewModal.submission.nopLuc ? new Date(viewModal.submission.nopLuc).toLocaleString("vi-VN") : "—"}</div>
              {viewModal.submission.fileUrl && (
                <div><span className="font-medium">File:</span> <a href={viewModal.submission.fileUrl} target="_blank" rel="noopener noreferrer" className="text-violet-600 hover:underline">Xem file</a></div>
              )}
              {viewModal.submission.nhanXetCuaSV && <div><span className="font-medium">Nhận xét của bạn:</span> {viewModal.submission.nhanXetCuaSV}</div>}
              {viewModal.submission.trangThai === "graded" && (
                <div className="bg-purple-50 rounded-lg p-4 space-y-2">
                  <p className="font-semibold text-purple-800">Kết quả chấm điểm</p>
                  <p><span className="font-medium">Điểm:</span> <span className="text-xl font-bold text-purple-700">{viewModal.submission.diem}/{viewModal.diemToiDa}</span></p>
                  {viewModal.submission.nhanXetCuaGV && <p><span className="font-medium">Nhận xét GV:</span> {viewModal.submission.nhanXetCuaGV}</p>}
                </div>
              )}
            </div>
            <div className="p-5 border-t">
              <button onClick={() => setViewModal(null)} className="w-full border border-gray-300 text-gray-700 py-2 rounded-lg text-sm hover:bg-gray-50">Đóng</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
