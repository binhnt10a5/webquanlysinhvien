import { useState, useEffect, useMemo } from "react";
import {
  semesterAPI, tuitionAPI, tuitionConfigAPI, subsidyPolicyAPI,
  facultyAPI, subsidyApplicationAPI, BASE_URL,
} from "./services/api";
import type {
  SemesterDTO, TuitionDTO, TuitionConfigDTO, SubsidyPolicyDTO,
  FacultyDTO, AppUser, SubsidyApplicationDTO,
} from "./services/api";
import {
  CreditCard, AlertTriangle, X, Download, Search, Plus, Edit2,
  ChevronLeft, ChevronRight, RefreshCw, Settings, FileText, CheckCircle, XCircle, Clock,
} from "lucide-react";
import { toast } from "sonner";

function fmtMoney(n: number | undefined | null) {
  if (n == null) return "0 đ";
  return n.toLocaleString("vi-VN") + " đ";
}

function statusBadge(s: string | undefined, soTinChi?: number) {
  if (soTinChi === 0) return <span className="px-3 py-1 rounded-full text-sm font-semibold bg-gray-100 text-gray-500">Chưa đăng ký</span>;
  if (s === "paid") return <span className="px-3 py-1 rounded-full text-sm font-semibold bg-emerald-100 text-emerald-700">Đã đóng đủ</span>;
  if (s === "partial") return <span className="px-3 py-1 rounded-full text-sm font-semibold bg-amber-100 text-amber-700">Đã đóng một phần</span>;
  return <span className="px-3 py-1 rounded-full text-sm font-semibold bg-rose-100 text-rose-700">Chưa đóng</span>;
}

function Spinner() {
  return <div className="flex items-center justify-center py-20"><div className="animate-spin w-8 h-8 border-2 border-violet-500 border-t-transparent rounded-full"/></div>;
}

const CS_LABELS: Record<string,string>={HO_NGHEO:"Hộ nghèo",CAN_NGHEO:"Hộ cận nghèo",DAN_TOC:"Dân tộc thiểu số",KHUYET_TAT:"Khuyết tật",CON_THUONG_BINH:"Con thương binh/liệt sĩ",MOC_COI:"Mồ côi",HO_NGHEO_VUOT_KHO:"Hộ nghèo vượt khó",KHAC:"Khác"};
function csLabel(c?:string){return c?(CS_LABELS[c]??c):"—";}

async function viewFile(filename: string) {
  try {
    const token = localStorage.getItem("auth_token");
    const res = await fetch(`${BASE_URL}/subsidy/files/${filename}`, { headers: token ? { Authorization: `Bearer ${token}` } : {} });
    if (!res.ok) { toast.error("Không thể tải file"); return; }
    const blob = await res.blob();
    const url = URL.createObjectURL(blob);
    window.open(url, "_blank");
    setTimeout(() => URL.revokeObjectURL(url), 5000);
  } catch (e) { toast.error("Lỗi tải file"); }
}

