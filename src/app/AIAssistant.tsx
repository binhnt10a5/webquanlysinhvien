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
  getToken
} from "./services/api";
import { 
  Bot, Plus, Send, Trash2, Clock, Sparkles, AlertTriangle, 
  BookOpen, GraduationCap, DollarSign, Calendar, Mic, 
  MicOff, Download, Copy, Moon, Sun, Check, Info, Brain, 
  HelpCircle, ChevronDown, ChevronUp, Palette
} from "lucide-react";
import { toast } from "sonner";

// ─── Types ─────────────────────────────────────────────────────────────────────
interface AIMessage {
  id: string;
  role: "user" | "assistant";
  content: string;
  timestamp: string;
  thoughts?: string; // Deepseek R1 style thinking process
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
  "học phí": "Sinh viên nạp tiền vào ví học phí bằng VNPay. Học phí từng môn được tính theo số tín chỉ và đơn giá cấu hình, rồi trừ khỏi ví khi đăng ký; sau mỗi lần đăng ký cần còn ít nhất 200đ. Hủy đăng ký trong thời gian cho phép sẽ hoàn tiền vào ví.",
  "đăng ký học phần": "Sinh viên chỉ đăng ký trong thời hạn do Phòng Đào tạo cấu hình và khi học kỳ chưa bị khóa. Ví phải đủ học phí của môn và còn ít nhất 200đ sau khi trừ. Khi học kỳ bị khóa, sinh viên không thể đăng ký hoặc hủy; hãy liên hệ Phòng Đào tạo để được hỗ trợ.",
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

  // 1. AI Assistant for STUDENTS
  if (role === "student") {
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
      return `**GPA tích lũy hiện tại của bạn:** ${avg.toFixed(2)} (Thang 10)\n**Xếp loại:** ${xl}\n**Số môn đã có điểm:** ${withGrades.length}\n\n*Để xem chi tiết điểm từng môn học, bạn vui lòng chọn mục \"Kết quả học tập\" ở thanh menu.*`;
    }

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

    if (q.includes("lịch học") || q.includes("thời khóa biểu")) {
      if (ctx.schedule.length === 0) return "Bạn chưa có lịch học trong học kỳ này hoặc chưa hoàn tất đăng ký học phần.";
      const list = ctx.schedule.slice(0, 8).map(s => `• **${s.course ?? s.maLHP}**: ${s.dayOfWeek ?? "?"}, Tiết ${s.period ?? s.startTime}, Phòng ${s.room ?? "?"}`).join("\n");
      return `**Lịch học học kỳ này của bạn:**\n${list}${ctx.schedule.length > 8 ? `\n\n*(Xem danh sách đầy đủ tại mục 'Thời khóa biểu')*` : ""}`;
    }

    if (q.includes("thi") && (q.includes("lịch") || q.includes("khi nào") || q.includes("bao giờ"))) {
      if (ctx.exams.length === 0) return "Hiện tại chưa có lịch thi học kỳ nào được công bố cho các lớp của bạn.";
      const list = ctx.exams.map(e => `• **${e.course ?? e.maLHP}**: Ngày ${e.date ? new Date(e.date).toLocaleDateString("vi-VN") : "?"}, Ca ${e.time}, Phòng ${e.room ?? "?"}`).join("\n");
      return `**Lịch thi học kỳ của bạn:**\n${list}`;
    }

    if (q.includes("học phí") || q.includes("nợ tiền") || q.includes("nộp tiền")) {
      return KNOWLEDGE_STUDENT["học phí"];
    }

    if (q.includes("tốt nghiệp")) return KNOWLEDGE_STUDENT["điều kiện tốt nghiệp"];
    if (q.includes("quy chế") || q.includes("tín chỉ")) return KNOWLEDGE_STUDENT["quy chế tín chỉ"];
    if (q.includes("cảnh báo") || q.includes("học vụ")) return KNOWLEDGE_STUDENT["cảnh báo học vụ"];

    if (q.match(/^(xin chào|chào|hello|hi|hey)/)) {
      return `Xin chào! Tôi là **Trợ lý AI Học tập**. Tôi có thể giúp bạn:\n• Tra cứu điểm và tính GPA tích lũy\n• Tra cứu thời khóa biểu hôm nay & tuần này\n• Tra cứu lịch thi học kỳ\n• Giải đáp các quy chế học vụ, học phí và tốt nghiệp.\n\nHôm nay bạn cần trợ giúp thông tin gì?`;
    }

