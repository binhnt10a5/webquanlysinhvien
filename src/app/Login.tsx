import { useState } from "react";
import { GraduationCap, Eye, EyeOff, Shield, BookOpen, Users, UserCheck, School, RefreshCw } from "lucide-react";
import { toast } from "sonner";
import { authAPI, saveAuth, mapRole, type AppUser, type AppRole } from "./services/api";

const QUICK_LOGINS = [
  { label: "Quản trị viên", username: "admin",     icon: <Users className="w-4 h-4" />,     color: "from-rose-500 to-red-600",      desc: "Tài khoản, phân quyền, cấu hình hệ thống" },
  { label: "Phòng Đào tạo", username: "training",  icon: <Shield className="w-4 h-4" />,    color: "from-blue-500 to-indigo-600",   desc: "Sinh viên, giảng viên, lớp HP, TKB, điểm" },
  { label: "Trưởng khoa",   username: "head",     icon: <School className="w-4 h-4" />,    color: "from-amber-500 to-orange-500",  desc: "Phân công giảng dạy, chương trình đào tạo" },
  { label: "Giảng viên",    username: "GV001",     icon: <UserCheck className="w-4 h-4" />, color: "from-emerald-500 to-teal-600",  desc: "Điểm danh, nhập điểm, tài liệu, bài tập" },
  { label: "Sinh viên",     username: "SV001",     icon: <BookOpen className="w-4 h-4" />,  color: "from-violet-500 to-purple-600", desc: "Đăng ký HP, lịch học, kết quả, học phí" },
];

interface Props { onLogin(user: AppUser): void }

