import { useState, useEffect, useRef, useCallback } from "react";
import { AppUser, gradeAPI, scheduleAPI, GradeDTO, ScheduleSessionDTO, ExamScheduleDTO, BASE_URL, getToken } from "./services/api";
import { Bot, Plus, Send, Trash2, Clock } from "lucide-react";

// ─── HTTP helper ───────────────────────────────────────────────────────────────
function buildHeaders(): HeadersInit {
  const token = getToken();
  const h: Record<string, string> = { "Content-Type": "application/json" };
  if (token) h["Authorization"] = `Bearer ${token}`;
  return h;
}
async function handleResp<T>(res: Response): Promise<T> {
  if (!res.ok) { const e = await res.json().catch(() => ({ message: `Lỗi ${res.status}` })); throw new Error(e.message ?? "Lỗi"); }
  if (res.status === 204) return undefined as T;
  const b = await res.json();
  if (b && typeof b === "object" && "data" in b) return b.data as T;
  return b as T;
}
const http = {  get: <T,>(path: string) => fetch(`${BASE_URL}${path}`, { headers: buildHeaders() }).then(r => handleResp<T>(r)) };

// ─── Types ─────────────────────────────────────────────────────────────────────
interface AIMessage {
  id: string;
  role: "user" | "assistant";
  content: string;
  timestamp: string;
}

interface Conversation {
  id: string;
  title: string;
  messages: AIMessage[];
  createdAt: string;
}

interface AIContext {
  grades: GradeDTO[];
  schedule: ScheduleSessionDTO[];
  exams: ExamScheduleDTO[];
}

// ─── Knowledge Base ─────────────────────────────────────────────────────────────
const KNOWLEDGE: Record<string, string> = {
  "điều kiện tốt nghiệp": "Để tốt nghiệp, sinh viên cần tích lũy đủ số tín chỉ theo chương trình đào tạo (thường 120-140 TC), GPA tích lũy ≥ 2.0/4.0, không nợ môn học bắt buộc, hoàn thành học phần thể dục và giáo dục quốc phòng, không bị kỷ luật đình chỉ học tập.",
  "quy chế tín chỉ": "Hệ thống tín chỉ: 1 tín chỉ = 15 tiết lý thuyết hoặc 30 tiết thực hành. Sinh viên đăng ký tối thiểu 14 TC/học kỳ để được học bổng, tối đa 25 TC/học kỳ. Điểm <4.0 là trượt, phải học lại.",
  "cách tính gpa": "GPA = tổng(điểm chữ × số tín chỉ) / tổng tín chỉ tích lũy.\nThang điểm:\n• A (Xuất sắc): 8.5 – 10.0 → 4.0\n• B+ (Giỏi): 7.5 – 8.4 → 3.5\n• B (Khá): 6.5 – 7.4 → 3.0\n• C+ (Trung bình khá): 5.5 – 6.4 → 2.5\n• C (Trung bình): 4.5 – 5.4 → 2.0\n• D+ (Yếu): 3.5 – 4.4 → 1.5\n• D (Kém): 2.0 – 3.4 → 1.0\n• F (Không đạt): < 2.0 → 0",
  "học phí": "Học phí được tính theo số tín chỉ đăng ký. Mức học phí thông thường: 400.000 – 600.000 đ/TC. Hạn đóng học phí thường vào tuần 4-6 của học kỳ. Sinh viên nợ học phí sẽ bị khóa đăng ký học phần.",
  "đăng ký học phần": "Thời gian đăng ký học phần: theo lịch của phòng đào tạo, thường vào cuối học kỳ. Sinh viên đăng ký qua cổng thông tin. Ưu tiên đăng ký cho sinh viên có GPA cao. Không thể đăng ký nếu còn nợ học phí.",
  "cảnh báo học vụ": "Cảnh báo học vụ khi GPA học kỳ < 1.0 hoặc GPA tích lũy < 1.2 (năm 1), < 1.4 (năm 2), < 1.6 (năm 3), < 1.8 (năm 4+). Bị đình chỉ học nếu cảnh báo 2 học kỳ liên tiếp.",
  "miễn giảm học phí": "Diện được miễn giảm: sinh viên hộ nghèo (100%), cận nghèo (50%), dân tộc thiểu số vùng khó khăn (100%), sinh viên có hoàn cảnh đặc biệt (theo xét duyệt). Nộp hồ sơ tại phòng Công tác sinh viên.",
  "lịch học": "Lịch học xem tại mục 'Thời khóa biểu'. Mỗi tiết học 50 phút. Ca sáng: 7:00-11:50, Ca chiều: 12:30-17:10.",
  "xin nghỉ học": "Sinh viên được phép vắng tối đa 20% tổng số tiết. Vắng quá 20% sẽ bị cấm thi, điểm môn đó là F. Xin phép vắng qua giảng viên trực tiếp.",
};