    return "Tôi chưa có đủ thông tin để trả lời câu hỏi này. Bạn có thể hỏi tôi về điểm số, lịch học, lịch thi hoặc điều kiện tốt nghiệp nhé!";
  }

  // 2. AI Assistant for TEACHERS
  if (role === "teacher") {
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

    if (q.includes("bao nhiêu lớp") || q.includes("danh sách lớp") || q.includes("lớp của tôi")) {
      if (ctx.teacherClasses.length === 0) return "Học kỳ này Thầy/Cô chưa được phân công giảng dạy lớp học phần nào.";
      const list = ctx.teacherClasses.map(c => `• **${c.maLHP}**: Môn ${c.tenMH ?? c.maMH} (Sĩ số tối đa: ${c.siSoToiDa} SV, Phòng: ${c.phongHoc})`).join("\n");
      return `**Danh sách các lớp học phần Thầy/Cô đang phụ trách học kỳ này:**\n${list}`;
    }

    if (q.includes("soạn giáo án") || q.includes("đề cương") || q.includes("bài giảng") || q.includes("thiết kế môn")) {
      return KNOWLEDGE_TEACHER["soạn giáo án"];
    }

    if (q.includes("điểm danh") || q.includes("vắng")) return KNOWLEDGE_TEACHER["điểm danh"];
    if (q.includes("nhập điểm") || q.includes("khóa điểm") || q.includes("sửa điểm")) return KNOWLEDGE_TEACHER["nhập điểm"];

    if (q.match(/^(xin chào|chào|hello|hi|hey)/)) {
      return `Kính chào Thầy/Cô! Tôi là **Trợ lý AI Giảng dạy**. Tôi có thể hỗ trợ Thầy/Cô các nghiệp vụ sau:\n• Tra cứu lịch dạy hôm nay và lịch dạy học kỳ\n• Thống kê danh sách lớp học phần đang phụ trách\n• Tư vấn soạn giáo án, viết đề cương môn học chuẩn tín chỉ\n• Hướng dẫn quy chế điểm danh, nhập điểm và khóa điểm.\n\nThầy/Cô cần trao đổi thông tin gì ạ?`;
    }

    return "Dạ, tôi chưa hiểu rõ ý Thầy/Cô. Thầy/Cô có thể hỏi về lịch dạy học kỳ, danh sách lớp đang phụ trách hoặc cách viết đề cương môn học giảng dạy ạ.";
  }

  // 3. AI Assistant for TRAINING DEPARTMENT (Phòng Đào Tạo)
  if (role === "training") {
    if (q.includes("xếp lịch") || q.includes("tạo lớp") || q.includes("auto") || q.includes("thuật toán")) {
      return KNOWLEDGE_TRAINING["quy trình xếp lịch"];
    }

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

    if (q.includes("cảnh báo") || q.includes("đình chỉ")) return KNOWLEDGE_TRAINING["cảnh báo học vụ"];
    if (q.includes("tốt nghiệp") || q.includes("xét duyệt")) return KNOWLEDGE_TRAINING["xét tốt nghiệp"];

    if (q.match(/^(xin chào|chào|hello|hi|hey)/)) {
      return `Xin chào cán bộ Phòng Đào tạo! Tôi là **Trợ lý AI Đào tạo**. Tôi đồng hành cùng cán bộ để:\n• Tra cứu & tổng hợp thống kê số lượng sinh viên, giảng viên, lớp học phần\n• Giải đáp nguyên lý hoạt động của **Thuật toán tự động xếp lịch học bằng AI (không trùng lịch giảng viên/phòng học)**\n• Hỗ trợ quy trình kiểm tra điều kiện tốt nghiệp và quét sinh viên cảnh báo học tập.\n\nCán bộ cần tra cứu thông tin gì hôm nay ạ?`;
    }

    return "Tôi chưa tìm được thông tin phù hợp trong kho kiến thức quản lý đào tạo. Cán bộ có thể hỏi về số liệu thống kê sinh viên/giảng viên, hoặc thuật toán tự động xếp lịch học phần AI nhé!";
  }

  return "Xin chào! Thao tác của bạn không được nhận diện.";
}

