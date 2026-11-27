import { useState, useEffect, useRef } from "react";
import { toast } from "sonner";
import { supportChat, streamChat, signalChatUpdate, CHAT_UPDATE, setChatConnected } from "./services/supportChat";
import type { AppRole } from "./services/api";
import { notificationAPI } from "./services/api";
type UserRole = AppRole;
import {
  LayoutDashboard, Users, BookOpen, CalendarDays, ClipboardList,
  GraduationCap, Bell, Settings, ChevronRight, Menu, X, School,
  Layers, Clock, Award, FileText, UserCheck, Building2, BookMarked,
  AlertTriangle, BarChart3, BookCopy, PenLine, CalendarCheck, LogOut,
  MessageCircle, FolderOpen, FileCheck, CreditCard, Bot, ScrollText, Sun, Moon
} from "lucide-react";

interface NavItem { label: string; view: string; icon: React.ReactNode; badge?: number }

function getNav(role: UserRole): { group: string; items: NavItem[] }[] {
  switch (role) {
    case "admin": return [
      { group: "Tổng quan", items: [{ label: "Dashboard", view: "dashboard", icon: <LayoutDashboard className="w-4 h-4" /> }] },
      { group: "Quản lý hệ thống", items: [
        { label: "Tài khoản & Phân quyền", view: "users",        icon: <Users className="w-4 h-4" /> },
        { label: "Thông báo",              view: "notifications", icon: <Bell className="w-4 h-4" /> },
        { label: "Nhật ký hệ thống",       view: "audit-log",     icon: <ScrollText className="w-4 h-4" /> },
        { label: "Cấu hình hệ thống",      view: "sys-config",    icon: <Settings className="w-4 h-4" /> },
        { label: "Trợ lý AI",              view: "ai-assistant",  icon: <Bot className="w-4 h-4" /> },
      ]},
    ];
    case "training": return [
      { group: "Tổng quan", items: [{ label: "Dashboard", view: "dashboard", icon: <LayoutDashboard className="w-4 h-4" /> }] },
      { group: "Hành chính", items: [
        { label: "Khoa / Bộ môn",     view: "t-faculties",  icon: <Building2 className="w-4 h-4" /> },
        { label: "Ngành học",         view: "t-majors",     icon: <BookMarked className="w-4 h-4" /> },
        { label: "Giảng viên",        view: "t-teachers",   icon: <UserCheck className="w-4 h-4" /> },
        { label: "Sinh viên",         view: "t-students",   icon: <Users className="w-4 h-4" /> },
      ]},
      { group: "Quản lý đào tạo", items: [
        { label: "Học kỳ",            view: "semesters",    icon: <CalendarDays className="w-4 h-4" /> },
        { label: "Chương trình đào tạo & Môn học", view: "curriculum",   icon: <BookCopy className="w-4 h-4" /> },
        { label: "Lớp học phần",      view: "sections",     icon: <Layers className="w-4 h-4" /> },
        { label: "Thời khóa biểu",    view: "timetable",    icon: <Clock className="w-4 h-4" /> },
        { label: "Đăng ký học phần",  view: "registrations",icon: <ClipboardList className="w-4 h-4" /> },
        { label: "Lịch thi",          view: "exams",        icon: <CalendarCheck className="w-4 h-4" /> },
        { label: "Quản lý điểm",      view: "grades",       icon: <BarChart3 className="w-4 h-4" /> },
        { label: "Học phí",           view: "tuition-mgmt",  icon: <CreditCard className="w-4 h-4" /> },
        { label: "Cấu hình học phí",  view: "tuition-config",icon: <Settings className="w-4 h-4" /> },
      ]},
      { group: "Học vụ", items: [
        { label: "Cảnh báo học tập",  view: "academic-warning", icon: <AlertTriangle className="w-4 h-4" /> },
        { label: "Xét tốt nghiệp",    view: "graduation",       icon: <GraduationCap className="w-4 h-4" /> },
      ]},
      { group: "Hỗ trợ SV", items: [
        { label: "Hộp thư Chat SV",   view: "chat-inbox",       icon: <MessageCircle className="w-4 h-4" /> },
        { label: "Trợ lý AI Đào tạo", view: "ai-assistant",     icon: <Bot className="w-4 h-4" /> },
      ]},
    ];
    case "head": return [
      { group: "Tổng quan", items: [{ label: "Dashboard", view: "dashboard", icon: <LayoutDashboard className="w-4 h-4" /> }] },
      { group: "Quản lý khoa", items: [
        { label: "Giảng viên",           view: "teachers",    icon: <UserCheck className="w-4 h-4" /> },
        { label: "Phân công giảng dạy",  view: "assignments", icon: <BookCopy className="w-4 h-4" /> },
        { label: "Chương trình đào tạo", view: "program",     icon: <BookMarked className="w-4 h-4" /> },
        { label: "Kết quả đào tạo",      view: "results",     icon: <BarChart3 className="w-4 h-4" /> },
      ]},
      { group: "Hệ thống", items: [
        { label: "Thông báo", view: "notifications", icon: <Bell className="w-4 h-4" /> },
        { label: "Trợ lý AI Khoa", view: "ai-assistant", icon: <Bot className="w-4 h-4" /> },
      ]},
    ];
    case "teacher": return [
      { group: "Tổng quan", items: [{ label: "Dashboard", view: "dashboard", icon: <LayoutDashboard className="w-4 h-4" /> }] },
      { group: "Giảng dạy", items: [
        { label: "Lớp của tôi",    view: "my-classes",  icon: <Layers className="w-4 h-4" /> },
        { label: "Lịch dạy",       view: "schedule",    icon: <Clock className="w-4 h-4" /> },
        { label: "Chương trình đào tạo", view: "curriculum", icon: <BookCopy className="w-4 h-4" /> },
        { label: "Điểm danh",      view: "attendance",  icon: <UserCheck className="w-4 h-4" /> },
        { label: "Nhập điểm",      view: "grade-input", icon: <PenLine className="w-4 h-4" /> },
        { label: "Kết quả SV",     view: "sv-results",  icon: <BarChart3 className="w-4 h-4" /> },
        { label: "Tài liệu",       view: "documents",   icon: <FolderOpen className="w-4 h-4" /> },
        { label: "Bài tập",        view: "assignments", icon: <FileCheck className="w-4 h-4" /> },
      ]},
      { group: "Hỗ trợ sinh viên", items: [
        { label: "Hộp thư Chat SV", view: "chat-inbox",    icon: <MessageCircle className="w-4 h-4" /> },
        { label: "Thông báo",       view: "notifications", icon: <Bell className="w-4 h-4" /> },
        { label: "Trợ lý AI Giảng dạy", view: "ai-assistant", icon: <Bot className="w-4 h-4" /> },
      ]},
    ];
    case "student": return [
      { group: "Tổng quan", items: [{ label: "Dashboard", view: "dashboard", icon: <LayoutDashboard className="w-4 h-4" /> }] },
      { group: "Học tập", items: [
        { label: "Đăng ký học phần",    view: "registration",   icon: <ClipboardList className="w-4 h-4" /> },
        { label: "Thời khóa biểu",      view: "schedule",        icon: <Clock className="w-4 h-4" /> },
        { label: "Lịch thi",            view: "exams",           icon: <CalendarCheck className="w-4 h-4" /> },
        { label: "Kết quả học tập",     view: "transcript",      icon: <Award className="w-4 h-4" /> },
        { label: "Tiến độ chương trình",view: "progress",        icon: <BarChart3 className="w-4 h-4" /> },
        { label: "Chương trình đào tạo", view: "curriculum",     icon: <BookCopy className="w-4 h-4" /> },
        { label: "Tài liệu học tập",    view: "documents",       icon: <FolderOpen className="w-4 h-4" /> },
        { label: "Bài tập",             view: "assignments",     icon: <FileCheck className="w-4 h-4" /> },
        { label: "Học phí",             view: "tuition",         icon: <CreditCard className="w-4 h-4" /> },
      ]},
      { group: "Hỗ trợ", items: [
        { label: "Hộp thư Chat SV",     view: "chat-inbox",      icon: <MessageCircle className="w-4 h-4" /> },
        { label: "Thông báo",           view: "notifications",   icon: <Bell className="w-4 h-4" /> },
        { label: "Hồ sơ cá nhân",       view: "profile",         icon: <Settings className="w-4 h-4" /> },
        { label: "Trợ lý AI",           view: "ai-assistant",    icon: <Bot className="w-4 h-4" /> },
      ]},
    ];
  }
}