const DAY_MAP: Record<string, number> = { "2": 1, "3": 2, "4": 3, "5": 4, "6": 5, "7": 6, "cn": 0 };
const TODAY_NAME = ["cn", "2", "3", "4", "5", "6", "7"][new Date().getDay()];

// ─── Response Engine ─────────────────────────────────────────────────────────────
function generateResponse(question: string, ctx: AIContext): string {
  const q = question.toLowerCase().trim();

  // GPA query
  if (q.includes("gpa") || q.includes("điểm trung bình") || q.includes("điểm tích lũy")) {
    const withGrades = ctx.grades.filter(g => g.diemTongKet != null && g.diemTongKet > 0);
    if (withGrades.length === 0) return "Bạn chưa có điểm nào được ghi nhận trong hệ thống.";
    // Calculate GPA (simplified: average of diemTongKet)
    const avg = withGrades.reduce((s, g) => s + (g.diemTongKet ?? 0), 0) / withGrades.length;
    let xl = "Xuất sắc";
    if (avg < 8.5) xl = "Giỏi";
    if (avg < 7.5) xl = "Khá";
    if (avg < 6.5) xl = "Trung bình khá";
    if (avg < 5.5) xl = "Trung bình";
    if (avg < 4.5) xl = "Yếu";
    return `**GPA của bạn (thang 10):** ${avg.toFixed(2)}\n**Xếp loại:** ${xl}\n**Số môn đã có điểm:** ${withGrades.length}\n\nCách tính GPA thang 4: xem tại "cách tính GPA" nếu cần giải thích chi tiết.`;
  }

  // Grade query for specific subject
  if (q.includes("điểm") && (q.includes("môn") || ctx.grades.some(g => g.maLHP && q.includes(g.maLHP.toLowerCase())))) {
    const matched = ctx.grades.find(g => g.maLHP && q.includes(g.maLHP.toLowerCase()));
    if (matched) {
      return `**Môn ${matched.maLHP}:**\n• Điểm quá trình: ${matched.diemQT ?? "—"}\n• Điểm thi: ${matched.diemThi ?? "—"}\n• Điểm tổng kết: ${matched.diemTongKet ?? "Chưa có"}\n• Xếp loại: ${matched.xepLoai ?? "—"}`;
    }
    const withGrades = ctx.grades.filter(g => g.diemTongKet != null);
    if (withGrades.length === 0) return "Bạn chưa có điểm nào được ghi nhận trong hệ thống. Điểm sẽ được cập nhật sau khi giảng viên nhập.";
    const list = withGrades.map(g => `• ${g.maLHP}: ${g.diemTongKet} (${g.xepLoai ?? "—"})`).join("\n");
    return `**Điểm các môn học của bạn:**\n${list}`;
  }

  // Schedule today
  if (q.includes("hôm nay") && (q.includes("học") || q.includes("lịch"))) {
    const todayIndex = new Date().getDay();
    const todaySessions = ctx.schedule.filter(s => {
      if (s.dayIndex !== undefined) return s.dayIndex === todayIndex;
      if (s.dayOfWeek) {
        const d = s.dayOfWeek.replace("Thứ ", "").toLowerCase();
        return DAY_MAP[d] === (todayIndex === 0 ? 0 : todayIndex);
      }
      return false;
    });
    if (todaySessions.length === 0) return "Hôm nay bạn không có lịch học. Tranh thủ ôn bài nhé!";
    const list = todaySessions.map(s => `• ${s.course ?? s.maLHP} — Phòng ${s.room ?? "?"}, tiết ${s.period ?? s.startTime}`).join("\n");
    return `**Lịch học hôm nay (${new Date().toLocaleDateString("vi-VN")}):**\n${list}`;
  }

  // Schedule general
  if (q.includes("lịch học") || q.includes("thời khóa biểu") || q.includes("học phần") && q.includes("lịch")) {
    if (ctx.schedule.length === 0) return "Bạn chưa có lịch học trong học kỳ này hoặc chưa đăng ký môn nào.";
    const list = ctx.schedule.slice(0, 8).map(s => `• ${s.course ?? s.maLHP} — ${s.dayOfWeek ?? "?"}, Tiết ${s.period ?? s.startTime}, Phòng ${s.room ?? "?"}`).join("\n");
    return `**Lịch học học kỳ này:**\n${list}${ctx.schedule.length > 8 ? `\n...(còn ${ctx.schedule.length - 8} môn khác, xem tại mục Thời khóa biểu)` : ""}`;
  }

  // Exams
  if (q.includes("thi") && (q.includes("lịch") || q.includes("khi nào") || q.includes("bao giờ") || q.includes("tuần"))) {
    if (ctx.exams.length === 0) return "Chưa có lịch thi nào được công bố. Theo dõi thông báo từ phòng đào tạo nhé!";
    const upcoming = ctx.exams
      .filter(e => e.date && new Date(e.date) >= new Date())
      .sort((a, b) => new Date(a.date!).getTime() - new Date(b.date!).getTime())
      .slice(0, 5);
    if (upcoming.length === 0) return "Không còn lịch thi nào sắp tới trong dữ liệu hiện tại.";
    const list = upcoming.map(e => `• ${e.course ?? e.maLHP} — ${new Date(e.date!).toLocaleDateString("vi-VN")}, ${e.time ?? "?"}, Phòng ${e.room ?? "?"}`).join("\n");
    return `**Lịch thi sắp tới:**\n${list}`;
  }

  // GPA warning
  if (q.includes("cảnh báo") || q.includes("học vụ") || q.includes("bị đình chỉ")) {
    return KNOWLEDGE["cảnh báo học vụ"];
  }

  // Suggestions / weak subjects
  if (q.includes("nên học") || q.includes("tư vấn") || q.includes("môn yếu") || q.includes("cải thiện")) {
    const weak = ctx.grades.filter(g => g.diemTongKet != null && g.diemTongKet < 6.5);
    if (weak.length === 0) return "Kết quả học tập của bạn khá tốt! Hãy tiếp tục duy trì và phấn đấu nâng cao GPA ở những môn còn chưa đạt mức A.";
    const list = weak.map(g => `• ${g.maLHP}: ${g.diemTongKet} điểm`).join("\n");
    return `**Các môn cần cải thiện:**\n${list}\n\nGợi ý: Ôn tập kỹ các môn dưới 6.5 điểm, tham khảo tài liệu trong mục Tài liệu học, và liên hệ giảng viên nếu cần hỗ trợ.`;
  }

  // Credits
  if (q.includes("tín chỉ") && (q.includes("thiếu") || q.includes("còn") || q.includes("tích lũy") || q.includes("đủ"))) {
    return "Để biết số tín chỉ tích lũy và còn thiếu, bạn xem tại mục **Dashboard** hoặc **Kết quả học tập**. Thông thường chương trình đào tạo yêu cầu 120-140 tín chỉ.";
  }

  // Graduation
  if (q.includes("tốt nghiệp")) return KNOWLEDGE["điều kiện tốt nghiệp"];
  if (q.includes("học phí") || q.includes("học phần") && q.includes("tiền")) return KNOWLEDGE["học phí"];
  if (q.includes("gpa") || q.includes("cách tính")) return KNOWLEDGE["cách tính gpa"];
  if (q.includes("đăng ký") && q.includes("học phần")) return KNOWLEDGE["đăng ký học phần"];
  if (q.includes("miễn") && q.includes("học phí")) return KNOWLEDGE["miễn giảm học phí"];
  if (q.includes("vắng") || q.includes("nghỉ")) return KNOWLEDGE["xin nghỉ học"];
  if (q.includes("tín chỉ") || q.includes("quy chế")) return KNOWLEDGE["quy chế tín chỉ"];

  // Greetings
  if (q.match(/^(xin chào|chào|hello|hi|hey)/)) return `Xin chào! Tôi là trợ lý AI của hệ thống Smart University. Tôi có thể giúp bạn:\n• Tra cứu điểm số và GPA\n• Xem lịch học, lịch thi\n• Tư vấn học tập\n• Giải đáp quy chế, học phí\n\nBạn muốn hỏi gì không?`;

  // Thanks
  if (q.includes("cảm ơn") || q.includes("thank")) return "Không có gì! Chúc bạn học tốt. Nếu cần hỏi thêm, tôi luôn ở đây hỗ trợ bạn nhé!";

  // Fallback
  return `Xin lỗi, tôi chưa có đủ thông tin để trả lời câu hỏi này một cách chính xác.\n\nBạn có thể thử hỏi về:\n• Điểm số của bạn\n• Lịch học hôm nay\n• Lịch thi\n• Điều kiện tốt nghiệp\n• Cách tính GPA\n• Học phí và miễn giảm`;
}