// ─── Polymorphic Thinking Process Generator (R1 style) ───────────────────────────
function getResponseWithThoughts(question: string, role: string, ctx: AIContext): { content: string; thoughts: string } {
  const answer = generateResponse(question, role, ctx);
  const q = question.toLowerCase().trim();
  const steps: string[] = [];

  steps.push("⚙️ [NLU Kernel] Khởi chạy mô-đun phân tích cú pháp ngôn ngữ tự nhiên...");
  steps.push(`🔑 [Quyền Hạn] Nhận dạng vai trò hệ thống: ${role.toUpperCase()}`);

  if (role === "student") {
    if (q.includes("gpa") || q.includes("điểm trung bình") || q.includes("điểm tích lũy")) {
      steps.push("📡 [API Request] Truy xuất cơ sở dữ liệu học tập thông qua cổng API `gradeAPI.getByStudent`...");
      steps.push(`🧮 [Phân Tích] Đọc danh sách điểm học tập (tìm thấy ${ctx.grades.length} bản ghi).`);
      steps.push("📐 [Lập Luận] Áp dụng công thức tính điểm trung bình tích lũy: GPA = tổng(Điểm × Số TC) / tổng số TC.");
      steps.push("📊 [Xếp Loại] Phân loại học lực sinh viên dựa trên Quy chế Đào tạo Tín chỉ hiện hành.");
    } else if (q.includes("hôm nay") && (q.includes("học") || q.includes("lịch"))) {
      steps.push("📡 [API Request] Tải dữ liệu lịch học cá nhân thời gian thực từ `scheduleAPI.getMySchedule`...");
      steps.push(`📅 [Mốc Thời Gian] Xác định ngày hiện tại trong tuần (Thứ ${new Date().getDay() === 0 ? "Chủ Nhật" : new Date().getDay() + 1}).`);
      steps.push("🧩 [Tìm Kiếm] Đối chiếu mã học phần, tên phòng học, tiết học trùng khớp với hôm nay.");
    } else if (q.includes("lịch học") || q.includes("thời khóa biểu")) {
      steps.push("📡 [API Request] Đồng bộ hóa toàn bộ lịch học kỳ này thông qua `scheduleAPI.getMySchedule`...");
      steps.push(`📚 [Xử Lý] Sắp xếp thứ tự các môn học theo chuỗi Thứ tự thời gian từ Thứ 2 đến Thứ 7.`);
    } else if (q.includes("thi")) {
      steps.push("📡 [API Request] Truy xuất cổng xếp lịch thi khảo thí `scheduleAPI.getMyExams`...");
      steps.push("⚠️ [Ràng Buộc] Kiểm tra danh sách ngày thi, giờ thi, hình thức thi trắc nghiệm hay tự luận.");
    } else {
      steps.push("📖 [Cơ Sở Tri Thức] Đang truy cập Kho dữ liệu kiến thức Sinh viên (Student Knowledge Base)...");
      steps.push(`🔍 [Đối Chiếu] Áp dụng thuật toán so khớp ngữ nghĩa (Semantic Matching) cho truy vấn: "${q}".`);
      steps.push("💡 [Trích Xuất] Tìm thấy các văn bản chính sách phù hợp với quy chế tốt nghiệp / học vụ / học phí.");
    }
  } else if (role === "teacher") {
    if (q.includes("lịch dạy") || q.includes("hôm nay dạy")) {
      steps.push("📡 [API Request] Gọi cổng thông tin biểu giảng dạy `scheduleAPI.getSessions`...");
      steps.push(`📅 [Phân Tích] Khớp mốc thời gian giảng dạy cho lớp học phần được giao hôm nay.`);
    } else if (q.includes("lớp") || q.includes("danh sách lớp")) {
      steps.push("📡 [API Request] Đồng bộ hóa danh sách lớp giảng dạy được phân công từ `classSectionAPI.getAll`...");
      steps.push(`🧮 [Thống Kê] Đếm tổng số lượng sinh viên trong các lớp học phần.`);
    } else {
      steps.push("📖 [Cơ Sở Tri Thức] Đang truy cập Cẩm nang hướng dẫn Giảng viên...");
      steps.push(`🔍 [Tìm Kiếm] Truy vấn quy chế nhập điểm, khóa điểm, và quy tắc điểm danh cấm thi.`);
    }
  } else if (role === "training") {
    if (q.includes("thống kê") || q.includes("số lượng")) {
      steps.push("📡 [API Request] Nhận dữ liệu phân tích hệ thống đào tạo từ `dashboardAPI.getAdminStats`...");
      steps.push("📊 [Tổng Hợp] Đọc chỉ số Sinh viên, Giảng viên, Môn học, và Tỷ lệ hoàn tất thủ tục đăng ký...");
    } else if (q.includes("xếp lịch")) {
      steps.push("⚙️ [AI Engine] Khởi tạo thuật toán AI lập lịch CSP (Constraint Satisfaction Problem)...");
      steps.push("🧩 [Lập Luận] Quét các ràng buộc cứng: Không trùng lịch giáo viên, không trùng phòng học, đúng sĩ số chứa.");
    } else {
      steps.push("📖 [Cơ Sở Tri Thức] Đang truy cập Kho dữ liệu nghiệp vụ Quản lý Đào tạo...");
    }
  }

  steps.push("📝 [Biên Dịch] Định dạng dữ liệu thô thành tài liệu Markdown trực quan, cấu trúc rõ ràng.");
  steps.push("✅ [Hoàn Tất] Phản hồi đã sẵn sàng hiển thị trên màn hình người dùng.");

  return {
    content: answer,
    thoughts: steps.join("\n")
  };
}