// ═══ STUDENT TUITION ══════════════════════════════════════════════════════
export function StudentTuition({ user }: { user: AppUser }) {
  const [tuitions,setTuitions]=useState<TuitionDTO[]>([]);
  const [apps,setApps]=useState<SubsidyApplicationDTO[]>([]);
  const [policies,setPolicies]=useState<SubsidyPolicyDTO[]>([]);
  const [loading,setLoading]=useState(true);
  const [showModal,setShowModal]=useState(false);
  const [showSubModal,setShowSubModal]=useState(false);
  const [selected,setSelected]=useState<TuitionDTO|null>(null);
  const [payAmount,setPayAmount]=useState(0);
  const [payMethod,setPayMethod]=useState<"vnpay"|"momo"|"bank">("vnpay");
  const [paying,setPaying]=useState(false);
  const [subForm,setSubForm]=useState({dienChinhSach:"",maHK:"",giayTo:""});
  const [subFile,setSubFile]=useState<File|null>(null);
  const [submitting,setSubmitting]=useState(false);

  const load=()=>{setLoading(true);Promise.all([tuitionAPI.getMy().catch(()=>[] as TuitionDTO[]),subsidyApplicationAPI.getMy().catch(()=>[] as SubsidyApplicationDTO[]),subsidyPolicyAPI.getAll().catch(()=>[] as SubsidyPolicyDTO[])]).then(([t,a,p])=>{setTuitions(Array.isArray(t)?t:[]);setApps(Array.isArray(a)?a:[]);setPolicies(Array.isArray(p)?p:[]);}).catch(()=>toast.error("Không thể tải dữ liệu")).finally(()=>setLoading(false));};
  useEffect(()=>{load();},[]);

  const totalFee=tuitions.reduce((s,t)=>s+(t.soTienPhaiDong??0),0);
  const totalPaid=tuitions.reduce((s,t)=>s+(t.soTienDaDong??0),0);
  const totalOwed=totalFee-totalPaid;
  const totalBalance=tuitions.reduce((s,t)=>s+(t.soDu??0),0);
  const latest=tuitions[0];
  const latestApp=apps[0];
  const hasActiveApp=apps.some(a=>a.trangThai==="pending"||a.trangThai==="approved");

  const handleSubmitSubsidy=async()=>{
    if(!subForm.dienChinhSach){toast.error("Chọn diện chính sách");return;}
    setSubmitting(true);
    try{
      const fd=new FormData();
      fd.append("dienChinhSach",subForm.dienChinhSach);
      if(subForm.maHK)fd.append("maHK",subForm.maHK);
      if(subForm.giayTo)fd.append("giayTo",subForm.giayTo);
      if(subFile)fd.append("file",subFile);
      await subsidyApplicationAPI.apply(fd);
      toast.success("Đã nộp đơn! Phòng đào tạo sẽ xét duyệt.");setShowSubModal(false);setSubFile(null);load();
    }
    catch(e:any){toast.error(e.message);}finally{setSubmitting(false);}
  };

  const openPay=(t:TuitionDTO)=>{setSelected(t);setPayAmount((t.soTienPhaiDong??0)-(t.soTienDaDong??0));setPayMethod("vnpay");setShowModal(true);};
  const handlePay=async()=>{
    if(!selected||payAmount<=0){toast.error("Số tiền > 0");return;}
    const max=(selected.soTienPhaiDong??0)-(selected.soTienDaDong??0);
    if(payAmount>max){toast.error("Vượt quá số tiền còn lại");return;}
    setPaying(true);
    try{await tuitionAPI.pay({maHK:selected.maHK,soTien:payAmount,phuongThuc:payMethod});toast.success("Thanh toán thành công " + fmtMoney(payAmount) + "!");setShowModal(false);load();}
    catch(e:any){toast.error(e.message);}finally{setPaying(false);}
  };

  if(loading)return<Spinner/>;
  return (<div className="p-6 space-y-6 max-w-6xl mx-auto">
    <div><h1 className="text-2xl font-bold text-gray-900">Học phí</h1><p className="text-gray-500 mt-1">{latest?.maHK??"Học kỳ hiện tại"}</p></div>

    {/* ── Cảnh báo nợ ── */}
    {totalOwed>0&&<div className="flex items-center gap-3 bg-red-50 border border-red-200 rounded-xl p-4"><AlertTriangle className="w-5 h-5 text-red-500"/><p className="text-red-700 font-medium">Bạn đang nợ học phí. Không thể đăng ký học phần mới.</p></div>}

    {/* ── Số dư (hoàn lại) ── */}
    {totalBalance>0&&<div className="flex items-center gap-3 bg-emerald-50 border border-emerald-200 rounded-xl p-4"><CheckCircle className="w-5 h-5 text-emerald-500"/><p className="text-emerald-700 font-medium">Bạn có <strong>{fmtMoney(totalBalance)}</strong> trong tài khoản (do đã đóng dư sau khi được miễn giảm).</p></div>}

    {/* ── Summary cards ── */}
    <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
      {[{l:"Tổng học phí",v:fmtMoney(totalFee),c:"text-gray-900"},{l:"Giảm trừ",v:fmtMoney(tuitions.reduce((s,t)=>s+(t.giamTru??0),0)),c:"text-emerald-600"},{l:"Còn phải đóng",v:fmtMoney(totalOwed>0?totalOwed:0),c:"text-red-600"},{l:"Số dư",v:fmtMoney(totalBalance),c:"text-violet-600"}].map((x,i)=>(<div key={i} className="bg-white rounded-xl border p-4"><p className="text-xs text-gray-500 mb-1">{x.l}</p><p className={`text-lg font-bold ${x.c}`}>{x.v}</p></div>))}
    </div>

    {/* ── Trạng thái + Thanh toán ── */}
    <div className="flex items-center gap-3 flex-wrap">
      <span className="text-sm text-gray-600">Trạng thái:</span>{statusBadge(latest?.trangThai, latest?.soTinChi)}
      {latest?.dienChinhSach&&<span className="px-3 py-1 bg-violet-100 text-violet-700 rounded-full text-sm">{csLabel(latest.dienChinhSach)}</span>}
      {latest?.trangThai!=="paid"&&<button onClick={()=>latest&&openPay(latest)} className="ml-auto flex items-center gap-2 bg-violet-600 text-white px-4 py-2 rounded-lg text-sm"><CreditCard className="w-4 h-4"/>Thanh toán ngay</button>}
    </div>

    {/* ── Khai báo hoàn cảnh ── */}
    <div className="bg-white rounded-xl border p-5">
      <div className="flex items-center justify-between mb-4"><h2 className="font-semibold text-lg">Khai báo hoàn cảnh</h2>
        {!hasActiveApp&&<button onClick={()=>{setSubForm({dienChinhSach:"",maHK:latest?.maHK??"",giayTo:""});setSubFile(null);setShowSubModal(true);}} className="flex items-center gap-2 bg-violet-600 text-white px-4 py-2 rounded-lg text-sm"><FileText className="w-4 h-4"/>Nộp đơn miễn giảm</button>}
      </div>
      {apps.length===0?<p className="text-sm text-gray-400">Chưa có đơn nào. Nếu thuộc diện chính sách, hãy nộp đơn kèm giấy tờ.</p>:
      <div className="space-y-2">{apps.map((a,i)=>(<div key={i} className={`flex items-center gap-3 p-3 rounded-lg border ${a.trangThai==="approved"?"bg-emerald-50 border-emerald-200":a.trangThai==="rejected"?"bg-red-50 border-red-200":"bg-amber-50 border-amber-200"}`}>
        {a.trangThai==="approved"?<CheckCircle className="w-5 h-5 text-emerald-600"/>:a.trangThai==="rejected"?<XCircle className="w-5 h-5 text-red-600"/>:<Clock className="w-5 h-5 text-amber-600"/>}
        <div className="flex-1"><p className="text-sm font-medium">{csLabel(a.dienChinhSach)}{a.maHK&&` - ${a.maHK}`}</p><p className="text-xs text-gray-500">{a.giayTo?<>{a.giayTo.includes('.')?<button onClick={()=>viewFile(a.giayTo!)} className="text-violet-600 underline text-xs">📎 Xem file</button>:a.giayTo}</>:"Không có giấy tờ"}</p></div>
        <span className={`px-2 py-0.5 rounded-full text-xs font-medium ${a.trangThai==="approved"?"bg-emerald-100 text-emerald-700":a.trangThai==="rejected"?"bg-red-100 text-red-700":"bg-amber-100 text-amber-700"}`}>{a.trangThai==="approved"?"Đã duyệt":a.trangThai==="rejected"?"Từ chối":"Chờ duyệt"}</span>
        {a.trangThai==="rejected"&&a.ghiChu&&<p className="text-xs text-red-600 ml-8">Lý do: {a.ghiChu}</p>}
      </div>))}</div>}
    </div>

    {/* ── Lịch sử học phí ── */}
    <div className="bg-white rounded-xl border overflow-hidden">
      <div className="p-4 border-b"><h2 className="font-semibold">Lịch sử học phí</h2></div>
      <table className="w-full text-sm"><thead className="bg-gray-50"><tr>{["Học kỳ","TC","Học phí","Giảm trừ","Chính sách","Phải đóng","Đã đóng","Số dư","Hạn","Trạng thái",""].map(h=><th key={h} className="px-3 py-2.5 text-left text-xs font-medium text-gray-500 uppercase">{h}</th>)}</tr></thead>
      <tbody className="divide-y divide-gray-100">
        {tuitions.length===0&&<tr><td colSpan={11} className="py-8 text-center text-gray-400">Chưa có dữ liệu</td></tr>}
        {tuitions.map((t,i)=>(<tr key={i} className={t.soTinChi===0?"":t.trangThai==="unpaid"?"bg-red-50":t.trangThai==="partial"?"bg-amber-50":""}>
          <td className="px-3 py-2.5 font-medium">{t.maHK}</td><td className="px-3 py-2.5">{t.soTinChi}</td>
          <td className="px-3 py-2.5">{fmtMoney(t.tongHocPhi)}</td><td className="px-3 py-2.5 text-emerald-600">-{fmtMoney(t.giamTru)}</td>
          <td className="px-3 py-2.5">{t.dienChinhSach?<span className="px-2 py-0.5 bg-violet-100 text-violet-700 rounded-full text-xs">{csLabel(t.dienChinhSach)}</span>:"—"}</td>
          <td className="px-3 py-2.5 font-medium">{fmtMoney(t.soTienPhaiDong)}</td><td className="px-3 py-2.5 text-emerald-600">{fmtMoney(t.soTienDaDong)}</td>
          <td className="px-3 py-2.5">{t.soDu?<span className="text-violet-600 font-medium">{fmtMoney(t.soDu)}</span>:"—"}</td>
          <td className="px-3 py-2.5 whitespace-nowrap">{t.hanDong?new Date(t.hanDong).toLocaleDateString("vi-VN"):"—"}</td>
          <td className="px-3 py-2.5">{statusBadge(t.trangThai, t.soTinChi)}</td>
          <td className="px-3 py-2.5">{t.trangThai!=="paid"&&<button onClick={()=>openPay(t)} className="text-violet-600 text-xs font-medium">Thanh toán</button>}</td>
        </tr>))}
      </tbody></table>
    </div>

    {/* ── Modal thanh toán ── */}
    {showModal&&selected&&(<div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4"><div className="bg-white rounded-2xl shadow-xl w-full max-w-md">
      <div className="flex justify-between p-5 border-b"><h3 className="font-semibold">Thanh toán</h3><button onClick={()=>setShowModal(false)}><X className="w-5 h-5 text-gray-400"/></button></div>
      <div className="p-5 space-y-4">
        <div><label className="text-xs text-gray-500">Cần đóng</label><p className="text-xl font-bold text-red-600">{fmtMoney((selected.soTienPhaiDong??0)-(selected.soTienDaDong??0))}</p></div>
        <div><label className="block text-sm font-medium mb-1">Số tiền (đ)</label><input type="number" value={payAmount} onChange={e=>setPayAmount(Number(e.target.value))} className="w-full border rounded-lg px-3 py-2 text-sm"/></div>
        <div><label className="block text-sm font-medium mb-2">Phương thức</label><div className="space-y-2">
          {[{val:"vnpay",l:"VNPay"},{val:"momo",l:"MoMo"},{val:"bank",l:"Chuyển khoản"}].map(m=><label key={m.val} className={`flex items-center gap-3 p-3 rounded-lg border cursor-pointer ${payMethod===m.val?"border-violet-500 bg-violet-50":""}`}><input type="radio" checked={payMethod===m.val} onChange={()=>setPayMethod(m.val)} className="accent-violet-600"/><CreditCard className="w-5 h-5"/><span className="text-sm">{m.l}</span></label>)}
        </div></div>
      </div>
      <div className="flex gap-3 p-5 border-t"><button onClick={()=>setShowModal(false)} className="flex-1 border py-2 rounded-lg text-sm">Hủy</button><button onClick={handlePay} disabled={paying} className="flex-1 bg-violet-600 text-white py-2 rounded-lg text-sm font-medium">{paying?"Đang xử lý...":"Xác nhận"}</button></div>
    </div></div>)}

    {/* ── Modal nộp đơn miễn giảm ── */}
    {showSubModal&&(<div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4"><div className="bg-white rounded-2xl shadow-xl w-full max-w-md">
      <div className="flex justify-between p-5 border-b"><h3 className="font-semibold">Nộp đơn miễn giảm học phí</h3><button onClick={()=>setShowSubModal(false)}><X className="w-5 h-5 text-gray-400"/></button></div>
      <div className="p-5 space-y-4">
        <div><label className="block text-sm font-medium mb-1">Diện chính sách</label>
          <select value={subForm.dienChinhSach} onChange={e=>setSubForm(f=>({...f,dienChinhSach:e.target.value}))} className="w-full border rounded-lg px-3 py-2 text-sm">
            <option value="">— Chọn diện —</option>
            {policies.filter(p=>p.active).map(p=><option key={p.dienChinhSach} value={p.dienChinhSach}>{p.tenChinhSach} (giảm {p.mucGiam}%)</option>)}
          </select>
        </div>
        <div><label className="block text-sm font-medium mb-1">Học kỳ áp dụng</label>
          <input value={subForm.maHK} onChange={e=>setSubForm(f=>({...f,maHK:e.target.value}))} className="w-full border rounded-lg px-3 py-2 text-sm" placeholder="Để trống = tất cả học kỳ"/>
        </div>
        <div><label className="block text-sm font-medium mb-1">Giấy tờ đính kèm</label>
          <input type="file" onChange={e=>setSubFile(e.target.files?.[0]||null)} className="w-full border rounded-lg px-3 py-2 text-sm file:mr-3 file:py-1 file:px-3 file:rounded-lg file:border-0 file:bg-violet-50 file:text-violet-700 file:text-xs" accept=".pdf,.jpg,.jpeg,.png,.doc,.docx"/>
          {subFile&&<p className="text-xs text-emerald-600 mt-1">✓ {subFile.name} ({(subFile.size/1024).toFixed(1)} KB)</p>}
        </div>
        <div><label className="block text-sm font-medium mb-1">Ghi chú thêm</label>
          <textarea value={subForm.giayTo} onChange={e=>setSubForm(f=>({...f,giayTo:e.target.value}))} rows={2} className="w-full border rounded-lg px-3 py-2 text-sm" placeholder="Mô tả thêm về hoàn cảnh..."/>
        </div>
      </div>
      <div className="flex gap-3 p-5 border-t"><button onClick={()=>setShowSubModal(false)} className="flex-1 border py-2 rounded-lg text-sm">Hủy</button><button onClick={handleSubmitSubsidy} disabled={submitting} className="flex-1 bg-violet-600 text-white py-2 rounded-lg text-sm font-medium">{submitting?"Đang nộp...":"Nộp đơn"}</button></div>
    </div></div>)}
  </div>);
}

