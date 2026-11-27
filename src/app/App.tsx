import { useState, useEffect, Component } from "react";
import type { ReactNode } from "react";
import { Toaster, toast } from "sonner";
import { Login } from "./Login";
import { Layout } from "./Layout";
import { loadAuth, clearAuth, tuitionAPI, type AppUser, type AppRole } from "./services/api";

// ─── Error boundary ────────────────────────────────────────────────────────────
class ErrorBoundary extends Component<{ children: ReactNode }, { error: Error | null }> {
  state = { error: null };
  static getDerivedStateFromError(error: Error) { return { error }; }
  componentDidCatch(error: Error) { console.error("App error:", error); }
  render() {
    if (this.state.error) {
      return (
        <div className="flex items-center justify-center h-screen bg-background">
          <div className="text-center max-w-sm p-8 bg-card border border-border rounded-2xl shadow-lg">
            <p style={{ fontSize: "18px", fontWeight: 700 }} className="text-foreground mb-2">Đã xảy ra lỗi</p>
            <p style={{ fontSize: "12px" }} className="text-muted-foreground mb-5">{(this.state.error as Error).message}</p>
            <button onClick={() => this.setState({ error: null })}
              className="px-4 py-2 bg-primary text-primary-foreground rounded-lg" style={{ fontSize: "13px", fontWeight: 600 }}>
              Thử lại
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}

// ── Student pages
import {
  StudentDashboard, CourseRegistration, StudentSchedule,
  StudentExams, StudentTranscript, StudentProgress,
  StudentNotifications, StudentProfile
} from "./StudentPages";

// ── Teacher pages
import {
  TeacherDashboard, MyClasses, AttendanceManager,
  GradeInput, SVResults, TeacherSchedule, RoleNotifications
} from "./TeacherPages";

// ── Training dept pages
import {
  TrainingDashboard, SemesterManagement,
  SectionManagement, TimetableView, GradeOversight,
  AcademicWarning, GraduationManagement, RegistrationOverview,
  ExamManagement, TrainingFacultyManagement, TrainingMajorManagement,
  TrainingTeacherManagement, TrainingStudentManagement,
  CourseAndCurriculumManagement,
} from "./TrainingPages";

// ── Head / faculty pages
import {
  HeadDashboard, HeadTeacherManagement, TeachingAssignment,
  TrainingResults, ProgramOverview
} from "./HeadPages";

// ── Admin pages
import {
  AdminDashboard, UserManagement, AdminNotifications, SystemConfigPage
} from "./AdminPages";

// ── Chat
import {
  TeacherChatInbox, TrainingChatInbox, StudentChatInbox
} from "./ChatWidget";
import { StudentTuition, TrainingTuitionManagement, TuitionConfigManagement } from "./TuitionPages";
import { TeacherDocuments, StudentDocuments } from "./DocumentPages";
import { TeacherAssignments, StudentAssignments } from "./AssignmentPages";
import { AIAssistant } from "./AIAssistant";
import { AuditLogPage } from "./AuditLogPage";

export type { AppUser };

const PAYMENT_STATUS_ATTEMPTS = 15;
const PAYMENT_STATUS_INTERVAL_MS = 2000;

function renderPage(role: AppRole, view: string, user: AppUser) {
  if (role === "student") {
    if (view === "registration")  return <CourseRegistration user={user} />;
    if (view === "schedule")      return <StudentSchedule user={user} />;
    if (view === "curriculum")    return <CourseAndCurriculumManagement role="student" />;
    if (view === "exams")         return <StudentExams user={user} />;
    if (view === "transcript")    return <StudentTranscript user={user} />;
    if (view === "progress")      return <StudentProgress user={user} />;
    if (view === "notifications") return <StudentNotifications user={user} />;
    if (view === "profile")       return <StudentProfile user={user} />;
    if (view === "tuition")       return <StudentTuition user={user} />;
    if (view === "documents")     return <StudentDocuments user={user} />;
    if (view === "assignments")   return <StudentAssignments user={user} />;
    if (view === "chat-inbox")    return <StudentChatInbox user={user} />;
    if (view === "ai-assistant")  return <AIAssistant user={user} />;
    return <StudentDashboard user={user} />;
  }
  if (role === "teacher") {
    if (view === "my-classes")    return <MyClasses user={user} />;
    if (view === "schedule")      return <TeacherSchedule user={user} />;
    if (view === "curriculum")    return <CourseAndCurriculumManagement role="teacher" />;
    if (view === "attendance")    return <AttendanceManager user={user} />;
    if (view === "grade-input")   return <GradeInput user={user} />;
    if (view === "sv-results")    return <SVResults user={user} />;
    if (view === "chat-inbox")    return <TeacherChatInbox user={user} />;
    if (view === "documents")     return <TeacherDocuments user={user} />;
    if (view === "assignments")   return <TeacherAssignments user={user} />;
    if (view === "notifications") return <RoleNotifications user={user} />;
    if (view === "ai-assistant")  return <AIAssistant user={user} />;
    return <TeacherDashboard user={user} />;
  }
  if (role === "training") {
    if (view === "t-faculties")      return <TrainingFacultyManagement />;
    if (view === "t-majors")         return <TrainingMajorManagement />;
    if (view === "t-teachers")       return <TrainingTeacherManagement />;
    if (view === "t-students")       return <TrainingStudentManagement />;
    if (view === "semesters")        return <SemesterManagement />;
    if (view === "curriculum")       return <CourseAndCurriculumManagement role="training" />;
    if (view === "t-courses")        return <CourseAndCurriculumManagement role="training" />;
    if (view === "sections")         return <SectionManagement />;
    if (view === "timetable")        return <TimetableView />;
    if (view === "registrations")    return <RegistrationOverview />;
    if (view === "exams")            return <ExamManagement />;
    if (view === "grades")           return <GradeOversight />;
    if (view === "academic-warning") return <AcademicWarning />;
    if (view === "graduation")       return <GraduationManagement />;
    if (view === "chat-inbox")       return <TrainingChatInbox />;
    if (view === "tuition-mgmt")    return <TrainingTuitionManagement />;
    if (view === "tuition-config")  return <TuitionConfigManagement />;
    if (view === "ai-assistant")     return <AIAssistant user={user} />;
    return <TrainingDashboard />;
  }
  if (role === "head") {
    if (view === "teachers")       return <HeadTeacherManagement />;
    if (view === "assignments")    return <TeachingAssignment />;
    if (view === "program")        return <CourseAndCurriculumManagement role="head" />;
    if (view === "courses")        return <CourseAndCurriculumManagement role="training" />;
    if (view === "results")        return <TrainingResults />;
    if (view === "notifications")  return <RoleNotifications user={user} />;
    if (view === "ai-assistant")   return <AIAssistant user={user} />;
    return <HeadDashboard />;
  }
  if (role === "admin") {
    if (view === "users")         return <UserManagement />;
    if (view === "notifications") return <AdminNotifications />;
    if (view === "audit-log")     return <AuditLogPage />;
    if (view === "sys-config")    return <SystemConfigPage />;
    if (view === "ai-assistant")  return <AIAssistant user={user} />;
    return <AdminDashboard />;
  }
  return <div className="text-center py-20 text-muted-foreground">Trang không tồn tại</div>;
}

export default function App() {
  const [user, setUser] = useState<AppUser | null>(null);
  const [view, setView] = useState("dashboard");

  useEffect(() => {
    const stored = loadAuth();
    if (stored) setUser(stored);
  }, []);

  useEffect(() => {
    if (!user || user.role !== "student") return;
    const params = new URLSearchParams(window.location.search);
    const orderId = params.get("vnpayOrderId");
    const paymentError = params.get("vnpayError");
    if (paymentError) {
      setView("tuition");
      window.history.replaceState(null, "", window.location.pathname);
      toast.error("Không xác thực được kết quả trả về từ VNPay. Vui lòng kiểm tra trạng thái giao dịch.");
      return;
    }
    if (!orderId) return;

    setView("tuition");
    window.history.replaceState(null, "", window.location.pathname);
    let cancelled = false;
    void (async () => {
      try {
        let payment = await tuitionAPI.getVnpayPaymentStatus(orderId);
        for (let attempt = 1; payment.status === "PENDING" && attempt < PAYMENT_STATUS_ATTEMPTS; attempt++) {
          await new Promise(resolve => window.setTimeout(resolve, PAYMENT_STATUS_INTERVAL_MS));
          if (cancelled) return;
          payment = await tuitionAPI.getVnpayPaymentStatus(orderId);
        }
        if (cancelled) return;

        if (payment.status === "PAID") {
          toast.success(payment.purpose === "WALLET_TOPUP"
            ? "VNPay xác nhận nạp tiền vào ví thành công."
            : "VNPay xác nhận thanh toán thành công.");
        } else if (payment.status === "FAILED" || payment.status === "EXPIRED") {
          toast.error(payment.purpose === "WALLET_TOPUP"
            ? "Nạp tiền VNPay chưa thành công. Số dư ví chưa được cập nhật."
            : "Giao dịch VNPay chưa thành công. Học phí chưa được cập nhật.");
        } else {
          toast.info(payment.purpose === "WALLET_TOPUP"
            ? "Giao dịch vẫn đang chờ VNPay xác nhận. Bạn có thể làm mới số dư sau ít phút."
            : "Giao dịch vẫn đang chờ VNPay xác nhận. Học phí chưa được cập nhật.");
        }
        window.dispatchEvent(new Event("wallet-updated"));
      } catch (error) {
        if (!cancelled) {
          toast.error(error instanceof Error ? error.message : "Không thể kiểm tra trạng thái thanh toán");
        }
      }
    })();
    return () => { cancelled = true; };
  }, [user]);

  useEffect(() => {
    const handleSessionExpired = () => {
      setUser(null);
      setView("dashboard");
      toast.error("Phiên đăng nhập hết hạn. Vui lòng đăng nhập lại.");
    };
    window.addEventListener("auth:expired", handleSessionExpired);
    return () => window.removeEventListener("auth:expired", handleSessionExpired);
  }, []);

  const handleLogin = (u: AppUser) => { setUser(u); setView("dashboard"); };
  const handleLogout = () => { clearAuth(); setUser(null); setView("dashboard"); };

  return (
    <ErrorBoundary>
      <Toaster position="top-right" richColors />
      {!user ? (
        <Login onLogin={handleLogin} />
      ) : (
        <Layout
          role={user.role}
          userName={user.name ?? user.username}
          view={view}
          onViewChange={setView}
          onLogout={handleLogout}
        >
          {renderPage(user.role, view, user)}
        </Layout>
      )}
    </ErrorBoundary>
  );
}
