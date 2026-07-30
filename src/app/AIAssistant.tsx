import { useState, useEffect, useRef, useCallback } from "react";
import {
  AppUser,
  gradeAPI,
  scheduleAPI,
  classSectionAPI,
  dashboardAPI,
  semesterAPI,
  GradeDTO,
  ScheduleSessionDTO,
  ExamScheduleDTO,
  ClassSectionDTO,
  AdminStats,
  BASE_URL,
  getToken
} from "./services/api";
import { Bot, Plus, Send, Trash2, Clock, Sparkles, AlertTriangle, BookOpen, GraduationCap, DollarSign, Calendar } from "lucide-react";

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
  // Student
  grades: GradeDTO[];
  schedule: ScheduleSessionDTO[];
  exams: ExamScheduleDTO[];
  // Teacher
  teacherClasses: ClassSectionDTO[];
  teacherSchedule: ScheduleSessionDTO[];
  // Training Dept
  adminStats: AdminStats | null;
  activeSemesters: any[];
}

// ─── Knowledge Bases ─────────────────────────────────────────────────────────────
const KNOWLEDGE_STUDENT: Record<string, string> = {
  "điều kiện tốt nghiệp": "Để tốt nghiệp, sinh viên cần tích lũy đủ số tín chỉ theo chương trình đào tạo (thường 120-140 TC), GPA tích lũy ≥ 2.0/4.0, không nợ môn học bắt buộc, hoàn thành học phần thể dục và giáo dục quốc phòng, không bị kỷ luật đình chỉ học tập.",
  "quy chế tín chỉ": "Hệ thống tín chỉ: 1 tín chỉ = 15 tiết lý thuyết hoặc 30 tiết thực hành. Sinh viên đăng ký tối thiểu 14 TC/học kỳ để được xét học bổng, tối đa 25 TC/học kỳ. Điểm <4.0 (F) là trượt, phải học lại.",
  "cách tính gpa": "GPA = tổng(điểm chữ × số tín chỉ) / tổng tín chỉ tích lũy.\nThang điểm:\n• A (Xuất sắc): 8.5 – 10.0 → 4.0\n• B+ (Giỏi): 7.5 – 8.4 → 3.5\n• B (Khá): 6.5 – 7.4 → 3.0\n• C+ (Trung bình khá): 5.5 – 6.4 → 2.5\n• C (Trung bình): 4.5 – 5.4 → 2.0\n• D+ (Yếu): 3.5 – 4.4 → 1.5\n• D (Kém): 2.0 – 3.4 → 1.0\n• F (Không đạt): < 2.0 → 0",
  "học phí": "Học phí được tính theo số tín chỉ đăng ký. Mức học phí thông thường: 400.000 – 600.000 đ/TC. Hạn đóng học phí thường vào tuần 4-6 của học kỳ. Sinh viên nợ học phí sẽ bị khóa đăng ký học phần.",
  "đăng ký học phần": "Thời gian đăng ký học phần: theo lịch của phòng đào tạo, thường vào cuối học kỳ cũ. Đăng ký trực tuyến qua cổng thông tin. Không thể đăng ký nếu còn nợ học phí của học kỳ trước.",
  "cảnh báo học vụ": "Cảnh báo học vụ khi GPA học kỳ < 1.0 hoặc GPA tích lũy < 1.2 (năm 1), < 1.4 (năm 2), < 1.6 (năm 3), < 1.8 (năm 4+). Bị đình chỉ học nếu nhận cảnh báo 2 học kỳ liên tiếp."
};

