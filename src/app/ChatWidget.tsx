import { useState, useEffect, useRef } from "react";
import {
  MessageCircle, X, Send, ChevronDown, Bot, User as UserIcon,
  CheckCircle, Inbox, Search, Trash2, RefreshCw, ChevronUp,
  PhoneCall, LifeBuoy, Plus, Edit3, Save, UserCheck
} from "lucide-react";
import { toast } from "sonner";
import type { AppUser } from "./services/api";

// ─── Types ────────────────────────────────────────────────────────────────────

type MessageSender = "user" | "bot" | "teacher" | "training";
type TicketStatus = "open" | "bot_answered" | "escalated_teacher" | "escalated_training" | "resolved" | "closed";
type EscalateTarget = "teacher" | "training" | null;

interface ChatMessage {
  id: string;
  sender: MessageSender;
  senderName: string;
  text: string;
  timestamp: string;
  isBot?: boolean;
}

interface ChatTicket {
  id: string;
  studentId: string;
  studentName: string;
  subject: string;
  status: TicketStatus;
  escalateTo: EscalateTarget;
  assignedTo?: string;
  createdAt: string;
  updatedAt: string;
  messages: ChatMessage[];
  category: string;
  priority: "low" | "medium" | "high";
  unreadByStaff: number;
  unreadByStudent: number;
}

interface AutoReply {
  id: string;
  keywords: string[];
  reply: string;
  category: string;
  escalate: EscalateTarget;
}

// ─── Storage Helpers ──────────────────────────────────────────────────────────

function loadTickets(): ChatTicket[] {
  try { return JSON.parse(localStorage.getItem("chat_tickets") || "[]"); } catch { return []; }
}
function saveTickets(tickets: ChatTicket[]) {
  localStorage.setItem("chat_tickets", JSON.stringify(tickets));
}
function loadAutoReplies(): AutoReply[] {
  const saved = localStorage.getItem("chat_autoreplies");
  if (saved) { try { return JSON.parse(saved); } catch {} }
  return DEFAULT_AUTO_REPLIES;
}
function saveAutoReplies(replies: AutoReply[]) {
  localStorage.setItem("chat_autoreplies", JSON.stringify(replies));
}

function nowISO() { return new Date().toISOString(); }
function uid() { return Math.random().toString(36).slice(2, 10); }
function fmtTime(iso: string) {
  const d = new Date(iso);
  return d.toLocaleTimeString("vi-VN", { hour: "2-digit", minute: "2-digit" });
}
function fmtDate(iso: string) {
  const d = new Date(iso);
  return d.toLocaleDateString("vi-VN", { day: "2-digit", month: "2-digit", year: "numeric" });
}

// ─── Default Auto-Replies ─────────────────────────────────────────────────────

const DEFAULT_AUTO_REPLIES: AutoReply[] = [
  {
    id: "ar1",
    keywords: ["thời khóa biểu", "lịch học", "lịch giảng"],
    reply: "Thời khóa biểu được hiển thị trên trang **Thời khóa biểu** trong menu bên trái. Nếu bạn không thấy lịch học, có thể bạn chưa đăng ký học phần cho học kỳ này.",
    category: "Lịch học",
    escalate: null,
  },
  {
    id: "ar2",
    keywords: ["đăng ký học phần", "đăng ký môn", "mở đăng ký", "thời hạn đăng ký"],
    reply: "Đăng ký học phần được thực hiện tại trang **Đăng ký HP** trong menu. Thời gian đăng ký do Phòng Đào tạo quy định theo từng học kỳ. Nếu ngoài thời hạn đăng ký, bạn cần liên hệ Phòng Đào tạo.",
    category: "Đăng ký HP",
    escalate: null,
  },
  {
    id: "ar3",
    keywords: ["điểm", "bảng điểm", "kết quả học tập", "điểm trung bình", "gpa"],
    reply: "Bảng điểm của bạn được xem tại trang **Bảng điểm** hoặc **Kết quả học tập** trong menu. Điểm được nhập bởi giảng viên sau khi kết thúc học kỳ.",
    category: "Điểm số",
    escalate: null,
  },
  {
    id: "ar4",
    keywords: ["điểm sai", "sai điểm", "phúc khảo", "phúc tra"],
    reply: "Nếu bạn cho rằng điểm bị sai, vui lòng cung cấp thêm thông tin (mã học phần, điểm hiện tại, điểm bạn cho là đúng). Tôi sẽ chuyển câu hỏi này đến **giảng viên phụ trách môn** để xem xét.",
    category: "Điểm số",
    escalate: "teacher",
  },
  {
    id: "ar5",
    keywords: ["học phí", "đóng tiền", "miễn giảm", "hỗ trợ tài chính", "học bổng"],
    reply: "Các vấn đề liên quan đến học phí và học bổng thuộc phạm vi **Phòng Đào tạo / Phòng Tài vụ**. Tôi sẽ chuyển câu hỏi này đến Phòng Đào tạo để được hỗ trợ.",
    category: "Tài chính",
    escalate: "training",
  },
  {
    id: "ar6",
    keywords: ["lịch thi", "thi cuối kỳ", "phòng thi", "ca thi"],
    reply: "Lịch thi được xem tại trang **Lịch thi** trong menu. Lịch được Phòng Đào tạo công bố trước ngày thi tối thiểu 2 tuần.",
    category: "Lịch thi",
    escalate: null,
  },
  {
    id: "ar7",
    keywords: ["cảnh báo học tập", "bị cảnh báo", "đình chỉ", "thôi học"],
    reply: "Cảnh báo học tập được áp dụng khi điểm TB tích lũy < 2.0. Để biết thêm chi tiết hoặc làm đơn phúc đề, bạn cần liên hệ **Phòng Đào tạo**. Tôi sẽ chuyển câu hỏi này.",
    category: "Học tập",
    escalate: "training",
  },
  {
    id: "ar8",
    keywords: ["xin nghỉ", "nghỉ học", "vắng mặt", "phép"],
    reply: "Để xin nghỉ, bạn cần liên hệ trực tiếp **giảng viên phụ trách lớp học phần** qua email hoặc gặp trực tiếp. Tôi sẽ kết nối bạn với giảng viên.",
    category: "Điểm danh",
    escalate: "teacher",
  },
  {
    id: "ar9",
    keywords: ["mật khẩu", "đổi mật khẩu", "quên mật khẩu", "tài khoản"],
    reply: "Bạn có thể đổi mật khẩu tại **Hồ sơ cá nhân** → tab **Bảo mật**. Nếu bạn quên mật khẩu và không thể đăng nhập, hãy liên hệ Phòng Đào tạo để được cấp lại.",
    category: "Tài khoản",
    escalate: null,
  },
  {
    id: "ar10",
    keywords: ["tốt nghiệp", "xét tốt nghiệp", "bằng tốt nghiệp", "điều kiện tốt nghiệp"],
    reply: "Điều kiện xét tốt nghiệp: Tích lũy đủ 130 tín chỉ (hoặc theo chương trình đào tạo), GPA tích lũy ≥ 2.0, không bị kỷ luật. Chi tiết xin liên hệ **Phòng Đào tạo**.",
    category: "Tốt nghiệp",
    escalate: "training",
  },
];

// ─── Auto-Respond Engine ──────────────────────────────────────────────────────

function findAutoReply(text: string, replies: AutoReply[]): AutoReply | null {
  const lower = text.toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();
  for (const r of replies) {
    for (const kw of r.keywords) {
      const kwNorm = kw.toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();
      if (lower.includes(kwNorm)) return r;
    }
  }
  return null;
}

