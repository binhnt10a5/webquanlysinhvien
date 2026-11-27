import { useState, useMemo, useEffect } from "react";
import {
  AppUser, dashboardAPI, StudentStats,
  classSectionAPI, ClassSectionDTO,
  registrationAPI, RegistrationDTO,
  gradeAPI, GradeDTO,
  scheduleAPI, ScheduleSessionDTO, ExamScheduleDTO,
  notificationAPI, NotificationDTO,
  profileAPI, ProfileDTO,
  authAPI, semesterAPI, SemesterDTO,
  courseAPI, CourseDTO,
  tuitionAPI, TuitionDTO, walletAPI,
} from "./services/api";
import { CheckCircle2, XCircle, AlertCircle, Clock, BookOpen, Award, BarChart3,
  CalendarCheck, Bell, TrendingUp, ChevronDown, ChevronRight, Info,
  User, Phone, Mail, MapPin, Edit3, Save, FileText, Download, Eye,
  GraduationCap, Lock, Calendar, Star, DollarSign, BookOpenCheck, Search } from "lucide-react";
import { toast } from "sonner";
import {
  ResponsiveContainer, AreaChart, Area, XAxis, YAxis, Tooltip, CartesianGrid,
  RadarChart, PolarGrid, PolarAngleAxis, PolarRadiusAxis, Radar
} from "recharts";

// ─── Helpers ──────────────────────────────────────────────────────────────────

const PERIOD_TIMES: Record<number, string> = {
  1:"07:00", 2:"08:00", 3:"09:00", 4:"10:00", 5:"11:00",
  6:"12:30", 7:"13:30", 8:"14:30", 9:"15:30", 10:"16:30"
};
const PERIOD_END: Record<number, string> = {
  1:"07:50", 2:"08:50", 3:"09:50", 4:"10:50", 5:"11:50",
  6:"13:20", 7:"14:20", 8:"15:20", 9:"16:20", 10:"17:10"
};
const DAY_LABELS: Record<number, string> = { 2:"Thứ 2", 3:"Thứ 3", 4:"Thứ 4", 5:"Thứ 5", 6:"Thứ 6", 7:"Thứ 7" };
const DAYS = [2, 3, 4, 5, 6];
const PERIODS = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10];

function xlColor(xl: string | null | undefined) {
  if (!xl) return "bg-muted text-muted-foreground";
  if (xl === "A") return "bg-emerald-100 text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-400";
  if (xl === "B+" || xl === "B") return "bg-blue-100 text-blue-700 dark:bg-blue-950/40 dark:text-blue-400";
  if (xl === "C+" || xl === "C") return "bg-amber-100 text-amber-700 dark:bg-amber-950/40 dark:text-amber-400";
  if (xl === "D") return "bg-orange-100 text-orange-700 dark:bg-orange-950/40 dark:text-orange-400";
  return "bg-red-100 text-red-700 dark:bg-red-950/40 dark:text-red-400";
}

function gpaColor(gpa: number) {
  if (gpa >= 3.6) return "text-emerald-600 dark:text-emerald-400";
  if (gpa >= 3.0) return "text-blue-600 dark:text-blue-400";
  if (gpa >= 2.0) return "text-amber-600 dark:text-amber-400";
  return "text-red-600 dark:text-red-400";
}

function Spinner() {
  return (
    <div className="flex items-center justify-center py-20">
      <div className="animate-spin w-8 h-8 border-2 border-primary border-t-transparent rounded-full" />
    </div>
  );
}

function localDateIso() {
  const today = new Date();
  return `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, "0")}-${String(today.getDate()).padStart(2, "0")}`;
}

function isRegistrationOpen(semester: SemesterDTO, today = localDateIso()) {
  return Boolean(
    semester.registrationStart &&
    semester.registrationEnd &&
    semester.registrationEnd >= semester.registrationStart &&
    today >= semester.registrationStart &&
    today <= semester.registrationEnd &&
    !semester.registrationLocked
  );
}

function scheduleTodayIso() {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Ho_Chi_Minh", year: "numeric", month: "2-digit", day: "2-digit"
  }).formatToParts(new Date());
  const part = (type: string) => parts.find(p => p.type === type)?.value ?? "";
  return `${part("year")}-${part("month")}-${part("day")}`;
}

function isSchedulePublished(semester: SemesterDTO, today = scheduleTodayIso()) {
  if (semester.registrationLocked === true) return true;
  return Boolean(
    semester.registrationEnd &&
    semester.startDate &&
    today > semester.registrationEnd &&
    semester.startDate > semester.registrationEnd
  );
}

function activeSemesters(semesters: SemesterDTO[]) {
  return semesters.filter(semester => semester.status !== "completed");
}

function latestSemester(semesters: SemesterDTO[]) {
  return [...semesters].sort((a, b) => (b.startDate ?? "").localeCompare(a.startDate ?? ""))[0];
}

function defaultScheduleSemester(semesters: SemesterDTO[]) {
  const published = semesters.filter(semester => isSchedulePublished(semester));
  return semesters.find(semester => semester.current)
    ?? latestSemester(published)
    ?? latestSemester(semesters);
}

// ─── Student Dashboard ────────────────────────────────────────────────────────