// ─── Simple markdown renderer ─────────────────────────────────────────────────
function renderMarkdown(text: string): React.ReactNode {
  const lines = text.split("\n");
  return lines.map((line, i) => {
    const bold = line.replace(/\*\*(.+?)\*\*/g, (_, t) => `<strong>${t}</strong>`);
    return (
      <span key={i}>
        <span dangerouslySetInnerHTML={{ __html: bold }} />
        {i < lines.length - 1 && <br />}
      </span>
    );
  });
}

// ─── LS helpers ───────────────────────────────────────────────────────────────
const LS_KEY = "ai_conversations";
function loadConversations(): Conversation[] {
  try { return JSON.parse(localStorage.getItem(LS_KEY) ?? "[]"); } catch { return []; }
}
function saveConversations(convs: Conversation[]) {
  localStorage.setItem(LS_KEY, JSON.stringify(convs.slice(0, 10)));
}

const SUGGESTED = ["Điểm của tôi như thế nào?", "Hôm nay học gì?", "Lịch thi tuần này?", "GPA của tôi là bao nhiêu?", "Còn thiếu bao nhiêu tín chỉ?"];

// ─── Component ────────────────────────────────────────────────────────────────
export function AIAssistant({ user }: { user: AppUser }) {
  const [conversations, setConversations] = useState<Conversation[]>(() => loadConversations());
  const [activeId, setActiveId] = useState<string | null>(() => loadConversations()[0]?.id ?? null);
  const [input, setInput] = useState("");
  const [isTyping, setIsTyping] = useState(false);
  const [ctx, setCtx] = useState<AIContext>({ grades: [], schedule: [], exams: [] });
  const messagesEndRef = useRef<HTMLDivElement>(null);

  // Load context
  useEffect(() => {
    Promise.allSettled([
      gradeAPI.getByStudent(user.refId),
      scheduleAPI.getMySchedule(),
      scheduleAPI.getMyExams(),
    ]).then(([g, s, e]) => {
      setCtx({
        grades: g.status === "fulfilled" ? g.value : [],
        schedule: s.status === "fulfilled" ? s.value : [],
        exams: e.status === "fulfilled" ? e.value : [],
      });
    });
  }, [user.refId]);

  // Auto-start with GPA warning if needed
  useEffect(() => {
    if (ctx.grades.length === 0) return;
    const withGrades = ctx.grades.filter(g => g.diemTongKet != null && g.diemTongKet > 0);
    if (withGrades.length === 0) return;
    const avg = withGrades.reduce((s, g) => s + (g.diemTongKet ?? 0), 0) / withGrades.length;
    if (avg < 5.0 && conversations.length === 0) {
      const warning = newConv();
      const warnMsg: AIMessage = { id: Date.now().toString(), role: "assistant", content: `⚠️ **Cảnh báo học vụ:** GPA của bạn đang ở mức ${avg.toFixed(2)}, thấp hơn mức an toàn (5.0). Nguy cơ bị cảnh báo học vụ. Hãy liên hệ cố vấn học tập ngay!`, timestamp: new Date().toISOString() };
      addMessage(warning.id, warnMsg);
    }
  }, [ctx.grades]);

  const activeConv = conversations.find(c => c.id === activeId);
  const messages = activeConv?.messages ?? [];

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, isTyping]);

  function newConv(): Conversation {
    const conv: Conversation = { id: Date.now().toString(), title: "Cuộc trò chuyện mới", messages: [], createdAt: new Date().toISOString() };
    setConversations(prev => {
      const updated = [conv, ...prev];
      saveConversations(updated);
      return updated;
    });
    setActiveId(conv.id);
    return conv;
  }

  function addMessage(convId: string, msg: AIMessage) {
    setConversations(prev => {
      const updated = prev.map(c => {
        if (c.id !== convId) return c;
        const msgs = [...c.messages, msg];
        const title = msgs.find(m => m.role === "user")?.content.slice(0, 40) ?? c.title;
        return { ...c, messages: msgs, title };
      });
      saveConversations(updated);
      return updated;
    });
  }

  const sendMessage = useCallback(async (text: string) => {
    const q = text.trim();
    if (!q) return;
    setInput("");

    let convId = activeId;
    if (!convId || !conversations.find(c => c.id === convId)) {
      const conv = newConv();
      convId = conv.id;
    }

    const userMsg: AIMessage = { id: `u_${Date.now()}`, role: "user", content: q, timestamp: new Date().toISOString() };
    addMessage(convId, userMsg);
    setIsTyping(true);

    // Simulate AI thinking delay
    await new Promise(r => setTimeout(r, 700 + Math.random() * 600));

    const answer = generateResponse(q, ctx);
    const aiMsg: AIMessage = { id: `a_${Date.now()}`, role: "assistant", content: answer, timestamp: new Date().toISOString() };
    addMessage(convId, aiMsg);
    setIsTyping(false);
  }, [activeId, conversations, ctx]);

  const deleteConv = (id: string) => {
    setConversations(prev => {
      const updated = prev.filter(c => c.id !== id);
      saveConversations(updated);
      return updated;
    });
    if (activeId === id) setActiveId(conversations.filter(c => c.id !== id)[0]?.id ?? null);
  };

  return (
    <div className="flex h-screen bg-slate-900">
      {/* Sidebar */}
      <div className="w-64 bg-slate-800 flex flex-col border-r border-slate-700 flex-shrink-0">
        <div className="p-4">
          <button onClick={() => newConv()} className="w-full flex items-center gap-2 bg-slate-700 hover:bg-slate-600 text-white px-4 py-2.5 rounded-xl text-sm font-medium transition-colors">
            <Plus className="w-4 h-4" /> Cuộc trò chuyện mới
          </button>
        </div>
        <div className="flex-1 overflow-y-auto px-3 pb-4">
          <p className="text-xs text-slate-500 px-2 mb-2 uppercase tracking-wide">Lịch sử</p>
          {conversations.length === 0 && <p className="text-xs text-slate-500 px-2">Chưa có cuộc trò chuyện</p>}
          {conversations.map(c => (
            <div key={c.id} className={`group flex items-center gap-2 px-3 py-2.5 rounded-lg mb-1 cursor-pointer transition-colors ${c.id === activeId ? "bg-slate-600 text-white" : "hover:bg-slate-700 text-slate-300"}`} onClick={() => setActiveId(c.id)}>
              <span className="flex-1 text-sm truncate">{c.title}</span>
              <button onClick={e => { e.stopPropagation(); deleteConv(c.id); }} className="opacity-0 group-hover:opacity-100 text-slate-400 hover:text-red-400 transition-opacity">
                <Trash2 className="w-3.5 h-3.5" />
              </button>
            </div>
          ))}
        </div>
        <div className="p-4 border-t border-slate-700">
          <div className="flex items-center gap-2">
            <Bot className="w-8 h-8 text-violet-400 bg-violet-900 rounded-full p-1.5" />
            <div>
              <p className="text-sm text-white font-medium">AI Assistant</p>
              <p className="text-xs text-slate-400">Smart University</p>
            </div>
          </div>
        </div>
      </div>

      {/* Chat area */}
      <div className="flex-1 flex flex-col">
        {/* Messages */}
        <div className="flex-1 overflow-y-auto p-6 space-y-4">
          {messages.length === 0 && (
            <div className="flex flex-col items-center justify-center h-full text-center">
              <div className="w-16 h-16 bg-violet-600 rounded-2xl flex items-center justify-center mb-4">
                <Bot className="w-8 h-8 text-white" />
              </div>
              <h2 className="text-xl font-semibold text-white mb-2">Trợ lý AI của bạn</h2>
              <p className="text-slate-400 mb-8 max-w-md">Tôi có thể giúp bạn tra cứu điểm, lịch học, lịch thi và tư vấn học tập. Hãy thử hỏi!</p>
              <div className="flex flex-wrap gap-2 justify-center max-w-lg">
                {SUGGESTED.map(s => (
                  <button key={s} onClick={() => sendMessage(s)} className="bg-slate-800 hover:bg-slate-700 border border-slate-700 text-slate-300 px-4 py-2 rounded-full text-sm transition-colors">
                    {s}
                  </button>
                ))}
              </div>
            </div>
          )}

          {messages.map(msg => (
            <div key={msg.id} className={`flex gap-3 ${msg.role === "user" ? "flex-row-reverse" : "flex-row"}`}>
              {msg.role === "assistant" && (
                <div className="w-8 h-8 bg-violet-600 rounded-full flex items-center justify-center flex-shrink-0 mt-1">
                  <Bot className="w-4 h-4 text-white" />
                </div>
              )}
              <div className={`max-w-2xl rounded-2xl px-4 py-3 text-sm leading-relaxed ${msg.role === "user" ? "bg-violet-600 text-white rounded-tr-sm" : "bg-slate-800 text-slate-100 rounded-tl-sm"}`}>
                <div>{renderMarkdown(msg.content)}</div>
                <div className={`flex items-center gap-1 mt-2 text-xs ${msg.role === "user" ? "text-violet-200 justify-end" : "text-slate-500"}`}>
                  <Clock className="w-3 h-3" />
                  {new Date(msg.timestamp).toLocaleTimeString("vi-VN", { hour: "2-digit", minute: "2-digit" })}
                </div>
              </div>
            </div>
          ))}

          {isTyping && (
            <div className="flex gap-3">
              <div className="w-8 h-8 bg-violet-600 rounded-full flex items-center justify-center flex-shrink-0">
                <Bot className="w-4 h-4 text-white" />
              </div>
              <div className="bg-slate-800 rounded-2xl rounded-tl-sm px-4 py-3">
                <div className="flex items-center gap-1 text-slate-400">
                  <span className="animate-bounce">●</span>
                  <span className="animate-bounce" style={{ animationDelay: "0.15s" }}>●</span>
                  <span className="animate-bounce" style={{ animationDelay: "0.3s" }}>●</span>
                  <span className="text-xs ml-2">đang suy nghĩ</span>
                </div>
              </div>
            </div>
          )}
          <div ref={messagesEndRef} />
        </div>

        {/* Suggested chips (only when has messages) */}
        {messages.length > 0 && messages.length < 3 && (
          <div className="px-6 pb-2 flex gap-2 flex-wrap">
            {SUGGESTED.slice(0, 3).map(s => (
              <button key={s} onClick={() => sendMessage(s)} className="bg-slate-800 hover:bg-slate-700 border border-slate-700 text-slate-400 px-3 py-1.5 rounded-full text-xs transition-colors">
                {s}
              </button>
            ))}
          </div>
        )}

        {/* Input */}
        <div className="p-4 border-t border-slate-700">
          <div className="flex gap-3 bg-slate-800 rounded-2xl border border-slate-700 focus-within:border-violet-500 transition-colors p-2">
            <textarea
              value={input}
              onChange={e => setInput(e.target.value)}
              onKeyDown={e => {
                if (e.key === "Enter" && !e.shiftKey) {
                  e.preventDefault();
                  sendMessage(input);
                }
              }}
              placeholder="Nhập câu hỏi... (Enter để gửi, Shift+Enter xuống dòng)"
              rows={1}
              className="flex-1 bg-transparent text-slate-100 text-sm resize-none focus:outline-none placeholder-slate-500 px-2 py-1 max-h-32"
              style={{ overflowY: "auto" }}
            />
            <button
              onClick={() => sendMessage(input)}
              disabled={!input.trim() || isTyping}
              className="bg-violet-600 hover:bg-violet-700 disabled:opacity-40 disabled:cursor-not-allowed text-white rounded-xl p-2.5 transition-colors flex-shrink-0"
            >
              <Send className="w-4 h-4" />
            </button>
          </div>
          <p className="text-center text-xs text-slate-600 mt-2">AI có thể mắc lỗi. Kiểm tra thông tin quan trọng tại cổng thông tin chính thức.</p>
        </div>
      </div>
    </div>
  );
}