const FALLBACK_REPLY = "Tôi chưa có câu trả lời cho câu hỏi này. Tôi sẽ chuyển câu hỏi của bạn đến **giảng viên hoặc Phòng Đào tạo** để được hỗ trợ sớm nhất. Vui lòng đợi phản hồi trong vòng 1-2 ngày làm việc.";

// ─── Status Badge ─────────────────────────────────────────────────────────────

function StatusBadge({ status }: { status: TicketStatus }) {
  const map: Record<TicketStatus, { label: string; cls: string }> = {
    open: { label: "Đang xử lý", cls: "bg-blue-100 text-blue-700" },
    bot_answered: { label: "Bot trả lời", cls: "bg-violet-100 text-violet-700" },
    escalated_teacher: { label: "→ Giảng viên", cls: "bg-amber-100 text-amber-700" },
    escalated_training: { label: "→ Phòng ĐT", cls: "bg-orange-100 text-orange-700" },
    resolved: { label: "Đã giải quyết", cls: "bg-emerald-100 text-emerald-700" },
    closed: { label: "Đã đóng", cls: "bg-gray-100 text-gray-600" },
  };
  const { label, cls } = map[status];
  return <span className={`px-2 py-0.5 rounded-full text-[10px] font-semibold ${cls}`}>{label}</span>;
}

// ─── STUDENT CHAT WIDGET ──────────────────────────────────────────────────────