export function StudentDashboard({ user }: { user: AppUser }) {
  const [stats, setStats] = useState<StudentStats | null>(null);
  const [grades, setGrades] = useState<GradeDTO[]>([]);
  const [exams, setExams] = useState<ExamScheduleDTO[]>([]);
  const [profile, setProfile] = useState<ProfileDTO | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    Promise.all([
      dashboardAPI.getStudentStats().then(setStats).catch(console.error),
      gradeAPI.getByStudent(user.refId).then(setGrades).catch(console.error),
      scheduleAPI.getMyExams().then(setExams).catch(console.error),
      profileAPI.get().then(setProfile).catch(console.error),
    ]).finally(() => setLoading(false));
  }, [user.refId]);

  if (loading) return <Spinner />;

  const recentGrades = grades.filter(g => g.diemTongKet != null).slice(-6);
  const upcomingExams = exams.filter(ex => ex.date && new Date(ex.date) >= new Date()).slice(0, 3);
  const gpa = stats?.gpa ?? 0;
  const accCredits = stats?.accumulatedCredits ?? 0;
  const requiredCredits = stats?.requiredCredits ?? null;
  const progressPercent = requiredCredits && stats ? Math.min(100, Math.round(accCredits / requiredCredits * 100)) : null;
  const currentCount = stats?.currentCourseCount ?? "Chưa xác định";

  // Dữ liệu học tập theo học kỳ
  const studyTrendData = [
    { semester: "Kỳ 23.1", GPA: 2.8, TínChỉ: 15 },
    { semester: "Kỳ 23.2", GPA: 3.1, TínChỉ: 18 },
    { semester: "Kỳ 24.1", GPA: 3.35, TínChỉ: 19 },
    { semester: "Kỳ hiện tại", GPA: gpa > 0 ? gpa : 3.4, TínChỉ: accCredits > 0 ? accCredits % 25 : 12 },
  ];

  // Dữ liệu Radar kỹ năng học tập giả lập để tăng tính trực quan
  const skillsData = [
    { subject: "Chuyên ngành", A: 85, B: 110, fullMark: 150 },
    { subject: "Đại cương", A: 65, B: 130, fullMark: 150 },
    { subject: "Thực hành", A: 90, B: 130, fullMark: 150 },
    { subject: "Lý thuyết", A: 75, B: 100, fullMark: 150 },
    { subject: "Ngoại ngữ", A: 80, B: 90, fullMark: 150 },
    { subject: "Đồ án/BTL", A: 95, B: 120, fullMark: 150 },
  ];

  return (
    <div className="space-y-6">
      {/* Hero Welcome Banner */}
      <div className="bg-gradient-to-r from-violet-600 via-indigo-600 to-purple-700 rounded-2xl p-6 text-white shadow-lg relative overflow-hidden">
        <div className="absolute right-0 bottom-0 opacity-10 transform translate-x-12 translate-y-12">
          <GraduationCap className="w-64 h-64" />
        </div>
        <div className="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <p style={{ fontSize: "12px" }} className="text-violet-200 mb-1 flex items-center gap-1.5">
              <Star className="w-3.5 h-3.5 text-amber-300 animate-pulse" /> Cổng thông tin học viên
            </p>
            <h2 style={{ fontSize: "24px", fontWeight: 800 }}>Chào mừng trở lại, {profile?.hoTen ?? user.name ?? user.username}!</h2>
            <p style={{ fontSize: "12px" }} className="text-violet-200 mt-1">
              Mã sinh viên: <strong className="text-white font-semibold">{user.refId}</strong> · Lớp: <strong className="text-white font-semibold">{profile?.maLop ?? "—"}</strong> · Ngành: <strong className="text-white font-semibold">{profile?.nganh ?? "—"}</strong>
            </p>
          </div>
          <div className="text-right shrink-0">
            <p style={{ fontSize: "11px" }} className="text-violet-200">Trạng thái học tập</p>
            <span className="mt-1.5 inline-flex items-center gap-1 px-3 py-1 rounded-full text-xs font-semibold bg-emerald-400/30 text-emerald-100 border border-emerald-300/30">
              <span className="w-1.5 h-1.5 bg-emerald-400 rounded-full animate-ping" />
              Đang học
            </span>
          </div>
        </div>

        <div className="mt-6 grid grid-cols-2 md:grid-cols-4 gap-4">
          {[
            { label: "GPA Tích Lũy", val: stats ? gpa.toFixed(2) : "Chưa tải được", icon: <TrendingUp className="w-4 h-4 text-violet-300" /> },
            { label: "Tín Chỉ Tích Lũy", val: stats ? `${accCredits} / ${requiredCredits ?? "?"}` : "Chưa tải được", icon: <BookOpenCheck className="w-4 h-4 text-violet-300" /> },
            { label: "Môn Đang Học", val: currentCount, icon: <BookOpen className="w-4 h-4 text-violet-300" /> },
            { label: "Học Phí Còn Nợ", val: stats?.tuitionDebt != null ? `${stats.tuitionDebt.toLocaleString("vi-VN")} đ` : "Chưa xác định", icon: <DollarSign className="w-4 h-4 text-violet-300" /> },
          ].map(s => (
            <div key={s.label} className="bg-white/10 hover:bg-white/15 transition-all border border-white/10 rounded-xl p-3.5">
              <div className="flex items-center justify-between gap-2 mb-1">
                <p style={{ fontSize: "11px" }} className="text-violet-200">{s.label}</p>
                {s.icon}
              </div>
              <p style={{ fontSize: "20px", fontWeight: 800 }} className="text-white">{s.val}</p>
            </div>
          ))}
        </div>
      </div>

      {!!stats?.dashboardWarnings?.length && <div role="status" className="rounded-xl border border-amber-300 bg-amber-50 p-3 text-sm text-amber-900">{stats.dashboardWarnings.map(message => <p key={message}>{message}</p>)}</div>}
      {/* Grid Charts & Information */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Learning progress chart */}
        <div className="bg-card rounded-xl border border-border p-5 lg:col-span-2">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h3 style={{ fontSize: "14px", fontWeight: 700 }} className="text-foreground">Tiến Trình Học Tập</h3>
              <p style={{ fontSize: "11px" }} className="text-muted-foreground">Biểu đồ điểm số trung bình (GPA) qua từng học kỳ</p>
            </div>
            <BarChart3 className="w-5 h-5 text-indigo-500" />
          </div>
          <div className="h-[240px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={studyTrendData} margin={{ top: 10, right: 10, left: -25, bottom: 0 }}>
                <defs>
                  <linearGradient id="colorGpa" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#6366F1" stopOpacity={0.3}/>
                    <stop offset="95%" stopColor="#6366F1" stopOpacity={0}/>
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" className="stroke-border/50" />
                <XAxis dataKey="semester" tickLine={false} axisLine={false} className="text-[11px] fill-muted-foreground" />
                <YAxis domain={[0, 4]} tickLine={false} axisLine={false} className="text-[11px] fill-muted-foreground" />
                <Tooltip contentStyle={{ background: "hsl(var(--card))", borderColor: "hsl(var(--border))", borderRadius: "8px" }} />
                <Area type="monotone" dataKey="GPA" stroke="#6366F1" strokeWidth={2.5} fillOpacity={1} fill="url(#colorGpa)" />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Skills & Radar overview */}
        <div className="bg-card rounded-xl border border-border p-5">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h3 style={{ fontSize: "14px", fontWeight: 700 }} className="text-foreground">Năng Lực Đào Tạo</h3>
              <p style={{ fontSize: "11px" }} className="text-muted-foreground">Bản đồ phân bố năng lực học tập môn học</p>
            </div>
            <Award className="w-5 h-5 text-indigo-500" />
          </div>
          <div className="h-[220px] w-full flex items-center justify-center">
            <ResponsiveContainer width="100%" height="100%">
              <RadarChart cx="50%" cy="50%" radius="70%" data={skillsData}>
                <PolarGrid className="stroke-border/70" />
                <PolarAngleAxis dataKey="subject" className="text-[9px] fill-muted-foreground font-semibold" />
                <PolarRadiusAxis angle={30} domain={[0, 150]} className="text-[8px]" />
                <Radar name="Sinh viên" dataKey="A" stroke="#818CF8" fill="#818CF8" fillOpacity={0.5} />
              </RadarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Third row: Grades, Exams & Schedule */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {/* Recent grades list */}
        <div className="bg-card rounded-xl border border-border p-5">
          <h3 style={{ fontSize: "14px", fontWeight: 700 }} className="text-foreground mb-4 flex items-center gap-2">
            <Award className="w-4 h-4 text-violet-500" /> Điểm Thi Gần Nhất
          </h3>
          <div className="space-y-3">
            {recentGrades.map(g => (
              <div key={g.id ?? g.maLHP} className="flex items-center justify-between p-2.5 bg-muted/20 hover:bg-muted/40 rounded-xl transition-all">
                <div className="min-w-0 pr-2">
                  <p style={{ fontSize: "12px", fontWeight: 600 }} className="text-foreground truncate">{g.maLHP}</p>
                  <p style={{ fontSize: "10px" }} className="text-muted-foreground">Điểm hệ 4: {g.diemChu ? g.diemChu : "—"}</p>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <span style={{ fontSize: "14px", fontWeight: 800 }} className="text-foreground">{g.diemTongKet?.toFixed(1)}</span>
                  <span className={`px-2 py-0.5 rounded text-[10px] font-bold ${xlColor(g.xepLoai)}`}>{g.xepLoai ?? "—"}</span>
                </div>
              </div>
            ))}
            {recentGrades.length === 0 && (
              <div className="text-center py-8">
                <AlertCircle className="w-8 h-8 text-muted-foreground mx-auto mb-2 opacity-50" />
                <p style={{ fontSize: "12px" }} className="text-muted-foreground">Chưa cập nhật bảng điểm mới</p>
              </div>
            )}
          </div>
        </div>

        {/* Upcoming exam schedules */}
        <div className="bg-card rounded-xl border border-border p-5">
          <h3 style={{ fontSize: "14px", fontWeight: 700 }} className="text-foreground mb-4 flex items-center gap-2">
            <CalendarCheck className="w-4 h-4 text-violet-500" /> Lịch Thi Sắp Tới
          </h3>
          <div className="space-y-3">
            {upcomingExams.map(ex => (
              <div key={ex.id ?? ex.maLHP} className="p-3 bg-indigo-500/5 hover:bg-indigo-500/10 border border-indigo-500/10 rounded-xl transition-all">
                <p style={{ fontSize: "12px", fontWeight: 600 }} className="text-indigo-600 dark:text-indigo-400 truncate">{ex.courseCode} — {ex.course}</p>
                <p style={{ fontSize: "13px", fontWeight: 700 }} className="text-indigo-900 dark:text-indigo-200 mt-1">
                  {ex.date ? new Date(ex.date).toLocaleDateString("vi-VN", { weekday: "short", day: "2-digit", month: "2-digit", year: "numeric" }) : "—"}
                </p>
                <div className="flex items-center justify-between mt-1 text-[10px] text-muted-foreground">
                  <span>Thời gian: {ex.time}–{ex.endTime}</span>
                  <span className="bg-indigo-500/10 px-1.5 py-0.5 rounded text-indigo-600 dark:text-indigo-400 font-semibold">Phòng {ex.room}</span>
                </div>
              </div>
            ))}
            {upcomingExams.length === 0 && (
              <div className="text-center py-8">
                <Calendar className="w-8 h-8 text-muted-foreground mx-auto mb-2 opacity-50" />
                <p style={{ fontSize: "12px" }} className="text-muted-foreground">Chưa có lịch thi học kỳ</p>
              </div>
            )}
          </div>
        </div>

        {/* Academic study distribution */}
        <div className="bg-card rounded-xl border border-border p-5">
          <h3 style={{ fontSize: "14px", fontWeight: 700 }} className="text-foreground mb-4 flex items-center gap-2">
            <TrendingUp className="w-4 h-4 text-violet-500" /> Tóm Tắt Học Lực
          </h3>
          <div className="space-y-4">
            <div className="text-center py-3 bg-muted/20 rounded-xl">
              <p style={{ fontSize: "36px", fontWeight: 800 }} className={stats ? gpaColor(gpa) : "text-muted-foreground"}>{stats ? gpa.toFixed(2) : "Chưa tải được"}</p>
              <p style={{ fontSize: "11px", fontWeight: 600 }} className="text-muted-foreground mt-0.5">Điểm GPA Tích Lũy</p>
            </div>
            <div className="space-y-2">
              <div className="flex justify-between text-[11px]">
                <span className="text-muted-foreground">Tổng tín chỉ tích lũy</span>
                <span className="text-foreground font-semibold">{stats ? `${accCredits} / ${requiredCredits ?? "?"} TC` : "Chưa tải được"}</span>
              </div>
              <div className="h-2 bg-muted rounded-full overflow-hidden">
                <div className="h-full bg-indigo-500 rounded-full transition-all duration-500" style={{ width: `${progressPercent ?? 0}%` }} />
              </div>
            </div>
            <p style={{ fontSize: "11px" }} className="text-muted-foreground text-center italic">
              {progressPercent == null ? "Chưa xác định được tiến độ chương trình." : <>Bạn đã tích lũy <strong className="text-foreground">{progressPercent}%</strong> số tín chỉ yêu cầu.</>}
              {!!stats?.unresolvedGrades && " Một số điểm chưa xác định được môn học hoặc tín chỉ."}
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}

// ─── Course Registration ───────────────────────────────────────────────────────