const ROLE_LABELS: Record<UserRole, string> = { admin: "Quản trị viên", training: "Phòng Đào tạo", head: "Trưởng khoa", teacher: "Giảng viên", student: "Sinh viên" };
const ROLE_COLORS: Record<UserRole, string> = { admin: "from-rose-500 to-red-600", training: "from-blue-500 to-indigo-600", head: "from-amber-500 to-orange-500", teacher: "from-emerald-500 to-teal-600", student: "from-violet-500 to-purple-600" };

interface Props { role: UserRole; userName: string; view: string; onViewChange(v: string): void; onLogout(): void; children: React.ReactNode }

export function Layout({ role, userName, view, onViewChange, onLogout, children }: Props) {
  const [collapsed, setCollapsed] = useState(false);
  const [darkMode, setDarkMode] = useState(() => localStorage.getItem("dark_mode") === "1");
  const [unreadCount, setUnreadCount] = useState(0);
  const [chatUnread, setChatUnread] = useState(0);
  const chatView = useRef(view); chatView.current = view;
  const goToChat = useRef(onViewChange); goToChat.current = onViewChange;
  const nav = getNav(role);

  useEffect(() => {
    if (!["student", "teacher", "training"].includes(role)) return;
    const controller = new AbortController();
    let previous: number | null = null, version = 0;
    const refresh = async () => {
      const seq = ++version;
      try {
        const unread = await supportChat.unread();
        if (controller.signal.aborted || seq !== version) return;
        setChatUnread(unread);
        if (previous !== null && unread > previous && chatView.current !== "chat-inbox") {
          toast.info("Bạn có tin nhắn hỗ trợ mới", { description: `${unread} tin nhắn chưa đọc`, action: { label: "Mở hộp thư", onClick: () => goToChat.current("chat-inbox") } });
        }
        previous = unread;
      } catch { /* Preserve last known count during a temporary outage. */ }
    };
    const tick = () => signalChatUpdate();
    window.addEventListener(CHAT_UPDATE, refresh);
    void refresh();
    // Poll as a fallback if a proxy buffers SSE or the connection drops.
    const timer = setInterval(tick, 10000);
    void streamChat(controller.signal, tick, setChatConnected);
    return () => { controller.abort(); setChatConnected(false); clearInterval(timer); window.removeEventListener(CHAT_UPDATE, refresh); };
  }, [role, userName]);

  useEffect(() => {
    const update = () => {
      notificationAPI.getUnreadCount().then(n => setUnreadCount(typeof n === "number" ? n : 0)).catch(() => {});
    };
    update();
    const timer = setInterval(update, 15000);
    return () => clearInterval(timer);
  }, [role]);

  useEffect(() => {
    if (darkMode) document.documentElement.classList.add("dark");
    else document.documentElement.classList.remove("dark");
    localStorage.setItem("dark_mode", darkMode ? "1" : "0");
  }, [darkMode]);
  const initials = (userName || "").trim().split(" ").slice(-1)[0]?.slice(0, 2).toUpperCase() || "??";

  return (
    <div className="flex h-screen bg-background overflow-hidden">
      {/* Sidebar */}
      <aside className={`flex flex-col bg-sidebar border-r border-sidebar-border transition-all duration-300 ${collapsed ? "w-14" : "w-56"} shrink-0`}>
        {/* Logo */}
        <div className="flex items-center gap-2.5 px-3 py-4 border-b border-sidebar-border">
          <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-violet-500 to-purple-700 flex items-center justify-center shrink-0">
            <GraduationCap className="w-4 h-4 text-white" />
          </div>
          {!collapsed && <span style={{ fontSize: "13px", fontWeight: 700, letterSpacing: "-0.01em" }} className="text-white truncate">EduLMS</span>}
          <button onClick={() => setCollapsed(c => !c)} className="ml-auto text-sidebar-foreground/50 hover:text-sidebar-foreground transition-colors">
            {collapsed ? <ChevronRight className="w-4 h-4" /> : <Menu className="w-4 h-4" />}
          </button>
        </div>

        {/* Nav groups */}
        <nav className="flex-1 overflow-y-auto py-2 space-y-0.5 px-1.5">
          {nav.map(group => (
            <div key={group.group} className="mb-2">
              {!collapsed && <p style={{ fontSize: "9px", fontWeight: 600, letterSpacing: "0.08em" }} className="text-sidebar-foreground/40 uppercase px-2 py-1.5">{group.group}</p>}
              {group.items.map(item => {
                const active = view === item.view;
                return (
                  <button key={item.view} onClick={() => onViewChange(item.view)}
                    className={`w-full flex items-center ${collapsed ? "justify-center px-0" : "gap-2.5 px-2"} py-2 rounded-lg transition-all relative ${active ? "bg-sidebar-accent text-white" : "text-sidebar-foreground/70 hover:bg-sidebar-accent/60 hover:text-sidebar-foreground"}`}
                    title={collapsed ? item.label : undefined}>
                    <span className={active ? "text-violet-300" : ""}>{item.icon}</span>
                    {!collapsed && <span style={{ fontSize: "12px", fontWeight: active ? 600 : 400 }} className="truncate">{item.label}</span>}
                    {item.view === "chat-inbox" && chatUnread > 0 && (
                      <span aria-label={`${chatUnread} tin nhắn chưa đọc`} className={`${collapsed ? "absolute -top-1 -right-1" : "ml-auto"} bg-rose-500 text-white rounded-full px-1.5 py-0.5`} style={{ fontSize: "9px", fontWeight: 700 }}>{chatUnread > 99 ? "99+" : chatUnread}</span>
                    )}
                    {!collapsed && item.view === "notifications" && unreadCount > 0 && (
                      <span className="ml-auto bg-rose-500 text-white rounded-full px-1.5 py-0.5" style={{ fontSize: "9px", fontWeight: 700 }}>{unreadCount}</span>
                    )}
                    {!collapsed && item.badge && item.view !== "notifications" && (
                      <span className="ml-auto bg-rose-500 text-white rounded-full px-1.5 py-0.5" style={{ fontSize: "9px", fontWeight: 700 }}>{item.badge}</span>
                    )}
                  </button>
                );
              })}
            </div>
          ))}
        </nav>

        {/* User footer */}
        <div className="p-2 border-t border-sidebar-border">
          <div className={`flex items-center gap-2 px-1.5 py-1.5 rounded-lg ${collapsed ? "justify-center" : ""}`}>
            <div className={`w-7 h-7 rounded-lg bg-gradient-to-br ${ROLE_COLORS[role]} flex items-center justify-center shrink-0`}>
              <span style={{ fontSize: "10px", fontWeight: 700, color: "white" }}>{initials}</span>
            </div>
            {!collapsed && (
              <div className="flex-1 min-w-0">
                <p style={{ fontSize: "11px", fontWeight: 600 }} className="text-white truncate">{userName}</p>
                <p style={{ fontSize: "10px" }} className="text-sidebar-foreground/50 truncate">{ROLE_LABELS[role]}</p>
              </div>
            )}
            {!collapsed && (
              <button onClick={onLogout} className="text-sidebar-foreground/40 hover:text-rose-400 transition-colors" title="Đăng xuất">
                <LogOut className="w-3.5 h-3.5" />
              </button>
            )}
          </div>
        </div>
      </aside>

      {/* Main content */}
      <div className="flex-1 flex flex-col overflow-hidden">
        {/* Topbar */}
        <header className="h-12 border-b border-border bg-card flex items-center px-5 gap-3 shrink-0">
          <div className="flex-1">
            <h1 style={{ fontSize: "13px", fontWeight: 600 }} className="text-foreground">
              {nav.flatMap(g => g.items).find(i => i.view === view)?.label || "Dashboard"}
            </h1>
          </div>
          <div className="flex items-center gap-2">
            <span style={{ fontSize: "11px" }} className="text-muted-foreground">Hệ thống Quản lý Đào tạo · {new Date().toLocaleDateString("vi-VN")}</span>
            <button onClick={() => setDarkMode(d => !d)} className="p-1.5 rounded-lg text-muted-foreground hover:bg-muted transition-colors">
              {darkMode ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
            </button>
          </div>
        </header>

        {/* Page content */}
        <main className="flex-1 overflow-y-auto p-5 bg-background">
          {children}
        </main>
      </div>
    </div>
  );
}