// ═══ TRAINING TUITION MANAGEMENT ══════════════════════════════════════════
export function TrainingTuitionManagement() {
  const [semesters,setSemesters]=useState<SemesterDTO[]>([]);
  const [semFilter,setSemFilter]=useState("");
  const [tuitions,setTuitions]=useState<TuitionDTO[]>([]);
  const [policies,setPolicies]=useState<SubsidyPolicyDTO[]>([]);
  const [loading,setLoading]=useState(false);
  const [generating,setGenerating]=useState(false);
  const [search,setSearch]=useState("");
  const [editItem,setEditItem]=useState<TuitionDTO|null>(null);
  const [page,setPage]=useState(0);
  const PAGE_SIZE=15;
  const [subApps,setSubApps]=useState<SubsidyApplicationDTO[]>([]);
  const [subLoading,setSubLoading]=useState(false);
  const [detailApp,setDetailApp]=useState<SubsidyApplicationDTO|null>(null);

  useEffect(()=>{(async()=>{const[sems,pols]=await Promise.all([semesterAPI.getAll(),subsidyPolicyAPI.getAll().catch(()=>[]as SubsidyPolicyDTO[])]);setSemesters(sems);setSemFilter(sems[0]?.code??"");setPolicies(Array.isArray(pols)?pols:[]);})().catch(console.error);},[]);
  useEffect(()=>{if(semFilter)loadData();},[semFilter]);
  useEffect(()=>{loadSubApps();},[]);

  const loadSubApps=async()=>{setSubLoading(true);try{const d=await subsidyApplicationAPI.getAll();setSubApps(Array.isArray(d)?d:[]);}catch(e){console.error(e);}finally{setSubLoading(false);}};

  const loadData=async()=>{setLoading(true);try{const d=await tuitionAPI.getBySemester(semFilter);setTuitions(Array.isArray(d)?d:[]);}catch(e){console.error(e);}finally{setLoading(false);}};

  const handleGenerate=async()=>{if(!confirm(`Tạo học phí cho học kỳ ${semFilter}?`))return;setGenerating(true);try{const r=await tuitionAPI.generateForSemester(semFilter);setTuitions(Array.isArray(r)?r:[]);toast.success(`Đã tạo ${Array.isArray(r)?r.length:0} hóa đơn!`);}catch(e:any){toast.error(e.message);}finally{setGenerating(false);}};

  const handleEdit=async()=>{if(!editItem?.id)return;try{await tuitionAPI.update(editItem.id,{giamTru:editItem.giamTru,hanDong:editItem.hanDong,ghiChu:editItem.ghiChu});toast.success("Đã cập nhật");setEditItem(null);loadData();}catch(e:any){toast.error(e.message);}};

  const handleApproveSub=async(id:number)=>{if(!confirm("Duyệt đơn này? Học phí sẽ tự động giảm trừ."))return;try{await subsidyApplicationAPI.approve(id);toast.success("Đã duyệt & áp dụng giảm trừ!");loadSubApps();loadData();}catch(e:any){toast.error(e.message);}};
  const handleRejectSub=async(id:number)=>{const lyDo=prompt("Lý do từ chối:");if(lyDo===null)return;try{await subsidyApplicationAPI.reject(id,lyDo||"");toast.success("Đã từ chối");loadSubApps();}catch(e:any){toast.error(e.message);}};

  const filtered=tuitions.filter(t=>!search||(t.maSV??"").toLowerCase().includes(search.toLowerCase())||(t.hoTen??"").toLowerCase().includes(search.toLowerCase()));
  const paged=filtered.slice(page*PAGE_SIZE,(page+1)*PAGE_SIZE);
  const totalPages=Math.ceil(filtered.length/PAGE_SIZE);

  const stats=useMemo(()=>{const total=tuitions.length;const paid=tuitions.filter(t=>t.trangThai==="paid"&&(t.soTinChi??0)>0).length;const partial=tuitions.filter(t=>t.trangThai==="partial"&&(t.soTinChi??0)>0).length;const unpaid=tuitions.filter(t=>t.trangThai==="unpaid"&&(t.soTinChi??0)>0).length;const totalAmount=tuitions.reduce((s,t)=>s+(t.tongHocPhi??0),0);const totalDiscount=tuitions.reduce((s,t)=>s+(t.giamTru??0),0);const totalWithCredits=tuitions.filter(t=>(t.soTinChi??0)>0).length;const rate=totalWithCredits?Math.round((paid/totalWithCredits)*100):0;return{total,paid,partial,unpaid,totalAmount,totalDiscount,rate};},[tuitions]);

  return (<div className="p-6 space-y-4 max-w-7xl mx-auto">
    <div className="flex items-center justify-between">
      <div><h1 className="text-2xl font-bold text-gray-900">Quản lý Học phí</h1><p className="text-gray-500 text-sm mt-1">Theo dõi và quản lý học phí sinh viên</p></div>
      <div className="flex gap-2">
        <select value={semFilter} onChange={e=>{setSemFilter(e.target.value);setPage(0);}} className="border rounded-lg px-3 py-2 text-sm">{[...semesters].reverse().map(s=><option key={s.id} value={s.code}>{s.name}</option>)}</select>
        <button onClick={()=>toast.info("Đang phát triển")} className="flex items-center gap-2 border text-gray-700 px-4 py-2 rounded-lg text-sm"><Download className="w-4 h-4"/>Xuất Excel</button>
        <button onClick={handleGenerate} disabled={generating} className="flex items-center gap-2 bg-violet-600 hover:bg-violet-700 disabled:opacity-50 text-white px-4 py-2 rounded-lg text-sm font-medium"><RefreshCw className={`w-4 h-4 ${generating?"animate-spin":""}`}/>{generating?"Đang tạo...":"Tạo học phí"}</button>
      </div>
    </div>
    <div className="grid grid-cols-3 md:grid-cols-6 gap-3">
      {[{l:"Tổng SV",v:stats.total,c:"text-blue-800 bg-blue-50"},{l:"Đã đóng đủ",v:stats.paid,c:"text-emerald-800 bg-emerald-50"},{l:"Một phần",v:stats.partial,c:"text-amber-800 bg-amber-50"},{l:"Chưa đóng",v:stats.unpaid,c:"text-rose-800 bg-rose-50"},{l:"Tổng tiền",v:fmtMoney(stats.totalAmount),c:"text-violet-800 bg-violet-50"},{l:"Giảm trừ",v:fmtMoney(stats.totalDiscount),c:"text-orange-800 bg-orange-50"}].map((x,i)=>(<div key={i} className={`rounded-xl border p-3 ${x.c}`}><div className="text-xs opacity-70">{x.l}</div><div className="text-lg font-bold">{x.v}</div></div>))}
    </div>
    <div className="bg-white rounded-xl border p-4"><div className="flex justify-between text-sm mb-2"><span className="font-medium">Tỷ lệ đóng học phí</span><span>{stats.rate}%</span></div><div className="w-full bg-gray-200 rounded-full h-3"><div className="bg-emerald-500 h-3 rounded-full transition-all" style={{width:`${stats.rate}%`}}/></div></div>
    <div className="relative"><Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400"/><input value={search} onChange={e=>{setSearch(e.target.value);setPage(0);}} placeholder="Tìm mã SV, họ tên..." className="w-full pl-10 pr-4 py-2 border rounded-lg text-sm"/></div>
    <div className="bg-white rounded-xl border overflow-hidden">
      {loading?<Spinner/>:<>
        <div className="overflow-x-auto"><table className="w-full text-sm"><thead className="bg-gray-50"><tr>{["Mã SV","Họ tên","Lớp","TC","Học phí","Giảm trừ","Chính sách","Phải đóng","Đã đóng","Hạn","Trạng thái",""].map(h=><th key={h} className="px-3 py-2.5 text-left text-xs font-medium text-gray-500 uppercase whitespace-nowrap">{h}</th>)}</tr></thead>
        <tbody className="divide-y divide-gray-100">
          {paged.length===0&&<tr><td colSpan={12} className="py-8 text-center text-gray-400">Chưa có dữ liệu. Nhấn "Tạo học phí" để tính toán.</td></tr>}
          {paged.map(t=>{const pol=policies.find(p=>p.dienChinhSach===t.dienChinhSach&&p.active);return(<tr key={t.id} className={t.soTinChi===0?"":t.trangThai==="unpaid"?"bg-red-50":t.trangThai==="partial"?"bg-amber-50":""}>
            <td className="px-3 py-2.5 font-mono text-xs">{t.maSV}</td><td className="px-3 py-2.5 font-medium">{t.hoTen??"—"}</td><td className="px-3 py-2.5 text-gray-500">{t.maLop??"—"}</td>
            <td className="px-3 py-2.5 font-semibold">{t.soTinChi}</td><td className="px-3 py-2.5">{fmtMoney(t.tongHocPhi)}</td><td className="px-3 py-2.5 text-emerald-600">-{fmtMoney(t.giamTru)}</td>
            <td className="px-3 py-2.5">{pol?<span className="px-2 py-0.5 bg-violet-100 text-violet-700 rounded-full text-xs">{csLabel(t.dienChinhSach)} ({pol.mucGiam}%)</span>:<span className="text-gray-400">—</span>}</td>
            <td className="px-3 py-2.5 font-medium">{fmtMoney(t.soTienPhaiDong)}</td><td className="px-3 py-2.5 text-emerald-600">{fmtMoney(t.soTienDaDong)}</td>
            <td className="px-3 py-2.5 whitespace-nowrap">{t.hanDong?new Date(t.hanDong).toLocaleDateString("vi-VN"):"—"}</td><td className="px-3 py-2.5">{statusBadge(t.trangThai, t.soTinChi)}</td>
            <td className="px-3 py-2.5"><button onClick={()=>setEditItem({...t})} className="text-violet-600"><Edit2 className="w-4 h-4"/></button></td>
          </tr>);})}
        </tbody></table></div>
        {totalPages>1&&<div className="flex justify-between px-4 py-3 border-t"><span className="text-sm text-gray-500">{page*PAGE_SIZE+1}–{Math.min((page+1)*PAGE_SIZE,filtered.length)} / {filtered.length}</span><div className="flex gap-1"><button disabled={page===0} onClick={()=>setPage(p=>p-1)} className="p-2 rounded hover:bg-gray-100 disabled:opacity-40"><ChevronLeft className="w-4 h-4"/></button>{Array.from({length:Math.min(totalPages,5)},(_,i)=><button key={i} onClick={()=>setPage(i)} className={`px-3 py-1 rounded text-sm ${page===i?"bg-violet-600 text-white":"hover:bg-gray-100"}`}>{i+1}</button>)}<button disabled={page>=totalPages-1} onClick={()=>setPage(p=>p+1)} className="p-2 rounded hover:bg-gray-100 disabled:opacity-40"><ChevronRight className="w-4 h-4"/></button></div></div>}
      </>}
    </div>

    {/* ── Duyệt đơn miễn giảm ── */}
    <div className="bg-white rounded-xl border overflow-hidden">
      <div className="p-4 border-b flex items-center justify-between">
        <h2 className="font-semibold">Đơn xin miễn giảm</h2>
        <button onClick={loadSubApps} className="text-violet-600 text-sm flex items-center gap-1"><RefreshCw className="w-3.5 h-3.5"/>Tải lại</button>
      </div>
      {subLoading?<Spinner/>:<>
        {(()=>{const pending=subApps.filter(a=>a.trangThai==="pending");const history=subApps.filter(a=>a.trangThai!=="pending");return(<>
        {/* Pending */}
        {pending.length>0&&<>
        <div className="px-4 py-2 bg-amber-50 border-b"><span className="text-sm font-medium text-amber-700">⏳ Chờ duyệt ({pending.length})</span></div>
        <table className="w-full text-sm"><thead className="bg-gray-50"><tr>{["Mã SV","Họ tên","Lớp","Diện","Học kỳ","Giấy tờ","Ngày nộp",""].map(h=><th key={h} className="px-3 py-2.5 text-left text-xs font-medium text-gray-500 uppercase">{h}</th>)}</tr></thead>
        <tbody className="divide-y divide-gray-100">
          {pending.map(a=>(<tr key={a.id} onClick={()=>setDetailApp(a)} className="cursor-pointer hover:brightness-95 bg-amber-50">
            <td className="px-3 py-2.5 font-mono text-xs">{a.maSV}</td>
            <td className="px-3 py-2.5 font-medium">{a.hoTen??"—"}</td>
            <td className="px-3 py-2.5 text-gray-500">{a.maLop??"—"}</td>
            <td className="px-3 py-2.5"><span className="px-2 py-0.5 bg-violet-100 text-violet-700 rounded-full text-xs">{csLabel(a.dienChinhSach)}</span></td>
            <td className="px-3 py-2.5">{a.maHK||"Tất cả"}</td>
            <td className="px-3 py-2.5 max-w-[150px]">{a.giayTo?<>{a.giayTo.includes('.')?<button onClick={()=>viewFile(a.giayTo!)} className="text-violet-600 underline text-xs">📎 Xem</button>:<span className="text-xs text-gray-500 truncate">{a.giayTo}</span>}</>:"—"}</td>
            <td className="px-3 py-2.5 whitespace-nowrap text-xs">{a.ngayNop?new Date(a.ngayNop).toLocaleDateString("vi-VN"):"—"}</td>
            <td className="px-3 py-2.5"><div className="flex gap-2">
              <button onClick={(e)=>{e.stopPropagation();setDetailApp(a);}} className="px-3 py-1 bg-blue-500 hover:bg-blue-600 text-white rounded-lg text-xs font-medium">Xem</button>
              <button onClick={(e)=>{e.stopPropagation();handleApproveSub(a.id);}} className="px-3 py-1 bg-emerald-500 hover:bg-emerald-600 text-white rounded-lg text-xs font-medium">Duyệt</button>
              <button onClick={(e)=>{e.stopPropagation();handleRejectSub(a.id);}} className="px-3 py-1 bg-red-500 hover:bg-red-600 text-white rounded-lg text-xs font-medium">Từ chối</button>
            </div></td>
          </tr>))}
        </tbody></table></>}
        {pending.length===0&&<div className="px-4 py-2 bg-amber-50 border-b text-sm text-amber-700">Không có đơn chờ duyệt</div>}
        {/* History */}
        {history.length>0&&<>
        <div className="px-4 py-2 bg-gray-50 border-b"><span className="text-sm font-medium text-gray-600">📋 Lịch sử đã xử lý ({history.length})</span></div>
        <table className="w-full text-sm"><thead className="bg-gray-50"><tr>{["Mã SV","Họ tên","Lớp","Diện","Học kỳ","Giấy tờ","Ngày nộp","Trạng thái","Ngày duyệt","Người duyệt","Ghi chú"].map(h=><th key={h} className="px-3 py-2.5 text-left text-xs font-medium text-gray-500 uppercase whitespace-nowrap">{h}</th>)}</tr></thead>
        <tbody className="divide-y divide-gray-100">
          {history.map(a=>(<tr key={a.id} onClick={()=>setDetailApp(a)} className={`cursor-pointer hover:brightness-95 ${a.trangThai==="approved"?"bg-emerald-50":"bg-red-50"}`}>
            <td className="px-3 py-2.5 font-mono text-xs">{a.maSV}</td>
            <td className="px-3 py-2.5 font-medium">{a.hoTen??"—"}</td>
            <td className="px-3 py-2.5 text-gray-500">{a.maLop??"—"}</td>
            <td className="px-3 py-2.5"><span className="px-2 py-0.5 bg-violet-100 text-violet-700 rounded-full text-xs">{csLabel(a.dienChinhSach)}</span></td>
            <td className="px-3 py-2.5">{a.maHK||"Tất cả"}</td>
            <td className="px-3 py-2.5 max-w-[150px]">{a.giayTo?<>{a.giayTo.includes('.')?<button onClick={()=>viewFile(a.giayTo!)} className="text-violet-600 underline text-xs">📎 Xem</button>:<span className="text-xs text-gray-500 truncate">{a.giayTo}</span>}</>:"—"}</td>
            <td className="px-3 py-2.5 whitespace-nowrap text-xs">{a.ngayNop?new Date(a.ngayNop).toLocaleDateString("vi-VN"):"—"}</td>
            <td className="px-3 py-2.5"><span className={`px-2 py-0.5 rounded-full text-xs font-medium ${a.trangThai==="approved"?"bg-emerald-100 text-emerald-700":"bg-red-100 text-red-700"}`}>{a.trangThai==="approved"?"Đã duyệt":"Từ chối"}</span></td>
            <td className="px-3 py-2.5 whitespace-nowrap text-xs">{a.ngayDuyet?new Date(a.ngayDuyet).toLocaleDateString("vi-VN"):"—"}</td>
            <td className="px-3 py-2.5 text-xs">{a.nguoiDuyet||"—"}</td>
            <td className="px-3 py-2.5 text-xs text-gray-500 max-w-[120px] truncate">{a.ghiChu||"—"}</td>
          </tr>))}
        </tbody></table></>}
        </>);})()}
      </>}
    </div>

    {/* ── Detail Modal ── */}
    {detailApp&&<div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4" onClick={()=>setDetailApp(null)}><div className="bg-white rounded-2xl shadow-xl w-full max-w-lg max-h-[90vh] overflow-y-auto" onClick={e=>e.stopPropagation()}>
      <div className="flex justify-between items-center p-5 border-b sticky top-0 bg-white rounded-t-2xl"><h3 className="font-semibold text-lg">📋 Chi tiết đơn miễn giảm</h3><button onClick={()=>setDetailApp(null)} className="hover:bg-gray-100 p-1 rounded"><X className="w-5 h-5 text-gray-400"/></button></div>
      <div className="p-5 space-y-4">
        <div className="grid grid-cols-2 gap-4">
          <div><label className="text-xs text-gray-500 uppercase">Mã SV</label><p className="font-mono font-medium">{detailApp.maSV}</p></div>
          <div><label className="text-xs text-gray-500 uppercase">Họ tên</label><p className="font-medium">{detailApp.hoTen||"—"}</p></div>
          <div><label className="text-xs text-gray-500 uppercase">Lớp</label><p>{detailApp.maLop||"—"}</p></div>
          <div><label className="text-xs text-gray-500 uppercase">Học kỳ</label><p>{detailApp.maHK||"Tất cả"}</p></div>
          <div><label className="text-xs text-gray-500 uppercase">Diện chính sách</label><p><span className="px-2 py-0.5 bg-violet-100 text-violet-700 rounded-full text-xs font-medium">{csLabel(detailApp.dienChinhSach)}</span></p></div>
          <div><label className="text-xs text-gray-500 uppercase">Ngày nộp</label><p>{detailApp.ngayNop?new Date(detailApp.ngayNop).toLocaleDateString("vi-VN"):"—"}</p></div>
          <div><label className="text-xs text-gray-500 uppercase">Trạng thái</label><p><span className={`px-2 py-0.5 rounded-full text-xs font-medium ${detailApp.trangThai==="approved"?"bg-emerald-100 text-emerald-700":detailApp.trangThai==="rejected"?"bg-red-100 text-red-700":"bg-amber-100 text-amber-700"}`}>{detailApp.trangThai==="approved"?"Đã duyệt":detailApp.trangThai==="rejected"?"Từ chối":"Chờ duyệt"}</span></p></div>
          <div><label className="text-xs text-gray-500 uppercase">Ngày duyệt</label><p>{detailApp.ngayDuyet?new Date(detailApp.ngayDuyet).toLocaleDateString("vi-VN"):"—"}</p></div>
          <div className="col-span-2"><label className="text-xs text-gray-500 uppercase">Người duyệt</label><p>{detailApp.nguoiDuyet||"—"}</p></div>
        </div>
        <div className="border-t pt-3"><label className="text-xs text-gray-500 uppercase">Giấy tờ đính kèm</label><p className="mt-1">{detailApp.giayTo?detailApp.giayTo.includes('.')?<button onClick={()=>viewFile(detailApp.giayTo!)} className="text-violet-600 underline font-medium">📎 {detailApp.giayTo}</button>:<span className="text-sm">{detailApp.giayTo}</span>:"—"}</p></div>
        <div className="border-t pt-3"><label className="text-xs text-gray-500 uppercase">Ghi chú</label><p className="mt-1 text-sm bg-gray-50 rounded-lg p-3 whitespace-pre-wrap">{detailApp.ghiChu||"Không có ghi chú"}</p></div>
      </div>
      <div className="flex p-5 border-t"><button onClick={()=>setDetailApp(null)} className="w-full border border-gray-300 hover:bg-gray-50 py-2.5 rounded-lg text-sm font-medium">Đóng</button></div>
    </div></div>}

    {editItem&&<div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4"><div className="bg-white rounded-2xl shadow-xl w-full max-w-md">
      <div className="flex justify-between p-5 border-b"><h3 className="font-semibold">Chỉnh sửa — {editItem.maSV}</h3><button onClick={()=>setEditItem(null)}><X className="w-5 h-5 text-gray-400"/></button></div>
      <div className="p-5 space-y-4">
        <div><label className="block text-sm font-medium mb-1">Giảm trừ (đ)</label><input type="number" value={editItem.giamTru??0} onChange={e=>setEditItem(it=>it?{...it,giamTru:Number(e.target.value)}:it)} className="w-full border rounded-lg px-3 py-2 text-sm"/></div>
        <div><label className="block text-sm font-medium mb-1">Hạn đóng</label><input type="date" value={typeof editItem.hanDong==="string"?editItem.hanDong.slice(0,10):""} onChange={e=>setEditItem(it=>it?{...it,hanDong:e.target.value}:it)} className="w-full border rounded-lg px-3 py-2 text-sm"/></div>
        <div><label className="block text-sm font-medium mb-1">Ghi chú</label><input value={editItem.ghiChu??""} onChange={e=>setEditItem(it=>it?{...it,ghiChu:e.target.value}:it)} className="w-full border rounded-lg px-3 py-2 text-sm"/></div>
      </div>
      <div className="flex gap-3 p-5 border-t"><button onClick={()=>setEditItem(null)} className="flex-1 border py-2 rounded-lg text-sm">Hủy</button><button onClick={handleEdit} className="flex-1 bg-violet-600 text-white py-2 rounded-lg text-sm font-medium">Lưu</button></div>
    </div></div>}
  </div>);
}