const KNOWLEDGE_TEACHER: Record<string, string> = {
  "nhập điểm": "Giảng viên có quyền nhập điểm quá trình (ĐQT - hệ số 0.4) và điểm thi (ĐThi - hệ số 0.6) cho các lớp học phần phụ trách. Điểm sau khi nhập xong có thể nhấn 'Khóa điểm' để nộp về Phòng Đào tạo. Sau khi khóa, giảng viên không thể tự sửa trừ khi xin mở khóa.",
  "điểm danh": "Giảng viên thực hiện điểm danh sinh viên hàng ngày trên hệ thống. Sinh viên vắng quá 20% tổng số tiết sẽ bị cấm thi môn học đó và nhận điểm F.",
  "soạn giáo án": "Cấu trúc đề cương môn học chuẩn gồm:\n1. Thông tin chung (Mã môn, số TC, phân bổ tiết)\n2. Mục tiêu môn học (Kiến thức, kỹ năng, thái độ)\n3. Mô tả tóm tắt nội dung môn học\n4. Nhiệm vụ của sinh viên (Điểm danh, bài tập, tiểu luận)\n5. Tài liệu học tập (Sách giáo trình, tài liệu tham khảo)\n6. Thang điểm đánh giá (Thường là: Chuyên cần 10% - Quá trình 30% - Cuối kỳ 60%)"
};

const KNOWLEDGE_TRAINING: Record<string, string> = {
  "quy trình xếp lịch": "Thuật toán xếp lịch tự động AI hoạt động dựa trên phương pháp CSP (Constraint Satisfaction Problem) kết hợp Backtracking:\n1. Phân loại môn học: Môn đại cương có thể phân cho bất kỳ giáo viên nào dạy. Môn cơ sở ngành & chuyên ngành chỉ phân cho giảng viên thuộc Khoa tương ứng phụ trách.\n2. Ràng buộc cứng (Hard Constraints) - Đảm bảo KHÔNG TRÙNG LỊCH:\n   - Giảng viên không thể dạy 2 lớp tại cùng 1 tiết.\n   - Phòng học không thể chứa 2 lớp tại cùng 1 tiết.\n   - Sinh viên cùng ngành + cùng khóa (K) không thể học 2 môn cùng lúc.\n3. Ràng buộc mềm (Soft Constraints) - Tối ưu hóa:\n   - Phân bố đều các ngày trong tuần (Thứ 2 đến Thứ 7) để tránh quá tải.\n   - Tối ưu hóa sức chứa phòng học phù hợp với sĩ số tối đa lớp.",
  "cảnh báo học vụ": "Phòng đào tạo quét dữ liệu bảng điểm cuối mỗi học kỳ. Sinh viên rơi vào diện cảnh báo học vụ sẽ nhận được thông báo tự động. Nếu sinh viên bị cảnh báo 2 lần liên tiếp sẽ tự động bị đưa vào danh sách xem xét buộc thôi học.",
  "xét tốt nghiệp": "Quy trình xét tốt nghiệp tự động:\n1. Kiểm tra tổng tín chỉ tích lũy (>= số tín chỉ quy định của ngành).\n2. Kiểm tra GPA tích lũy (>= 2.0).\n3. Kiểm tra các học phần bắt buộc (không được nợ hoặc có điểm F).\n4. Kiểm tra chứng chỉ GDQP và GDTC đầy đủ."
};

const DAY_MAP: Record<string, number> = { "2": 1, "3": 2, "4": 3, "5": 4, "6": 5, "7": 6, "cn": 0 };