export function StudentChatWidget({ user }: { user: AppUser }) {
  const [open, setOpen] = useState(false);
  const [minimized, setMinimized] = useState(false);
  const [tickets, setTickets] = useState<ChatTicket[]>(loadTickets);
  const [autoReplies] = useState<AutoReply[]>(loadAutoReplies);

  // My tickets
  const myTickets = tickets.filter(t => t.studentId === user.refId);
  const [activeTicketId, setActiveTicketId] = useState<string | null>(null);
  const activeTicket = myTickets.find(t => t.id === activeTicketId) ?? myTickets[0] ?? null;

  const [input, setInput] = useState("");
  const [subject, setSubject] = useState("");
  const [view, setView] = useState<"list" | "chat" | "new">("list");
  const bottomRef = useRef<HTMLDivElement>(null);

  const unreadTotal = myTickets.reduce((a, t) => a + t.unreadByStudent, 0);

  useEffect(() => {
    if (open && bottomRef.current) bottomRef.current.scrollIntoView({ behavior: "smooth" });
  }, [activeTicket?.messages.length, open]);

  // Poll for updates every 5s
  useEffect(() => {
    const interval = setInterval(() => {
      setTickets(loadTickets());
    }, 5000);
    return () => clearInterval(interval);
  }, []);

  const refresh = () => {
    const fresh = loadTickets();
    setTickets(fresh);
  };

  const startNewTicket = () => {
    setSubject("");
    setInput("");
    setView("new");
  };

  const createTicket = () => {
    if (!subject.trim() || !input.trim()) { toast.error("Vui lòng nhập chủ đề và câu hỏi"); return; }

    const userMsg: ChatMessage = {
      id: uid(), sender: "user", senderName: user.name ?? user.username,
      text: input.trim(), timestamp: nowISO(),
    };

    const reply = findAutoReply(input, autoReplies);
    const botMsg: ChatMessage = {
      id: uid(), sender: "bot", senderName: "Hỗ trợ tự động",
      text: reply?.reply ?? FALLBACK_REPLY,
      timestamp: nowISO(), isBot: true,
    };

    let status: TicketStatus = reply ? "bot_answered" : "escalated_teacher";
    let escalateTo: EscalateTarget = reply?.escalate ?? "teacher";
    if (reply && !reply.escalate) { status = "bot_answered"; escalateTo = null; }

    const escalateMsg: ChatMessage | null = escalateTo ? {
      id: uid(), sender: "bot", senderName: "Hệ thống",
      text: escalateTo === "teacher"
        ? "⚡ Câu hỏi đã được chuyển đến **giảng viên phụ trách** để hỗ trợ thêm."
        : "⚡ Câu hỏi đã được chuyển đến **Phòng Đào tạo** để hỗ trợ.",
      timestamp: nowISO(), isBot: true,
    } : null;

    const ticket: ChatTicket = {
      id: uid(), studentId: user.refId, studentName: user.name ?? user.username,
      subject: subject.trim(), status, escalateTo,
      createdAt: nowISO(), updatedAt: nowISO(),
      messages: [userMsg, botMsg, ...(escalateMsg ? [escalateMsg] : [])],
      category: reply?.category ?? "Khác",
      priority: "medium",
      unreadByStaff: escalateTo ? 1 : 0,
      unreadByStudent: 0,
    };

    const all = [...loadTickets(), ticket];
    saveTickets(all);
    setTickets(all);
    setActiveTicketId(ticket.id);
    setView("chat");
    setInput("");
    toast.success("Câu hỏi đã được gửi!");
  };

  const sendReply = () => {
    if (!input.trim() || !activeTicket) return;
    const msg: ChatMessage = {
      id: uid(), sender: "user", senderName: user.name ?? user.username,
      text: input.trim(), timestamp: nowISO(),
    };
    const all = loadTickets().map(t => t.id === activeTicket.id
      ? { ...t, messages: [...t.messages, msg], updatedAt: nowISO(), unreadByStaff: t.unreadByStaff + 1, unreadByStudent: 0 }
      : t
    );
    saveTickets(all);
    setTickets(all);
    setInput("");
  };

  const closeTicket = (id: string) => {
    const all = loadTickets().map(t => t.id === id ? { ...t, status: "closed" as TicketStatus } : t);
    saveTickets(all);
    setTickets(all);
    setView("list");
  };

  // Mark unread when opening ticket
  const openTicket = (id: string) => {
    const all = loadTickets().map(t => t.id === id ? { ...t, unreadByStudent: 0 } : t);
    saveTickets(all);
    setTickets(all);
    setActiveTicketId(id);
    setView("chat");
  };

  if (!open) {
    return (
      <button
        onClick={() => setOpen(true)}
        className="fixed bottom-6 right-6 w-14 h-14 bg-gradient-to-br from-violet-600 to-purple-700 rounded-full shadow-xl shadow-violet-900/40 flex items-center justify-center hover:scale-105 transition-all z-50"
      >
        <MessageCircle className="w-6 h-6 text-white" />
        {unreadTotal > 0 && (
          <span className="absolute -top-1 -right-1 w-5 h-5 bg-rose-500 rounded-full flex items-center justify-center text-white text-[10px] font-bold">
            {unreadTotal > 9 ? "9+" : unreadTotal}
          </span>
        )}
      </button>
    );
  }

  return (
    <div className="fixed bottom-6 right-6 z-50 flex flex-col" style={{ width: 360, maxHeight: minimized ? 52 : 520 }}>
      {/* Header */}
      <div
        className="flex items-center justify-between px-4 py-3 bg-gradient-to-r from-violet-600 to-purple-700 rounded-t-2xl cursor-pointer"
        onClick={() => setMinimized(m => !m)}
      >
        <div className="flex items-center gap-2">
          <LifeBuoy className="w-4 h-4 text-white" />
          <span className="text-white font-semibold text-sm">Hỗ trợ sinh viên</span>
          {unreadTotal > 0 && (
            <span className="bg-rose-500 text-white text-[10px] font-bold px-1.5 py-0.5 rounded-full">{unreadTotal}</span>
          )}
        </div>
        <div className="flex items-center gap-1">
          {minimized ? <ChevronUp className="w-4 h-4 text-white" /> : <ChevronDown className="w-4 h-4 text-white" />}
          <button onClick={e => { e.stopPropagation(); setOpen(false); }} className="ml-1 text-white/70 hover:text-white transition-colors">
            <X className="w-4 h-4" />
          </button>
        </div>
      </div>

      {!minimized && (
        <div className="flex-1 flex flex-col bg-white border border-t-0 border-border rounded-b-2xl shadow-2xl overflow-hidden">
          {/* List view */}
          {view === "list" && (
            <>
              <div className="p-3 border-b border-border flex items-center justify-between">
                <span className="text-sm font-semibold text-foreground">Câu hỏi của tôi</span>
                <button onClick={startNewTicket} className="flex items-center gap-1 px-2.5 py-1.5 bg-violet-600 text-white rounded-lg text-xs font-medium hover:bg-violet-700 transition-colors">
                  <Plus className="w-3 h-3" /> Câu hỏi mới
                </button>
              </div>
              <div className="flex-1 overflow-y-auto">
                {myTickets.length === 0 ? (
                  <div className="flex flex-col items-center justify-center h-full py-12 text-center px-4">
                    <MessageCircle className="w-10 h-10 text-muted-foreground/40 mb-3" />
                    <p className="text-sm text-muted-foreground">Chưa có câu hỏi nào</p>
                    <p className="text-xs text-muted-foreground/70 mt-1">Nhấn "Câu hỏi mới" để bắt đầu</p>
                  </div>
                ) : (
                  myTickets.slice().reverse().map(t => (
                    <div
                      key={t.id}
                      onClick={() => openTicket(t.id)}
                      className="flex items-start gap-3 px-3 py-3 border-b border-border hover:bg-muted/30 cursor-pointer transition-colors"
                    >
                      <div className="w-8 h-8 rounded-full bg-violet-100 flex items-center justify-center shrink-0 mt-0.5">
                        <Bot className="w-4 h-4 text-violet-600" />
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-1.5 mb-0.5">
                          <p className="text-xs font-semibold text-foreground truncate">{t.subject}</p>
                          {t.unreadByStudent > 0 && (
                            <span className="w-2 h-2 bg-rose-500 rounded-full shrink-0" />
                          )}
                        </div>
                        <p className="text-[11px] text-muted-foreground truncate">
                          {t.messages[t.messages.length - 1]?.text.replace(/\*\*/g, "")}
                        </p>
                        <div className="flex items-center gap-2 mt-1">
                          <StatusBadge status={t.status} />
                          <span className="text-[10px] text-muted-foreground">{fmtDate(t.updatedAt)}</span>
                        </div>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </>
          )}

          {/* New ticket form */}
          {view === "new" && (
            <>
              <div className="p-3 border-b border-border flex items-center gap-2">
                <button onClick={() => setView("list")} className="text-muted-foreground hover:text-foreground transition-colors">
                  <ChevronDown className="w-4 h-4 rotate-90" />
                </button>
                <span className="text-sm font-semibold text-foreground">Câu hỏi mới</span>
              </div>
              <div className="flex-1 p-3 space-y-3 overflow-y-auto">
                <div>
                  <label className="text-xs font-medium text-foreground block mb-1">Chủ đề</label>
                  <input
                    value={subject}
                    onChange={e => setSubject(e.target.value)}
                    placeholder="Ví dụ: Hỏi về điểm môn CNTT01..."
                    className="w-full px-3 py-2 border border-border rounded-lg text-sm outline-none focus:ring-2 focus:ring-violet-500/20 focus:border-violet-500 transition-all"
                  />
                </div>
                <div>
                  <label className="text-xs font-medium text-foreground block mb-1">Câu hỏi của bạn</label>
                  <textarea
                    value={input}
                    onChange={e => setInput(e.target.value)}
                    placeholder="Nhập câu hỏi chi tiết..."
                    rows={4}
                    className="w-full px-3 py-2 border border-border rounded-lg text-sm outline-none focus:ring-2 focus:ring-violet-500/20 focus:border-violet-500 transition-all resize-none"
                  />
                </div>
                <div className="bg-blue-50 border border-blue-200 rounded-lg p-2.5">
                  <div className="flex items-center gap-1.5 mb-1">
                    <Bot className="w-3.5 h-3.5 text-blue-600" />
                    <span className="text-[11px] font-semibold text-blue-700">Trợ lý tự động</span>
                  </div>
                  <p className="text-[11px] text-blue-600">Hệ thống sẽ tự trả lời các câu hỏi phổ biến. Nếu cần, câu hỏi sẽ được chuyển đến giảng viên hoặc Phòng Đào tạo.</p>
                </div>
              </div>
              <div className="p-3 border-t border-border">
                <button
                  onClick={createTicket}
                  className="w-full py-2 bg-violet-600 hover:bg-violet-700 text-white rounded-lg text-sm font-medium transition-colors flex items-center justify-center gap-2"
                >
                  <Send className="w-4 h-4" /> Gửi câu hỏi
                </button>
              </div>
            </>
          )}

          {/* Chat view */}
          {view === "chat" && activeTicket && (
            <>
              <div className="p-3 border-b border-border flex items-center gap-2">
                <button onClick={() => setView("list")} className="text-muted-foreground hover:text-foreground transition-colors">
                  <ChevronDown className="w-4 h-4 rotate-90" />
                </button>
                <div className="flex-1 min-w-0">
                  <p className="text-xs font-semibold text-foreground truncate">{activeTicket.subject}</p>
                  <StatusBadge status={activeTicket.status} />
                </div>
                {activeTicket.status !== "closed" && activeTicket.status !== "resolved" && (
                  <button onClick={() => closeTicket(activeTicket.id)} className="text-[10px] text-muted-foreground hover:text-foreground border border-border px-2 py-1 rounded transition-colors">
                    Đóng
                  </button>
                )}
              </div>
              <div className="flex-1 overflow-y-auto p-3 space-y-3">
                {activeTicket.messages.map(msg => (
                  <ChatBubble key={msg.id} msg={msg} isMe={msg.sender === "user"} />
                ))}
                <div ref={bottomRef} />
              </div>
              {activeTicket.status !== "closed" && (
                <div className="p-3 border-t border-border flex items-center gap-2">
                  <input
                    value={input}
                    onChange={e => setInput(e.target.value)}
                    onKeyDown={e => { if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); sendReply(); } }}
                    placeholder="Nhập thêm câu hỏi..."
                    className="flex-1 px-3 py-2 border border-border rounded-lg text-sm outline-none focus:ring-2 focus:ring-violet-500/20 focus:border-violet-500 transition-all"
                  />
                  <button
                    onClick={sendReply}
                    disabled={!input.trim()}
                    className="w-9 h-9 bg-violet-600 hover:bg-violet-700 disabled:opacity-40 text-white rounded-lg flex items-center justify-center transition-colors"
                  >
                    <Send className="w-4 h-4" />
                  </button>
                </div>
              )}
            </>
          )}
        </div>
      )}
    </div>
  );
}

// ─── Chat Bubble ──────────────────────────────────────────────────────────────

function ChatBubble({ msg, isMe }: { msg: ChatMessage; isMe: boolean }) {
  const isBot = msg.isBot || msg.sender === "bot";
  return (
    <div className={`flex gap-2 ${isMe ? "flex-row-reverse" : "flex-row"}`}>
      <div className={`w-7 h-7 rounded-full flex items-center justify-center shrink-0 mt-0.5 ${
        isMe ? "bg-violet-600" : isBot ? "bg-gray-200" : msg.sender === "teacher" ? "bg-emerald-100" : "bg-blue-100"
      }`}>
        {isMe ? <UserIcon className="w-3.5 h-3.5 text-white" /> : isBot ? <Bot className="w-3.5 h-3.5 text-gray-600" /> :
          msg.sender === "teacher" ? <UserCheck className="w-3.5 h-3.5 text-emerald-600" /> : <PhoneCall className="w-3.5 h-3.5 text-blue-600" />}
      </div>
      <div className={`max-w-[75%] ${isMe ? "items-end" : "items-start"} flex flex-col`}>
        <span className="text-[10px] text-muted-foreground mb-1">{msg.senderName} · {fmtTime(msg.timestamp)}</span>
        <div className={`px-3 py-2 rounded-2xl text-xs leading-relaxed ${
          isMe
            ? "bg-violet-600 text-white rounded-tr-sm"
            : isBot
            ? "bg-gray-100 text-foreground rounded-tl-sm"
            : msg.sender === "teacher"
            ? "bg-emerald-50 border border-emerald-200 text-foreground rounded-tl-sm"
            : "bg-blue-50 border border-blue-200 text-foreground rounded-tl-sm"
        }`}>
          {msg.text.split(/\*\*(.*?)\*\*/).map((part, i) =>
            i % 2 === 1 ? <strong key={i}>{part}</strong> : part
          )}
        </div>
      </div>
    </div>
  );
}

// ─── TEACHER CHAT INBOX ───────────────────────────────────────────────────────

export function TeacherChatInbox({ user }: { user: AppUser }) {
  const [tickets, setTickets] = useState<ChatTicket[]>(loadTickets);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [reply, setReply] = useState("");
  const [filter, setFilter] = useState<"all" | "mine" | "unread">("all");
  const [search, setSearch] = useState("");
  const bottomRef = useRef<HTMLDivElement>(null);

  // Teacher sees: escalated_teacher or escalated_training (if training role)
  const myQueue = tickets.filter(t =>
    t.status === "escalated_teacher" || t.status === "escalated_training"
  );

  const filtered = myQueue.filter(t => {
    if (filter === "unread" && t.unreadByStaff === 0) return false;
    if (search && !t.subject.toLowerCase().includes(search.toLowerCase()) &&
        !t.studentName.toLowerCase().includes(search.toLowerCase())) return false;
    return true;
  });

  const selected = tickets.find(t => t.id === selectedId);

  useEffect(() => {
    const interval = setInterval(() => setTickets(loadTickets()), 3000);
    return () => clearInterval(interval);
  }, []);

  useEffect(() => {
    if (bottomRef.current) bottomRef.current.scrollIntoView({ behavior: "smooth" });
  }, [selected?.messages.length]);

  const openTicket = (id: string) => {
    const all = loadTickets().map(t => t.id === id ? { ...t, unreadByStaff: 0 } : t);
    saveTickets(all);
    setTickets(all);
    setSelectedId(id);
  };

  const sendReply = () => {
    if (!reply.trim() || !selected) return;
    const msg: ChatMessage = {
      id: uid(), sender: "teacher", senderName: user.name ?? user.username,
      text: reply.trim(), timestamp: nowISO(),
    };
    const all = loadTickets().map(t => t.id === selected.id
      ? { ...t, messages: [...t.messages, msg], updatedAt: nowISO(), unreadByStudent: t.unreadByStudent + 1, status: "open" as TicketStatus }
      : t
    );
    saveTickets(all);
    setTickets(all);
    setReply("");
    toast.success("Đã gửi phản hồi đến sinh viên");
  };

  const resolveTicket = (id: string) => {
    const resolvedMsg: ChatMessage = {
      id: uid(), sender: "bot", senderName: "Hệ thống",
      text: "✅ Câu hỏi đã được đánh dấu **Đã giải quyết** bởi giảng viên.",
      timestamp: nowISO(), isBot: true,
    };
    const all = loadTickets().map(t => t.id === id
      ? { ...t, status: "resolved" as TicketStatus, messages: [...t.messages, resolvedMsg], unreadByStudent: t.unreadByStudent + 1 }
      : t
    );
    saveTickets(all);
    setTickets(all);
    toast.success("Đã đánh dấu giải quyết");
  };

  const totalUnread = myQueue.reduce((a, t) => a + t.unreadByStaff, 0);

  return (
    <div className="h-[calc(100vh-120px)] flex rounded-xl border border-border overflow-hidden bg-card">
      {/* Sidebar */}
      <div className="w-72 shrink-0 flex flex-col border-r border-border">
        <div className="p-4 border-b border-border">
          <div className="flex items-center justify-between mb-3">
            <h2 className="font-semibold text-foreground" style={{ fontSize: "14px" }}>Hộp thư hỗ trợ</h2>
            {totalUnread > 0 && (
              <span className="bg-rose-500 text-white text-[10px] font-bold px-1.5 py-0.5 rounded-full">{totalUnread}</span>
            )}
          </div>
          <div className="relative mb-2">
            <Search className="w-3.5 h-3.5 text-muted-foreground absolute left-2.5 top-1/2 -translate-y-1/2" />
            <input
              value={search}
              onChange={e => setSearch(e.target.value)}
              placeholder="Tìm theo tên, chủ đề..."
              className="w-full pl-8 pr-3 py-1.5 border border-border rounded-lg text-xs outline-none focus:ring-2 focus:ring-violet-500/20 focus:border-violet-500 transition-all"
            />
          </div>
          <div className="flex gap-1">
            {(["all", "mine", "unread"] as const).map(f => (
              <button
                key={f}
                onClick={() => setFilter(f)}
                className={`flex-1 py-1 rounded-lg text-[10px] font-medium transition-colors ${filter === f ? "bg-violet-600 text-white" : "bg-muted/50 text-muted-foreground hover:bg-muted"}`}
              >
                {f === "all" ? "Tất cả" : f === "mine" ? "Của tôi" : "Chưa đọc"}
              </button>
            ))}
          </div>
        </div>

        <div className="flex-1 overflow-y-auto">
          {filtered.length === 0 ? (
            <div className="flex flex-col items-center justify-center h-32 text-muted-foreground">
              <Inbox className="w-8 h-8 opacity-30 mb-2" />
              <p className="text-xs">Không có câu hỏi</p>
            </div>
          ) : (
            filtered.map(t => (
              <div
                key={t.id}
                onClick={() => openTicket(t.id)}
                className={`flex items-start gap-2.5 px-3 py-3 border-b border-border cursor-pointer transition-colors ${selectedId === t.id ? "bg-violet-50 border-l-2 border-l-violet-500" : "hover:bg-muted/30"}`}
              >
                <div className="w-8 h-8 rounded-full bg-violet-100 flex items-center justify-center shrink-0 mt-0.5 text-xs font-bold text-violet-700">
                  {t.studentName.charAt(0)}
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-1">
                    <p className="text-[11px] font-semibold text-foreground truncate">{t.studentName}</p>
                    {t.unreadByStaff > 0 && <span className="w-2 h-2 bg-rose-500 rounded-full shrink-0" />}
                  </div>
                  <p className="text-[10px] text-muted-foreground truncate">{t.subject}</p>
                  <div className="flex items-center gap-1.5 mt-1">
                    <StatusBadge status={t.status} />
                    <span className="text-[9px] text-muted-foreground">{fmtDate(t.updatedAt)}</span>
                  </div>
                </div>
              </div>
            ))
          )}
        </div>
      </div>

      {/* Chat area */}
      {selected ? (
        <div className="flex-1 flex flex-col">
          <div className="px-4 py-3 border-b border-border flex items-center justify-between">
            <div>
              <p className="font-semibold text-foreground" style={{ fontSize: "13px" }}>{selected.subject}</p>
              <div className="flex items-center gap-2 mt-0.5">
                <span className="text-xs text-muted-foreground">SV: {selected.studentName} ({selected.studentId})</span>
                <span className="text-[10px] bg-muted px-1.5 py-0.5 rounded text-muted-foreground">{selected.category}</span>
                <StatusBadge status={selected.status} />
              </div>
            </div>
            {selected.status !== "resolved" && selected.status !== "closed" && (
              <button
                onClick={() => resolveTicket(selected.id)}
                className="flex items-center gap-1.5 px-3 py-1.5 bg-emerald-600 text-white rounded-lg text-xs font-medium hover:bg-emerald-700 transition-colors"
              >
                <CheckCircle className="w-3.5 h-3.5" /> Đã giải quyết
              </button>
            )}
          </div>

          <div className="flex-1 overflow-y-auto p-4 space-y-3">
            {selected.messages.map(msg => (
              <ChatBubble key={msg.id} msg={msg} isMe={msg.sender === "teacher"} />
            ))}
            <div ref={bottomRef} />
          </div>

          {selected.status !== "resolved" && selected.status !== "closed" && (
            <div className="p-4 border-t border-border flex items-end gap-2">
              <textarea
                value={reply}
                onChange={e => setReply(e.target.value)}
                onKeyDown={e => { if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); sendReply(); } }}
                placeholder="Nhập phản hồi đến sinh viên..."
                rows={2}
                className="flex-1 px-3 py-2 border border-border rounded-xl text-sm outline-none focus:ring-2 focus:ring-violet-500/20 focus:border-violet-500 transition-all resize-none"
              />
              <button
                onClick={sendReply}
                disabled={!reply.trim()}
                className="px-4 py-2 bg-violet-600 hover:bg-violet-700 disabled:opacity-40 text-white rounded-xl text-sm font-medium transition-colors flex items-center gap-1.5"
              >
                <Send className="w-4 h-4" /> Gửi
              </button>
            </div>
          )}
        </div>
      ) : (
        <div className="flex-1 flex flex-col items-center justify-center text-muted-foreground">
          <Inbox className="w-16 h-16 opacity-20 mb-4" />
          <p className="text-sm font-medium">Chọn câu hỏi để trả lời</p>
          <p className="text-xs mt-1 opacity-60">Có {myQueue.length} câu hỏi đang chờ</p>
        </div>
      )}
    </div>
  );
}

