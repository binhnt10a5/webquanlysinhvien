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


// ─── STUDENT CHAT INBOX (FULL PAGE) ──────────────────────────────────────────

interface TeacherOption {
  id: string;
  name: string;
  course?: string;
  dept?: string;
}

export function StudentChatInbox({ user }: { user: AppUser }) {
  const [tickets, setTickets] = useState<ChatTicket[]>(loadTickets);
  const [activeId, setActiveId] = useState<string | null>(null);
  const [input, setInput] = useState("");
  
  // Filters and search
  const [search, setSearch] = useState("");
  const [recipientFilter, setRecipientFilter] = useState<"all" | "training" | "teacher">("all");
  const [statusFilter, setStatusFilter] = useState<"all" | "open" | "resolved">("all");
  
  // New ticket form states
  const [isCreating, setIsCreating] = useState(false);
  const [recipientType, setRecipientType] = useState<"training" | "teacher">("training");
  const [selectedTeacherId, setSelectedTeacherId] = useState("");
  const [category, setCategory] = useState("Lịch học");
  const [subject, setSubject] = useState("");
  const [question, setQuestion] = useState("");
  
  // Teachers list
  const [myTeachers, setMyTeachers] = useState<TeacherOption[]>([]);
  const [allTeachers, setAllTeachers] = useState<TeacherOption[]>([]);
  
  const bottomRef = useRef<HTMLDivElement>(null);
  const [autoReplies] = useState<AutoReply[]>(loadAutoReplies);

  // Sync tickets in real-time
  useEffect(() => {
    const interval = setInterval(() => {
      setTickets(loadTickets());
    }, 2000);
    const handleStorage = (e: StorageEvent) => {
      if (e.key === "chat_tickets") {
        setTickets(loadTickets());
      }
    };
    window.addEventListener("storage", handleStorage);
    return () => {
      clearInterval(interval);
      window.removeEventListener("storage", handleStorage);
    };
  }, []);

  // Scroll to bottom on active ticket change or new message
  const activeTicket = tickets.find(t => t.id === activeId);
  useEffect(() => {
    if (bottomRef.current) {
      bottomRef.current.scrollIntoView({ behavior: "smooth" });
    }
  }, [activeTicket?.messages.length, isCreating]);

  // Load teachers list
  useEffect(() => {
    scheduleAPI.getMySchedule()
      .then(res => {
        if (res && res.length > 0) {
          const unique: Record<string, TeacherOption> = {};
          res.forEach(s => {
            if (s.teacherId && s.teacher) {
              unique[s.teacherId] = {
                id: s.teacherId,
                name: s.teacher,
                course: s.course ?? s.courseCode ?? "Môn học"
              };
            }
          });
          setMyTeachers(Object.values(unique));
        }
      })
      .catch(err => console.error("Error fetching my schedule:", err));

    teacherAPI.getAll({ size: 100 })
      .then(res => {
        if (res && res.content) {
          setAllTeachers(res.content.map(t => ({
            id: t.maGV,
            name: t.hoTen,
            dept: t.chuyenNganh ?? t.faculty?.name
          })));
        }
      })
      .catch(err => console.error("Error fetching all teachers:", err));
  }, []);

  // Filter student's tickets
  const myTickets = tickets.filter(t => t.studentId === user.refId);
  const filteredTickets = myTickets.filter(t => {
    // Search filter
    const matchSearch = !search || 
      t.subject.toLowerCase().includes(search.toLowerCase()) ||
      (t.messages[t.messages.length - 1]?.text ?? "").toLowerCase().includes(search.toLowerCase());
    
    // Recipient filter
    const matchRecipient = recipientFilter === "all" || t.escalateTo === recipientFilter;
    
    // Status filter
    let matchStatus = true;
    if (statusFilter === "open") {
      matchStatus = t.status !== "resolved" && t.status !== "closed";
    } else if (statusFilter === "resolved") {
      matchStatus = t.status === "resolved" || t.status === "closed";
    }

    return matchSearch && matchRecipient && matchStatus;
  });

  const handleOpenTicket = (id: string) => {
    // Mark as read by student
    const all = loadTickets().map(t => t.id === id ? { ...t, unreadByStudent: 0 } : t);
    saveTickets(all);
    setTickets(all);
    setActiveId(id);
    setIsCreating(false);
  };

  const handleSendReply = () => {
    if (!input.trim() || !activeTicket) return;
    
    const msg: ChatMessage = {
      id: uid(),
      sender: "user",
      senderName: user.name ?? user.username,
      text: input.trim(),
      timestamp: nowISO()
    };

    const all = loadTickets().map(t => {
      if (t.id === activeTicket.id) {
        return {
          ...t,
          messages: [...t.messages, msg],
          updatedAt: nowISO(),
          unreadByStaff: t.unreadByStaff + 1,
          unreadByStudent: 0,
          status: (t.status === "resolved" || t.status === "closed") ? "open" as TicketStatus : t.status
        };
      }
      return t;
    });

    saveTickets(all);
    setTickets(all);
    setInput("");
  };

  const handleCreateTicket = (e: React.FormEvent) => {
    e.preventDefault();
    if (!subject.trim() || !question.trim()) {
      toast.error("Vui lòng điền đầy đủ chủ đề và nội dung câu hỏi");
      return;
    }

    const firstMsg: ChatMessage = {
      id: uid(),
      sender: "user",
      senderName: user.name ?? user.username,
      text: question.trim(),
      timestamp: nowISO()
    };

    let ticket: ChatTicket;
    
    if (recipientType === "training") {
      // Find auto reply for training questions
      const reply = findAutoReply(question, autoReplies);
      const botMsg: ChatMessage = {
        id: uid(),
        sender: "bot",
        senderName: "Trợ lý tự động",
        text: reply?.reply ?? FALLBACK_REPLY,
        timestamp: nowISO(),
        isBot: true
      };

      const hasReply = !!reply;
      const status: TicketStatus = hasReply && !reply.escalate ? "bot_answered" : "escalated_training";
      const escalateTo: EscalateTarget = hasReply ? reply.escalate : "training";

      const systemMsg: ChatMessage | null = escalateTo === "training" ? {
        id: uid(),
        sender: "bot",
        senderName: "Hệ thống",
        text: "⚡ Câu hỏi của bạn đã được chuyển đến **Phòng Đào tạo**. Vui lòng chờ phản hồi từ các cán bộ đào tạo.",
        timestamp: nowISO(),
        isBot: true
      } : null;

      ticket = {
        id: uid(),
        studentId: user.refId,
        studentName: user.name ?? user.username,
        subject: subject.trim(),
        status,
        escalateTo,
        createdAt: nowISO(),
        updatedAt: nowISO(),
        messages: [firstMsg, botMsg, ...(systemMsg ? [systemMsg] : [])],
        category: reply?.category ?? category,
        priority: "medium",
        unreadByStaff: escalateTo ? 1 : 0,
        unreadByStudent: 0
      };
    } else {
      // Direct question to a specific teacher
      if (!selectedTeacherId) {
        toast.error("Vui lòng chọn giảng viên muốn gửi câu hỏi");
        return;
      }
      const teacherName = myTeachers.find(t => t.id === selectedTeacherId)?.name || 
                          allTeachers.find(t => t.id === selectedTeacherId)?.name || 
                          "Giảng viên";

      const systemMsg: ChatMessage = {
        id: uid(),
        sender: "bot",
        senderName: "Hệ thống",
        text: `⚡ Câu hỏi của bạn đã được chuyển trực tiếp đến Giảng viên **\**. Giảng viên sẽ nhận được thông báo và trả lời bạn trong thời gian sớm nhất.`,
        timestamp: nowISO(),
        isBot: true
      };

      ticket = {
        id: uid(),
        studentId: user.refId,
        studentName: user.name ?? user.username,
        subject: subject.trim(),
        status: "escalated_teacher",
        escalateTo: "teacher",
        assignedTo: selectedTeacherId,
        createdAt: nowISO(),
        updatedAt: nowISO(),
        messages: [firstMsg, systemMsg],
        category: category,
        priority: "medium",
        unreadByStaff: 1,
        unreadByStudent: 0
      };
    }

    const all = [...loadTickets(), ticket];
    saveTickets(all);
    setTickets(all);
    setActiveId(ticket.id);
    setIsCreating(false);
    setSubject("");
    setQuestion("");
    toast.success("Đã tạo cuộc hội thoại hỗ trợ mới thành công!");
  };

  const handleCloseTicket = (id: string) => {
    const all = loadTickets().map(t => t.id === id ? { ...t, status: "closed" as TicketStatus } : t);
    saveTickets(all);
    setTickets(all);
    toast.success("Đã đóng cuộc hội thoại");
  };

  return (
    <div className="h-[calc(100vh-120px)] flex rounded-xl border border-border overflow-hidden bg-card">
      {/* Left panel: List of tickets */}
      <div className="w-80 shrink-0 flex flex-col border-r border-border bg-card">
        {/* Header with Search & Create button */}
        <div className="p-4 border-b border-border space-y-3 shrink-0">
          <div className="flex items-center justify-between">
            <h2 className="font-semibold text-foreground text-sm">Hộp thư Chat của tôi</h2>
            <button
              onClick={() => {
                setIsCreating(true);
                setActiveId(null);
              }}
              className="flex items-center gap-1.5 px-3 py-1.5 bg-violet-600 hover:bg-violet-700 text-white rounded-lg text-xs font-semibold transition-colors shadow-sm"
            >
              <Plus className="w-3.5 h-3.5" /> Hỏi câu mới
            </button>
          </div>
          
          <div className="relative">
            <Search className="w-3.5 h-3.5 text-muted-foreground absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              value={search}
              onChange={e => setSearch(e.target.value)}
              placeholder="Tìm kiếm cuộc trò chuyện..."
              className="w-full pl-9 pr-3 py-1.5 border border-border rounded-lg text-xs outline-none focus:ring-2 focus:ring-violet-500/20 focus:border-violet-500 transition-all bg-muted/10"
            />
          </div>

          {/* Filter tabs */}
          <div className="flex gap-1 bg-muted/30 p-1 rounded-lg">
            {([
              { id: "all", label: "Tất cả" },
              { id: "training", label: "Phòng ĐT" },
              { id: "teacher", label: "G.Viên" }
            ] as const).map(tab => (
              <button
                key={tab.id}
                onClick={() => setRecipientFilter(tab.id)}
                className={`flex-1 py-1 rounded text-[10px] font-medium transition-colors \${
                  recipientFilter === tab.id ? "bg-white text-violet-600 shadow-sm font-semibold" : "text-muted-foreground hover:bg-muted"
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          <div className="flex gap-1 bg-muted/30 p-1 rounded-lg">
            {([
              { id: "all", label: "Tất cả" },
              { id: "open", label: "Chờ phản hồi" },
              { id: "resolved", label: "Đã giải quyết" }
            ] as const).map(tab => (
              <button
                key={tab.id}
                onClick={() => setStatusFilter(tab.id)}
                className={`flex-1 py-1 rounded text-[10px] font-medium transition-colors \${
                  statusFilter === tab.id ? "bg-white text-violet-600 shadow-sm font-semibold" : "text-muted-foreground hover:bg-muted"
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>

        {/* Tickets List */}
        <div className="flex-1 overflow-y-auto">
          {filteredTickets.length === 0 ? (
            <div className="flex flex-col items-center justify-center h-48 text-muted-foreground p-4 text-center">
              <Inbox className="w-10 h-10 opacity-30 mb-2" />
              <p className="text-xs font-medium">Không tìm thấy cuộc trò chuyện nào</p>
              <p className="text-[10px] opacity-60 mt-0.5">Vui lòng thử bộ lọc khác hoặc tạo câu hỏi mới.</p>
            </div>
          ) : (
            filteredTickets.slice().reverse().map(t => {
              const lastMsg = t.messages[t.messages.length - 1];
              const isUnread = t.unreadByStudent > 0;
              const isTeacher = t.escalateTo === "teacher";
              return (
                <div
                  key={t.id}
                  onClick={() => handleOpenTicket(t.id)}
                  className={`flex items-start gap-3 px-4 py-3.5 border-b border-border cursor-pointer transition-colors relative \${
                    activeId === t.id ? "bg-violet-50/70 border-l-2 border-l-violet-600" : "hover:bg-muted/20"
                  }`}
                >
                  <div className={`w-8 h-8 rounded-full flex items-center justify-center shrink-0 mt-0.5 font-bold text-xs \${
                    isTeacher ? "bg-emerald-100 text-emerald-700" : "bg-blue-100 text-blue-700"
                  }`}>
                    {isTeacher ? "GV" : "ĐT"}
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center justify-between gap-1">
                      <p className="text-xs font-bold text-foreground truncate">{t.subject}</p>
                      {isUnread && (
                        <span className="w-2 h-2 bg-rose-500 rounded-full shrink-0 animate-pulse" />
                      )}
                    </div>
                    <p className="text-[11px] text-muted-foreground truncate mt-0.5 font-normal">
                      {lastMsg ? lastMsg.text.replace(/\*\*/g, "") : "Chưa có tin nhắn"}
                    </p>
                    <div className="flex items-center justify-between gap-2 mt-2">
                      <div className="flex items-center gap-1.5">
                        <StatusBadge status={t.status} />
                        <span className="text-[10px] text-muted-foreground/80 font-medium">
                          {isTeacher ? "Giảng viên" : "Phòng Đào tạo"}
                        </span>
                      </div>
                      <span className="text-[9px] text-muted-foreground/60">{fmtDate(t.updatedAt)}</span>
                    </div>
                  </div>
                </div>
              );
            })
          )}
        </div>
      </div>

      {/* Right panel: Chat area or form */}
      <div className="flex-1 flex flex-col bg-background relative">
        {isCreating ? (
          /* NEW CONVERSATION FORM */
          <div className="flex-1 overflow-y-auto p-6 md:p-8 bg-muted/10">
            <div className="max-w-2xl mx-auto bg-card border border-border rounded-xl p-6 shadow-md">
              <h3 className="text-base font-bold text-foreground mb-4">Gửi thắc mắc mới</h3>
              <form onSubmit={handleCreateTicket} className="space-y-4">
                {/* Recipient Selector */}
                <div>
                  <label className="text-xs font-semibold text-foreground block mb-1.5">Bạn muốn gửi thắc mắc đến ai?</label>
                  <div className="grid grid-cols-2 gap-3">
                    <button
                      type="button"
                      onClick={() => {
                        setRecipientType("training");
                        setCategory("Đăng ký HP");
                      }}
                      className={`flex flex-col items-center justify-center p-3 border rounded-lg transition-all text-center gap-1 \${
                        recipientType === "training"
                          ? "border-violet-500 bg-violet-50/40 text-violet-700 font-semibold shadow-sm"
                          : "border-border text-muted-foreground hover:bg-muted/40"
                      }`}
                    >
                      <PhoneCall className="w-5 h-5" />
                      <span className="text-xs">Phòng Đào tạo</span>
                      <span className="text-[10px] opacity-75">Học vụ, học phí, thủ tục</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setRecipientType("teacher");
                        setCategory("Môn học");
                      }}
                      className={`flex flex-col items-center justify-center p-3 border rounded-lg transition-all text-center gap-1 \${
                        recipientType === "teacher"
                          ? "border-emerald-500 bg-emerald-50/40 text-emerald-700 font-semibold shadow-sm"
                          : "border-border text-muted-foreground hover:bg-muted/40"
                      }`}
                    >
                      <UserCheck className="w-5 h-5" />
                      <span className="text-xs">Giảng viên môn học</span>
                      <span className="text-[10px] opacity-75">Bài học, lịch sử, điểm lớp</span>
                    </button>
                  </div>
                </div>

                {/* Teacher Selector (Only if teacher recipient type is selected) */}
                {recipientType === "teacher" && (
                  <div>
                    <label className="text-xs font-semibold text-foreground block mb-1">Chọn giảng viên giảng dạy môn học</label>
                    <select
                      value={selectedTeacherId}
                      onChange={e => setSelectedTeacherId(e.target.value)}
                      required
                      className="w-full px-3 py-2 border border-border rounded-lg text-xs outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500 transition-all bg-card text-foreground"
                    >
                      <option value="">-- Chọn giảng viên môn học --</option>
                      {myTeachers.length > 0 && (
                        <optgroup label="Giảng viên dạy bạn học kỳ này">
                          {myTeachers.map(t => (
                            <option key={t.id} value={t.id}>
                              {t.name} (môn {t.course})
                            </option>
                          ))}
                        </optgroup>
                      )}
                      <optgroup label="Tất cả giảng viên trong khoa">
                        {allTeachers.map(t => (
                          <option key={t.id} value={t.id}>
                            {t.name} ({t.dept ?? "Khoa"})
                          </option>
                        ))}
                      </optgroup>
                    </select>
                  </div>
                )}

                {/* Category Selector */}
                <div>
                  <label className="text-xs font-semibold text-foreground block mb-1">Phân loại danh mục</label>
                  <select
                    value={category}
                    onChange={e => setCategory(e.target.value)}
                    className="w-full px-3 py-2 border border-border rounded-lg text-xs outline-none focus:ring-2 focus:ring-violet-500/20 focus:border-violet-500 transition-all bg-card text-foreground"
                  >
                    {recipientType === "training" ? (
                      <>
                        <option value="Đăng ký HP">Đăng ký học phần</option>
                        <option value="Lịch học">Thời khóa biểu / Lịch học</option>
                        <option value="Điểm số">Phúc khảo / Sửa điểm</option>
                        <option value="Tài chính">Học phí / Học bổng</option>
                        <option value="Tốt nghiệp">Xét tốt nghiệp</option>
                        <option value="Khác">Vấn đề khác</option>
                      </>
                    ) : (
                      <>
                        <option value="Môn học">Học liệu / Bài giảng</option>
                        <option value="Bài tập">Thắc mắc Bài tập / Bài kiểm tra</option>
                        <option value="Điểm danh">Điểm danh / Xin nghỉ phép</option>
                        <option value="Điểm số">Điểm số lớp học phần</option>
                        <option value="Khác">Khác</option>
                      </>
                    )}
                  </select>
                </div>

                {/* Subject Input */}
                <div>
                  <label className="text-xs font-semibold text-foreground block mb-1">Chủ đề câu hỏi</label>
                  <input
                    value={subject}
                    onChange={e => setSubject(e.target.value)}
                    required
                    placeholder="Nhập ngắn gọn chủ đề thắc mắc (ví dụ: Xin nghỉ học phép môn Web, Phúc khảo điểm học phần...)"
                    className="w-full px-3 py-2 border border-border rounded-lg text-xs outline-none focus:ring-2 focus:ring-violet-500/20 focus:border-violet-500 transition-all bg-card text-foreground"
                  />
                </div>

                {/* Question Input */}
                <div>
                  <label className="text-xs font-semibold text-foreground block mb-1">Nội dung câu hỏi chi tiết</label>
                  <textarea
                    value={question}
                    onChange={e => setQuestion(e.target.value)}
                    required
                    rows={5}
                    placeholder="Nhập nội dung câu hỏi chi tiết và rõ ràng nhất..."
                    className="w-full px-3 py-2 border border-border rounded-lg text-xs outline-none focus:ring-2 focus:ring-violet-500/20 focus:border-violet-500 transition-all bg-card resize-none text-foreground"
                  />
                </div>

                {/* Hint panel */}
                <div className="bg-amber-50 border border-amber-200 rounded-lg p-3 text-[11px] text-amber-700 flex gap-2">
                  <Bot className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
                  <div>
                    <span className="font-bold">Lưu ý:</span> Trực tiếp gửi đến phòng ban/giảng viên sẽ giúp câu hỏi của bạn được giải quyết trực tiếp. Bạn cũng có thể mở tab "Trợ lý AI Đào tạo" ở bên trái để nhận câu trả lời nhanh tự động từ AI.
                  </div>
                </div>

                {/* Form actions */}
                <div className="flex gap-2 justify-end pt-2 border-t border-border">
                  <button
                    type="button"
                    onClick={() => {
                      setIsCreating(false);
                      if (myTickets.length > 0) setActiveId(myTickets[myTickets.length - 1].id);
                    }}
                    className="px-4 py-2 border border-border hover:bg-muted text-foreground rounded-lg text-xs font-medium transition-colors"
                  >
                    Hủy bỏ
                  </button>
                  <button
                    type="submit"
                    className="flex items-center gap-1.5 px-5 py-2 bg-violet-600 hover:bg-violet-700 text-white rounded-lg text-xs font-semibold transition-colors shadow-sm"
                  >
                    <Send className="w-3.5 h-3.5" /> Gửi thắc mắc
                  </button>
                </div>
              </form>
            </div>
          </div>
        ) : activeTicket ? (
          /* ACTIVE CHAT AREA */
          <div className="flex-1 flex flex-col h-full min-h-0">
            {/* Active Ticket Header */}
            <div className="px-5 py-3 border-b border-border flex items-center justify-between shrink-0 bg-card">
              <div>
                <div className="flex items-center gap-2">
                  <h4 className="font-bold text-foreground text-sm">{activeTicket.subject}</h4>
                  <StatusBadge status={activeTicket.status} />
                </div>
                <div className="flex items-center gap-2 mt-1">
                  <span className="text-[11px] text-muted-foreground font-medium">
                    {activeTicket.escalateTo === "teacher" ? "Giảng viên phụ trách" : "Cán bộ Phòng Đào tạo"}
                  </span>
                  <span className="w-1 h-1 bg-muted-foreground/30 rounded-full" />
                  <span className="text-[10px] bg-muted/60 px-2 py-0.5 rounded text-muted-foreground font-medium">{activeTicket.category}</span>
                </div>
              </div>
              
              {activeTicket.status !== "resolved" && activeTicket.status !== "closed" && (
                <button
                  onClick={() => handleCloseTicket(activeTicket.id)}
                  className="flex items-center gap-1 px-2.5 py-1.5 border border-border text-muted-foreground hover:text-rose-600 hover:border-rose-200 hover:bg-rose-50 rounded-lg text-xs font-semibold transition-colors bg-card"
                >
                  <X className="w-3.5 h-3.5" /> Đóng câu hỏi
                </button>
              )}
            </div>

            {/* Chat message history scroll area */}
            <div className="flex-1 overflow-y-auto p-5 space-y-4">
              {activeTicket.messages.map(msg => {
                const isMe = msg.sender === "user";
                const isBot = msg.isBot || msg.sender === "bot";
                const isTeacher = msg.sender === "teacher";
                const isTraining = msg.sender === "training";
                return (
                  <div key={msg.id} className={`flex gap-3 \${isMe ? "flex-row-reverse" : "flex-row"}`}>
                    <div className={`w-8 h-8 rounded-full flex items-center justify-center shrink-0 mt-0.5 text-xs font-bold \${
                      isMe 
                        ? "bg-violet-600 text-white" 
                        : isBot 
                        ? "bg-slate-200 text-slate-700" 
                        : isTeacher 
                        ? "bg-emerald-100 text-emerald-700" 
                        : "bg-blue-100 text-blue-700"
                    }`}>
                      {isMe ? <UserIcon className="w-4 h-4" /> : isBot ? <Bot className="w-4 h-4" /> : isTeacher ? <UserCheck className="w-4 h-4" /> : <PhoneCall className="w-4 h-4" />}
                    </div>
                    <div className={`max-w-[70%] flex flex-col \${isMe ? "items-end" : "items-start"}`}>
                      <span className="text-[10px] text-muted-foreground mb-1">
                        {msg.senderName} · {fmtTime(msg.timestamp)}
                      </span>
                      <div className={`px-4 py-2.5 rounded-2xl text-[11.5px] leading-relaxed shadow-sm \${
                        isMe
                          ? "bg-violet-600 text-white rounded-tr-sm"
                          : isBot
                          ? "bg-muted text-foreground border border-border rounded-tl-sm font-normal"
                          : isTeacher
                          ? "bg-emerald-50 text-foreground border border-emerald-100 rounded-tl-sm font-normal"
                          : "bg-blue-50 text-foreground border border-blue-100 rounded-tl-sm font-normal"
                      }`}>
                        {msg.text.split(/\*(.*?)\*/).map((part, i) =>
                          i % 2 === 1 ? <strong key={i} className="font-semibold">{part}</strong> : part
                        )}
                      </div>
                    </div>
                  </div>
                );
              })}
              <div ref={bottomRef} />
            </div>

            {/* Input reply form */}
            {activeTicket.status !== "closed" && activeTicket.status !== "resolved" ? (
              <div className="p-4 border-t border-border bg-card flex items-center gap-2.5 shrink-0">
                <input
                  value={input}
                  onChange={e => setInput(e.target.value)}
                  onKeyDown={e => {
                    if (e.key === "Enter" && !e.shiftKey) {
                      e.preventDefault();
                      handleSendReply();
                    }
                  }}
                  placeholder="Nhập tin nhắn phản hồi đến cuộc trò chuyện..."
                  className="flex-1 px-4 py-2.5 border border-border rounded-xl text-xs outline-none focus:ring-2 focus:ring-violet-500/20 focus:border-violet-500 transition-all bg-background text-foreground"
                />
                <button
                  onClick={handleSendReply}
                  disabled={!input.trim()}
                  className="w-10 h-10 shrink-0 bg-violet-600 hover:bg-violet-700 disabled:opacity-40 text-white rounded-xl flex items-center justify-center transition-colors shadow-sm cursor-pointer"
                >
                  <Send className="w-4 h-4" />
                </button>
              </div>
            ) : (
              <div className="p-4 border-t border-border bg-muted/20 text-center text-xs text-muted-foreground shrink-0 font-medium bg-card">
                Cuộc trò chuyện này đã được đánh dấu giải quyết và đóng lại. 
                <button 
                  onClick={() => {
                    // Re-open ticket
                    const all = loadTickets().map(t => t.id === activeTicket.id ? { ...t, status: "open" as TicketStatus } : t);
                    saveTickets(all);
                    setTickets(all);
                    toast.success("Đã mở lại cuộc trò chuyện");
                  }} 
                  className="text-violet-600 hover:underline ml-1 font-semibold cursor-pointer"
                >
                  Mở lại cuộc trò chuyện
                </button>
              </div>
            )}
          </div>
        ) : (
          /* NO CONVERSATION SELECTED PLACEHOLDER */
          <div className="flex-1 flex flex-col items-center justify-center text-muted-foreground p-6">
            <div className="bg-violet-50 text-violet-600 w-16 h-16 rounded-full flex items-center justify-center mb-4">
              <MessageCircle className="w-8 h-8" />
            </div>
            <h3 className="text-sm font-bold text-foreground mb-1">Hộp thư Chat Hỗ trợ Sinh viên</h3>
            <p className="text-xs text-center max-w-sm leading-relaxed mb-4">
              Nơi kết nối trực tiếp sinh viên với các cán bộ Phòng Đào tạo và các Giảng viên giảng dạy học phần của bạn học kỳ này.
            </p>
            <button
              onClick={() => {
                setIsCreating(true);
              }}
              className="flex items-center gap-1.5 px-4 py-2 bg-violet-600 hover:bg-violet-700 text-white rounded-lg text-xs font-semibold transition-colors shadow-sm cursor-pointer"
            >
              <Plus className="w-4 h-4" /> Bắt đầu cuộc trò chuyện mới
            </button>
          </div>
        )}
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
  const myQueue = tickets.filter(t => (t.status === "escalated_teacher" && t.assignedTo === user.refId) || (t.escalateTo === "teacher" && t.assignedTo === user.refId));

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
