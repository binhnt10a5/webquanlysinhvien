import { useEffect, useRef, useState } from "react";
import { Bot, Send, Plus, BookOpen, CalendarDays, GraduationCap, Wallet, Sparkles, Copy, AlertCircle } from "lucide-react";
import { type AppUser, BASE_URL, getToken, expireSession } from "./services/api";

type Message = { id: number; role: "user" | "assistant"; text: string; sources?: string[]; mode?: string };
type Reply = { answer: string; sources: string[]; mode: string };
const suggestions = {
  student: ["GPA của tôi bao nhiêu?", "Dự báo GPA nếu thi 8", "Nên học lại môn nào?", "Tôi cần thi bao nhiêu điểm để qua môn?", "Mai có học không?", "Còn bài nào chưa nộp?", "Tôi còn thiếu bao nhiêu tín chỉ?", "Học phí kỳ này bao nhiêu?"],
  teacher: ["Lịch dạy hôm nay", "Các lớp tôi phụ trách", "Cách tính điểm quá trình", "Bài tập hiện hành"],
  head: ["Cách tính điểm", "Thông báo chưa đọc"],
  training: ["Thống kê hệ thống", "Cách tính điểm", "Thông báo chưa đọc"],
  admin: ["Thống kê hệ thống", "Cách tính điểm", "Thông báo chưa đọc"],
};
// Text is rendered as React children, never as raw HTML from the server or user.
function Text({ value }: { value: string }) {
  return <div className="whitespace-pre-wrap break-words leading-relaxed">{value.split(/(\*\*[^*]+\*\*)/g).map((part, i) => part.startsWith("**") && part.endsWith("**") ? <strong key={i}>{part.slice(2, -2)}</strong> : <span key={i}>{part}</span>)}</div>;
}
export function AIAssistant({ user }: { user: AppUser }) {
  return <AssistantSession key={`${user.username}:${user.role}:${user.refId}`} user={user}/>;
}
function AssistantSession({ user }: { user: AppUser }) {
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const end = useRef<HTMLDivElement>(null);
  const pending = useRef<AbortController | null>(null);
  const serial = useRef(0);
  useEffect(() => () => pending.current?.abort(), []);
  useEffect(() => { end.current?.scrollIntoView({ behavior: "smooth" }); }, [messages,busy,error]);
  function reset() { pending.current?.abort(); pending.current = null; setMessages([]); setInput(""); setBusy(false); setError(""); }
  async function send(text: string) {
    const q = text.trim(); if (!q || q.length > 1500 || pending.current) return;
    const token = getToken(); if (!token) { expireSession(); return; }
    const previousQuestion = [...messages].reverse().find(m => m.role === "user")?.text;
    const ac = new AbortController(); pending.current = ac; setInput(""); setBusy(true); setError("");
    setMessages(old => [...old,{ id: ++serial.current, role: "user",text:q }]);
    const timer = window.setTimeout(() => ac.abort(), 30000);
    try {
      const res = await fetch(`${BASE_URL}/assistant/ask`, {method:"POST", headers:{"Content-Type":"application/json",Authorization:`Bearer ${token}`},body:JSON.stringify({question:q,previousQuestion}),signal:ac.signal});
      if (res.status === 401) {expireSession();return;}
      if (!res.ok) throw new Error(res.status===403?"Bạn không có quyền truy cập trợ lý.":`Máy chủ chưa xử lý được yêu cầu (${res.status}).`);
      const body = await res.json(); const reply = body.data as Reply;
      if (!body.success || typeof reply?.answer !== "string") throw new Error("Phản hồi máy chủ không hợp lệ.");
      if (pending.current !== ac) return;
      setMessages(old => [...old,{id:++serial.current,role:"assistant",text:reply.answer,sources:reply.sources,mode:reply.mode}]);
    } catch(e) {
      if(pending.current===ac)setError(ac.signal.aborted?"Máy chủ phản hồi quá lâu. Hãy thử lại.": e instanceof Error?e.message:"Không thể kết nối với máy chủ EduLMS.");
    } finally {window.clearTimeout(timer);if(pending.current===ac){pending.current=null;setBusy(false);}}
  }
  return <div className="flex flex-col h-[82vh] min-h-[460px] bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-700 overflow-hidden shadow-sm">
    <header className="flex items-center gap-3 border-b border-slate-200 dark:border-slate-700 px-5 py-4">
      <div className="bg-violet-600 rounded-xl p-3 text-white"><Bot className="w-6 h-6"/></div>
      <div className="flex-1"><h2 className="font-bold text-lg">EduLMS AI</h2><p className="text-xs text-slate-500">Trợ lý học vụ nội bộ · Mô hình NLP đã huấn luyện</p></div>
      <button onClick={reset} className="flex items-center gap-2 rounded-lg border px-3 py-2 text-sm hover:bg-violet-50 dark:hover:bg-slate-800"><Plus className="w-4 h-4"/> Cuộc trò chuyện mới</button>
    </header>
    <div className="flex-1 overflow-y-auto bg-slate-50 dark:bg-slate-950 px-4 py-6" aria-live="polite">
      <div className="max-w-4xl mx-auto space-y-5">
        {!messages.length && <div className="py-8"><div className="mx-auto w-14 h-14 flex items-center justify-center bg-violet-100 text-violet-600 rounded-2xl"><Sparkles className="w-7 h-7"/></div><h3 className="text-center text-xl font-bold mt-4">Hôm nay bạn cần hỗ trợ gì?</h3><p className="text-center text-sm text-slate-500 mt-2">Hỏi bằng tiếng Việt, có dấu hoặc không dấu. Trợ lý chỉ sử dụng thông tin trong EduLMS.</p><div className="grid grid-cols-1 sm:grid-cols-2 gap-3 mt-6">{suggestions[user.role].map((q,i)=>{const Icon=[GraduationCap,Sparkles,BookOpen,CalendarDays,CalendarDays,BookOpen,GraduationCap,Wallet][i%8];return <button key={q} onClick={()=>void send(q)} className="flex gap-3 items-center border rounded-xl p-4 text-left text-sm bg-white dark:bg-slate-900 hover:border-violet-500"><Icon className="w-5 h-5 text-violet-600 shrink-0"/>{q}</button>;})}</div></div>}
        {messages.map(m=><div key={m.id} className={`flex gap-3 ${m.role==="user"?"justify-end":"justify-start"}`}>
          {m.role==="assistant"&&<div className="shrink-0 w-8 h-8 rounded-lg bg-violet-600 text-white flex items-center justify-center"><Bot className="w-5 h-5"/></div>}
          <div className={`rounded-2xl px-4 py-3 max-w-[88%] text-sm ${m.role==="user"?"bg-violet-600 text-white":"bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700"}`}><Text value={m.text}/>{m.role==="assistant"&&<div className="mt-3 flex flex-wrap items-center gap-2 border-t pt-2 text-xs text-slate-500">{m.sources?.length?`Nguồn: ${m.sources.join(" · ")}`:"Hỗ trợ EduLMS"}<span className="ml-auto"/><button title="Sao chép" onClick={()=>void navigator.clipboard.writeText(m.text).catch(()=>setError("Không thể sao chép."))}><Copy className="w-4 h-4"/></button></div>}</div>
        </div>)}
        {busy&&<div className="text-sm text-violet-600 animate-pulse">Đang phân tích câu hỏi và truy xuất dữ liệu…</div>}
        {error&&<div role="alert" className="flex gap-2 items-start text-sm text-red-700 bg-red-50 rounded-xl p-3"><AlertCircle className="w-4 h-4 shrink-0"/>{error}<button className="ml-auto underline" onClick={()=>{const last=[...messages].reverse().find(m=>m.role==="user");if(last)setInput(last.text);setError("");}}>Thử lại</button></div>}
        <div ref={end}/>
      </div>
    </div>
    <form className="border-t px-4 py-3" onSubmit={e=>{e.preventDefault();void send(input);}}><div className="max-w-4xl mx-auto flex gap-2 items-end"><textarea rows={2} maxLength={1500} value={input} onChange={e=>setInput(e.target.value)} placeholder="Hỏi về điểm, GPA, lịch học, học phí…" className="flex-1 resize-none bg-slate-50 dark:bg-slate-800 border rounded-xl p-3 text-sm focus:outline-violet-500" onKeyDown={e=>{if(e.key==="Enter"&&!e.shiftKey&&!e.nativeEvent.isComposing){e.preventDefault();void send(input);}}}/><button disabled={busy||!input.trim()} type="submit" className="bg-violet-600 hover:bg-violet-700 disabled:opacity-40 text-white p-3 rounded-xl"><Send className="w-5 h-5"/></button></div><p className="text-center text-[11px] text-slate-500 mt-2">Dự báo là kịch bản tham khảo. Điểm chính thức do nhà trường công bố. Hội thoại chỉ giữ trong phiên mở trang.</p></form>
  </div>;
}