// ─── TRAINING CHAT INBOX ──────────────────────────────────────────────────────

export function TrainingChatInbox() {
  const [tickets, setTickets] = useState<ChatTicket[]>(loadTickets);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [reply, setReply] = useState("");
  const [search, setSearch] = useState("");
  const bottomRef = useRef<HTMLDivElement>(null);

  const myQueue = tickets.filter(t => t.escalateTo === "training");
  const filtered = myQueue.filter(t =>
    !search || t.subject.toLowerCase().includes(search.toLowerCase()) ||
    t.studentName.toLowerCase().includes(search.toLowerCase())
  );
  const selected = tickets.find(t => t.id === selectedId);

  useEffect(() => {
    const interval = setInterval(() => setTickets(loadTickets()), 3000);
    return () => clearInterval(interval);
  }, []);

  useEffect(() => {
    if (bottomRef.current) bottomRef.current.scrollIntoView({ behavior: "smooth" });
  }, [selected?.messages.length]);

  const openTicket = (id: string) => {
    const all = loadTickets().map(t => t.id === id ? { ...t, unreadByStaff: 0 } : t);
    saveTickets(all); setTickets(all); setSelectedId(id);
  };

  const sendReply = () => {
    if (!reply.trim() || !selected) return;
    const msg: ChatMessage = {
      id: uid(), sender: "training", senderName: "Phòng Đào tạo",
      text: reply.trim(), timestamp: nowISO(),
    };
    const all = loadTickets().map(t => t.id === selected.id
      ? { ...t, messages: [...t.messages, msg], updatedAt: nowISO(), unreadByStudent: t.unreadByStudent + 1, status: "open" as TicketStatus }
      : t
    );
    saveTickets(all); setTickets(all); setReply("");
    toast.success("Đã gửi phản hồi đến sinh viên");
  };

  const resolveTicket = (id: string) => {
    const resolvedMsg: ChatMessage = {
      id: uid(), sender: "bot", senderName: "Hệ thống",
      text: "✅ Câu hỏi đã được **Phòng Đào tạo** giải quyết.",
      timestamp: nowISO(), isBot: true,
    };
    const all = loadTickets().map(t => t.id === id
      ? { ...t, status: "resolved" as TicketStatus, messages: [...t.messages, resolvedMsg], unreadByStudent: t.unreadByStudent + 1 }
      : t
    );
    saveTickets(all); setTickets(all); toast.success("Đã đánh dấu giải quyết");
  };

  const totalUnread = myQueue.reduce((a, t) => a + t.unreadByStaff, 0);

  return (
    <div className="h-[calc(100vh-120px)] flex rounded-xl border border-border overflow-hidden bg-card">
      <div className="w-72 shrink-0 flex flex-col border-r border-border">
        <div className="p-4 border-b border-border">
          <div className="flex items-center justify-between mb-3">
            <h2 className="font-semibold text-foreground" style={{ fontSize: "14px" }}>Câu hỏi → Phòng ĐT</h2>
            {totalUnread > 0 && <span className="bg-rose-500 text-white text-[10px] font-bold px-1.5 py-0.5 rounded-full">{totalUnread}</span>}
          </div>
          <div className="relative">
            <Search className="w-3.5 h-3.5 text-muted-foreground absolute left-2.5 top-1/2 -translate-y-1/2" />
            <input value={search} onChange={e => setSearch(e.target.value)} placeholder="Tìm kiếm..."
              className="w-full pl-8 pr-3 py-1.5 border border-border rounded-lg text-xs outline-none focus:ring-2 focus:ring-violet-500/20 focus:border-violet-500 transition-all" />
          </div>
        </div>
        <div className="flex-1 overflow-y-auto">
          {filtered.length === 0 ? (
            <div className="flex flex-col items-center justify-center h-32 text-muted-foreground">
              <CheckCircle className="w-8 h-8 opacity-30 mb-2" />
              <p className="text-xs">Không có câu hỏi mới</p>
            </div>
          ) : (
            filtered.map(t => (
              <div key={t.id} onClick={() => openTicket(t.id)}
                className={`flex items-start gap-2.5 px-3 py-3 border-b border-border cursor-pointer transition-colors ${selectedId === t.id ? "bg-blue-50 border-l-2 border-l-blue-500" : "hover:bg-muted/30"}`}>
                <div className="w-8 h-8 rounded-full bg-blue-100 flex items-center justify-center shrink-0 mt-0.5 text-xs font-bold text-blue-700">
                  {t.studentName.charAt(0)}
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-1">
                    <p className="text-[11px] font-semibold text-foreground truncate">{t.studentName}</p>
                    {t.unreadByStaff > 0 && <span className="w-2 h-2 bg-rose-500 rounded-full shrink-0" />}
                  </div>
                  <p className="text-[10px] text-muted-foreground truncate">{t.subject}</p>
                  <div className="flex items-center gap-1.5 mt-1">
                    <StatusBadge status={t.status} />
                    <span className="text-[9px] text-muted-foreground">{fmtDate(t.updatedAt)}</span>
                  </div>
                </div>
              </div>
            ))
          )}
        </div>
      </div>

      {selected ? (
        <div className="flex-1 flex flex-col">
          <div className="px-4 py-3 border-b border-border flex items-center justify-between">
            <div>
              <p className="font-semibold text-foreground" style={{ fontSize: "13px" }}>{selected.subject}</p>
              <div className="flex items-center gap-2 mt-0.5">
                <span className="text-xs text-muted-foreground">SV: {selected.studentName} ({selected.studentId})</span>
                <span className="text-[10px] bg-muted px-1.5 py-0.5 rounded text-muted-foreground">{selected.category}</span>
                <StatusBadge status={selected.status} />
              </div>
            </div>
            {selected.status !== "resolved" && selected.status !== "closed" && (
              <button onClick={() => resolveTicket(selected.id)}
                className="flex items-center gap-1.5 px-3 py-1.5 bg-emerald-600 text-white rounded-lg text-xs font-medium hover:bg-emerald-700 transition-colors">
                <CheckCircle className="w-3.5 h-3.5" /> Đã giải quyết
              </button>
            )}
          </div>
          <div className="flex-1 overflow-y-auto p-4 space-y-3">
            {selected.messages.map(msg => (
              <ChatBubble key={msg.id} msg={msg} isMe={msg.sender === "training"} />
            ))}
            <div ref={bottomRef} />
          </div>
          {selected.status !== "resolved" && selected.status !== "closed" && (
            <div className="p-4 border-t border-border flex items-end gap-2">
              <textarea value={reply} onChange={e => setReply(e.target.value)}
                onKeyDown={e => { if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); sendReply(); } }}
                placeholder="Phản hồi từ Phòng Đào tạo..." rows={2}
                className="flex-1 px-3 py-2 border border-border rounded-xl text-sm outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 transition-all resize-none" />
              <button onClick={sendReply} disabled={!reply.trim()}
                className="px-4 py-2 bg-blue-600 hover:bg-blue-700 disabled:opacity-40 text-white rounded-xl text-sm font-medium transition-colors flex items-center gap-1.5">
                <Send className="w-4 h-4" /> Gửi
              </button>
            </div>
          )}
        </div>
      ) : (
        <div className="flex-1 flex flex-col items-center justify-center text-muted-foreground">
          <Inbox className="w-16 h-16 opacity-20 mb-4" />
          <p className="text-sm font-medium">Chọn câu hỏi để trả lời</p>
          <p className="text-xs mt-1 opacity-60">Có {myQueue.length} câu hỏi đang chờ</p>
        </div>
      )}
    </div>
  );
}