// ─── Polymorphic Response Engine ───────────────────────────────────────────────────
function generateResponse(question: string, role: string, ctx: AIContext): string {
  const q = question.toLowerCase().trim();

  // ---------------------------------------------------------------------------------
  // 1. AI Assistant for STUDENTS
  // ---------------------------------------------------------------------------------
  if (role === "student") {
    // GPA query
    if (q.includes("gpa") || q.includes("điểm trung bình") || q.includes("điểm tích lũy")) {
      const withGrades = ctx.grades.filter(g => g.diemTongKet != null && g.diemTongKet > 0);
      if (withGrades.length === 0) return "Bạn chưa có điểm nào được ghi nhận trong hệ thống.";
      const avg = withGrades.reduce((sum, g) => sum + (g.diemTongKet ?? 0), 0) / withGrades.length;
      let xl = "Xuất sắc";
      if (avg < 8.5) xl = "Giỏi";
      if (avg < 7.5) xl = "Khá";
      if (avg < 6.5) xl = "Trung bình khá";
      if (avg < 5.5) xl = "Trung bình";
      if (avg < 4.5) xl = "Yếu";
      return `**GPA tích lũy hiện tại của bạn:** ${avg.toFixed(2)} (Thang 10)\n**Xếp loại:** ${xl}\n**Số môn đã có điểm:** ${withGrades.length}\n\n*Để xem chi tiết điểm từng môn học, bạn vui lòng chọn mục "Kết quả học tập" ở thanh menu.*`;
    }

    // Today's schedule
    if (q.includes("hôm nay") && (q.includes("học") || q.includes("lịch"))) {
      const todayIndex = new Date().getDay(); // 0 = CN, 1 = T2,...
      const todaySessions = ctx.schedule.filter(s => {
        if (s.dayIndex !== undefined) return s.dayIndex === (todayIndex === 0 ? 7 : todayIndex + 1);
        if (s.dayOfWeek) {
          const d = s.dayOfWeek.replace("Thứ ", "").toLowerCase();
          return DAY_MAP[d] === todayIndex;
        }
        return false;
      });
      if (todaySessions.length === 0) return "Hôm nay bạn không có lịch học. Bạn có thể dành thời gian này để tự ôn tập!";
      const list = todaySessions.map(s => `• **Môn ${s.course ?? s.maLHP}**: Phòng ${s.room ?? "?"}, Tiết ${s.period ?? s.startTime}`).join("\n");
      return `**Lịch học hôm nay (${new Date().toLocaleDateString("vi-VN")}):**\n${list}`;
    }

    // Schedule general
    if (q.includes("lịch học") || q.includes("thời khóa biểu")) {
      if (ctx.schedule.length === 0) return "Bạn chưa có lịch học trong học kỳ này hoặc chưa hoàn tất đăng ký học phần.";
      const list = ctx.schedule.slice(0, 8).map(s => `• **${s.course ?? s.maLHP}**: ${s.dayOfWeek ?? "?"}, Tiết ${s.period ?? s.startTime}, Phòng ${s.room ?? "?"}`).join("\n");
      return `**Lịch học học kỳ này của bạn:**\n${list}${ctx.schedule.length > 8 ? `\n\n*(Xem danh sách đầy đủ tại mục 'Thời khóa biểu')*` : ""}`;
    }

    // Exams
    if (q.includes("thi") && (q.includes("lịch") || q.includes("khi nào") || q.includes("bao giờ"))) {
      if (ctx.exams.length === 0) return "Hiện tại chưa có lịch thi học kỳ nào được công bố cho các lớp của bạn.";
      const list = ctx.exams.map(e => `• **${e.course ?? e.maLHP}**: Ngày ${e.date ? new Date(e.date).toLocaleDateString("vi-VN") : "?"}, Ca ${e.time}, Phòng ${e.room ?? "?"}`).join("\n");
      return `**Lịch thi học kỳ của bạn:**\n${list}`;
    }

    // Tuition
    if (q.includes("học phí") || q.includes("nợ tiền") || q.includes("nộp tiền")) {
      return KNOWLEDGE_STUDENT["học phí"];
    }

    // Common rules
    if (q.includes("tốt nghiệp")) return KNOWLEDGE_STUDENT["điều kiện tốt nghiệp"];
    if (q.includes("quy chế") || q.includes("tín chỉ")) return KNOWLEDGE_STUDENT["quy chế tín chỉ"];
    if (q.includes("cảnh báo") || q.includes("học vụ")) return KNOWLEDGE_STUDENT["cảnh báo học vụ"];

    // Greetings
    if (q.match(/^(xin chào|chào|hello|hi|hey)/)) {
      return `Xin chào! Tôi là **Trợ lý AI Học tập**. Tôi có thể giúp bạn:\n• Tra cứu điểm và tính GPA tích lũy\n• Tra cứu thời khóa biểu hôm nay & tuần này\n• Tra cứu lịch thi học kỳ\n• Giải đáp các quy chế học vụ, học phí và tốt nghiệp.\n\nHôm nay bạn cần trợ giúp thông tin gì?`;
    }

    return "Tôi chưa có đủ thông tin để trả lời câu hỏi này. Bạn có thể hỏi tôi về điểm số, lịch học, lịch thi hoặc điều kiện tốt nghiệp nhé!";
  }

  // ---------------------------------------------------------------------------------
  // 2. AI Assistant for TEACHERS
  // ---------------------------------------------------------------------------------
  if (role === "teacher") {
    // Teaching schedule today
    if (q.includes("lịch dạy") || q.includes("hôm nay dạy")) {
      const todayIndex = new Date().getDay();
      const todaySessions = ctx.teacherSchedule.filter(s => {
        if (s.dayIndex !== undefined) return s.dayIndex === (todayIndex === 0 ? 7 : todayIndex + 1);
        if (s.dayOfWeek) {
          const d = s.dayOfWeek.replace("Thứ ", "").toLowerCase();
          return DAY_MAP[d] === todayIndex;
        }
        return false;
      });
      if (todaySessions.length === 0) return "Hôm nay Thầy/Cô không có lịch giảng dạy. Thầy/Cô có thể sử dụng ngày nghỉ để nghiên cứu khoa học hoặc chuẩn bị bài tập!";
      const list = todaySessions.map(s => `• **Lớp ${s.classGroup ?? s.maLHP}** (${s.course}): Phòng ${s.room ?? "?"}, Tiết ${s.period ?? s.startTime}`).join("\n");
      return `**Lịch giảng dạy hôm nay của Thầy/Cô (${new Date().toLocaleDateString("vi-VN")}):**\n${list}`;
    }

    // General teaching load
    if (q.includes("bao nhiêu lớp") || q.includes("danh sách lớp") || q.includes("lớp của tôi")) {
      if (ctx.teacherClasses.length === 0) return "Học kỳ này Thầy/Cô chưa được phân công giảng dạy lớp học phần nào.";
      const list = ctx.teacherClasses.map(c => `• **${c.maLHP}**: Môn ${c.tenMH ?? c.maMH} (Sĩ số tối đa: ${c.siSoToiDa} SV, Phòng: ${c.phongHoc})`).join("\n");
      return `**Danh sách các lớp học phần Thầy/Cô đang phụ trách học kỳ này:**\n${list}`;
    }

    // Syllabus design/Lesson plan creation
    if (q.includes("soạn giáo án") || q.includes("đề cương") || q.includes("bài giảng") || q.includes("thiết kế môn")) {
      return KNOWLEDGE_TEACHER["soạn giáo án"];
    }

    // Rules
    if (q.includes("điểm danh") || q.includes("vắng")) return KNOWLEDGE_TEACHER["điểm danh"];
    if (q.includes("nhập điểm") || q.includes("khóa điểm") || q.includes("sửa điểm")) return KNOWLEDGE_TEACHER["nhập điểm"];

    // Greetings
    if (q.match(/^(xin chào|chào|hello|hi|hey)/)) {
      return `Kính chào Thầy/Cô! Tôi là **Trợ lý AI Giảng dạy**. Tôi có thể hỗ trợ Thầy/Cô các nghiệp vụ sau:\n• Tra cứu lịch dạy hôm nay và lịch dạy học kỳ\n• Thống kê danh sách lớp học phần đang phụ trách\n• Tư vấn soạn giáo án, viết đề cương môn học chuẩn tín chỉ\n• Hướng dẫn quy chế điểm danh, nhập điểm và khóa điểm.\n\nThầy/Cô cần trao đổi thông tin gì ạ?`;
    }

    return "Dạ, tôi chưa hiểu rõ ý Thầy/Cô. Thầy/Cô có thể hỏi về lịch dạy học kỳ, danh sách lớp đang phụ trách hoặc cách viết đề cương môn học giảng dạy ạ.";
  }

  // ---------------------------------------------------------------------------------
  // 3. AI Assistant for TRAINING DEPARTMENT (Phòng Đào Tạo)
  // ---------------------------------------------------------------------------------
  if (role === "training") {
    // Auto scheduling algorithms
    if (q.includes("xếp lịch") || q.includes("tạo lớp") || q.includes("auto") || q.includes("thuật toán")) {
      return KNOWLEDGE_TRAINING["quy trình xếp lịch"];
    }

    // System stats
    if (q.includes("thống kê") || q.includes("tỷ lệ") || q.includes("sinh viên") || q.includes("số lượng")) {
      if (!ctx.adminStats) return "Hệ thống đang tải dữ liệu thống kê tổng hợp, vui lòng thử lại sau giây lát.";
      return `**Thống kê tổng hợp toàn hệ thống đào tạo hiện tại:**\n` +
             `• **Tổng số sinh viên:** ${ctx.adminStats.totalStudents} sinh viên\n` +
             `• **Tổng số giảng viên:** ${ctx.adminStats.totalTeachers} thầy cô\n` +
             `• **Tổng số môn học trong kho:** ${ctx.adminStats.totalCourses} môn học\n` +
             `• **Tổng số lớp học phần đã mở:** ${ctx.adminStats.totalClassSections} lớp học phần\n` +
             `• **Tổng số tín chỉ đã được SV đăng ký kỳ này:** ${ctx.adminStats.totalCreditsRegistered} TC\n` +
             `• **Tỷ lệ sinh viên hoàn thành đăng ký học phần:** ${ctx.adminStats.registrationRate}%\n` +
             `• **Tỷ lệ sinh viên tốt nghiệp đúng hạn:** ${ctx.adminStats.graduationRate}%`;
    }

    // Warnings and graduation audits
    if (q.includes("cảnh báo") || q.includes("đình chỉ")) return KNOWLEDGE_TRAINING["cảnh báo học vụ"];
    if (q.includes("tốt nghiệp") || q.includes("xét duyệt")) return KNOWLEDGE_TRAINING["xét tốt nghiệp"];

    // Greetings
    if (q.match(/^(xin chào|chào|hello|hi|hey)/)) {
      return `Xin chào cán bộ Phòng Đào tạo! Tôi là **Trợ lý AI Đào tạo**. Tôi đồng hành cùng cán bộ để:\n• Tra cứu & tổng hợp thống kê số lượng sinh viên, giảng viên, lớp học phần\n• Giải đáp nguyên lý hoạt động của **Thuật toán tự động xếp lịch học bằng AI (không trùng lịch giảng viên/phòng học)**\n• Hỗ trợ quy trình kiểm tra điều kiện tốt nghiệp và quét sinh viên cảnh báo học tập.\n\nCán bộ cần tra cứu thông tin gì hôm nay ạ?`;
    }

    return "Tôi chưa tìm được thông tin phù hợp trong kho kiến thức quản lý đào tạo. Cán bộ có thể hỏi về số liệu thống kê sinh viên/giảng viên, hoặc thuật toán tự động xếp lịch học phần AI nhé!";
  }

  return "Xin chào! Thao tác của bạn không được nhận diện.";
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
const LS_KEY = "ai_conversations_v2";
function loadConversations(role: string): Conversation[] {
  try {
    const all = JSON.parse(localStorage.getItem(LS_KEY) ?? "{}");
    return all[role] ?? [];
  } catch { return []; }
}
function saveConversations(role: string, convs: Conversation[]) {
  try {
    const all = JSON.parse(localStorage.getItem(LS_KEY) ?? "{}");
    all[role] = convs.slice(0, 10);
    localStorage.setItem(LS_KEY, JSON.stringify(all));
  } catch {}
}

// ─── Suggested chips by Role ──────────────────────────────────────────────────
const SUGGESTIONS: Record<string, string[]> = {
  student: [
    "GPA của tôi là bao nhiêu?",
    "Hôm nay học gì?",
    "Lịch thi kỳ này?",
    "Điều kiện tốt nghiệp thế nào?"
  ],
  teacher: [
    "Lịch dạy hôm nay của tôi?",
    "Danh sách các lớp tôi phụ trách?",
    "Tư vấn viết đề cương môn học",
    "Quy chế điểm danh vắng tiết"
  ],
  training: [
    "Xem số liệu thống kê hệ thống",
    "AI tự động xếp lịch thế nào?",
    "Quy trình quét sinh viên bị cảnh báo học tập?",
    "Tiêu chuẩn xét duyệt tốt nghiệp tự động?"
  ]
};

const BOT_THEMES: Record<string, { bg: string; text: string; name: string; title: string; desc: string }> = {
  student: {
    bg: "bg-violet-900/40 border-violet-800 text-violet-400",
    text: "text-violet-400",
    name: "AI Study Buddy",
    title: "Trợ lý AI Học tập",
    desc: "Đồng hành cùng bạn tra cứu điểm số, thời khóa biểu, lịch thi và giải đáp học vụ 24/7."
  },
  teacher: {
    bg: "bg-emerald-950/40 border-emerald-800 text-emerald-400",
    text: "text-emerald-400",
    name: "AI Teacher Assistant",
    title: "Trợ lý AI Giảng dạy",
    desc: "Hỗ trợ Thầy/Cô quản lý lịch dạy, soạn đề cương môn học, tư vấn học thuật và kiểm soát tiến độ giảng dạy."
  },
  training: {
    bg: "bg-blue-950/40 border-blue-800 text-blue-400",
    text: "text-blue-400",
    name: "AI Training Coordinator",
    title: "Trợ lý AI Đào tạo",
    desc: "Đồng hành cùng cán bộ Phòng Đào tạo kiểm soát thống kê, hỗ trợ thuật toán xếp lịch và điều kiện tốt nghiệp."
  }
};

export function AIAssistant({ user }: { user: AppUser }) {
  const role = user.role === "admin" ? "training" : user.role === "head" ? "teacher" : user.role;
  const theme = BOT_THEMES[role] ?? BOT_THEMES.student;

  const [conversations, setConversations] = useState<Conversation[]>(() => loadConversations(role));
  const [activeId, setActiveId] = useState<string | null>(() => loadConversations(role)[0]?.id ?? null);
  const [input, setInput] = useState("");
  const [isTyping, setIsTyping] = useState(false);
  
  const [ctx, setCtx] = useState<AIContext>({
    grades: [], schedule: [], exams: [],
    teacherClasses: [], teacherSchedule: [],
    adminStats: null, activeSemesters: []
  });
  
  const messagesEndRef = useRef<HTMLDivElement>(null);

  // Dynamic context loading based on current agent role
  useEffect(() => {
    if (role === "student") {
      Promise.allSettled([
        gradeAPI.getByStudent(user.refId),
        scheduleAPI.getMySchedule(),
        scheduleAPI.getMyExams(),
      ]).then(([g, s, e]) => {
        setCtx(prev => ({
          ...prev,
          grades: g.status === "fulfilled" ? g.value : [],
          schedule: s.status === "fulfilled" ? s.value : [],
          exams: e.status === "fulfilled" ? e.value : [],
        }));
      });
    } else if (role === "teacher") {
      Promise.allSettled([
        classSectionAPI.getAll({ maGV: user.refId }),
        scheduleAPI.getSessions({ teacherId: user.refId }),
      ]).then(([c, s]) => {
        setCtx(prev => ({
          ...prev,
          teacherClasses: c.status === "fulfilled" ? c.value : [],
          teacherSchedule: s.status === "fulfilled" ? s.value : [],
        }));
      });
    } else if (role === "training") {
      Promise.allSettled([
        dashboardAPI.getAdminStats(),
        semesterAPI.getAll(),
      ]).then(([st, s]) => {
        setCtx(prev => ({
          ...prev,
          adminStats: st.status === "fulfilled" ? st.value : null,
          activeSemesters: s.status === "fulfilled" ? s.value : []
        }));
      });
    }
  }, [role, user.refId]);

  const activeConv = conversations.find(c => c.id === activeId);
  const messages = activeConv?.messages ?? [];

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, isTyping]);

  function newConv(): Conversation {
    const conv: Conversation = { id: Date.now().toString(), title: "Cuộc thảo luận mới", messages: [], createdAt: new Date().toISOString() };
    setConversations(prev => {
      const updated = [conv, ...prev];
      saveConversations(role, updated);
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
        const title = msgs.find(m => m.role === "user")?.content.slice(0, 30) ?? c.title;
        return { ...c, messages: msgs, title };
      });
      saveConversations(role, updated);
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

    // AI dynamic thinking latency simulation
    await new Promise(r => setTimeout(r, 600 + Math.random() * 500));

    const answer = generateResponse(q, role, ctx);
    const aiMsg: AIMessage = { id: `a_${Date.now()}`, role: "assistant", content: answer, timestamp: new Date().toISOString() };
    addMessage(convId, aiMsg);
    setIsTyping(false);
  }, [activeId, conversations, role, ctx]);

  const deleteConv = (id: string) => {
    setConversations(prev => {
      const updated = prev.filter(c => c.id !== id);
      saveConversations(role, updated);
      return updated;
    });
    if (activeId === id) setActiveId(conversations.filter(c => c.id !== id)[0]?.id ?? null);
  };

  return (
    <div className="flex h-screen bg-slate-950 border border-slate-800 rounded-2xl overflow-hidden shadow-2xl">
      {/* Sidebar */}
      <div className="w-64 bg-slate-900 flex flex-col border-r border-slate-800 flex-shrink-0">
        <div className="p-4">
          <button onClick={() => newConv()} className="w-full flex items-center justify-center gap-2 bg-gradient-to-r from-violet-600 to-indigo-600 hover:from-violet-700 hover:to-indigo-700 text-white px-4 py-2.5 rounded-xl text-sm font-semibold transition-all shadow-lg hover:shadow-violet-900/20">
            <Plus className="w-4 h-4" /> Cuộc thảo luận mới
          </button>
        </div>
        <div className="flex-1 overflow-y-auto px-3 pb-4">
          <p className="text-[10px] text-slate-500 font-bold uppercase tracking-wider px-2 mb-2">Lịch sử hội thoại</p>
          {conversations.length === 0 && <p className="text-xs text-slate-600 px-2 py-4 italic">Chưa có hội thoại trước đây</p>}
          {conversations.map(c => (
            <div key={c.id} className={`group flex items-center gap-2 px-3 py-2.5 rounded-xl mb-1 cursor-pointer transition-all ${c.id === activeId ? "bg-slate-800 text-white" : "hover:bg-slate-800/40 text-slate-400"}`} onClick={() => setActiveId(c.id)}>
              <span className="flex-1 text-xs font-medium truncate">{c.title}</span>
              <button onClick={e => { e.stopPropagation(); deleteConv(c.id); }} className="opacity-0 group-hover:opacity-100 text-slate-500 hover:text-red-400 transition-opacity p-0.5">
                <Trash2 className="w-3.5 h-3.5" />
              </button>
            </div>
          ))}
        </div>
        <div className="p-4 border-t border-slate-800 bg-slate-900/50">
          <div className="flex items-center gap-2.5">
            <Bot className={`w-9 h-9 ${theme.bg} rounded-full p-2`} />
            <div>
              <p className="text-xs text-slate-400 font-semibold">{theme.name}</p>
              <p className="text-[10px] text-slate-500">Smart AI Agent Hub</p>
            </div>
          </div>
        </div>
      </div>

      {/* Chat space */}
      <div className="flex-1 flex flex-col bg-slate-950">
        {/* Messages */}
        <div className="flex-1 overflow-y-auto p-6 space-y-4">
          {messages.length === 0 && (
            <div className="flex flex-col items-center justify-center h-full text-center max-w-xl mx-auto">
              <div className="w-14 h-14 bg-gradient-to-br from-violet-600 to-indigo-600 rounded-2xl flex items-center justify-center mb-4 shadow-xl shadow-violet-900/10">
                <Bot className="w-7 h-7 text-white" />
              </div>
              <h2 className="text-lg font-bold text-white mb-1.5">{theme.title}</h2>
              <p className="text-xs text-slate-400 mb-8 leading-relaxed">{theme.desc}</p>
              <div className="flex flex-col gap-2 w-full">
                {SUGGESTIONS[role]?.map(s => (
                  <button key={s} onClick={() => sendMessage(s)} className="bg-slate-900 hover:bg-slate-800/80 border border-slate-800 text-slate-300 text-left px-4 py-2.5 rounded-xl text-xs font-medium transition-all flex items-center gap-2">
                    <Sparkles className="w-3.5 h-3.5 text-violet-400 shrink-0" />
                    <span>{s}</span>
                  </button>
                ))}
              </div>
            </div>
          )}

          {messages.map(msg => (
            <div key={msg.id} className={`flex gap-3.5 ${msg.role === "user" ? "flex-row-reverse" : "flex-row"}`}>
              {msg.role === "assistant" && (
                <div className={`w-8 h-8 ${theme.bg} border rounded-full flex items-center justify-center flex-shrink-0 mt-0.5 shadow-md`}>
                  <Bot className="w-4 h-4" />
                </div>
              )}
              <div className={`max-w-2xl rounded-2xl px-4 py-3 text-xs leading-relaxed shadow-sm ${msg.role === "user" ? "bg-gradient-to-r from-violet-600 to-indigo-600 text-white rounded-tr-sm" : "bg-slate-900 border border-slate-800 text-slate-200 rounded-tl-sm"}`}>
                <div>{renderMarkdown(msg.content)}</div>
                <div className={`flex items-center gap-1 mt-2 text-[10px] ${msg.role === "user" ? "text-violet-200 justify-end" : "text-slate-500"}`}>
                  <Clock className="w-3 h-3" />
                  {new Date(msg.timestamp).toLocaleTimeString("vi-VN", { hour: "2-digit", minute: "2-digit" })}
                </div>
              </div>
            </div>
          ))}

          {isTyping && (
            <div className="flex gap-3.5">
              <div className={`w-8 h-8 ${theme.bg} border rounded-full flex items-center justify-center flex-shrink-0 mt-0.5`}>
                <Bot className="w-4 h-4" />
              </div>
              <div className="bg-slate-900 border border-slate-800 rounded-2xl rounded-tl-sm px-4 py-3 shadow-sm">
                <div className="flex items-center gap-1.5 text-slate-400 text-xs">
                  <span className="animate-bounce">●</span>
                  <span className="animate-bounce" style={{ animationDelay: "0.15s" }}>●</span>
                  <span className="animate-bounce" style={{ animationDelay: "0.3s" }}>●</span>
                  <span className="text-[10px] text-slate-500 font-semibold ml-1">AI đang xử lý thông tin</span>
                </div>
              </div>
            </div>
          )}
          <div ref={messagesEndRef} />
        </div>

        {/* Action helper */}
        {messages.length > 0 && messages.length < 3 && (
          <div className="px-6 pb-2 flex gap-2 flex-wrap">
            {SUGGESTIONS[role]?.slice(0, 3).map(s => (
              <button key={s} onClick={() => sendMessage(s)} className="bg-slate-900 hover:bg-slate-800 border border-slate-800 text-slate-400 px-3 py-1.5 rounded-full text-[10px] font-medium transition-colors">
                {s}
              </button>
            ))}
          </div>
        )}

        {/* Text Input area */}
        <div className="p-4 border-t border-slate-800">
          <div className="flex gap-3 bg-slate-900 border border-slate-800 rounded-2xl focus-within:border-violet-500/50 transition-all p-2">
            <textarea
              value={input}
              onChange={e => setInput(e.target.value)}
              onKeyDown={e => {
                if (e.key === "Enter" && !e.shiftKey) {
                  e.preventDefault();
                  sendMessage(input);
                }
              }}
              placeholder={`Đặt câu hỏi học vụ... (Enter để gửi, Shift+Enter xuống dòng)`}
              rows={1}
              className="flex-1 bg-transparent text-slate-200 text-xs resize-none focus:outline-none placeholder-slate-600 px-2.5 py-2 max-h-32"
              style={{ overflowY: "auto" }}
            />
            <button
              onClick={() => sendMessage(input)}
              disabled={!input.trim() || isTyping}
              className="bg-gradient-to-r from-violet-600 to-indigo-600 hover:from-violet-700 hover:to-indigo-700 disabled:opacity-30 disabled:cursor-not-allowed text-white rounded-xl p-2.5 transition-all flex-shrink-0 shadow-lg shadow-violet-900/10"
            >
              <Send className="w-3.5 h-3.5" />
            </button>
          </div>
          <p className="text-center text-[10px] text-slate-600 mt-2">Dữ liệu được bảo vệ an toàn trên cổng quản trị thông tin EduLMS.</p>
        </div>
      </div>
    </div>
  );
}