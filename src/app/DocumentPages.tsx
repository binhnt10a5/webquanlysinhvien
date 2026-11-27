import { useState, useEffect } from "react";
import { AppUser, classSectionAPI, ClassSectionDTO, BASE_URL, getToken, expireSession } from "./services/api";
import {
  FileText, Trash2, Eye, EyeOff, Upload, X, FolderOpen, Filter,
  ExternalLink, File, Film
} from "lucide-react";
import { toast } from "sonner";
import { learningSemesterLabel } from "./services/currentLearning";
import type { CurrentLearning } from "./services/currentLearning";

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
interface DocumentDTO {
  id?: number;
  maLHP?: string;
  tenFile?: string;
  duongDan?: string;
  loaiFile?: string;
  kichThuoc?: number;
  moTa?: string;
  uploadedBy?: string;
  uploaderName?: string;
  hienThi?: boolean;
  createdAt?: string;
}

function Spinner() {
  return (
    <div className="flex items-center justify-center py-16">
      <div className="animate-spin w-7 h-7 border-2 border-violet-500 border-t-transparent rounded-full" />
    </div>
  );
}

function fmtSize(bytes: number | undefined | null): string {
  if (!bytes) return "—";
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / 1024 / 1024).toFixed(1)} MB`;
}

type FileType = "PDF" | "DOCX" | "PPTX" | "XLSX" | "Video" | "Khác";

function FileIcon({ type }: { type: string | undefined }) {
  const t = (type ?? "").toUpperCase();
  if (t === "PDF")  return <div className="w-10 h-10 bg-red-100 rounded-lg flex items-center justify-center"><FileText className="w-5 h-5 text-red-600" /></div>;
  if (t === "DOCX") return <div className="w-10 h-10 bg-blue-100 rounded-lg flex items-center justify-center"><FileText className="w-5 h-5 text-blue-600" /></div>;
  if (t === "PPTX") return <div className="w-10 h-10 bg-orange-100 rounded-lg flex items-center justify-center"><FileText className="w-5 h-5 text-orange-600" /></div>;
  if (t === "XLSX") return <div className="w-10 h-10 bg-emerald-100 rounded-lg flex items-center justify-center"><FileText className="w-5 h-5 text-emerald-600" /></div>;
  if (t === "VIDEO") return <div className="w-10 h-10 bg-purple-100 rounded-lg flex items-center justify-center"><Film className="w-5 h-5 text-purple-600" /></div>;
  return <div className="w-10 h-10 bg-gray-100 rounded-lg flex items-center justify-center"><File className="w-5 h-5 text-gray-500" /></div>;
}

// ─── Teacher Documents ─────────────────────────────────────────────────────────
export function TeacherDocuments({ user }: { user: AppUser }) {
  const [classes, setClasses] = useState<ClassSectionDTO[]>([]);
  const [selectedClass, setSelectedClass] = useState<string>("");
  const [docs, setDocs] = useState<DocumentDTO[]>([]);
  const [loadingClasses, setLoadingClasses] = useState(true);
  const [loadingDocs, setLoadingDocs] = useState(false);
  const [showUpload, setShowUpload] = useState(false);
  const [form, setForm] = useState({ tenFile: "", duongDan: "", loaiFile: "PDF" as FileType, moTa: "" });
  const [uploading, setUploading] = useState(false);

  useEffect(() => {
    classSectionAPI.getAll({ maGV: user.refId, currentOnly: true })
      .then(setClasses)
      .catch(() => toast.error("Không thể tải danh sách lớp"))
      .finally(() => setLoadingClasses(false));
  }, [user.refId]);

  const loadDocs = (maLHP: string) => {
    setLoadingDocs(true);
    http.get<DocumentDTO[]>(`/documents/section/${maLHP}`)
      .then(setDocs)
      .catch(() => toast.error("Không thể tải tài liệu"))
      .finally(() => setLoadingDocs(false));
  };

  const selectClass = (maLHP: string) => {
    setSelectedClass(maLHP);
    loadDocs(maLHP);
  };

  const handleUpload = async () => {
    if (!form.tenFile.trim()) { toast.error("Vui lòng nhập tên file"); return; }
    if (!form.duongDan.trim()) { toast.error("Vui lòng nhập URL tài liệu"); return; }
    setUploading(true);
    try {
      await http.post("/documents", {
        maLHP: selectedClass,
        tenFile: form.tenFile,
        duongDan: form.duongDan,
        loaiFile: form.loaiFile,
        kichThuoc: 0,
        moTa: form.moTa,
        uploadedBy: user.refId,
        uploaderName: user.name,
      });
      toast.success("Upload tài liệu thành công!");
      setShowUpload(false);
      setForm({ tenFile: "", duongDan: "", loaiFile: "PDF", moTa: "" });
      loadDocs(selectedClass);
    } catch (e: any) { toast.error(e.message); }
    finally { setUploading(false); }
  };

  const toggleDoc = async (doc: DocumentDTO) => {
    try {
      await http.put(`/documents/${doc.id}/toggle`, {});
      setDocs(prev => prev.map(d => d.id === doc.id ? { ...d, hienThi: !d.hienThi } : d));
      toast.success(doc.hienThi ? "Đã ẩn tài liệu" : "Đã hiện tài liệu");
    } catch (e: any) { toast.error(e.message); }
  };

  const deleteDoc = async (doc: DocumentDTO) => {
    if (!confirm(`Xóa tài liệu "${doc.tenFile}"?`)) return;
    try {
      await http.delete(`/documents/${doc.id}`);
      setDocs(prev => prev.filter(d => d.id !== doc.id));
      toast.success("Đã xóa tài liệu");
    } catch (e: any) { toast.error(e.message); }
  };

  return (
    <div className="flex h-full min-h-screen bg-gray-50">
      {/* Left sidebar */}
      <div className="w-72 bg-white border-r flex-shrink-0 overflow-y-auto">
        <div className="p-4 border-b">
          <h2 className="font-semibold text-gray-900">Lớp học phần</h2>
          <p className="text-xs text-gray-500 mt-0.5">Chọn lớp để quản lý tài liệu</p>
        </div>
        {loadingClasses ? <Spinner /> : (
          <div className="p-2">
            {classes.length === 0 && <p className="text-sm text-gray-400 px-3 py-4">Không có lớp nào</p>}
            {classes.map(c => (
              <button
                key={c.maLHP}
                onClick={() => selectClass(c.maLHP)}
                className={`w-full text-left px-3 py-3 rounded-lg mb-1 transition-colors ${selectedClass === c.maLHP ? "bg-violet-50 text-violet-700 border border-violet-200" : "hover:bg-gray-50 text-gray-700"}`}
              >
                <p className="font-medium text-sm">{c.maLHP}</p>
                <p className="text-xs text-gray-400 mt-0.5">{c.maMH} · {c.maHK}</p>
              </button>
            ))}
          </div>
        )}
      </div>

      {/* Right content */}
      <div className="flex-1 p-6 overflow-y-auto">
        {!selectedClass ? (
          <div className="flex flex-col items-center justify-center h-64 text-gray-400">
            <FolderOpen className="w-16 h-16 mb-4" />
            <p className="font-medium">Chọn lớp học phần</p>
            <p className="text-sm mt-1">để xem và quản lý tài liệu</p>
          </div>
        ) : (
          <>
            <div className="flex items-center justify-between mb-6">
              <div>
                <h1 className="text-xl font-bold text-gray-900">Tài liệu: {classes.find(r => r.maLHP === selectedClass)?.tenMH ?? selectedClass}</h1>
                <p className="text-sm text-gray-500">{docs.length} tài liệu</p>
              </div>
              <button
                onClick={() => setShowUpload(true)}
                className="flex items-center gap-2 bg-violet-600 hover:bg-violet-700 text-white px-4 py-2 rounded-lg text-sm font-medium"
              >
                <Upload className="w-4 h-4" /> Upload tài liệu mới
              </button>
            </div>

            {loadingDocs ? <Spinner /> : (
              docs.length === 0 ? (
                <div className="flex flex-col items-center justify-center h-48 text-gray-400 bg-white rounded-xl border">
                  <FileText className="w-12 h-12 mb-3" />
                  <p>Chưa có tài liệu nào</p>
                  <button onClick={() => setShowUpload(true)} className="mt-3 text-violet-600 text-sm hover:underline">Upload tài liệu đầu tiên</button>
                </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                  {docs.map(doc => (
                    <div key={doc.id} className={`bg-white rounded-xl border p-4 transition-all hover:shadow-md ${!doc.hienThi ? "opacity-60" : ""}`}>
                      <div className="flex items-start gap-3">
                        <FileIcon type={doc.loaiFile} />
                        <div className="flex-1 min-w-0">
                          <p className="font-medium text-sm text-gray-900 truncate">{doc.tenFile}</p>
                          {doc.moTa && <p className="text-xs text-gray-500 mt-0.5 line-clamp-2">{doc.moTa}</p>}
                          <div className="flex items-center gap-2 mt-2 text-xs text-gray-400">
                            <span>{fmtSize(doc.kichThuoc)}</span>
                            <span>·</span>
                            <span>{doc.createdAt ? new Date(doc.createdAt).toLocaleDateString("vi-VN") : "—"}</span>
                          </div>
                        </div>
                      </div>
                      <div className="flex items-center gap-2 mt-3 pt-3 border-t">
                        <button
                          onClick={() => toggleDoc(doc)}
                          className={`flex items-center gap-1 text-xs px-2 py-1 rounded ${doc.hienThi ? "text-gray-600 hover:bg-gray-100" : "text-violet-600 hover:bg-violet-50"}`}
                          title={doc.hienThi ? "Ẩn tài liệu" : "Hiện tài liệu"}
                        >
                          {doc.hienThi ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                          {doc.hienThi ? "Ẩn" : "Hiện"}
                        </button>
                        <button
                          onClick={() => deleteDoc(doc)}
                          className="flex items-center gap-1 text-xs px-2 py-1 rounded text-red-500 hover:bg-red-50 ml-auto"
                        >
                          <Trash2 className="w-3.5 h-3.5" /> Xóa
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )
            )}
          </>
        )}
      </div>

      {/* Upload Modal */}
      {showUpload && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-2xl shadow-xl w-full max-w-lg">
            <div className="flex items-center justify-between p-5 border-b">
              <h3 className="font-semibold">Upload tài liệu mới</h3>
              <button onClick={() => setShowUpload(false)}><X className="w-5 h-5 text-gray-400" /></button>
            </div>
            <div className="p-5 space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Tên file <span className="text-red-500">*</span></label>
                <input value={form.tenFile} onChange={e => setForm(f => ({ ...f, tenFile: e.target.value }))} className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-violet-500" placeholder="VD: Bài giảng chương 1" />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">URL tài liệu <span className="text-red-500">*</span></label>
                <input value={form.duongDan} onChange={e => setForm(f => ({ ...f, duongDan: e.target.value }))} className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-violet-500" placeholder="https://drive.google.com/..." />
                <p className="text-xs text-gray-400 mt-1">Nhập URL tài liệu từ Google Drive, OneDrive hoặc server</p>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Loại file</label>
                <select value={form.loaiFile} onChange={e => setForm(f => ({ ...f, loaiFile: e.target.value as FileType }))} className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-violet-500">
                  {["PDF","DOCX","PPTX","XLSX","Video","Khác"].map(t => <option key={t} value={t}>{t}</option>)}
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Mô tả</label>
                <textarea value={form.moTa} onChange={e => setForm(f => ({ ...f, moTa: e.target.value }))} rows={3} className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-violet-500 resize-none" placeholder="Mô tả nội dung tài liệu..." />
              </div>
            </div>
            <div className="flex gap-3 p-5 border-t">
              <button onClick={() => setShowUpload(false)} className="flex-1 border border-gray-300 text-gray-700 py-2 rounded-lg text-sm hover:bg-gray-50">Hủy</button>
              <button onClick={handleUpload} disabled={uploading} className="flex-1 bg-violet-600 hover:bg-violet-700 disabled:opacity-50 text-white py-2 rounded-lg text-sm font-medium">
                {uploading ? "Đang upload..." : "Upload tài liệu"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

// ─── Student Documents ─────────────────────────────────────────────────────────
type DocFilter = "all" | "PDF" | "DOCX" | "PPTX" | "Video";

export function StudentDocuments({ user: _ }: { user: AppUser }) {
  const [learning, setLearning] = useState<CurrentLearning | null>(null);
  const [loadError, setLoadError] = useState("");
  const registrations = learning?.classes ?? [];
  const [selectedClass, setSelectedClass] = useState<string>("");
  const [docs, setDocs] = useState<DocumentDTO[]>([]);
  const [loadingRegs, setLoadingRegs] = useState(true);
  const [loadingDocs, setLoadingDocs] = useState(false);
  const [filter, setFilter] = useState<DocFilter>("all");

  useEffect(() => {
    let active = true;
    http.get<CurrentLearning>("/student-learning/current")
      .then(data => { if (active) setLearning(data); })
      .catch(() => { if (active) setLoadError("Không thể tải danh sách học phần. Vui lòng tải lại trang."); })
      .finally(() => { if (active) setLoadingRegs(false); });
    return () => { active = false; };
  }, []);

  useEffect(() => {
    if (!selectedClass) return;
    let active = true;
    setDocs([]);
    setLoadingDocs(true);
    http.get<DocumentDTO[]>(`/documents/section/${encodeURIComponent(selectedClass)}`)
      .then(d => { if (active) setDocs(d.filter(doc => doc.hienThi !== false)); })
      .catch(() => { if (active) toast.error("Không thể tải tài liệu"); })
      .finally(() => { if (active) setLoadingDocs(false); });
    return () => { active = false; };
  }, [selectedClass]);

  const selectClass = (maLHP: string) => {
    if (maLHP === selectedClass) return;
    setDocs([]);
    setLoadingDocs(true);
    setSelectedClass(maLHP);
    setFilter("all");
  };

  const filteredDocs = docs.filter(d => {
    if (filter === "all") return true;
    return (d.loaiFile ?? "").toUpperCase() === filter.toUpperCase();
  });

  return (
    <div className="flex h-full min-h-screen bg-gray-50">
      {/* Left sidebar */}
      <div className="w-64 bg-white border-r flex-shrink-0 overflow-y-auto">
        <div className="px-3 py-3 border-b">
          <h2 className="font-semibold text-sm text-gray-900">Học phần đang học ({registrations.length})</h2>
          <p className="text-xs text-violet-600 mt-1">{learningSemesterLabel(learning?.semester ?? null)}</p>
        </div>
        {loadingRegs ? <Spinner /> : (
          <div className="p-1.5">
            {registrations.length === 0 && <p className="text-xs text-gray-500 px-3 py-4">{loadError || learning?.warning || "Chưa đăng ký học phần trong học kỳ hiện tại"}</p>}
            {registrations.map(r => (
              <button
                key={r.maLHP}
                onClick={() => r.maLHP && selectClass(r.maLHP)}
                className={`w-full text-left px-3 py-2.5 rounded-lg mb-0.5 transition-colors ${selectedClass === r.maLHP ? "bg-violet-50 text-violet-700 border border-violet-200" : "hover:bg-gray-50 text-gray-700"}`}
              >
                <p className="font-medium text-sm">{r.tenMH}</p>
                <p className="text-xs text-gray-500 mt-0.5">{r.maLHP}</p>
              </button>
            ))}
          </div>
        )}
      </div>

      {/* Right content */}
      <div className="flex-1 p-3 overflow-y-auto">
        {!selectedClass ? (
          <div className="flex flex-col items-center justify-center h-full text-gray-400">
            <FolderOpen className="w-20 h-20 mb-3 opacity-30" />
            <p className="text-base font-medium text-gray-500">Chọn lớp học phần</p>
            <p className="text-sm mt-1 text-gray-400">để xem tài liệu học</p>
          </div>
        ) : (
          <>
            <div className="flex items-center justify-between mb-3">
              <div>
                <h1 className="text-lg font-bold text-gray-900">Tài liệu: {registrations.find(r => r.maLHP === selectedClass)?.tenMH ?? selectedClass}</h1>
                <p className="text-xs text-gray-500">{filteredDocs.length} tài liệu</p>
              </div>
            </div>

            {/* Filter tabs */}
            <div className="flex gap-1.5 mb-4">
              <Filter className="w-4 h-4 text-gray-400 mt-1" />
              {(["all","PDF","DOCX","PPTX","Video"] as DocFilter[]).map(f => (
                <button key={f} onClick={() => setFilter(f)} className={`px-3 py-1 rounded-full text-xs font-medium transition-colors ${filter === f ? "bg-violet-600 text-white" : "bg-white border text-gray-600 hover:border-violet-300"}`}>
                  {f === "all" ? "Tất cả" : f}
                </button>
              ))}
            </div>

            {loadingDocs ? <Spinner /> : (
              filteredDocs.length === 0 ? (
                <div className="flex flex-col items-center justify-center h-40 text-gray-400 bg-white rounded-xl border">
                  <FileText className="w-10 h-10 mb-2" />
                  <p className="text-sm">Chưa có tài liệu nào{filter !== "all" ? ` loại ${filter}` : ""}</p>
                </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
                  {filteredDocs.map(doc => (
                    <button
                      key={doc.id}
                      onClick={() => doc.duongDan && window.open(doc.duongDan, "_blank")}
                      className="bg-white rounded-lg border p-3 text-left hover:shadow-md hover:border-violet-300 transition-all group"
                    >
                      <div className="flex items-start gap-2.5">
                        <FileIcon type={doc.loaiFile} />
                        <div className="flex-1 min-w-0">
                          <p className="font-medium text-sm text-gray-900 truncate group-hover:text-violet-700">{doc.tenFile}</p>
                          {doc.moTa && <p className="text-xs text-gray-500 mt-0.5 line-clamp-2">{doc.moTa}</p>}
                          <div className="flex items-center gap-2 mt-1.5 text-xs text-gray-400">
                            <span>{fmtSize(doc.kichThuoc)}</span>
                            <span>·</span>
                            <span>{doc.createdAt ? new Date(doc.createdAt).toLocaleDateString("vi-VN") : "—"}</span>
                          </div>
                        </div>
                        <ExternalLink className="w-3.5 h-3.5 text-gray-300 group-hover:text-violet-500 flex-shrink-0" />
                      </div>
                    </button>
                  ))}
                </div>
              )
            )}
          </>
        )}
      </div>
    </div>
  );
}