// ─── ADMIN CHAT MANAGEMENT ────────────────────────────────────────────────────

export function AdminChatManagement() {
  const [tickets, setTickets] = useState<ChatTicket[]>(loadTickets);
  const [autoReplies, setAutoReplies] = useState<AutoReply[]>(loadAutoReplies);
  const [tab, setTab] = useState<"tickets" | "autoreplies" | "stats">("tickets");
  const [search, setSearch] = useState("");
  const [filterStatus, setFilterStatus] = useState<TicketStatus | "all">("all");
  const [selectedId, setSelectedId] = useState<string | null>(null);

  // Auto-reply editing
  const [editAR, setEditAR] = useState<AutoReply | null>(null);
  const [showARForm, setShowARForm] = useState(false);
  const [arForm, setARForm] = useState<{ keywords: string; reply: string; category: string; escalate: EscalateTarget }>({
    keywords: "", reply: "", category: "", escalate: null
  });

  const selected = tickets.find(t => t.id === selectedId);

  useEffect(() => {
    const interval = setInterval(() => setTickets(loadTickets()), 5000);
    return () => clearInterval(interval);
  }, []);

  const filteredTickets = tickets.filter(t => {
    if (filterStatus !== "all" && t.status !== filterStatus) return false;
    if (search && !t.subject.toLowerCase().includes(search.toLowerCase()) &&
        !t.studentName.toLowerCase().includes(search.toLowerCase())) return false;
    return true;
  });

  const deleteTicket = (id: string) => {
    if (!confirm("Xóa câu hỏi này?")) return;
    const all = loadTickets().filter(t => t.id !== id);
    saveTickets(all); setTickets(all);
    if (selectedId === id) setSelectedId(null);
    toast.success("Đã xóa");
  };

  const openARForm = (ar?: AutoReply) => {
    if (ar) {
      setEditAR(ar);
      setARForm({ keywords: ar.keywords.join(", "), reply: ar.reply, category: ar.category, escalate: ar.escalate });
    } else {
      setEditAR(null);
      setARForm({ keywords: "", reply: "", category: "", escalate: null });
    }
    setShowARForm(true);
  };

  const saveAR = () => {
    const keywords = arForm.keywords.split(",").map(k => k.trim()).filter(Boolean);
    if (!keywords.length || !arForm.reply.trim()) { toast.error("Vui lòng nhập từ khóa và nội dung trả lời"); return; }
    let updated: AutoReply[];
    if (editAR) {
      updated = autoReplies.map(r => r.id === editAR.id ? { ...r, keywords, reply: arForm.reply, category: arForm.category, escalate: arForm.escalate } : r);
    } else {
      updated = [...autoReplies, { id: uid(), keywords, reply: arForm.reply, category: arForm.category, escalate: arForm.escalate }];
    }
    saveAutoReplies(updated); setAutoReplies(updated); setShowARForm(false);
    toast.success(editAR ? "Đã cập nhật" : "Đã thêm câu trả lời tự động");
  };

  const deleteAR = (id: string) => {
    if (!confirm("Xóa câu trả lời tự động này?")) return;
    const updated = autoReplies.filter(r => r.id !== id);
    saveAutoReplies(updated); setAutoReplies(updated); toast.success("Đã xóa");
  };

  // Stats
  const stats = {
    total: tickets.length,
    open: tickets.filter(t => t.status === "open" || t.status === "bot_answered").length,
    escalated: tickets.filter(t => t.status === "escalated_teacher" || t.status === "escalated_training").length,
    resolved: tickets.filter(t => t.status === "resolved").length,
    closed: tickets.filter(t => t.status === "closed").length,
  };

  const statusOptions: Array<{ value: TicketStatus | "all"; label: string }> = [
    { value: "all", label: "Tất cả" },
    { value: "open", label: "Đang mở" },
    { value: "bot_answered", label: "Bot trả lời" },
    { value: "escalated_teacher", label: "→ Giảng viên" },
    { value: "escalated_training", label: "→ Phòng ĐT" },
    { value: "resolved", label: "Đã giải quyết" },
    { value: "closed", label: "Đã đóng" },
  ];

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <div>
          <h2 style={{ fontSize: "15px", fontWeight: 700 }} className="text-foreground">Quản lý Hỗ trợ / Chat</h2>
          <p style={{ fontSize: "12px" }} className="text-muted-foreground">Quản lý câu hỏi sinh viên và cấu hình trả lời tự động</p>
        </div>
        <button onClick={() => setTickets(loadTickets())} className="flex items-center gap-1.5 px-3 py-1.5 border border-border rounded-lg text-xs text-muted-foreground hover:bg-muted/50 transition-colors">
          <RefreshCw className="w-3.5 h-3.5" /> Làm mới
        </button>
      </div>

      {/* Summary cards */}
      <div className="grid grid-cols-5 gap-3">
        {[
          { label: "Tổng câu hỏi", value: stats.total, cls: "bg-violet-50 border-violet-200 text-violet-700" },
          { label: "Đang mở", value: stats.open, cls: "bg-blue-50 border-blue-200 text-blue-700" },
          { label: "Đã chuyển tiếp", value: stats.escalated, cls: "bg-amber-50 border-amber-200 text-amber-700" },
          { label: "Đã giải quyết", value: stats.resolved, cls: "bg-emerald-50 border-emerald-200 text-emerald-700" },
          { label: "Đã đóng", value: stats.closed, cls: "bg-gray-50 border-gray-200 text-gray-700" },
        ].map(s => (
          <div key={s.label} className={`p-3 rounded-xl border text-center ${s.cls}`}>
            <p className="text-2xl font-bold">{s.value}</p>
            <p className="text-[10px] mt-0.5">{s.label}</p>
          </div>
        ))}
      </div>

      {/* Tabs */}
      <div className="flex border-b border-border">
        {(["tickets", "autoreplies", "stats"] as const).map(t => (
          <button key={t} onClick={() => setTab(t)}
            className={`px-4 py-2 text-sm font-medium border-b-2 transition-colors ${tab === t ? "border-violet-600 text-violet-600" : "border-transparent text-muted-foreground hover:text-foreground"}`}>
            {t === "tickets" ? "Tất cả câu hỏi" : t === "autoreplies" ? "Trả lời tự động" : "Thống kê"}
          </button>
        ))}
      </div>

      {/* Tickets tab */}
      {tab === "tickets" && (
        <div className="flex gap-4 h-[520px]">
          <div className="w-80 shrink-0 flex flex-col border border-border rounded-xl overflow-hidden">
            <div className="p-3 border-b border-border space-y-2">
              <div className="relative">
                <Search className="w-3.5 h-3.5 text-muted-foreground absolute left-2.5 top-1/2 -translate-y-1/2" />
                <input value={search} onChange={e => setSearch(e.target.value)} placeholder="Tìm kiếm..."
                  className="w-full pl-8 pr-3 py-1.5 border border-border rounded-lg text-xs outline-none focus:border-violet-500 transition-all" />
              </div>
              <select value={filterStatus} onChange={e => setFilterStatus(e.target.value as TicketStatus | "all")}
                className="w-full px-2 py-1.5 border border-border rounded-lg text-xs outline-none focus:border-violet-500 bg-background">
                {statusOptions.map(o => <option key={o.value} value={o.value}>{o.label}</option>)}
              </select>
            </div>
            <div className="flex-1 overflow-y-auto">
              {filteredTickets.length === 0 ? (
                <div className="flex items-center justify-center h-20 text-xs text-muted-foreground">Không có dữ liệu</div>
              ) : filteredTickets.slice().reverse().map(t => (
                <div key={t.id} onClick={() => setSelectedId(t.id)}
                  className={`flex items-start gap-2 px-3 py-2.5 border-b border-border cursor-pointer transition-colors ${selectedId === t.id ? "bg-violet-50" : "hover:bg-muted/30"}`}>
                  <div className="flex-1 min-w-0">
                    <p className="text-[11px] font-semibold text-foreground truncate">{t.subject}</p>
                    <p className="text-[10px] text-muted-foreground">{t.studentName} · {fmtDate(t.createdAt)}</p>
                    <StatusBadge status={t.status} />
                  </div>
                  <button onClick={e => { e.stopPropagation(); deleteTicket(t.id); }}
                    className="text-muted-foreground hover:text-rose-600 transition-colors mt-0.5">
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              ))}
            </div>
          </div>

          {selected ? (
            <div className="flex-1 flex flex-col border border-border rounded-xl overflow-hidden">
              <div className="px-4 py-3 border-b border-border bg-muted/20">
                <p className="font-semibold text-foreground text-sm">{selected.subject}</p>
                <div className="flex items-center gap-2 mt-0.5 flex-wrap">
                  <span className="text-xs text-muted-foreground">SV: {selected.studentName} ({selected.studentId})</span>
                  <span className="text-[10px] bg-muted px-1.5 py-0.5 rounded text-muted-foreground">{selected.category}</span>
                  <StatusBadge status={selected.status} />
                  <span className="text-[10px] text-muted-foreground">Tạo: {fmtDate(selected.createdAt)}</span>
                </div>
              </div>
              <div className="flex-1 overflow-y-auto p-4 space-y-3">
                {selected.messages.map(msg => (
                  <ChatBubble key={msg.id} msg={msg} isMe={false} />
                ))}
              </div>
            </div>
          ) : (
            <div className="flex-1 flex items-center justify-center border border-border rounded-xl text-muted-foreground">
              <div className="text-center">
                <Inbox className="w-12 h-12 opacity-20 mx-auto mb-3" />
                <p className="text-sm">Chọn câu hỏi để xem chi tiết</p>
              </div>
            </div>
          )}
        </div>
      )}

      {/* Auto-replies tab */}
      {tab === "autoreplies" && (
        <div className="space-y-4">
          <div className="flex justify-between items-center">
            <p className="text-sm text-muted-foreground">Cấu hình câu trả lời tự động dựa trên từ khóa</p>
            <button onClick={() => openARForm()}
              className="flex items-center gap-1.5 px-3 py-1.5 bg-violet-600 text-white rounded-lg text-xs font-medium hover:bg-violet-700 transition-colors">
              <Plus className="w-3.5 h-3.5" /> Thêm câu trả lời
            </button>
          </div>

          {showARForm && (
            <div className="border border-violet-200 rounded-xl p-4 bg-violet-50/50 space-y-3">
              <h3 className="text-sm font-semibold text-foreground">{editAR ? "Chỉnh sửa" : "Thêm mới"} câu trả lời tự động</h3>
              <div>
                <label className="text-xs font-medium text-foreground block mb-1">Từ khóa (cách nhau bằng dấu phẩy)</label>
                <input value={arForm.keywords} onChange={e => setARForm(f => ({ ...f, keywords: e.target.value }))}
                  placeholder="ví dụ: điểm sai, phúc khảo, sai điểm"
                  className="w-full px-3 py-2 border border-border rounded-lg text-sm outline-none focus:border-violet-500 transition-all" />
              </div>
              <div>
                <label className="text-xs font-medium text-foreground block mb-1">Nội dung trả lời (hỗ trợ **in đậm**)</label>
                <textarea value={arForm.reply} onChange={e => setARForm(f => ({ ...f, reply: e.target.value }))}
                  placeholder="Nhập nội dung trả lời tự động..."
                  rows={3}
                  className="w-full px-3 py-2 border border-border rounded-lg text-sm outline-none focus:border-violet-500 transition-all resize-none" />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-xs font-medium text-foreground block mb-1">Danh mục</label>
                  <input value={arForm.category} onChange={e => setARForm(f => ({ ...f, category: e.target.value }))}
                    placeholder="Ví dụ: Điểm số, Lịch học..."
                    className="w-full px-3 py-2 border border-border rounded-lg text-sm outline-none focus:border-violet-500 transition-all" />
                </div>
                <div>
                  <label className="text-xs font-medium text-foreground block mb-1">Chuyển tiếp đến</label>
                  <select value={arForm.escalate ?? ""} onChange={e => setARForm(f => ({ ...f, escalate: e.target.value as EscalateTarget || null }))}
                    className="w-full px-3 py-2 border border-border rounded-lg text-sm outline-none focus:border-violet-500 transition-all bg-background">
                    <option value="">Không chuyển tiếp</option>
                    <option value="teacher">Giảng viên</option>
                    <option value="training">Phòng Đào tạo</option>
                  </select>
                </div>
              </div>
              <div className="flex gap-2 justify-end">
                <button onClick={() => setShowARForm(false)} className="px-3 py-1.5 border border-border rounded-lg text-xs text-muted-foreground hover:bg-muted/50 transition-colors">Hủy</button>
                <button onClick={saveAR} className="flex items-center gap-1.5 px-3 py-1.5 bg-violet-600 text-white rounded-lg text-xs font-medium hover:bg-violet-700 transition-colors">
                  <Save className="w-3.5 h-3.5" /> Lưu
                </button>
              </div>
            </div>
          )}

          <div className="border border-border rounded-xl overflow-hidden">
            <table className="w-full" style={{ fontSize: "12px" }}>
              <thead>
                <tr className="bg-muted/30 border-b border-border">
                  <th className="py-2.5 px-3 text-left font-medium text-muted-foreground">Từ khóa</th>
                  <th className="py-2.5 px-3 text-left font-medium text-muted-foreground">Nội dung trả lời</th>
                  <th className="py-2.5 px-3 text-center font-medium text-muted-foreground w-24">Danh mục</th>
                  <th className="py-2.5 px-3 text-center font-medium text-muted-foreground w-28">Chuyển tiếp</th>
                  <th className="py-2.5 px-3 text-center font-medium text-muted-foreground w-20">Thao tác</th>
                </tr>
              </thead>
              <tbody>
                {autoReplies.map(r => (
                  <tr key={r.id} className="border-b border-border hover:bg-muted/20 transition-colors">
                    <td className="py-2 px-3">
                      <div className="flex flex-wrap gap-1">
                        {r.keywords.slice(0, 3).map(kw => (
                          <span key={kw} className="px-1.5 py-0.5 bg-violet-100 text-violet-700 rounded text-[10px]">{kw}</span>
                        ))}
                        {r.keywords.length > 3 && <span className="text-[10px] text-muted-foreground">+{r.keywords.length - 3}</span>}
                      </div>
                    </td>
                    <td className="py-2 px-3 text-muted-foreground max-w-xs">
                      <p className="truncate">{r.reply.replace(/\*\*/g, "")}</p>
                    </td>
                    <td className="py-2 px-3 text-center">
                      <span className="px-1.5 py-0.5 bg-muted rounded text-[10px] text-muted-foreground">{r.category || "—"}</span>
                    </td>
                    <td className="py-2 px-3 text-center">
                      {r.escalate === "teacher" ? (
                        <span className="px-1.5 py-0.5 bg-amber-100 text-amber-700 rounded text-[10px]">→ Giảng viên</span>
                      ) : r.escalate === "training" ? (
                        <span className="px-1.5 py-0.5 bg-blue-100 text-blue-700 rounded text-[10px]">→ Phòng ĐT</span>
                      ) : (
                        <span className="text-[10px] text-muted-foreground">—</span>
                      )}
                    </td>
                    <td className="py-2 px-3">
                      <div className="flex items-center justify-center gap-2">
                        <button onClick={() => openARForm(r)} className="text-muted-foreground hover:text-violet-600 transition-colors"><Edit3 className="w-3.5 h-3.5" /></button>
                        <button onClick={() => deleteAR(r.id)} className="text-muted-foreground hover:text-rose-600 transition-colors"><Trash2 className="w-3.5 h-3.5" /></button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Stats tab */}
      {tab === "stats" && (
        <div className="space-y-6">
          <div className="grid grid-cols-2 gap-4">
            <div className="bg-card border border-border rounded-xl p-4">
              <h3 className="text-sm font-semibold text-foreground mb-3">Phân bổ theo danh mục</h3>
              {Object.entries(
                tickets.reduce((acc, t) => { acc[t.category] = (acc[t.category] || 0) + 1; return acc; }, {} as Record<string, number>)
              ).sort((a, b) => b[1] - a[1]).map(([cat, count]) => (
                <div key={cat} className="flex items-center gap-2 mb-2">
                  <div className="text-xs text-muted-foreground w-28 shrink-0 truncate">{cat}</div>
                  <div className="flex-1 bg-muted rounded-full h-2">
                    <div className="bg-violet-500 h-2 rounded-full transition-all" style={{ width: `${(count / tickets.length) * 100}%` }} />
                  </div>
                  <span className="text-xs font-semibold text-foreground w-6 text-right">{count}</span>
                </div>
              ))}
              {tickets.length === 0 && <p className="text-xs text-muted-foreground text-center py-4">Chưa có dữ liệu</p>}
            </div>
            <div className="bg-card border border-border rounded-xl p-4">
              <h3 className="text-sm font-semibold text-foreground mb-3">Tỉ lệ xử lý</h3>
              <div className="space-y-2">
                {[
                  { label: "Bot tự trả lời", count: tickets.filter(t => t.status === "bot_answered").length, cls: "bg-violet-500" },
                  { label: "Chuyển giảng viên", count: tickets.filter(t => t.escalateTo === "teacher").length, cls: "bg-amber-500" },
                  { label: "Chuyển Phòng ĐT", count: tickets.filter(t => t.escalateTo === "training").length, cls: "bg-blue-500" },
                  { label: "Đã giải quyết", count: stats.resolved, cls: "bg-emerald-500" },
                ].map(s => (
                  <div key={s.label} className="flex items-center gap-2">
                    <div className="text-xs text-muted-foreground w-36 shrink-0">{s.label}</div>
                    <div className="flex-1 bg-muted rounded-full h-2">
                      <div className={`${s.cls} h-2 rounded-full transition-all`} style={{ width: tickets.length ? `${(s.count / tickets.length) * 100}%` : "0%" }} />
                    </div>
                    <span className="text-xs font-semibold text-foreground w-6 text-right">{s.count}</span>
                  </div>
                ))}
              </div>
              {tickets.length === 0 && <p className="text-xs text-muted-foreground text-center py-4">Chưa có dữ liệu</p>}
            </div>
          </div>
          <div className="bg-card border border-border rounded-xl p-4">
            <h3 className="text-sm font-semibold text-foreground mb-3">Câu hỏi gần đây</h3>
            {tickets.length === 0 ? (
              <p className="text-xs text-muted-foreground text-center py-4">Chưa có câu hỏi nào</p>
            ) : (
              <div className="space-y-2">
                {tickets.slice().reverse().slice(0, 10).map(t => (
                  <div key={t.id} className="flex items-center gap-3 py-2 border-b border-border last:border-0">
                    <div className="w-7 h-7 rounded-full bg-violet-100 flex items-center justify-center text-xs font-bold text-violet-700 shrink-0">
                      {t.studentName.charAt(0)}
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-xs font-medium text-foreground truncate">{t.subject}</p>
                      <p className="text-[10px] text-muted-foreground">{t.studentName} · {fmtDate(t.createdAt)}</p>
                    </div>
                    <StatusBadge status={t.status} />
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