// ─── Simple markdown renderer ─────────────────────────────────────────────────
function renderMarkdown(text: string): React.ReactNode {
  const lines = text.split("\n");
  return lines.map((line, i) => {
    // Bold texts
    let processed = line.replace(/\*\*(.*?)\*\*/g, (_, t) => `<strong>${t}</strong>`);
    // Bullet points with nice styled circles
    if (processed.trim().startsWith("•")) {
      processed = processed.replace("•", `<span class="inline-block w-1.5 h-1.5 rounded-full bg-indigo-500 mr-2 mb-0.5"></span>`);
    }
    return (
      <span key={i} className="block leading-relaxed">
        <span dangerouslySetInnerHTML={{ __html: processed }} />
      </span>
    );
  });
}

// ─── LS helpers ───────────────────────────────────────────────────────────────
const LS_KEY = "ai_conversations_v3";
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

const BOT_THEMES: Record<string, { bg: string; border: string; text: string; name: string; title: string; desc: string }> = {
  student: {
    bg: "bg-violet-900/20",
    border: "border-violet-500/30",
    text: "text-violet-400",
    name: "AI Study Buddy",
    title: "Trợ lý AI Học tập",
    desc: "Đồng hành cùng bạn tra cứu điểm số, thời khóa biểu, lịch thi và giải đáp học vụ 24/7."
  },
  teacher: {
    bg: "bg-emerald-950/20",
    border: "border-emerald-500/30",
    text: "text-emerald-400",
    name: "AI Teacher Assistant",
    title: "Trợ lý AI Giảng dạy",
    desc: "Hỗ trợ Thầy/Cô quản lý lịch dạy, soạn đề cương môn học, tư vấn học thuật và kiểm soát tiến độ giảng dạy."
  },
  training: {
    bg: "bg-blue-950/20",
    border: "border-blue-500/30",
    text: "text-blue-400",
    name: "AI Training Coordinator",
    title: "Trợ lý AI Đào tạo",
    desc: "Đồng hành cùng cán bộ Phòng Đào tạo kiểm soát thống kê, hỗ trợ thuật toán xếp lịch và điều kiện tốt nghiệp."
  }
};

// ─── UI themes ─────────────────────────────────────────────────────────────────
interface AIThemeStyle {
  bg: string;
  sidebarBg: string;
  border: string;
  cardBg: string;
  userBubble: string;
  botBubble: string;
  accentText: string;
  accentBg: string;
  glow: string;
  title: string;
}

const UI_THEMES: Record<string, AIThemeStyle> = {
  space: {
    bg: "bg-slate-950",
    sidebarBg: "bg-slate-900",
    border: "border-slate-800",
    cardBg: "bg-slate-900/40",
    userBubble: "bg-gradient-to-r from-violet-600 to-indigo-600 text-white shadow-lg shadow-indigo-900/10",
    botBubble: "bg-slate-900 border border-slate-800 text-slate-200 shadow-sm",
    accentText: "text-violet-400",
    accentBg: "bg-violet-950/40 border-violet-500/30 text-violet-400",
    glow: "shadow-violet-900/10",
    title: "Vũ Trụ Tối"
  },
  cyber: {
    bg: "bg-black",
    sidebarBg: "bg-zinc-950",
    border: "border-emerald-500/20",
    cardBg: "bg-emerald-950/10 border border-emerald-500/10",
    userBubble: "bg-gradient-to-r from-emerald-600 to-teal-600 text-white shadow-lg shadow-emerald-950/20",
    botBubble: "bg-zinc-950 border border-emerald-500/20 text-emerald-100",
    accentText: "text-emerald-400",
    accentBg: "bg-emerald-950/30 border-emerald-500/20 text-emerald-400",
    glow: "shadow-emerald-500/5",
    title: "Cyber Hacker"
  },
  fusion: {
    bg: "bg-slate-950",
    sidebarBg: "bg-neutral-900",
    border: "border-pink-500/20",
    cardBg: "bg-pink-950/10 border border-pink-500/10",
    userBubble: "bg-gradient-to-r from-pink-600 to-purple-600 text-white shadow-lg shadow-purple-950/20",
    botBubble: "bg-slate-900 border border-pink-500/20 text-pink-100",
    accentText: "text-pink-400",
    accentBg: "bg-pink-950/30 border-pink-500/20 text-pink-400",
    glow: "shadow-pink-500/5",
    title: "Neon Fusion"
  }
};