// ═══ SUBSIDY REVIEW (Duyệt đơn) ══════════════════════════════════════════
export function SubsidyReview() {
  const [apps,setApps]=useState<SubsidyApplicationDTO[]>([]);
  const [loading,setLoading]=useState(false);

  const load=()=>{setLoading(true);subsidyApplicationAPI.getPending().then(d=>setApps(Array.isArray(d)?d:[])).catch(()=>toast.error("Không tải được")).finally(()=>setLoading(false));};
  useEffect(()=>{load();},[]);

  const handleApprove=async(id:number)=>{if(!confirm("Duyệt đơn này? Học phí sẽ được tự động giảm trừ."))return;try{await subsidyApplicationAPI.approve(id);toast.success("Đã duyệt & áp dụng giảm trừ!");load();}catch(e:any){toast.error(e.message);}};
  const handleReject=async(id:number)=>{const lydo=prompt("Lý do từ chối:");if(lydo===null)return;try{await subsidyApplicationAPI.reject(id,lydo||"");toast.success("Đã từ chối");load();}catch(e:any){toast.error(e.message);}};

  return (<div className="p-6 space-y-4 max-w-7xl mx-auto">
    <div><h1 className="text-2xl font-bold text-gray-900">Duyệt đơn miễn giảm</h1><p className="text-gray-500 text-sm mt-1">Xét duyệt đơn xin miễn giảm học phí của sinh viên</p></div>
    <div className="bg-white rounded-xl border overflow-hidden">
      {loading?<Spinner/>:<>
        <table className="w-full text-sm"><thead className="bg-gray-50"><tr>{["Mã SV","Họ tên","Lớp","Diện","Học kỳ","Giấy tờ","Ngày nộp",""].map(h=><th key={h} className="px-3 py-2.5 text-left text-xs font-medium text-gray-500 uppercase">{h}</th>)}</tr></thead>
        <tbody className="divide-y divide-gray-100">
          {apps.length===0&&<tr><td colSpan={8} className="py-8 text-center text-gray-400">Không có đơn nào chờ duyệt</td></tr>}
          {apps.map(a=>(<tr key={a.id} className="bg-amber-50">
            <td className="px-3 py-2.5 font-mono text-xs">{a.maSV}</td>
            <td className="px-3 py-2.5 font-medium">{a.hoTen??"—"}</td>
            <td className="px-3 py-2.5 text-gray-500">{a.maLop??"—"}</td>
            <td className="px-3 py-2.5"><span className="px-2 py-0.5 bg-violet-100 text-violet-700 rounded-full text-xs">{csLabel(a.dienChinhSach)}</span></td>
            <td className="px-3 py-2.5">{a.maHK||"Tất cả"}</td>
            <td className="px-3 py-2.5 max-w-xs truncate text-gray-500">{a.giayTo||"—"}</td>
            <td className="px-3 py-2.5 whitespace-nowrap">{a.ngayNop?new Date(a.ngayNop).toLocaleDateString("vi-VN"):"—"}</td>
            <td className="px-3 py-2.5"><div className="flex gap-2">
              <button onClick={()=>handleApprove(a.id)} className="px-3 py-1 bg-emerald-500 text-white rounded-lg text-xs font-medium">Duyệt</button>
              <button onClick={()=>handleReject(a.id)} className="px-3 py-1 bg-red-500 text-white rounded-lg text-xs font-medium">Từ chối</button>
            </div></td>
          </tr>))}
        </tbody></table>
      </>}
    </div>
  </div>);
}