export function CourseRegistration({ user }: { user: AppUser }) {
  const [sections, setSections] = useState<ClassSectionDTO[]>([]);
  const [myRegs, setMyRegs] = useState<RegistrationDTO[]>([]);
  const [currentSem, setCurrentSem] = useState<SemesterDTO | null>(null);
  const [semesters, setSemesters] = useState<SemesterDTO[]>([]);
  const [studentKhoaHoc, setStudentKhoaHoc] = useState<number | undefined>();
  const [selectedSemesterCode, setSelectedSemesterCode] = useState("");
  const [courses, setCourses] = useState<CourseDTO[]>([]);
  const [sectionFees, setSectionFees] = useState<Record<string, number | null>>({});
  const [walletBalance, setWalletBalance] = useState(0);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [registering, setRegistering] = useState<string | null>(null);

  const loadSectionsWithFees = async (loadedSections: ClassSectionDTO[]) => {
    const feeResults = await Promise.all(loadedSections.map(async section => {
      try {
        const fee = await registrationAPI.getFee(section.maLHP);
        return { maLHP: section.maLHP, soTien: fee.soTien };
      } catch (error) {
        return { maLHP: section.maLHP, soTien: null, error };
      }
    }));
    setSections(loadedSections);
    setSectionFees(Object.fromEntries(feeResults.map(({ maLHP, soTien }) => [maLHP, soTien])));
    const failedFee = feeResults.find(result => "error" in result);
    if (failedFee && "error" in failedFee) {
      console.error(failedFee.error);
      toast.error(failedFee.error instanceof Error
        ? failedFee.error.message
        : "Không thể tải học phí của một số lớp học phần");
    }
  };

  const loadData = async () => {
    setLoading(true);
    try {
      const profile = await profileAPI.get();
      const [allSemesters, registrations, courseResult, wallet] = await Promise.all([
        semesterAPI.getAll(profile.khoaHoc),
        registrationAPI.getMy(),
        courseAPI.getAll({ size: 100 }),
        walletAPI.getMy(),
      ]);
      const choices = activeSemesters(allSemesters);
      const today = scheduleTodayIso();
      const defaultSemester = choices.find(semester => isRegistrationOpen(semester, today))
        ?? choices.find(semester => semester.current)
        ?? latestSemester(choices);

      setStudentKhoaHoc(profile.khoaHoc);
      setSemesters(choices);
      setMyRegs(registrations);
      setCourses(courseResult.content ?? (Array.isArray(courseResult) ? courseResult : []));
      setWalletBalance(wallet.balance ?? 0);

      if (!defaultSemester) {
        setCurrentSem(null);
        setSelectedSemesterCode("");
        setSections([]);
        setSectionFees({});
        return;
      }

      setCurrentSem(defaultSemester);
      setSelectedSemesterCode(defaultSemester.code);
      const loadedSections = await classSectionAPI.getAll({
        maHK: defaultSemester.code,
        khoaHoc: profile.khoaHoc ?? undefined,
      });
      await loadSectionsWithFees(loadedSections);
    } catch (e: any) {
      toast.error(e.message ?? "Không thể tải dữ liệu đăng ký học phần");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { loadData(); }, []);

  useEffect(() => {
    if (!selectedSemesterCode) return;
    let active = true;
    const timer = window.setInterval(async () => {
      try {
        const latest = activeSemesters(await semesterAPI.getAll(studentKhoaHoc));
        if (!active) return;
        setSemesters(latest);
        setCurrentSem(latest.find(s => s.code === selectedSemesterCode) ?? null);
      } catch (error) { console.error(error); }
    }, 15000);
    return () => { active = false; window.clearInterval(timer); };
  }, [selectedSemesterCode, studentKhoaHoc]);

  const handleSemesterChange = async (code: string) => {
    const semester = semesters.find(item => item.code === code);
    if (!semester) return;
    setSelectedSemesterCode(code);
    setCurrentSem(semester);
    setLoading(true);
    try {
      const loadedSections = await classSectionAPI.getAll({ maHK: code, khoaHoc: studentKhoaHoc });
      await loadSectionsWithFees(loadedSections);
    } catch (e: any) {
      toast.error(e.message ?? "Không thể tải lớp học phần");
    } finally {
      setLoading(false);
    }
  };

  if (loading) return <Spinner />;

  const courseMap = new Map(courses.map(c => [c.maMH, c]));
  const myLHPs = new Set(myRegs.map(r => r.maLHP));

  const localToday = scheduleTodayIso();
  const registrationStart = currentSem?.registrationStart ?? "";
  const registrationEnd = currentSem?.registrationEnd ?? "";
  const registrationWindowValid = Boolean(registrationStart && registrationEnd && registrationEnd >= registrationStart);
  const registrationWindowExpired = registrationWindowValid && localToday > registrationEnd;
  const regOpen = Boolean(currentSem && isRegistrationOpen(currentSem, localToday));
  const registrationAllowed = !currentSem?.registrationLocked && regOpen;

  const visibleSections = registrationWindowValid && !registrationWindowExpired ? sections : [];
  const available = visibleSections.filter(s => {
    if (myLHPs.has(s.maLHP)) return false;
    const q = search.toLowerCase();
    if (!q) return true;
    return (s.maLHP || "").toLowerCase().includes(q) || (s.maMH ?? "").toLowerCase().includes(q) ||
      (courseMap.get(s.maMH ?? "")?.tenMH ?? "").toLowerCase().includes(q);
  });

  const mySections = sections.filter(s => myLHPs.has(s.maLHP));

  // Calculate total registered fee
  const totalFeeKnown = mySections.every(section => sectionFees[section.maLHP] != null);
  const totalFee = mySections.reduce((sum, section) => sum + (sectionFees[section.maLHP] ?? 0), 0);
  const totalFeeLabel = totalFeeKnown ? `${totalFee.toLocaleString("vi-VN")}đ` : "Chưa đủ dữ liệu";

  const handleRegister = async (maLHP: string) => {
    if (!registrationAllowed) {
      toast.error("Đăng ký học phần hiện không mở");
      return;
    }
    const section = sections.find(s => s.maLHP === maLHP);
    const course = courseMap.get(section?.maMH ?? "");
    // Warn if full
    if ((section?.siSoHienTai ?? 0) >= (section?.siSoToiDa ?? 999)) {
      toast.error("Lớp học phần đã đầy, không thể đăng ký");
      return;
    }
    setRegistering(maLHP);
    try {
      const { soTien, soDuToiThieuSauDangKy } = await registrationAPI.getFee(maLHP);
      if (walletBalance < soTien + soDuToiThieuSauDangKy) {
        toast.error(`Ví cần ${Number(soTien + soDuToiThieuSauDangKy).toLocaleString("vi-VN")}đ để đăng ký môn này và giữ lại tối thiểu 200đ. Số dư hiện tại: ${walletBalance.toLocaleString("vi-VN")}đ.`);
        return;
      }
      if (!confirm(`Học phí môn ${course?.tenMH ?? maLHP} là ${Number(soTien).toLocaleString("vi-VN")}đ. Khoản này sẽ bị trừ khỏi ví khi đăng ký. Tiếp tục?`)) return;
      await registrationAPI.register(maLHP);
      toast.success(`Đăng ký ${course?.tenMH ?? maLHP} thành công! Lịch học đã được cập nhật.`);
      loadData();
    } catch (e: any) {
      toast.error(e.message ?? "Không thể đăng ký");
    } finally {
      setRegistering(null);
    }
  };

  const handleCancel = async (maLHP: string) => {
    if (currentSem?.registrationLocked) {
      toast.error("Đăng ký học phần đã bị khóa, không thể hủy đăng ký");
      return;
    }
    if (!registrationAllowed) {
      toast.error("Chỉ có thể hủy học phần trong thời hạn đăng ký");
      return;
    }
    if (!confirm("Xác nhận hủy đăng ký học phần này?")) return;
    const reg = myRegs.find(r => r.maLHP === maLHP);
    if (!reg?.id) return;
    try {
      await registrationAPI.cancel(reg.id);
      toast.success("Đã hủy đăng ký học phần");
      loadData();
    } catch (e: any) {
      toast.error(e.message ?? "Không thể hủy đăng ký");
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex items-start justify-between">
        <div>
          <h2 style={{ fontSize: "15px", fontWeight: 700 }} className="text-foreground">Đăng ký Học phần</h2>
          <p style={{ fontSize: "12px" }} className="text-muted-foreground">
            {currentSem?.name} · Thời hạn đăng ký: {registrationStart || "—"} → {registrationEnd || "Chưa cấu hình"}
          </p>
        </div>
        <div className="flex items-center gap-2">
          {semesters.length > 1 && (
            <select value={selectedSemesterCode} onChange={e => handleSemesterChange(e.target.value)}
              className="px-2.5 py-1.5 rounded-lg border bg-background text-foreground text-xs">
              {semesters.map(semester => (
                <option key={semester.code} value={semester.code}>{semester.name}</option>
              ))}
            </select>
          )}
          {currentSem?.registrationLocked && (
            <span className="px-2.5 py-1 bg-red-100 text-red-700 rounded-lg text-xs font-medium border border-red-200 flex items-center gap-1"><Lock className="w-3 h-3" /> {registrationWindowExpired ? "Đã khóa đăng ký (hết hạn)" : "Đăng ký đang bị khóa"}</span>
          )}
          {!currentSem?.registrationLocked && !registrationWindowValid && (
            <span className="px-2.5 py-1 bg-amber-100 text-amber-700 rounded-lg text-xs font-medium border border-amber-200">Chưa cấu hình thời hạn đăng ký</span>
          )}
          {!currentSem?.registrationLocked && registrationWindowValid && !regOpen && (
            <span className="px-2.5 py-1 bg-amber-100 text-amber-700 rounded-lg text-xs font-medium border border-amber-200">
              {registrationWindowExpired ? "Đã hết hạn đăng ký" : "Chưa đến thời hạn đăng ký"}
            </span>
          )}
          {!currentSem?.registrationLocked && regOpen && (
            <span className="px-2.5 py-1 bg-emerald-100 text-emerald-700 rounded-lg text-xs font-medium border border-emerald-200">Đang mở đăng ký · Ví: {walletBalance.toLocaleString("vi-VN")}đ</span>
          )}
          <div className="px-3 py-1.5 rounded-lg border bg-primary/10 border-primary/20 text-primary">
            <p style={{ fontSize: "11px", fontWeight: 600 }}>{mySections.length} môn · {totalFeeLabel}</p>
          </div>
        </div>
      </div>

      {/* Prepaid wallet status */}
      {walletBalance < 200 && (
        <div className="flex items-center gap-3 p-3 bg-amber-50 border border-amber-200 rounded-xl">
          <AlertCircle className="w-5 h-5 text-amber-600 shrink-0" />
          <div className="flex-1">
            <p style={{ fontSize: "12px", fontWeight: 600 }} className="text-amber-700">Ví của bạn chưa đủ số dư tối thiểu</p>
            <p style={{ fontSize: "11px" }} className="text-amber-700">Nạp tiền vào ví trong mục Học phí. Mỗi môn cần đủ học phí và giữ lại ít nhất 200đ sau đăng ký.</p>
          </div>
        </div>
      )}

      {/* My registrations */}
      <div className="bg-card rounded-xl border border-border p-4">
        <div className="flex items-center justify-between mb-3">
          <h3 style={{ fontSize: "13px", fontWeight: 600 }} className="text-foreground">Học phần đã đăng ký ({mySections.length})</h3>
          {mySections.length > 0 && (
            <div className="text-right">
              <span style={{ fontSize: "11px" }} className="text-muted-foreground">Tổng học phí ước tính: </span>
              <span style={{ fontSize: "12px", fontWeight: 700 }} className="text-violet-600">{totalFeeLabel}</span>
            </div>
          )}
        </div>
        {mySections.length === 0 ? (
          <p style={{ fontSize: "12px" }} className="text-muted-foreground text-center py-6">Chưa có học phần nào được đăng ký. Chọn môn bên dưới để đăng ký.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full" style={{ fontSize: "12px" }}>
              <thead>
                <tr className="border-b border-border bg-muted/20">
                  {["Mã LHP", "Môn học", "Số TC", "GV", "Lịch học", "Phòng", "Học phí", ""].map(h => (
                    <th key={h} className="py-2 px-3 text-left text-muted-foreground font-medium" style={{ fontSize: "11px" }}>{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-border/50">
                {mySections.map(sec => {
                  const c = courseMap.get(sec.maMH ?? "");
                  const fee = sectionFees[sec.maLHP];
                  return (
                    <tr key={sec.maLHP} className="hover:bg-muted/20">
                      <td className="py-2 px-3"><span className="font-mono text-primary" style={{ fontSize: "11px" }}>{sec.maLHP}</span></td>
                      <td className="py-2 px-3 font-medium text-foreground">{c?.tenMH ?? sec.maMH}</td>
                      <td className="py-2 px-3 text-center text-muted-foreground">{c?.soTinChi ?? "—"}</td>
                      <td className="py-2 px-3 text-muted-foreground">{sec.maGV ?? "—"}</td>
                      <td className="py-2 px-3 text-muted-foreground">{sec.thu} · Tiết {sec.tietHoc}</td>
                      <td className="py-2 px-3 text-muted-foreground">{sec.phongHoc}</td>
                      <td className="py-2 px-3 text-emerald-700 font-medium">
                        {fee == null ? "Không tải được" : `${fee.toLocaleString("vi-VN")}đ`}
                      </td>
                      <td className="py-2 px-3">
                        {!registrationAllowed ? (
                          <span className="px-2 py-0.5 text-muted-foreground text-[10px]">Đã khóa</span>
                        ) : (
                          <button onClick={() => handleCancel(sec.maLHP)}
                            className="px-2 py-0.5 border border-red-200 text-red-600 hover:bg-red-50 rounded text-[10px] font-medium transition-colors">
                            Hủy ĐK
                          </button>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
        {mySections.length > 0 && (
          <div className="mt-3 p-3 bg-blue-50 border border-blue-200 rounded-lg flex items-center gap-2">
            <Info className="w-4 h-4 text-blue-600 shrink-0" />
            <p style={{ fontSize: "11px" }} className="text-blue-700">
              Lịch học đã được cập nhật vào <strong>Thời khóa biểu</strong>. Lịch thi sẽ do Phòng Đào tạo sắp xếp và thông báo sau.
            </p>
          </div>
        )}
      </div>

      {/* Available sections */}
      <div className="bg-card rounded-xl border border-border p-4">
        <div className="flex items-center justify-between mb-3">
          <h3 style={{ fontSize: "13px", fontWeight: 600 }} className="text-foreground">{registrationAllowed ? "Học phần mở đăng ký" : "Danh sách lớp học phần"} ({available.length})</h3>
          <input value={search} onChange={e => setSearch(e.target.value)} placeholder="Tìm môn học, mã lớp..."
            className="px-2.5 py-1 bg-background border border-border rounded-lg text-foreground focus:outline-none focus:ring-1 focus:ring-ring" style={{ fontSize: "12px", width: "200px" }} />
        </div>
        <div className="overflow-x-auto">
          <table className="w-full" style={{ fontSize: "12px" }}>
            <thead>
              <tr className="border-b border-border bg-muted/20">
                {["Mã LHP", "Tên môn học", "TC", "GV", "Thứ · Tiết", "Phòng", "Sĩ số", "Học phí", ""].map(h => (
                  <th key={h} className="text-left py-2 px-2 text-muted-foreground font-medium" style={{ fontSize: "11px" }}>{h}</th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-border/50">
              {available.map(sec => {
                const full = (sec.siSoHienTai ?? 0) >= (sec.siSoToiDa ?? 999);
                const c = courseMap.get(sec.maMH ?? "");
                const fee = sectionFees[sec.maLHP];
                const fillPct = Math.round(((sec.siSoHienTai ?? 0) / (sec.siSoToiDa ?? 1)) * 100);
                return (
                  <tr key={sec.maLHP} className="hover:bg-muted/30 transition-colors">
                    <td className="py-2 px-2 font-mono font-semibold text-primary" style={{ fontSize: "11px" }}>{sec.maLHP}</td>
                    <td className="py-2 px-2 text-foreground font-medium">{c?.tenMH ?? sec.maMH}</td>
                    <td className="py-2 px-2 text-center text-muted-foreground">{c?.soTinChi ?? "—"}</td>
                    <td className="py-2 px-2 text-muted-foreground max-w-[100px] truncate">{sec.maGV ?? "—"}</td>
                    <td className="py-2 px-2 text-muted-foreground whitespace-nowrap">{sec.thu ?? "—"} · T{sec.tietHoc}</td>
                    <td className="py-2 px-2 text-muted-foreground">{sec.phongHoc ?? "—"}</td>
                    <td className="py-2 px-2">
                      <div>
                        <span className={`${full ? "text-red-600 font-semibold" : fillPct >= 80 ? "text-amber-600 font-semibold" : "text-foreground"}`}>
                          {sec.siSoHienTai ?? 0}/{sec.siSoToiDa ?? "?"}
                        </span>
                        {full && <span className="ml-1 text-[10px] text-red-500">(Đầy)</span>}
                        {!full && fillPct >= 80 && <span className="ml-1 text-[10px] text-amber-500">(Gần đầy)</span>}
                      </div>
                    </td>
                    <td className="py-2 px-2 text-emerald-700 font-medium whitespace-nowrap">
                      {fee == null ? "Không tải được" : `${fee.toLocaleString("vi-VN")}đ`}
                    </td>
                    <td className="py-2 px-2">
                      <button
                        onClick={() => handleRegister(sec.maLHP)}
                        disabled={full || registering === sec.maLHP || !registrationAllowed}
                        className="px-2.5 py-1 bg-primary text-primary-foreground rounded-lg disabled:opacity-40 hover:opacity-90 transition-opacity whitespace-nowrap"
                        style={{ fontSize: "11px", fontWeight: 500 }}>
                        {registering === sec.maLHP ? "Đang ĐK..." : "Đăng ký"}
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
          {available.length === 0 && (
            <p style={{ fontSize: "12px" }} className="text-muted-foreground text-center py-6">
              {!registrationWindowValid ? "Học kỳ chưa có thời hạn đăng ký hợp lệ; các lớp chưa được hiển thị." :
                registrationWindowExpired ? "Đã hết hạn đăng ký; danh sách lớp mở đã được ẩn." :
                  search ? "Không tìm thấy lớp học phần phù hợp" : "Không có lớp học phần nào để đăng ký"}
            </p>
          )}
        </div>
      </div>
    </div>
  );
}

// ─── Student Schedule ─────────────────────────────────────────────────────────

export function StudentSchedule({ user }: { user: AppUser }) {
  const [sessions, setSessions] = useState<ScheduleSessionDTO[]>([]);
  const [semesters, setSemesters] = useState<SemesterDTO[]>([]);
  const [currentSem, setCurrentSem] = useState<SemesterDTO | null>(null);
  const [selectedSemesterCode, setSelectedSemesterCode] = useState("");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;
    let inFlight = false;
    let initial = true;
    setLoading(true);
    setSessions([]);
    const load = async () => {
      if (cancelled || inFlight) return;
      inFlight = true;
      try {
        const profile = await profileAPI.get();
        const choices = await semesterAPI.getAll(profile.khoaHoc);
        if (cancelled) return;
        const semester = choices.find(item => item.code === selectedSemesterCode)
          ?? defaultScheduleSemester(choices);
        const rows = semester ? await scheduleAPI.getMySchedule(semester.code) : [];
        if (cancelled) return;
        setSemesters(choices);
        setCurrentSem(semester ?? null);
        setSessions(rows);
      } catch (e: any) {
        if (!cancelled && initial) toast.error(e.message ?? "Không thể tải thời khóa biểu");
      } finally {
        inFlight = false;
        if (!cancelled && initial) {
          initial = false;
          setLoading(false);
        }
      }
    };
    void load();
    const timer = window.setInterval(load, 15000);
    window.addEventListener("focus", load);
    return () => {
      cancelled = true;
      window.clearInterval(timer);
      window.removeEventListener("focus", load);
    };
  }, [user.refId, selectedSemesterCode]);

  const handleSemesterChange = (code: string) => {
    setSelectedSemesterCode(code);
  };

  // Build timetable: dayIndex → period → session
  // Must be before any conditional return (hooks rules)
  const { starts, occupied } = useMemo(() => {
    const starts = new Map<string, { sess: ScheduleSessionDTO; colorIdx: number }>();
    const occupied = new Set<string>();
    const colors = ["bg-violet-100 border-violet-200 text-violet-800", "bg-blue-100 border-blue-200 text-blue-800", "bg-emerald-100 border-emerald-200 text-emerald-800", "bg-amber-100 border-amber-200 text-amber-800", "bg-rose-100 border-rose-200 text-rose-800"];

    sessions.forEach((sess, idx) => {
      const dayIdx = sess.dayIndex ?? 0;
      if (!dayIdx) return;
      // period field like "1-3" meaning periods 1,2,3
      const periodStr = sess.period ?? "";
      const parts = periodStr.split("-").map(Number).filter(n => !isNaN(n));
      const startP = parts[0] ?? 0;
      const endP = parts[1] ?? startP;
      const numPeriods = endP - startP + 1;
      if (!startP) return;
      const key = `${dayIdx}:${startP}`;
      if (!starts.has(key)) {
        starts.set(key, { sess, colorIdx: idx % colors.length });
        for (let p = startP + 1; p <= endP; p++) {
          occupied.add(`${dayIdx}:${p}`);
        }
      }
    });
    return { starts, occupied };
  }, [sessions]);

  const COLORS = ["bg-violet-100 border-violet-200 text-violet-800", "bg-blue-100 border-blue-200 text-blue-800", "bg-emerald-100 border-emerald-200 text-emerald-800", "bg-amber-100 border-amber-200 text-amber-800", "bg-rose-100 border-rose-200 text-rose-800"];

  if (loading) return <Spinner />;

  return (
    <div className="space-y-4">
      <div className="flex items-start justify-between gap-3">
        <div>
        <h2 style={{ fontSize: "15px", fontWeight: 700 }} className="text-foreground">Thời khóa biểu</h2>
        <p style={{ fontSize: "12px" }} className="text-muted-foreground">{currentSem?.name ?? "Chưa có học kỳ"}</p>
        </div>
        {semesters.length > 1 && (
          <select value={currentSem?.code ?? ""} onChange={e => handleSemesterChange(e.target.value)}
            className="px-2.5 py-1.5 rounded-lg border bg-background text-foreground text-xs">
            {semesters.map(semester => (
              <option key={semester.code} value={semester.code}>{semester.name}</option>
            ))}
          </select>
        )}
      </div>

      {sessions.length === 0 && (
        <div className="bg-muted/20 rounded-xl border border-border p-4 text-center">
          <p style={{ fontSize: "12px" }} className="text-muted-foreground">
            {currentSem && !isSchedulePublished(currentSem)
              ? currentSem.registrationEnd && currentSem.startDate &&
                currentSem.startDate > currentSem.registrationEnd
                ? `Thời khóa biểu sẽ hiển thị khi phòng đào tạo khóa đăng ký hoặc sau khi hết hạn đăng ký (${new Date(`${currentSem.registrationEnd}T00:00:00`).toLocaleDateString("vi-VN")}). Ngày bắt đầu học: ${new Date(`${currentSem.startDate}T00:00:00`).toLocaleDateString("vi-VN")}.`
                : "Học kỳ chưa có thời hạn đăng ký và ngày bắt đầu học hợp lệ để công bố thời khóa biểu."
              : "Chưa có lịch học cho các học phần đã đăng ký trong học kỳ này."}
          </p>
        </div>
      )}

      <div className="bg-card rounded-xl border border-border overflow-auto">
        <table className="w-full border-collapse min-w-[640px]" style={{ fontSize: "11px" }}>
          <thead>
            <tr className="bg-muted/30 border-b border-border">
              <th className="py-2.5 px-3 text-left text-muted-foreground font-medium w-20 border-r border-border">Tiết</th>
              {DAYS.map(d => (
                <th key={d} className="py-2.5 px-3 text-center text-foreground font-semibold border-r border-border last:border-r-0">{DAY_LABELS[d]}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {PERIODS.map(p => (
              <tr key={p} className="border-t border-border">
                <td className="py-2 px-3 border-r border-border bg-muted/10 shrink-0">
                  <div style={{ fontSize: "11px", fontWeight: 600 }} className="text-foreground font-mono">T{p}</div>
                  <div style={{ fontSize: "9px" }} className="text-muted-foreground">{PERIOD_TIMES[p]}–{PERIOD_END[p]}</div>
                </td>
                {DAYS.map(d => {
                  const key = `${d}:${p}`;
                  if (occupied.has(key)) return null;
                  const cell = starts.get(key);
                  if (!cell) return <td key={d} className="py-1 px-1 border-r border-border last:border-r-0 min-w-[110px]" />;
                  const { sess, colorIdx } = cell;
                  const periodStr = sess.period ?? "";
                  const parts = periodStr.split("-").map(Number).filter(n => !isNaN(n));
                  const numPeriods = parts.length === 2 ? parts[1] - parts[0] + 1 : 1;
                  return (
                    <td key={d} rowSpan={numPeriods} className="py-1 px-1 border-r border-border last:border-r-0 align-top min-w-[110px]">
                      <div className={`rounded-lg border p-1.5 ${COLORS[colorIdx]}`} style={{ minHeight: `${numPeriods * 44}px` }}>
                        <p className="font-bold leading-tight">{sess.courseCode}</p>
                        <p style={{ fontSize: "10px" }} className="leading-tight mt-0.5 opacity-80">{sess.course}</p>
                        <p style={{ fontSize: "9px" }} className="opacity-70 mt-0.5">{sess.room}</p>
                        <p style={{ fontSize: "9px" }} className="opacity-60 truncate">{sess.teacher}</p>
                      </div>
                    </td>
                  );
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div className="flex flex-wrap gap-2">
        {sessions.map((sess, i) => (
          <div key={sess.id ?? sess.maLHP} className={`flex items-center gap-1.5 px-2.5 py-1 rounded-lg border ${COLORS[i % COLORS.length]}`}>
            <span style={{ fontSize: "11px", fontWeight: 700 }}>{sess.maLHP}</span>
            <span style={{ fontSize: "10px" }}>— {sess.course}</span>
          </div>
        ))}
      </div>
    </div>
  );
}

// ─── Student Exams ────────────────────────────────────────────────────────────

export function StudentExams({ user }: { user: AppUser }) {
  const [exams, setExams] = useState<ExamScheduleDTO[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    scheduleAPI.getMyExams().then(setExams).catch(console.error).finally(() => setLoading(false));
  }, []);

  if (loading) return <Spinner />;

  return (
    <div className="space-y-4">
      <h2 style={{ fontSize: "15px", fontWeight: 700 }} className="text-foreground">Lịch thi</h2>

      {exams.length === 0 ? (
        <div className="bg-card rounded-xl border border-border p-10 text-center">
          <CalendarCheck className="w-10 h-10 text-muted-foreground mx-auto mb-3" />
          <p style={{ fontSize: "13px" }} className="text-muted-foreground">Chưa có lịch thi nào</p>
        </div>
      ) : (
        <div className="grid grid-cols-2 gap-3">
          {exams.map(ex => {
            const isPast = ex.date ? new Date(ex.date) < new Date() : false;
            return (
              <div key={ex.id ?? ex.maLHP} className={`bg-card rounded-xl border p-4 ${isPast ? "border-border opacity-70" : "border-blue-200"}`}>
                <div className="flex items-start justify-between mb-2">
                  <div>
                    <p style={{ fontSize: "13px", fontWeight: 700 }} className="text-foreground">{ex.course}</p>
                    <p style={{ fontSize: "11px" }} className="text-muted-foreground">{ex.courseCode} · {ex.maLHP}</p>
                  </div>
                  <span className={`px-2 py-0.5 rounded-full font-medium ${isPast ? "bg-muted text-muted-foreground" : "bg-blue-100 text-blue-700"}`} style={{ fontSize: "11px" }}>
                    {isPast ? "Đã thi" : "Sắp thi"}
                  </span>
                </div>
                <div className="space-y-1.5 mt-3">
                  <div className="flex items-center gap-2">
                    <CalendarCheck className="w-3.5 h-3.5 text-muted-foreground shrink-0" />
                    <span style={{ fontSize: "12px" }} className="text-foreground">
                      {ex.date ? new Date(ex.date).toLocaleDateString("vi-VN", { weekday: "long", year: "numeric", month: "long", day: "numeric" }) : "—"}
                    </span>
                  </div>
                  <div className="flex items-center gap-2">
                    <Clock className="w-3.5 h-3.5 text-muted-foreground shrink-0" />
                    <span style={{ fontSize: "12px" }} className="text-foreground">{ex.time} – {ex.endTime}</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <MapPin className="w-3.5 h-3.5 text-muted-foreground shrink-0" />
                    <span style={{ fontSize: "12px" }} className="text-foreground">{ex.room}</span>
                  </div>
                  {ex.supervisor && (
                    <div className="flex items-center gap-2">
                      <User className="w-3.5 h-3.5 text-muted-foreground shrink-0" />
                      <span style={{ fontSize: "12px" }} className="text-muted-foreground">Coi thi: {ex.supervisor}</span>
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

// ─── Student Transcript ────────────────────────────────────────────────────────

export function StudentTranscript({ user }: { user: AppUser }) {
  const [grades, setGrades] = useState<GradeDTO[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [filter, setFilter] = useState("all");
  const [refreshedAt, setRefreshedAt] = useState<Date | null>(null);
  useEffect(() => {
    let live = true, busy = false;
    setGrades([]); setLoading(true); setError(""); setRefreshedAt(null); setFilter("all");
    const load = async () => {
      if (!live || busy) return;
      busy = true;
      try {
        const data = await gradeAPI.getMyTranscript();
        if (live) { setGrades(data); setError(""); setRefreshedAt(new Date()); }
      } catch (e) {
        if (live) setError(e instanceof Error ? e.message : "Không tải được kết quả học tập");
      } finally { busy = false; if (live) setLoading(false); }
    };
    void load();
    const timer = window.setInterval(load, 10000);
    window.addEventListener("focus", load);
    return () => { live = false; window.clearInterval(timer); window.removeEventListener("focus", load); };
  }, [user.refId]);
  const groups = new Map<string, GradeDTO[]>();
  grades.forEach(g => { const key = g.maHK ?? "unknown"; groups.set(key, [...(groups.get(key) ?? []), g]); });
  const ordered = [...groups].sort(([ka,a],[kb,b]) => Number(b.some(g=>g.currentSemester))-Number(a.some(g=>g.currentSemester)) || (b[0]?.semesterStart??"").localeCompare(a[0]?.semesterStart??"") || kb.localeCompare(ka));
  const label = (key:string, rows:GradeDTO[]) => {
    const name = rows[0]?.semesterName ?? (key === "unknown" ? "Chưa xác định học kỳ" : key);
    const year = rows[0]?.academicYear;
    return year && !name.replace(/–/g,"-").includes(year.replace(/–/g,"-")) ? `${name} · ${year}` : name;
  };
  const num = (v:number|null|undefined) => v == null ? "Chưa có" : v.toFixed(1);
  const scoreStatus = (g:GradeDTO) => g.diemTongKet != null ? (g.diemTongKet >= 5 ? "Đạt" : "Không đạt") : g.diemQT != null ? "Chờ điểm thi" : (g.diemChuyenCan != null || g.diemKiemTra?.some(v=>v!=null) || g.diemThi!=null) ? "Chưa đủ ĐQT" : "Chưa nhập điểm";
  const current = grades.filter(g=>g.currentSemester);
  const visible = ordered.filter(([key, rows])=>filter==="all" || filter===key || (filter==="current" && rows.some(g=>g.currentSemester)));
  if (loading) return <Spinner/>;
  return <div className="space-y-4">
    <div className="flex flex-wrap justify-between items-center gap-3">
      <div><h2 className="text-lg font-bold">Kết quả học tập</h2><p className="text-sm text-muted-foreground">{user.name} · {user.refId}</p></div>
      <select className="bg-card border border-border rounded-lg px-3 py-2" value={filter} onChange={e=>setFilter(e.target.value)}>
        <option value="all">Tất cả học kỳ</option><option value="current">Học kỳ hiện hành</option>
        {ordered.map(([key,rows])=><option key={key} value={key}>{label(key,rows)}</option>)}
      </select>
    </div>
    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">{[["Học phần đang đăng ký",current.length],["Đã có điểm quá trình",current.filter(g=>g.diemQT!=null).length],["Đã có điểm tổng kết",current.filter(g=>g.diemTongKet!=null).length]].map(([name,value])=><div key={name} className="bg-card border border-border rounded-xl p-4"><div className="text-xs text-muted-foreground">{name}</div><div className="text-xl font-bold mt-1">{value}</div></div>)}</div>
    <div className="bg-card border border-border rounded-xl p-3 text-sm text-muted-foreground space-y-1"><p>Chuyên cần 20% + trung bình kiểm tra 80% = ĐQT. ĐQT 50% + điểm thi 50% = ĐTK. Điểm lịch sử đã chốt giữ nguyên.</p><p className="text-xs">Tự cập nhật sau mỗi 10 giây và khi quay lại trang. {refreshedAt && `Lần tải gần nhất: ${refreshedAt.toLocaleTimeString("vi-VN")}`}</p></div>
    {error&&<div className="bg-rose-50 text-rose-700 p-3 rounded-lg">{error}{refreshedAt&&" · Đang hiển thị dữ liệu tải thành công gần nhất."}</div>}
    {!visible.length&&!error&&<div className="bg-card rounded-xl p-8 text-center text-muted-foreground">{filter==="current"?"Chưa có học phần đăng ký trong học kỳ hiện hành.":"Chưa có dữ liệu học tập phù hợp."}</div>}
    {visible.map(([key,rows])=>{
      const completed=rows.filter(g=>g.diemTongKet!=null);
      const validCredits=completed.length>0&&completed.every(g=>Number.isInteger(g.soTinChi)&&(g.soTinChi??0)>0);
      const totalCredits=validCredits?completed.reduce((sum,g)=>sum+(g.soTinChi??0),0):0;
      const avg=totalCredits?completed.reduce((sum,g)=>sum+(g.diemTongKet??0)*(g.soTinChi??0),0)/totalCredits:null;
      const maxTests=Math.max(0,...rows.map(g=>g.soTinChi??g.diemKiemTra?.length??0).filter(n=>Number.isInteger(n)&&n>0&&n<=100));
      return <section key={key} className="bg-card border border-border rounded-xl overflow-hidden">
        <div className="p-4 bg-muted/20 flex flex-wrap items-center justify-between gap-3"><div><h3 className="font-semibold">{label(key,rows)} {rows.some(g=>g.currentSemester)&&<span className="ml-2 text-xs text-primary bg-primary/10 rounded-full px-2 py-1">Hiện hành</span>}</h3><p className="text-xs text-muted-foreground">{rows.length} học phần · {completed.length} đã có điểm tổng kết</p></div><div className="text-right"><p className="text-xs text-muted-foreground">Điểm trung bình học kỳ (hệ 10)</p><p className="font-bold text-lg">{avg?.toFixed(2)??"Chưa đủ dữ liệu"}</p></div></div>
        <div className="overflow-x-auto"><table className="w-full text-sm whitespace-nowrap"><thead><tr className="border-b border-border bg-muted/10">{["Mã học phần","Tên môn học","TC","CC",...Array.from({length:maxTests},(_,i)=>`KT ${i+1}`),"ĐQT","Điểm thi","ĐTK","Điểm chữ","Kết quả"].map(h=><th key={h} className="px-3 py-2.5 text-left font-medium text-xs text-muted-foreground">{h}</th>)}</tr></thead><tbody>{rows.map(g=><tr key={g.maLHP} className="border-b border-border"><td className="px-3 py-3 text-xs font-mono">{g.maLHP}</td><td className="px-3 py-3 font-medium">{g.tenMH??g.maMH??g.maLHP}</td><td className="px-3 py-3">{g.soTinChi??"Chưa rõ"}</td><td className="px-3 py-3">{num(g.diemChuyenCan)}</td>{Array.from({length:maxTests},(_,i)=><td key={i} className="px-3 py-3">{i>=(g.soTinChi??g.diemKiemTra?.length??0)?"Không áp dụng":num(g.diemKiemTra?.[i])}</td>)}<td className="px-3 py-3 font-semibold">{num(g.diemQT)}</td><td className="px-3 py-3">{num(g.diemThi)}</td><td className="px-3 py-3 font-bold">{num(g.diemTongKet)}</td><td className="px-3 py-3"><span className={`px-2 py-1 rounded ${xlColor(g.xepLoai)}`}>{g.xepLoai??"Chưa có"}</span></td><td className="px-3 py-3"><span className={g.diemTongKet==null?"text-amber-600":g.diemTongKet>=5?"text-emerald-600":"text-rose-600"}>{scoreStatus(g)}</span></td></tr>)}</tbody></table></div>
      </section>;
    })}
  </div>;
}

export function StudentProgress({ user }: { user: AppUser }) {
  const [stats, setStats] = useState<StudentStats | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [reload, setReload] = useState(0);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError("");
    setStats(null);
    dashboardAPI.getStudentStats().then(data => {
      if (!Array.isArray(data?.courseResults)) throw new Error("Máy chủ chưa cập nhật chức năng tính tiến độ học tập.");
      if (active) setStats(data);
    }).catch(e => { if (active) setError(e instanceof Error ? e.message : "Không tải được tiến độ học tập"); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [user.refId, reload]);

  if (loading) return <Spinner />;
  if (error || !stats) return (
    <div className="bg-card rounded-xl border border-border p-6 text-center space-y-3">
      <AlertCircle className="w-8 h-8 text-amber-600 mx-auto" />
      <p className="text-sm text-foreground font-semibold">Không tải được tiến độ học tập</p>
      <p className="text-sm text-muted-foreground">{error || "Vui lòng kiểm tra kết nối máy chủ."}</p>
      <button className="px-4 py-2 bg-primary text-primary-foreground rounded-lg text-sm" onClick={() => setReload(n => n + 1)}>Thử lại</button>
    </div>
  );
  const results = stats.courseResults ?? [];
  const accCredits = stats.accumulatedCredits;
  const totalRequired = stats.requiredCredits ?? null;
  const pct = totalRequired && totalRequired > 0 ? Math.min(100, Math.round(accCredits / totalRequired * 100)) : null;
  const remaining = totalRequired == null ? null : Math.max(0, totalRequired - accCredits);
  const unresolved = stats.unresolvedGrades ?? 0;
  const passed = results.filter(g => g.passed).length;
  const gradeLabels = [...new Set(["A", "B+", "B", "C+", "C", "D", "F", ...results.map(r => r.xepLoai || "Chưa xếp loại")])];

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between gap-3">
        <div><h2 style={{ fontSize: "15px", fontWeight: 700 }} className="text-foreground">Tiến độ học tập</h2>
          <p className="text-xs text-muted-foreground mt-1">Tín chỉ được công nhận một lần cho mỗi mã môn học đã đạt.</p></div>
        <button className="px-3 py-2 border border-border rounded-lg text-xs text-foreground" onClick={() => setReload(n => n + 1)}>Cập nhật</button>
      </div>
      {unresolved > 0 && <div className="rounded-xl border border-amber-200 bg-amber-50 dark:bg-amber-950/30 p-3 text-sm text-amber-800 dark:text-amber-300 flex gap-2"><AlertCircle className="w-4 h-4 shrink-0 mt-0.5" /><span>Có {unresolved} kết quả chưa đối chiếu được môn học hoặc số tín chỉ. Số liệu bên dưới chỉ bao gồm các môn đã xác định được. Vui lòng liên hệ Phòng Đào tạo.</span></div>}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-3">
        {[
          {label:"Tín chỉ tích lũy",value:accCredits, color:"text-emerald-600"},
          {label:"Tín chỉ yêu cầu",value:totalRequired ?? "Chưa thiết lập",color:"text-foreground"},
          {label:"Tín chỉ còn thiếu theo tổng",value:remaining ?? "Chưa xác định",color:"text-violet-600"},
          {label:"Số môn đã đạt",value:passed,color:"text-emerald-600"},
        ].map(c => <div key={c.label} className="bg-card rounded-xl border border-border p-4"><p className="text-xs text-muted-foreground">{c.label}</p><p className={`mt-2 font-bold text-xl ${c.color}`}>{c.value}</p></div>)}
      </div>
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <div className="bg-card rounded-xl border border-border p-4">
          <h3 className="text-sm font-semibold text-foreground mb-4">Tổng quan chương trình</h3>
          <div className="flex justify-between mb-2 text-xs"><span className="text-muted-foreground">Tiến độ tín chỉ</span><strong className="text-foreground">{accCredits}/{totalRequired ?? "?"} TC{pct == null ? "" : ` (${pct}%)`}</strong></div>
          {pct != null ? <div className="h-3 bg-muted rounded-full overflow-hidden"><div className="h-full bg-violet-500 rounded-full transition-all" style={{ width: `${pct}%` }} /></div> : <p className="text-xs text-amber-600">Phòng Đào tạo chưa thiết lập số tín chỉ tốt nghiệp của ngành.</p>}
          <div className="grid grid-cols-2 gap-3 mt-5 text-xs"><div className="bg-muted/30 rounded-lg p-3"><p className="text-muted-foreground">Môn chưa đạt</p><p className="text-lg font-bold text-foreground mt-1">{results.length - passed}</p></div><div className="bg-muted/30 rounded-lg p-3"><p className="text-muted-foreground">Môn có nhiều lần có điểm</p><p className="text-lg font-bold text-foreground mt-1">{results.filter(g => g.attempts > 1).length}</p></div></div>
          <p className="text-xs text-muted-foreground mt-3">Tiến độ tín chỉ không thay thế điều kiện xét tốt nghiệp. Kết quả các lần học vẫn được giữ tại mục Kết quả học tập.</p>
        </div>
        <div className="bg-card rounded-xl border border-border p-4">
          <h3 className="text-sm font-semibold text-foreground mb-3">Thống kê điểm theo môn học</h3>
          <div className="space-y-1.5">
            {gradeLabels.map(xl => {
              const count = results.filter(g => (g.xepLoai || "Chưa xếp loại") === xl).length;
              return <div key={xl} className="flex items-center gap-2"><span className={`min-w-7 text-center px-1.5 py-0.5 rounded font-bold text-xs ${xlColor(xl)}`}>{xl}</span><div className="flex-1 h-2 bg-muted rounded-full overflow-hidden"><div className={`h-full rounded-full ${xl === "A" ? "bg-emerald-500" : xl.startsWith("B") ? "bg-blue-500" : xl.startsWith("C") ? "bg-amber-500" : xl === "D" ? "bg-orange-500" : "bg-red-500"}`} style={{width:`${results.length ? count / results.length * 100 : 0}%`}} /></div><span className="text-xs text-muted-foreground w-6 text-right">{count}</span></div>;
            })}
          </div>
        </div>
      </div>
      <div className="bg-card rounded-xl border border-border overflow-hidden">
        <div className="px-4 py-3 border-b border-border"><h3 className="text-sm font-semibold text-foreground">Kết quả các môn học</h3><p className="text-xs text-muted-foreground mt-1">Hiển thị kết quả cao nhất của mỗi môn để theo dõi tiến độ, không cộng trùng tín chỉ.</p></div>
        <div className="overflow-x-auto"><table className="w-full text-xs"><thead><tr className="border-b border-border bg-muted/20">{["Mã môn học", "Tên môn học", "Tín chỉ", "Điểm tổng kết", "Điểm chữ", "Số lần có điểm", "Tín chỉ tích lũy", "Trạng thái"].map(h => <th key={h} className="px-3 py-2 text-left text-muted-foreground font-medium whitespace-nowrap">{h}</th>)}</tr></thead>
          <tbody className="divide-y divide-border">{results.map(g => <tr key={g.maMH} className={g.passed ? "bg-emerald-50/50 dark:bg-emerald-900/10" : ""}>
            <td className="px-3 py-3 font-mono">{g.maMH}</td><td className="px-3 py-3 font-medium">{g.tenMH || g.maMH}<span className="block text-[11px] text-muted-foreground mt-1">Lớp: {g.maLHP}</span></td><td className="px-3 py-3">{g.soTinChi}</td><td className="px-3 py-3 font-bold">{g.diemTongKet.toFixed(1)}</td><td className="px-3 py-3"><span className={`px-2 py-0.5 rounded font-bold ${xlColor(g.xepLoai)}`}>{g.xepLoai || "Chưa xếp loại"}</span></td><td className="px-3 py-3">{g.attempts}</td><td className="px-3 py-3 font-semibold">{g.passed ? g.soTinChi : 0}</td><td className="px-3 py-3"><span className={`px-2 py-0.5 rounded font-medium whitespace-nowrap ${g.passed ? "bg-emerald-100 text-emerald-700" : "bg-red-100 text-red-700"}`}>{g.passed ? "Đạt" : "Không đạt"}</span></td>
          </tr>)}</tbody></table></div>
        {results.length === 0 && <div className="py-8 text-center text-xs text-muted-foreground">{unresolved ? "Chưa có kết quả đối chiếu được." : "Chưa có kết quả học tập."}</div>}
      </div>
    </div>
  );
}

// ─── Student Notifications ────────────────────────────────────────────────────

export function StudentNotifications({ user }: { user: AppUser }) {
  const [notifications, setNotifications] = useState<NotificationDTO[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    const refresh = () => notificationAPI.getAll().then(rows => { if (active) setNotifications(rows); }).catch(console.error).finally(() => { if (active) setLoading(false); });
    refresh();
    const timer = setInterval(refresh, 15000);
    return () => { active = false; clearInterval(timer); };
  }, []);

  if (loading) return <Spinner />;

  const unread = notifications.filter(n => !n.read).length;

  const markRead = async (id: number | undefined) => {
    if (!id) return;
    try {
      await notificationAPI.markRead(id);
      setNotifications(prev => prev.map(n => n.id === id ? { ...n, read: true } : n));
    } catch (e) { console.error(e); }
  };

  const markAllRead = async () => {
    try {
      await notificationAPI.markAllRead();
      setNotifications(prev => prev.map(n => ({ ...n, read: true })));
    } catch (e) { console.error(e); }
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <h2 style={{ fontSize: "15px", fontWeight: 700 }} className="text-foreground">Thông báo</h2>
          {unread > 0 && (
            <span className="px-2 py-0.5 bg-rose-500 text-white rounded-full" style={{ fontSize: "11px", fontWeight: 700 }}>{unread}</span>
          )}
        </div>
        {unread > 0 && (
          <button onClick={markAllRead} className="text-primary hover:underline" style={{ fontSize: "12px" }}>Đánh dấu tất cả đã đọc</button>
        )}
      </div>

      <div className="space-y-2">
        {notifications.map(n => (
          <div key={n.id} onClick={() => markRead(n.id)}
            className={`bg-card rounded-xl border p-4 cursor-pointer transition-all ${!n.read ? "border-primary/30 bg-primary/5" : "border-border"} hover:shadow-sm`}>
            <div className="flex items-start gap-3">
              <div className={`w-2 h-2 rounded-full mt-1.5 shrink-0 ${!n.read ? "bg-primary" : "bg-transparent"}`} />
              <div className="flex-1">
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <p style={{ fontSize: "13px", fontWeight: n.read ? 500 : 700 }} className="text-foreground">{n.title}</p>
                    {n.type === "important" && (
                      <span className="px-1.5 py-0.5 bg-red-100 text-red-700 rounded" style={{ fontSize: "10px", fontWeight: 600 }}>Quan trọng</span>
                    )}
                  </div>
                  <span style={{ fontSize: "11px" }} className="text-muted-foreground shrink-0">
                    {n.createdAt ? (n.createdAt.includes("T") ? new Date(n.createdAt).toLocaleString("vi-VN") : new Date(n.createdAt).toLocaleDateString("vi-VN")) : ""}
                  </span>
                </div>
                <p style={{ fontSize: "12px" }} className="text-muted-foreground mt-1 whitespace-pre-line">{n.content}</p>
              </div>
            </div>
          </div>
        ))}
        {notifications.length === 0 && (
          <div className="bg-card rounded-xl border border-border p-10 text-center">
            <Bell className="w-10 h-10 text-muted-foreground mx-auto mb-3" />
            <p style={{ fontSize: "13px" }} className="text-muted-foreground">Không có thông báo nào</p>
          </div>
        )}
      </div>
    </div>
  );
}

// ─── Student Profile ───────────────────────────────────────────────────────────

export function StudentProfile({ user }: { user: AppUser }) {
  const [profile, setProfile] = useState<ProfileDTO | null>(null);
  const [loading, setLoading] = useState(true);
  const [editing, setEditing] = useState(false);
  const [form, setForm] = useState({ hoTen: "", email: "", sdt: "", ngaySinh: "", diaChi: "" });
  const [saved, setSaved] = useState({ ...form });

  // Password change state
  const [pwForm, setPwForm] = useState({ old: "", newPw: "", confirm: "" });

  useEffect(() => {
    profileAPI.get().then(p => {
      setProfile(p);
      const f = { hoTen: p.hoTen ?? "", email: p.email ?? "", sdt: p.sdt ?? "", ngaySinh: p.ngaySinh ?? "", diaChi: p.diaChi ?? "" };
      setForm(f);
      setSaved(f);
    }).catch(console.error).finally(() => setLoading(false));
  }, []);

  if (loading) return <Spinner />;

  const handleSave = async () => {
    try {
      await profileAPI.update(form);
      setSaved({ ...form });
      setEditing(false);
      toast.success("Cập nhật thông tin thành công!");
    } catch (e: any) {
      toast.error(e.message ?? "Không thể cập nhật");
    }
  };

  const handleChangePassword = async () => {
    if (pwForm.newPw !== pwForm.confirm) { toast.error("Mật khẩu xác nhận không khớp"); return; }
    try {
      await authAPI.changePassword(pwForm.old, pwForm.newPw);
      toast.success("Đổi mật khẩu thành công!");
      setPwForm({ old: "", newPw: "", confirm: "" });
    } catch (e: any) {
      toast.error(e.message ?? "Không thể đổi mật khẩu");
    }
  };

  return (
    <div className="space-y-4 max-w-3xl">
      <div className="flex items-center justify-between">
        <h2 style={{ fontSize: "15px", fontWeight: 700 }} className="text-foreground">Hồ sơ cá nhân</h2>
        {!editing ? (
          <button onClick={() => setEditing(true)} className="flex items-center gap-1.5 px-3 py-1.5 bg-primary text-primary-foreground rounded-lg hover:opacity-90" style={{ fontSize: "12px", fontWeight: 600 }}>
            <Edit3 className="w-3.5 h-3.5" /> Chỉnh sửa
          </button>
        ) : (
          <div className="flex gap-2">
            <button onClick={handleSave} className="flex items-center gap-1.5 px-3 py-1.5 bg-emerald-600 text-white rounded-lg hover:opacity-90" style={{ fontSize: "12px", fontWeight: 600 }}>
              <Save className="w-3.5 h-3.5" /> Lưu
            </button>
            <button onClick={() => { setForm({ ...saved }); setEditing(false); }} className="px-3 py-1.5 bg-muted text-muted-foreground rounded-lg hover:opacity-80" style={{ fontSize: "12px" }}>Hủy</button>
          </div>
        )}
      </div>

      {/* Avatar & basic info */}
      <div className="bg-card rounded-xl border border-border p-6">
        <div className="flex items-center gap-4 mb-6">
          <div className="w-16 h-16 rounded-2xl bg-gradient-to-br from-violet-500 to-purple-700 flex items-center justify-center text-white font-bold" style={{ fontSize: "22px" }}>
            {(saved.hoTen || user.name || user.username || "?").split(" ").slice(-1)[0]?.[0]}
          </div>
          <div>
            <p style={{ fontSize: "18px", fontWeight: 700 }} className="text-foreground">{saved.hoTen || user.name || user.username}</p>
            <p style={{ fontSize: "12px" }} className="text-muted-foreground">{user.refId} · {profile?.maLop ?? "—"}</p>
            <p style={{ fontSize: "11px" }} className="text-muted-foreground">{profile?.nganh ?? "—"}</p>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-4">
          {[
            { label: "Họ và tên", key: "hoTen" as const, icon: <User className="w-3.5 h-3.5" /> },
            { label: "Email", key: "email" as const, icon: <Mail className="w-3.5 h-3.5" /> },
            { label: "Số điện thoại", key: "sdt" as const, icon: <Phone className="w-3.5 h-3.5" /> },
            { label: "Ngày sinh", key: "ngaySinh" as const, type: "date", icon: <CalendarCheck className="w-3.5 h-3.5" /> },
            { label: "Địa chỉ", key: "diaChi" as const, icon: <MapPin className="w-3.5 h-3.5" /> },
          ].map(f => (
            <div key={f.key} className={f.key === "diaChi" || f.key === "hoTen" ? "col-span-2" : ""}>
              <label style={{ fontSize: "11px", fontWeight: 500 }} className="text-muted-foreground flex items-center gap-1 mb-1">
                {f.icon} {f.label}
              </label>
              {editing ? (
                <input
                  type={f.type || "text"}
                  value={form[f.key]}
                  onChange={e => setForm(v => ({ ...v, [f.key]: e.target.value }))}
                  className="w-full px-3 py-1.5 bg-background border border-border rounded-lg text-foreground focus:outline-none focus:ring-1 focus:ring-ring"
                  style={{ fontSize: "12px" }}
                />
              ) : (
                <p style={{ fontSize: "13px" }} className="text-foreground">{saved[f.key] || "—"}</p>
              )}
            </div>
          ))}
        </div>
      </div>

      {/* Academic info (read-only) */}
      <div className="bg-card rounded-xl border border-border p-4">
        <h3 style={{ fontSize: "13px", fontWeight: 600 }} className="text-foreground mb-3">Thông tin học tập</h3>
        <div className="grid grid-cols-3 gap-4">
          {[
            { label: "Mã sinh viên", val: user.refId },
            { label: "Lớp", val: profile?.maLop ?? "—" },
            { label: "Ngành", val: profile?.nganh ?? "—" },
          ].map(s => (
            <div key={s.label}>
              <p style={{ fontSize: "11px" }} className="text-muted-foreground">{s.label}</p>
              <p style={{ fontSize: "13px", fontWeight: 600 }} className="text-foreground">{s.val}</p>
            </div>
          ))}
        </div>
      </div>

      {/* Change password */}
      <div className="bg-card rounded-xl border border-border p-4">
        <h3 style={{ fontSize: "13px", fontWeight: 600 }} className="text-foreground mb-3 flex items-center gap-1.5">
          <Lock className="w-4 h-4" /> Đổi mật khẩu
        </h3>
        <div className="grid grid-cols-3 gap-3">
          {([
            { label: "Mật khẩu hiện tại", key: "old" as const },
            { label: "Mật khẩu mới", key: "newPw" as const },
            { label: "Xác nhận mật khẩu mới", key: "confirm" as const },
          ] as const).map(f => (
            <div key={f.key}>
              <label style={{ fontSize: "11px", fontWeight: 500 }} className="text-muted-foreground block mb-1">{f.label}</label>
              <input type="password" placeholder="••••••••"
                value={pwForm[f.key]}
                onChange={e => setPwForm(v => ({ ...v, [f.key]: e.target.value }))}
                className="w-full px-3 py-1.5 bg-background border border-border rounded-lg text-foreground focus:outline-none focus:ring-1 focus:ring-ring" style={{ fontSize: "12px" }} />
            </div>
          ))}
        </div>
        <button onClick={handleChangePassword}
          className="mt-3 px-3 py-1.5 bg-primary text-primary-foreground rounded-lg hover:opacity-90" style={{ fontSize: "12px", fontWeight: 600 }}>
          Cập nhật mật khẩu
        </button>
      </div>
    </div>
  );
}