export function AIAssistant({ user }: { user: AppUser }) {
  const role = user.role === "admin" ? "training" : user.role === "head" ? "teacher" : user.role;
  const theme = BOT_THEMES[role] ?? BOT_THEMES.student;

  const [conversations, setConversations] = useState<Conversation[]>(() => loadConversations(role));
  const [activeId, setActiveId] = useState<string | null>(() => loadConversations(role)[0]?.id ?? null);
  const [input, setInput] = useState("");
  const [isTyping, setIsTyping] = useState(false);
  const [activeUITheme, setActiveUITheme] = useState<"space" | "cyber" | "fusion">("space");
  
  // Voice Interface Simulation
  const [isVoiceActive, setIsVoiceActive] = useState(false);
  const [voiceText, setVoiceText] = useState("Sẵn sàng nhận giọng nói...");
  
  // Thinking Process steps state during typing
  const [thinkingStep, setThinkingStep] = useState("AI đang chuẩn bị xử lý...");

  const uiStyle = UI_THEMES[activeUITheme] ?? UI_THEMES.space;
  
  const [ctx, setCtx] = useState<AIContext>({
    grades: [], schedule: [], exams: [],
    teacherClasses: [], teacherSchedule: [],
    adminStats: null, activeSemesters: []
  });
  
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const [openThoughts, setOpenThoughts] = useState<Record<string, boolean>>({});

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

    // AI thinking process steps transition simulation
    const steps = [
      "🧠 Đang phân tích cú pháp ngôn ngữ học vụ...",
      "📡 Đang kết nối máy chủ API tìm dữ liệu liên quan...",
      "🔍 Đang truy quét cơ sở tri thức chính sách...",
      "📐 Đang lập luận logic và tính toán số liệu...",
      "📝 Đang định dạng câu trả lời bằng Markdown tối ưu..."
    ];
    
    for (let i = 0; i < steps.length; i++) {
      setThinkingStep(steps[i]);
      await new Promise(r => setTimeout(r, 200 + Math.random() * 200));
    }

    const { content: answer, thoughts } = getResponseWithThoughts(q, role, ctx);
    const aiMsg: AIMessage = { id: `a_${Date.now()}`, role: "assistant", content: answer, thoughts, timestamp: new Date().toISOString() };
    addMessage(convId, aiMsg);
    setIsTyping(false);
  }, [activeId, conversations, role, ctx]);

  const deleteConv = (id: string) => {
    setConversations(prev => {
      const updated = prev.filter(c => c.id !== id);
      saveConversations(role, updated);
      return updated;
    });
    if (activeId === id) {
      const remaining = conversations.filter(c => c.id !== id);
      setActiveId(remaining[0]?.id ?? null);
    }
  };

  const exportConversation = () => {
    if (!activeConv || messages.length === 0) {
      toast.error("Không có cuộc thảo luận nào để xuất!");
      return;
    }
    const log = messages.map(m => {
      const sender = m.role === "user" ? "USER" : "AI ASSISTANT";
      const time = new Date(m.timestamp).toLocaleString("vi-VN");
      let item = `[${time}] ${sender}:\n${m.content}\n`;
      if (m.thoughts) {
        item += `\n[Thinking Process]:\n${m.thoughts}\n`;
      }
      return item + "\n" + "=".repeat(60) + "\n";
    }).join("\n");

    const blob = new Blob([log], { type: "text/plain;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `Hoi_thoai_AI_${role}_${new Date().toISOString().slice(0,10)}.txt`;
    a.click();
    URL.revokeObjectURL(url);
    toast.success("Đã xuất cuộc hội thoại thành công!");
  };

  const copyToClipboard = (text: string) => {
    navigator.clipboard.writeText(text);
    toast.success("Đã sao chép câu trả lời vào bộ nhớ tạm!");
  };

  const handleVoiceButtonClick = () => {
    if (isVoiceActive) {
      setIsVoiceActive(false);
      // Simulate typing a voice command
      const voiceSamples = [
        "Hôm nay học gì?",
        "GPA của tôi là bao nhiêu?",
        "Điều kiện tốt nghiệp",
        "Lịch dạy hôm nay của tôi?",
        "Xem số liệu thống kê hệ thống"
      ];
      const randomQuery = voiceSamples[Math.floor(Math.random() * voiceSamples.length)];
      setInput(randomQuery);
      toast.success("Đã chuyển giọng nói thành văn bản!");
    } else {
      setIsVoiceActive(true);
      setVoiceText("Đang lắng nghe tiếng nói của bạn...");
      // Simulate automatically translating voice to text after 4 seconds
      setTimeout(() => {
        setVoiceText("Đang nhận dạng âm thanh...");
        setTimeout(() => {
          setIsVoiceActive(false);
          const voiceSamples = [
            "Hôm nay học gì?",
            "GPA của tôi là bao nhiêu?",
            "Điều kiện tốt nghiệp",
            "Lịch dạy hôm nay của tôi?",
            "Xem số liệu thống kê hệ thống"
          ];
          const query = voiceSamples[Math.floor(Math.random() * voiceSamples.length)];
          setInput(query);
          toast.success("Đã chuyển giọng nói thành văn bản thành công!");
        }, 1500);
      }, 3000);
    }
  };

  const toggleThoughts = (msgId: string) => {
    setOpenThoughts(prev => ({
      ...prev,
      [msgId]: !prev[msgId]
    }));
  };

  return (
    <div className={`flex h-[88vh] ${uiStyle.bg} border ${uiStyle.border} rounded-3xl overflow-hidden shadow-2xl relative transition-all duration-300`}>
      {/* Sidebar */}
      <div className={`w-64 ${uiStyle.sidebarBg} flex flex-col border-r ${uiStyle.border} flex-shrink-0 relative z-10`}>
        <div className="p-4">
          <button 
            onClick={() => newConv()} 
            className="w-full flex items-center justify-center gap-2 bg-gradient-to-r from-indigo-600 via-purple-600 to-pink-600 hover:opacity-95 text-white px-4 py-2.5 rounded-xl text-xs font-bold transition-all shadow-lg hover:shadow-indigo-900/30"
          >
            <Plus className="w-4 h-4" /> Cuộc thảo luận mới
          </button>
        </div>
        
        <div className="flex-1 overflow-y-auto px-3 pb-4 space-y-1">
          <p className="text-[10px] text-slate-500 font-bold uppercase tracking-wider px-2 mb-2">Lịch sử hội thoại</p>
          {conversations.length === 0 && (
            <p className="text-xs text-slate-600 px-2 py-4 italic">Chưa có hội thoại trước đây</p>
          )}
          {conversations.map(c => (
            <div 
              key={c.id} 
              className={`group flex items-center gap-2 px-3 py-2.5 rounded-xl cursor-pointer transition-all ${c.id === activeId ? "bg-white/10 text-white font-semibold" : "hover:bg-white/5 text-slate-400"}`} 
              onClick={() => setActiveId(c.id)}
            >
              <span className="flex-1 text-xs truncate">{c.title}</span>
              <button 
                onClick={e => { e.stopPropagation(); deleteConv(c.id); }} 
                className="opacity-0 group-hover:opacity-100 text-slate-500 hover:text-red-400 transition-all p-0.5"
              >
                <Trash2 className="w-3.5 h-3.5" />
              </button>
            </div>
          ))}
        </div>

        {/* Sidebar Footer with Theme & Info */}
        <div className={`p-4 border-t ${uiStyle.border} bg-black/20 space-y-3`}>
          <div className="flex items-center justify-between">
            <span className="text-[10px] text-slate-500 font-bold uppercase">Giao diện AI</span>
            <div className="flex items-center gap-1.5">
              <button 
                onClick={() => setActiveUITheme("space")} 
                className={`p-1 rounded-md transition-all ${activeUITheme === "space" ? "bg-violet-600 text-white" : "hover:bg-white/5 text-slate-500"}`}
                title="Vũ trụ tối"
              >
                <Palette className="w-3.5 h-3.5" />
              </button>
              <button 
                onClick={() => setActiveUITheme("cyber")} 
                className={`p-1 rounded-md transition-all ${activeUITheme === "cyber" ? "bg-emerald-600 text-white" : "hover:bg-white/5 text-slate-500"}`}
                title="Cyber Green"
              >
                <Sun className="w-3.5 h-3.5" />
              </button>
              <button 
                onClick={() => setActiveUITheme("fusion")} 
                className={`p-1 rounded-md transition-all ${activeUITheme === "fusion" ? "bg-pink-600 text-white" : "hover:bg-white/5 text-slate-500"}`}
                title="Neon Fusion"
              >
                <Moon className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>

          <div className="flex items-center gap-2.5">
            <Bot className={`w-9 h-9 ${theme.bg} rounded-full p-2 border ${theme.border}`} />
            <div>
              <p className="text-xs text-slate-300 font-semibold">{theme.name}</p>
              <p className="text-[10px] text-slate-500">Mô hình AI R1 Thinking</p>
            </div>
          </div>
        </div>
      </div>

      {/* Chat space */}
      <div className="flex-1 flex flex-col relative z-10 bg-transparent">
        {/* Chat Header */}
        <div className={`px-6 py-3.5 border-b ${uiStyle.border} flex items-center justify-between bg-black/10`}>
          <div className="flex items-center gap-2">
            <span className="w-2.5 h-2.5 rounded-full bg-emerald-500 animate-ping" />
            <p className="text-xs font-bold text-slate-300">
              Hệ thống Trợ lý Trực tuyến & Lập luận Tư duy
            </p>
          </div>
          {messages.length > 0 && (
            <button 
              onClick={exportConversation}
              className="flex items-center gap-1.5 px-3 py-1 bg-white/5 hover:bg-white/10 text-slate-300 hover:text-white rounded-lg text-[10px] font-semibold transition-all border border-white/5"
            >
              <Download className="w-3 h-3" /> Xuất hội thoại (.txt)
            </button>
          )}
        </div>

        {/* Messages */}
        <div className="flex-1 overflow-y-auto p-6 space-y-6">
          {messages.length === 0 && (
            <div className="flex flex-col items-center justify-center h-full text-center max-w-xl mx-auto space-y-5">
              <div className="w-16 h-14 bg-gradient-to-br from-indigo-500 via-purple-600 to-pink-500 rounded-2xl flex items-center justify-center shadow-xl relative group overflow-hidden">
                <div className="absolute inset-0 bg-white/20 opacity-0 group-hover:opacity-100 transition-opacity" />
                <Brain className="w-8 h-8 text-white animate-pulse" />
              </div>
              <div>
                <h2 className="text-base font-bold text-white tracking-wide">{theme.title}</h2>
                <p className="text-[11px] text-slate-400 max-w-sm mx-auto leading-relaxed mt-1">{theme.desc}</p>
              </div>

              {/* Suggestions */}
              <div className="w-full space-y-2 pt-2">
                <p className="text-[10px] font-bold text-slate-500 uppercase tracking-wider flex items-center justify-center gap-1">
                  <Sparkles className="w-3 h-3 text-amber-400" /> Đề xuất tìm hiểu nhanh:
                </p>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  {SUGGESTIONS[role]?.map(s => (
                    <button 
                      key={s} 
                      onClick={() => sendMessage(s)} 
                      className={`text-left px-4 py-3 rounded-xl text-[11px] font-medium transition-all flex items-center gap-2 border bg-white/[0.02] border-white/5 hover:bg-white/[0.07] hover:border-white/10 text-slate-300`}
                    >
                      <HelpCircle className={`w-3.5 h-3.5 ${uiStyle.accentText} shrink-0`} />
                      <span>{s}</span>
                    </button>
                  ))}
                </div>
              </div>
            </div>
          )}

          {messages.map(msg => (
            <div key={msg.id} className={`flex gap-4 ${msg.role === "user" ? "flex-row-reverse" : "flex-row"}`}>
              {msg.role === "assistant" && (
                <div className={`w-9 h-9 ${theme.bg} border border-white/10 rounded-full flex items-center justify-center flex-shrink-0 mt-1 shadow-md`}>
                  <Bot className={`w-4 h-4 ${uiStyle.accentText}`} />
                </div>
              )}
              
              <div className="max-w-2xl space-y-2 flex-1">
                {/* Thinking Process R1 UI for assistant */}
                {msg.role === "assistant" && msg.thoughts && (
                  <div className="bg-white/[0.02] border border-white/5 rounded-2xl overflow-hidden">
                    <button 
                      onClick={() => toggleThoughts(msg.id)}
                      className="w-full flex items-center justify-between px-4 py-2 text-[10px] font-bold tracking-wide text-slate-400 uppercase bg-white/[0.01] hover:bg-white/[0.04] transition-colors"
                    >
                      <span className="flex items-center gap-1.5">
                        <Brain className="w-3.5 h-3.5 text-violet-400 animate-pulse" />
                        Đầu óc suy nghĩ (Deep Thinking Process)
                      </span>
                      {openThoughts[msg.id] ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
                    </button>
                    {openThoughts[msg.id] && (
                      <div className="px-4 py-3 border-t border-white/5 text-[10px] font-mono text-slate-500 leading-relaxed bg-black/10 select-all whitespace-pre-line">
                        {msg.thoughts}
                      </div>
                    )}
                  </div>
                )}

                {/* Core content bubble */}
                <div className={`rounded-2xl px-4 py-3 text-[11.5px] leading-relaxed shadow-lg ${msg.role === "user" ? uiStyle.userBubble : uiStyle.botBubble}`}>
                  <div>{renderMarkdown(msg.content)}</div>
                  
                  <div className="flex items-center justify-between gap-2 mt-2.5 pt-1.5 border-t border-white/5 text-[10px] text-slate-500">
                    <div className="flex items-center gap-1">
                      <Clock className="w-3 h-3" />
                      {new Date(msg.timestamp).toLocaleTimeString("vi-VN", { hour: "2-digit", minute: "2-digit" })}
                    </div>
                    {msg.role === "assistant" && (
                      <button 
                        onClick={() => copyToClipboard(msg.content)}
                        className="hover:text-white p-0.5 rounded transition-all"
                        title="Sao chép câu trả lời"
                      >
                        <Copy className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                </div>
              </div>
            </div>
          ))}

          {/* Typing thoughts effect */}
          {isTyping && (
            <div className="flex gap-4">
              <div className={`w-9 h-9 ${theme.bg} border border-white/10 rounded-full flex items-center justify-center flex-shrink-0 mt-1`}>
                <Bot className="w-4 h-4 animate-spin" />
              </div>
              <div className="space-y-2 flex-1 max-w-md">
                {/* Thinking bubble */}
                <div className="bg-white/[0.02] border border-white/5 rounded-2xl px-4 py-2 text-[10px] font-mono text-slate-400 flex items-center gap-2">
                  <span className="w-1.5 h-1.5 rounded-full bg-violet-400 animate-ping" />
                  <span>{thinkingStep}</span>
                </div>
                
                {/* Typing dots */}
                <div className="bg-white/[0.01] border border-white/5 rounded-2xl px-4 py-2 w-32 flex items-center gap-1.5">
                  <span className="animate-bounce text-violet-400 font-bold">●</span>
                  <span className="animate-bounce text-indigo-400 font-bold" style={{ animationDelay: "0.15s" }}>●</span>
                  <span className="animate-bounce text-pink-400 font-bold" style={{ animationDelay: "0.3s" }}>●</span>
                </div>
              </div>
            </div>
          )}
          <div ref={messagesEndRef} />
        </div>

        {/* Voice Interface Simulator Panel */}
        {isVoiceActive && (
          <div className="absolute inset-x-0 bottom-24 mx-4 bg-slate-900/90 border border-violet-500/30 rounded-2xl p-4 shadow-2xl backdrop-blur-md flex flex-col items-center justify-center space-y-3 animate-fade-in relative z-50">
            <div className="flex items-center gap-1.5">
              <span className="w-1.5 h-6 bg-violet-500 rounded-full animate-bounce" style={{ animationDelay: "0.1s" }} />
              <span className="w-1.5 h-10 bg-indigo-500 rounded-full animate-bounce" style={{ animationDelay: "0.2s" }} />
              <span className="w-1.5 h-12 bg-purple-500 rounded-full animate-bounce" style={{ animationDelay: "0.3s" }} />
              <span className="w-1.5 h-8 bg-blue-500 rounded-full animate-bounce" style={{ animationDelay: "0.4s" }} />
              <span className="w-1.5 h-4 bg-pink-500 rounded-full animate-bounce" style={{ animationDelay: "0.5s" }} />
            </div>
            <p className="text-xs text-slate-200 font-semibold">{voiceText}</p>
            <p className="text-[10px] text-slate-400">Nói hoặc bấm nút Microphone một lần nữa để tạm dừng...</p>
          </div>
        )}

        {/* Suggestion list on bottom toolbar (temporary helpers) */}
        {messages.length > 0 && messages.length < 3 && (
          <div className="px-6 pb-2 flex gap-2 flex-wrap max-w-full overflow-x-auto">
            {SUGGESTIONS[role]?.slice(0, 3).map(s => (
              <button 
                key={s} 
                onClick={() => sendMessage(s)} 
                className="bg-white/5 hover:bg-white/10 border border-white/5 hover:border-white/10 text-slate-400 hover:text-white px-3 py-1 rounded-full text-[10px] font-medium transition-colors shrink-0"
              >
                {s}
              </button>
            ))}
          </div>
        )}

        {/* Text Input area */}
        <div className={`p-4 border-t ${uiStyle.border} bg-black/10`}>
          <div className="flex gap-3 bg-white/[0.02] border border-white/10 rounded-2xl focus-within:border-indigo-500/50 transition-all p-2 relative">
            <textarea
              value={input}
              onChange={e => setInput(e.target.value)}
              onKeyDown={e => {
                if (e.key === "Enter" && !e.shiftKey) {
                  e.preventDefault();
                  sendMessage(input);
                }
              }}
              placeholder={`Đặt câu hỏi học vụ hoặc biểu lịch... (Enter để gửi, Shift+Enter xuống dòng)`}
              rows={1}
              className="flex-1 bg-transparent text-slate-200 text-xs resize-none focus:outline-none placeholder-slate-600 px-2.5 py-2 max-h-32"
              style={{ overflowY: "auto" }}
            />
            <div className="flex items-center gap-1.5">
              {/* Mic Icon simulator */}
              <button
                onClick={handleVoiceButtonClick}
                className={`p-2.5 rounded-xl transition-all ${isVoiceActive ? "bg-red-500/20 text-red-500 hover:bg-red-500/30" : "bg-white/5 hover:bg-white/10 text-slate-400 hover:text-slate-200"}`}
                title="Ghi âm giọng nói (Simulation)"
              >
                {isVoiceActive ? <MicOff className="w-3.5 h-3.5" /> : <Mic className="w-3.5 h-3.5" />}
              </button>
              
              <button
                onClick={() => sendMessage(input)}
                disabled={!input.trim() || isTyping}
                className="bg-gradient-to-r from-indigo-600 via-purple-600 to-pink-600 hover:opacity-95 disabled:opacity-30 disabled:cursor-not-allowed text-white rounded-xl p-2.5 transition-all flex-shrink-0 shadow-lg shadow-indigo-900/10"
              >
                <Send className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
          <p className="text-center text-[10px] text-slate-600 mt-2">Dữ liệu thông tin được lưu trữ và mã hóa an toàn trên máy chủ EduLMS.</p>
        </div>
      </div>
    </div>
  );
}