// ═══ TUITION CONFIG MANAGEMENT ════════════════════════════════════════════
const CS_OPTIONS=[{v:"HO_NGHEO",l:"Hộ nghèo"},{v:"CAN_NGHEO",l:"Hộ cận nghèo"},{v:"DAN_TOC",l:"Dân tộc thiểu số"},{v:"KHUYET_TAT",l:"Khuyết tật"},{v:"CON_THUONG_BINH",l:"Con thương binh/liệt sĩ"},{v:"MOC_COI",l:"Mồ côi"},{v:"HO_NGHEO_VUOT_KHO",l:"Hộ nghèo vượt khó"},{v:"KHAC",l:"Khác"}];
const fld="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-violet-500";

export function TuitionConfigManagement() {
  const [semesters,setSemesters]=useState<SemesterDTO[]>([]);
  const [semFilter,setSemFilter]=useState("");
  const [configs,setConfigs]=useState<TuitionConfigDTO[]>([]);
  const [policies,setPolicies]=useState<SubsidyPolicyDTO[]>([]);
  const [faculties,setFaculties]=useState<FacultyDTO[]>([]);
  const [loading,setLoading]=useState(true);
  const [subTab,setSubTab]=useState<"price"|"subsidy">("price");
  const [pModal,setPModal]=useState<{cfg?:TuitionConfigDTO}|null>(null);
  const [pForm,setPForm]=useState({facultyId:0,donGiaMotTC:500000});
  const [sModal,setSModal]=useState<{pol?:SubsidyPolicyDTO}|null>(null);
  const [sForm,setSForm]=useState({dienChinhSach:"HO_NGHEO",tenChinhSach:"",mucGiam:100,moTa:"",active:true});

  useEffect(()=>{(async()=>{const[sems,facs,pols]=await Promise.all([semesterAPI.getAll(),facultyAPI.getAll().catch(()=>[]as FacultyDTO[]),subsidyPolicyAPI.getAll().catch(()=>[]as SubsidyPolicyDTO[])]);setSemesters(sems);setSemFilter(sems[0]?.code??"");setFaculties(Array.isArray(facs)?facs:[]);setPolicies(Array.isArray(pols)?pols:[]);setLoading(false);})().catch(console.error);},[]);
  useEffect(()=>{if(semFilter&&subTab==="price")loadConfigs();},[semFilter,subTab]);

  const loadConfigs=async()=>{try{const d=await tuitionConfigAPI.getBySemester(semFilter);setConfigs(Array.isArray(d)?d:[]);}catch(e){console.error(e);}};

  const saveConfig=async()=>{if(!pForm.facultyId){toast.error("Chọn khoa");return;}try{if(pModal?.cfg?.id)await tuitionConfigAPI.update(pModal.cfg.id,{...pForm,maHK:semFilter});else await tuitionConfigAPI.save({...pForm,maHK:semFilter});toast.success(pModal?.cfg?"Cập nhật":"Đã thêm");setPModal(null);loadConfigs();}catch(e:any){toast.error(e.message);}};
  const delConfig=async(id:number)=>{if(!confirm("Xóa?"))return;try{await tuitionConfigAPI.delete(id);loadConfigs();}catch(e:any){toast.error(e.message);}};

  const savePolicy=async()=>{if(!sForm.tenChinhSach){toast.error("Nhập tên");return;}try{if(sModal?.pol?.id)await subsidyPolicyAPI.update(sModal.pol.id,sForm);else await subsidyPolicyAPI.create(sForm);toast.success(sModal?.pol?"Cập nhật":"Đã thêm");setSModal(null);const d=await subsidyPolicyAPI.getAll();setPolicies(Array.isArray(d)?d:[]);}catch(e:any){toast.error(e.message);}};
  const delPolicy=async(id:number)=>{if(!confirm("Xóa?"))return;try{await subsidyPolicyAPI.delete(id);setPolicies(p=>p.filter(x=>x.id!==id));}catch(e:any){toast.error(e.message);}};

  return (<div className="p-6 space-y-4 max-w-7xl mx-auto">
    <div className="flex items-center justify-between"><h1 className="text-2xl font-bold text-gray-900">Cấu hình Học phí</h1><select value={semFilter} onChange={e=>setSemFilter(e.target.value)} className="border rounded-lg px-3 py-2 text-sm">{[...semesters].reverse().map(s=><option key={s.id} value={s.code}>{s.name}</option>)}</select></div>
    <div className="flex gap-1 bg-gray-100 rounded-lg p-1 w-fit"><button onClick={()=>setSubTab("price")} className={`px-4 py-1.5 rounded-md text-sm font-semibold transition ${subTab==="price"?"bg-white shadow-sm":"text-gray-500"}`}>💰 Giá / tín chỉ</button><button onClick={()=>setSubTab("subsidy")} className={`px-4 py-1.5 rounded-md text-sm font-semibold transition ${subTab==="subsidy"?"bg-white shadow-sm":"text-gray-500"}`}>🎗️ Chính sách giảm trừ</button></div>

    {subTab==="price"&&<>
      <div className="flex justify-between items-center"><p className="text-sm text-gray-500">Giá áp dụng tự động khi tạo hóa đơn cho <strong>{semFilter}</strong></p><button onClick={()=>{setPForm({facultyId:0,donGiaMotTC:500000});setPModal({});}} className="flex items-center gap-1.5 bg-violet-600 text-white px-3 py-2 rounded-lg text-sm font-medium"><Plus className="w-4 h-4"/>Thêm cấu hình</button></div>
      <div className="bg-white rounded-xl border overflow-hidden"><table className="w-full text-sm"><thead className="bg-gray-50"><tr>{["Khoa","Giá / tín chỉ","Học kỳ",""].map(h=><th key={h} className="px-4 py-2.5 text-left text-xs font-medium text-gray-500 uppercase">{h}</th>)}</tr></thead><tbody className="divide-y divide-gray-100">{configs.map(c=><tr key={c.id} className="hover:bg-gray-50"><td className="px-4 py-2.5 font-medium">{c.facultyName??`Khoa #${c.facultyId}`}</td><td className="px-4 py-2.5 font-semibold text-emerald-600">{c.donGiaMotTC.toLocaleString()}đ</td><td className="px-4 py-2.5 text-gray-500">{c.maHK}</td><td className="px-4 py-2.5 flex gap-2"><button onClick={()=>{setPForm({facultyId:c.facultyId,donGiaMotTC:c.donGiaMotTC});setPModal({cfg:c});}} className="text-violet-600 text-xs">Sửa</button><button onClick={()=>delConfig(c.id)} className="text-red-500 text-xs">Xóa</button></td></tr>)}</tbody></table>{configs.length===0&&<div className="py-10 text-center text-gray-400">Chưa có cấu hình giá</div>}</div>
    </>}

    {subTab==="subsidy"&&<>
      <div className="flex justify-between items-center"><p className="text-sm text-gray-500">Giảm trừ tự động dựa trên diện chính sách của sinh viên</p><button onClick={()=>{setSForm({dienChinhSach:"HO_NGHEO",tenChinhSach:"",mucGiam:100,moTa:"",active:true});setSModal({});}} className="flex items-center gap-1.5 bg-violet-600 text-white px-3 py-2 rounded-lg text-sm font-medium"><Plus className="w-4 h-4"/>Thêm chính sách</button></div>
      <div className="bg-white rounded-xl border overflow-hidden"><table className="w-full text-sm"><thead className="bg-gray-50"><tr>{["Diện","Tên","Giảm (%)","Mô tả","Active",""].map(h=><th key={h} className="px-4 py-2.5 text-left text-xs font-medium text-gray-500 uppercase">{h}</th>)}</tr></thead><tbody className="divide-y divide-gray-100">{policies.map(p=><tr key={p.id} className="hover:bg-gray-50"><td className="px-4 py-2.5"><span className="px-2 py-0.5 bg-violet-100 text-violet-700 rounded-full text-xs">{csLabel(p.dienChinhSach)}</span></td><td className="px-4 py-2.5 font-medium">{p.tenChinhSach}</td><td className="px-4 py-2.5 font-semibold text-orange-600">{p.mucGiam}%</td><td className="px-4 py-2.5 text-gray-500 text-xs max-w-[200px] truncate">{p.moTa??"—"}</td><td className="px-4 py-2.5"><span className={`px-2 py-0.5 rounded-full text-xs ${p.active?"bg-emerald-100 text-emerald-700":"bg-gray-100 text-gray-500"}`}>{p.active?"Bật":"Tắt"}</span></td><td className="px-4 py-2.5 flex gap-2"><button onClick={()=>{setSForm({dienChinhSach:p.dienChinhSach,tenChinhSach:p.tenChinhSach,mucGiam:p.mucGiam,moTa:p.moTa??"",active:p.active});setSModal({pol:p});}} className="text-violet-600 text-xs">Sửa</button><button onClick={()=>delPolicy(p.id)} className="text-red-500 text-xs">Xóa</button></td></tr>)}</tbody></table>{policies.length===0&&<div className="py-10 text-center text-gray-400">Chưa có chính sách nào</div>}</div>
    </>}

    {pModal&&<div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4"><div className="bg-white rounded-2xl shadow-xl w-full max-w-md"><div className="flex justify-between p-5 border-b"><h3 className="font-semibold">{pModal.cfg?"Sửa":"Thêm"} cấu hình giá</h3><button onClick={()=>setPModal(null)}><X className="w-5 h-5 text-gray-400"/></button></div><div className="p-5 space-y-4"><div><label className="block text-sm font-medium mb-1">Khoa</label><select value={pForm.facultyId} onChange={e=>setPForm(f=>({...f,facultyId:Number(e.target.value)}))} className={fld} disabled={!!pModal.cfg}><option value={0}>— Chọn —</option>{faculties.map(f=><option key={f.id} value={f.id}>{f.name}</option>)}</select></div><div><label className="block text-sm font-medium mb-1">Giá / tín chỉ (VND)</label><input type="number" value={pForm.donGiaMotTC} onChange={e=>setPForm(f=>({...f,donGiaMotTC:Number(e.target.value)}))} className={fld} min={100000} step={10000}/></div></div><div className="flex gap-3 p-5 border-t"><button onClick={()=>setPModal(null)} className="flex-1 border py-2 rounded-lg text-sm">Hủy</button><button onClick={saveConfig} className="flex-1 bg-violet-600 text-white py-2 rounded-lg text-sm font-medium">{pModal.cfg?"Cập nhật":"Thêm"}</button></div></div></div>}

    {sModal&&<div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4"><div className="bg-white rounded-2xl shadow-xl w-full max-w-md"><div className="flex justify-between p-5 border-b"><h3 className="font-semibold">{sModal.pol?"Sửa":"Thêm"} chính sách</h3><button onClick={()=>setSModal(null)}><X className="w-5 h-5 text-gray-400"/></button></div><div className="p-5 space-y-4"><div><label className="block text-sm font-medium mb-1">Diện</label><select value={sForm.dienChinhSach} onChange={e=>setSForm(f=>({...f,dienChinhSach:e.target.value}))} className={fld} disabled={!!sModal.pol}>{CS_OPTIONS.map(o=><option key={o.v} value={o.v}>{o.l}</option>)}</select></div><div><label className="block text-sm font-medium mb-1">Tên chính sách</label><input value={sForm.tenChinhSach} onChange={e=>setSForm(f=>({...f,tenChinhSach:e.target.value}))} className={fld}/></div><div><label className="block text-sm font-medium mb-1">Mức giảm (%)</label><input type="number" value={sForm.mucGiam} onChange={e=>setSForm(f=>({...f,mucGiam:Number(e.target.value)}))} className={fld} min={0} max={100}/></div><div><label className="block text-sm font-medium mb-1">Mô tả</label><textarea value={sForm.moTa} onChange={e=>setSForm(f=>({...f,moTa:e.target.value}))} className={fld} rows={2}/></div><label className="flex items-center gap-2"><input type="checkbox" checked={sForm.active} onChange={e=>setSForm(f=>({...f,active:e.target.checked}))}/><span className="text-sm">Đang áp dụng</span></label></div><div className="flex gap-3 p-5 border-t"><button onClick={()=>setSModal(null)} className="flex-1 border py-2 rounded-lg text-sm">Hủy</button><button onClick={savePolicy} className="flex-1 bg-violet-600 text-white py-2 rounded-lg text-sm font-medium">{sModal.pol?"Cập nhật":"Thêm"}</button></div></div></div>}
  </div>);
}