export function Login({ onLogin }: Props) {
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [showPwd, setShowPwd] = useState(false);
  const [loading, setLoading] = useState(false);
  const [initing, setIniting] = useState(false);

  const doLogin = async (u: string, p: string) => {
    setLoading(true);
    try {
      const resp = await authAPI.login(u, p);
      const role = mapRole(resp.role) as AppRole;
      const user: AppUser = {
        username: resp.username, role,
        refId: resp.refId, name: resp.name, email: resp.email,
        firstLogin: resp.firstLogin, token: resp.token,
      };
      saveAuth(resp.token, user);
      onLogin(user);
    } catch (e: any) {
      if (e.message && e.message.includes("Không thể kết nối đến máy chủ")) {
        toast.error("Không thể kết nối đến Spring Boot. Đang tự động chuyển sang Chế độ Offline để bạn trải nghiệm...");
        localStorage.setItem("offline_mode", "true");
        setTimeout(() => window.location.reload(), 1500);
        return;
      }
      toast.error(e.message || "Sai tài khoản hoặc mật khẩu");
    } finally {
      setLoading(false);
    }
  };

  const handleLogin = (e: React.FormEvent) => {
    e.preventDefault();
    if (!username.trim() || !password.trim()) {
      toast.error("Vui lòng nhập tài khoản và mật khẩu");
      return;
    }
    doLogin(username.trim(), password);
  };

  const handleInitDemo = async () => {
    setIniting(true);
    try {
      const r = await authAPI.initDemo();
      if (r?.data) {
        toast.success(r.message ?? "Đã khởi tạo dữ liệu demo");
      } else {
        toast.info(r?.message ?? "Dữ liệu demo đã tồn tại");
      }
    } catch {
      toast.error("Không thể kết nối backend. Hãy đảm bảo Spring Boot đang chạy trên cổng 8080.");
    } finally {
      setIniting(false);
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-violet-950 via-indigo-950 to-slate-950 flex">
      {/* Left panel */}
      <div className="hidden lg:flex flex-col justify-center px-16 w-[480px] shrink-0">
        <div className="flex items-center gap-3 mb-8">
          <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-violet-500 to-purple-700 flex items-center justify-center shadow-lg shadow-violet-900/50">
            <GraduationCap className="w-6 h-6 text-white" />
          </div>
          <div>
            <h1 style={{ fontSize: "22px", fontWeight: 800, letterSpacing: "-0.02em" }} className="text-white">EduLMS</h1>
            <p style={{ fontSize: "11px" }} className="text-violet-300">Hệ thống Quản lý Đào tạo</p>
          </div>
        </div>
        <h2 style={{ fontSize: "32px", fontWeight: 800, lineHeight: 1.2, letterSpacing: "-0.02em" }} className="text-white mb-4">
          Quản lý đào tạo<br /><span className="text-violet-400">theo học chế tín chỉ</span>
        </h2>
        <p style={{ fontSize: "14px", lineHeight: 1.7 }} className="text-slate-400 mb-8">
          Nền tảng quản lý toàn diện cho sinh viên, giảng viên, phòng đào tạo và ban lãnh đạo khoa.
        </p>
        <div className="space-y-2 mb-8">
          {[
            "Đăng ký học phần có kiểm tra điều kiện tự động",
            "Quản lý điểm & bảng điểm tích lũy",
            "Lịch thi & thời khóa biểu trực tuyến",
            "Xét cảnh báo học tập & tốt nghiệp",
          ].map(f => (
            <div key={f} className="flex items-center gap-2.5">
              <div className="w-1.5 h-1.5 rounded-full bg-violet-400 shrink-0" />
              <p style={{ fontSize: "13px" }} className="text-slate-300">{f}</p>
            </div>
          ))}
        </div>

        {/* Init demo button */}
        <div className="border border-white/10 rounded-xl p-4 bg-white/5">
          <p style={{ fontSize: "11px", fontWeight: 600 }} className="text-violet-300 mb-1">⚡ Khởi tạo lần đầu</p>
          <p style={{ fontSize: "11px" }} className="text-slate-400 mb-3">
            Nếu DB chưa có dữ liệu, bấm nút bên dưới để tạo 5 tài khoản test + học kỳ hiện tại.
          </p>
          <button
            onClick={handleInitDemo}
            disabled={initing}
            className="flex items-center gap-2 px-3 py-1.5 bg-violet-600/40 hover:bg-violet-600/60 border border-violet-500/40 text-violet-200 rounded-lg transition-all disabled:opacity-50"
            style={{ fontSize: "12px", fontWeight: 500 }}
          >
            <RefreshCw className={`w-3.5 h-3.5 ${initing ? "animate-spin" : ""}`} />
            {initing ? "Đang khởi tạo..." : "Seed dữ liệu demo vào DB"}
          </button>
        </div>
      </div>

      {/* Right panel */}
      <div className="flex-1 flex items-center justify-center px-6 py-10">
        <div className="w-full max-w-md space-y-4">
          {/* Login form */}
          <div className="bg-white/5 backdrop-blur-sm border border-white/10 rounded-2xl p-8 shadow-2xl">
            <div className="lg:hidden flex items-center gap-2 mb-6">
              <div className="w-8 h-8 rounded-xl bg-gradient-to-br from-violet-500 to-purple-700 flex items-center justify-center">
                <GraduationCap className="w-4 h-4 text-white" />
              </div>
              <span style={{ fontSize: "16px", fontWeight: 700 }} className="text-white">EduLMS</span>
            </div>

            <div className="mb-5 flex items-center justify-between">
              <div>
                <h3 style={{ fontSize: "20px", fontWeight: 700 }} className="text-white mb-1">Đăng nhập</h3>
                <p style={{ fontSize: "12px" }} className="text-slate-400">Sử dụng tài khoản được cấp bởi nhà trường</p>
              </div>
              <button
                type="button"
                onClick={() => {
                  const current = localStorage.getItem("offline_mode") === "true";
                  localStorage.setItem("offline_mode", current ? "false" : "true");
                  toast.success(current ? "Đã chuyển sang chế độ Online (Kết nối Spring Boot)" : "Đã chuyển sang chế độ Offline (Dữ liệu giả lập)");
                  setTimeout(() => window.location.reload(), 1000);
                }}
                className={`px-3 py-1.5 rounded-xl border text-[11px] font-semibold transition-all flex items-center gap-1.5 ${
                  localStorage.getItem("offline_mode") === "true"
                    ? "bg-emerald-500/20 border-emerald-500/40 text-emerald-400"
                    : "bg-white/5 border-white/10 text-slate-400 hover:bg-white/10"
                }`}
              >
                <div className={`w-1.5 h-1.5 rounded-full ${localStorage.getItem("offline_mode") === "true" ? "bg-emerald-400 animate-pulse" : "bg-slate-500"}`} />
                {localStorage.getItem("offline_mode") === "true" ? "Chế độ Offline" : "Chế độ Online"}
              </button>
            </div>

            <form onSubmit={handleLogin} className="space-y-4">
              <div>
                <label style={{ fontSize: "12px", fontWeight: 500 }} className="text-slate-300 block mb-1.5">Tên đăng nhập</label>
                <input
                  value={username} onChange={e => setUsername(e.target.value)}
                  placeholder="Nhập tài khoản..."
                  className="w-full px-3 py-2.5 bg-white/10 border border-white/20 rounded-xl text-white placeholder-slate-500 outline-none focus:border-violet-500 focus:ring-2 focus:ring-violet-500/20 transition-all"
                  style={{ fontSize: "13px" }} autoComplete="username" disabled={loading}
                />
              </div>
              <div>
                <label style={{ fontSize: "12px", fontWeight: 500 }} className="text-slate-300 block mb-1.5">Mật khẩu</label>
                <div className="relative">
                  <input
                    value={password} onChange={e => setPassword(e.target.value)}
                    placeholder="Nhập mật khẩu..."
                    type={showPwd ? "text" : "password"}
                    className="w-full px-3 py-2.5 pr-10 bg-white/10 border border-white/20 rounded-xl text-white placeholder-slate-500 outline-none focus:border-violet-500 focus:ring-2 focus:ring-violet-500/20 transition-all"
                    style={{ fontSize: "13px" }} autoComplete="current-password" disabled={loading}
                  />
                  <button type="button" onClick={() => setShowPwd(p => !p)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-500 hover:text-slate-300 transition-colors">
                    {showPwd ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>
              <button type="submit" disabled={loading}
                className="w-full py-2.5 bg-gradient-to-r from-violet-600 to-purple-600 hover:from-violet-500 hover:to-purple-500 text-white rounded-xl transition-all shadow-lg shadow-violet-900/40 disabled:opacity-60 mt-2"
                style={{ fontSize: "13px", fontWeight: 600 }}>
                {loading ? "Đang đăng nhập..." : "Đăng nhập"}
              </button>
            </form>
          </div>

          {/* Quick login */}
          <div>
            <p style={{ fontSize: "11px", fontWeight: 500, letterSpacing: "0.06em" }} className="text-slate-500 uppercase text-center mb-2.5">
              Đăng nhập nhanh — mật khẩu: <span className="font-mono text-slate-400">123456</span>
            </p>
            <div className="grid grid-cols-1 gap-1.5">
              {QUICK_LOGINS.map(q => (
                <button key={q.username}
                  onClick={() => doLogin(q.username, "123456")}
                  disabled={loading}
                  className="flex items-center gap-3 p-2.5 bg-white/5 hover:bg-white/10 border border-white/10 hover:border-white/20 rounded-xl transition-all text-left disabled:opacity-50">
                  <div className={`w-8 h-8 rounded-lg bg-gradient-to-br ${q.color} flex items-center justify-center shrink-0`}>
                    <span className="text-white">{q.icon}</span>
                  </div>
                  <div className="flex-1 min-w-0">
                    <p style={{ fontSize: "12px", fontWeight: 600 }} className="text-white">{q.label}</p>
                    <p style={{ fontSize: "10px" }} className="text-slate-400 truncate">{q.desc}</p>
                  </div>
                  <span style={{ fontSize: "10px" }} className="text-slate-500 font-mono shrink-0">{q.username}</span>
                </button>
              ))}
            </div>
          </div>

          {/* Mobile init button */}
          <div className="lg:hidden flex justify-center">
            <button onClick={handleInitDemo} disabled={initing}
              className="flex items-center gap-2 px-3 py-1.5 bg-violet-600/30 hover:bg-violet-600/50 border border-violet-500/30 text-violet-300 rounded-lg transition-all disabled:opacity-50"
              style={{ fontSize: "11px" }}>
              <RefreshCw className={`w-3 h-3 ${initing ? "animate-spin" : ""}`} />
              {initing ? "Đang seed..." : "Seed dữ liệu demo"}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
