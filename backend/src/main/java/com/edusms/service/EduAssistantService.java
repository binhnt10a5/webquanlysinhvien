package com.edusms.service;

import com.edusms.entity.*;
import com.edusms.repository.*;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;
import org.springframework.http.HttpStatus;
import java.math.BigDecimal;
import java.text.NumberFormat;
import java.time.*;
import java.util.*;
import java.util.function.Function;
import java.util.stream.Collectors;
import static com.edusms.service.AssistantIntent.Topic;

/** Read-only, account-scoped answers. No external model, internet or arbitrary SQL. */
@Service
public class EduAssistantService {
    private final UserRepository users; private final StudentRepository students; private final TeacherRepository teachers;
    private final GradeRepository grades; private final RegistrationRepository registrations; private final CourseRepository courses;
    private final ClassSectionRepository sections; private final MajorRepository majors; private final SemesterRepository semesters;
    private final TuitionRepository tuition; private final StudentWalletRepository wallets; private final ScheduleSessionRepository schedules;
    private final ExamScheduleRepository exams; private final AssignmentRepository assignments; private final SubmissionRepository submissions;
    private final DocumentRepository documents; private final NotificationRepository notifications; private final CurrentLearningService learning; private final LocalIntentModel model; private final SubsidyApplicationRepository subsidies;
    private static final ZoneId VN=ZoneId.of("Asia/Ho_Chi_Minh");
    public EduAssistantService(UserRepository users, StudentRepository students, TeacherRepository teachers, GradeRepository grades,
      RegistrationRepository registrations, CourseRepository courses, ClassSectionRepository sections, MajorRepository majors,
      SemesterRepository semesters, TuitionRepository tuition, StudentWalletRepository wallets, ScheduleSessionRepository schedules,
      ExamScheduleRepository exams, AssignmentRepository assignments, SubmissionRepository submissions, DocumentRepository documents,
      NotificationRepository notifications, CurrentLearningService learning, LocalIntentModel model, SubsidyApplicationRepository subsidies){
      this.users=users;this.students=students;this.teachers=teachers;this.grades=grades;this.registrations=registrations;this.courses=courses;
      this.sections=sections;this.majors=majors;this.semesters=semesters;this.tuition=tuition;this.wallets=wallets;this.schedules=schedules;
      this.exams=exams;this.assignments=assignments;this.submissions=submissions;this.documents=documents;this.notifications=notifications;this.learning=learning;this.model=model;this.subsidies=subsidies;
    }
    public record Reply(String answer, List<String> sources, String mode) {}
    private static final String OUT="Tôi chỉ hỗ trợ tra cứu thông tin và chức năng trong EduLMS. Tôi chưa xác định được yêu cầu phù hợp. Bạn có thể hỏi về điểm, tín chỉ, học phí, lịch học, lịch thi, tài liệu hoặc bài tập.";
    @Transactional(readOnly=true)
    public Reply answer(String username,String question,String previousQuestion){
      User u=users.findByUsername(username).filter(x->Boolean.TRUE.equals(x.getEnabled())).orElseThrow(()->new ResponseStatusException(HttpStatus.FORBIDDEN,"Tài khoản không hợp lệ"));
      String role=u.getRole().name(), ref=u.getRefId();
      if(role.equals("STUDENT")&&ref!=null&&!AssistantIntent.blocked(question)){
        var kind=GpaQuestion.kind(question);var inputs=GpaQuestion.parse(question);boolean fromPrior=false;
        if(previousQuestion!=null&&previousQuestion.length()<=1500&&!AssistantIntent.blocked(previousQuestion)&&GpaQuestion.kind(previousQuestion)==GpaQuestion.Kind.ADD&&GpaQuestion.simpleFollowup(question)){
          kind=GpaQuestion.Kind.ADD;inputs=GpaQuestion.merge(GpaQuestion.parse(previousQuestion),inputs);fromPrior=true;
        }
        if(kind!=GpaQuestion.Kind.OTHER){
          if(students.findById(ref).isEmpty())return new Reply("Không tìm thấy hồ sơ sinh viên liên kết tài khoản hiện tại.",List.of(),"internal");
          if(kind==GpaQuestion.Kind.ADD&&(GpaQuestion.unsupportedExtra(question)||(fromPrior&&GpaQuestion.unsupportedExtra(previousQuestion))))return new Reply("Kịch bản này chỉ mô phỏng thêm một môn mới. Học lại hoặc thay thế điểm cần biết mã môn và quy chế tính GPA của trường.",List.of("Kết quả học tập"),"internal");
          var gs=grades.findByMaSV(ref);var rs=registrations.findByMaSV(ref);
          if(gs.stream().filter(g->g.getMaLHP()!=null).collect(Collectors.groupingBy(Grade::getMaLHP,Collectors.counting())).values().stream().anyMatch(n->n>1))return new Reply("Có bản ghi điểm trùng lớp học phần. Vui lòng liên hệ phòng đào tạo để đối soát trước khi dự báo GPA.",List.of("Kết quả học tập"),"internal");
          var ten=AcademicAdvisor.history(gs,rs,sections::findById,courses::findById);
          var four=AcademicAdvisor.historyFour(gs,rs,sections::findById,courses::findById);
          var progress=AcademicProgress.calculate(gs,rs,sections::findById,courses::findById);
          String result=kind==GpaQuestion.Kind.ADD?AcademicAdvisor.additionalGpa(ten,four,inputs):AcademicAdvisor.currentGpa(ten,four,inputs);
          if(progress.unresolvedGrades()>0)result+="\nLưu ý: "+progress.unresolvedGrades()+" kết quả chưa đối chiếu được; số liệu có thể chưa đầy đủ.";
          return new Reply(result,List.of("Kết quả học tập","Tiến độ chương trình"),"academic-calculation");
        }
      }
      var intent=model.classify(question,role);
      String normalized=AssistantIntent.normalize(question);
      // Narrow follow-up resolution; history is text only, never a source of grades or permissions.
      if(!AssistantIntent.blocked(question)&&previousQuestion!=null&&previousQuestion.length()<=1500&&!AssistantIntent.blocked(previousQuestion)){
        var previous=model.classify(previousQuestion,role);
        if(AssistantIntent.has(normalized,"keo len","nang len","tang len")&&previous.topics().stream().anyMatch(t->t==Topic.PROGRESS||t==Topic.FORECAST)){
          question="Dự báo GPA "+question;intent=new LocalIntentModel.Result(List.of(Topic.FORECAST),true);
        }else if(AssistantIntent.has(normalized,"neu thi","the neu thi")&&previous.topics().stream().anyMatch(t->t==Topic.FORECAST||t==Topic.PROGRESS)){
          question="Dự báo GPA "+question;intent=new LocalIntentModel.Result(List.of(Topic.FORECAST),true);
        }else if(intent.topics().isEmpty()&&Set.of("mai thi sao","the ngay mai","con ngay mai","the hom nay","con hom nay").contains(normalized)&&previous.topics().equals(List.of(Topic.SCHEDULE))){
          question="Lịch học "+question;intent=new LocalIntentModel.Result(List.of(Topic.SCHEDULE),true);
        }
      }
      List<Topic> topics=intent.topics();
      String mode=intent.used()?"trained-nlp":"internal";
      if(topics.isEmpty()) return new Reply(OUT,List.of(),"internal");
      if(topics.equals(List.of(Topic.GREETING)))return new Reply("Xin chào! Tôi là trợ lý tra cứu nội bộ EduLMS. Bạn có thể đặt câu hỏi về dữ liệu học tập và các chức năng được cấp quyền.",List.of(),"internal");
      boolean student=role.equals("STUDENT"), teacher=role.equals("TEACHER"), admin=role.equals("ADMIN")||role.equals("TRAINING");
      Student s=student&&ref!=null?students.findById(ref).orElse(null):null;
      if(student&&s==null) return new Reply("Không tìm thấy hồ sơ sinh viên liên kết tài khoản hiện tại.",List.of(),"internal");
      List<String> answers=new ArrayList<>();Set<String> sources=new LinkedHashSet<>();
      // An unsupported or invalid semester is not treated as an empty successful result.
      CurrentLearningService.CurrentLearning current=null;
      if(student&&topics.stream().anyMatch(t->Set.of(Topic.SEMESTER,Topic.CLASSES,Topic.SCHEDULE,Topic.EXAMS,Topic.ASSIGNMENTS,Topic.DOCUMENTS,Topic.FORECAST,Topic.ADVICE,Topic.EXAM_TARGET).contains(t)))current=learning.currentFor(ref);
      List<ClassSection> own=List.of();
      if(teacher&&ref!=null&&topics.stream().anyMatch(t->Set.of(Topic.CLASSES,Topic.SCHEDULE,Topic.EXAMS,Topic.ASSIGNMENTS,Topic.DOCUMENTS).contains(t))){
        Set<String> codes=CurrentSemesterRules.codes(semesters.findAllByCurrentTrue());
        own=sections.findByMaGV(ref).stream().filter(c->codes.contains(c.getMaHK())).toList();
      }
      for(Topic t:topics){
        if(student&&(t==Topic.FORECAST||t==Topic.ADVICE||t==Topic.EXAM_TARGET)){
          if(current==null||current.semester()==null){answers.add(current==null?"Chưa xác định học kỳ hiện hành.":current.warning());if(t!=Topic.ADVICE)continue;}
          var gs=grades.findByMaSV(ref); var rs=registrations.findByMaSV(ref);
          var progress=AcademicProgress.calculate(gs,rs,sections::findById,courses::findById);
          var base=AcademicAdvisor.history(gs,rs,sections::findById,courses::findById);
          Map<String,List<Grade>> bySection=gs.stream().filter(g->g.getMaLHP()!=null).collect(Collectors.groupingBy(Grade::getMaLHP));
          if(bySection.values().stream().anyMatch(x->x.size()>1)){answers.add("Có bản ghi điểm trùng lớp học phần. Vui lòng liên hệ phòng đào tạo để đối soát trước khi dự báo.");continue;}
          List<AcademicAdvisor.Pending> pending=new ArrayList<>();int skipped=0;
          for(var c:current==null?List.<CurrentLearningService.LearningClass>of():current.classes()){
            Grade g=bySection.getOrDefault(c.maLHP(),List.of()).stream().findFirst().orElse(null);
            if(g!=null&&AcademicAdvisor.valid(g.getDiemTongKet()))continue;
            Integer tc=c.maMH()==null?null:courses.findById(c.maMH()).map(Course::getSoTinChi).orElse(null);
            if(tc==null||tc<=0){skipped++;continue;}
            pending.add(new AcademicAdvisor.Pending(c.maLHP(),c.tenMH(),tc,g==null?null:g.getDiemQT(),g==null?null:g.getDiemThi()));
          }
          if(t==Topic.FORECAST){answers.add(AcademicAdvisor.forecast(base,pending,question));}
          else if(t==Topic.EXAM_TARGET){answers.add(AcademicAdvisor.examTargets(pending,question));}
          else {var submitted=submissions.findByMaSV(ref).stream().map(Submission::getAssignmentId).collect(Collectors.toSet());
            var urgent=(current==null?List.<CurrentLearningService.LearningClass>of():current.classes()).stream().flatMap(c->assignments.findByMaLHP(c.maLHP()).stream()).filter(a->a.getDeadline()!=null&&!submitted.contains(a.getId())).sorted(Comparator.comparing(Assignment::getDeadline)).map(a->val(a.getTieuDe())+" ("+a.getMaLHP()+") · hạn "+a.getDeadline()+(a.getDeadline().isBefore(LocalDateTime.now(VN))?" · đã qua hạn":"")).toList();
            answers.add(AcademicAdvisor.advice(progress,pending,urgent)); sources.add("Bài tập");}
          if(skipped>0||progress.unresolvedGrades()>0)answers.add("Lưu ý: có "+skipped+" học phần hiện hành và "+progress.unresolvedGrades()+" kết quả cũ chưa đủ dữ liệu đối chiếu; số liệu chỉ phản ánh các bản ghi hợp lệ.");
          sources.add("Kết quả học tập");sources.add("Tiến độ chương trình");continue;
        }
        if(t==Topic.GREETING)continue;
        if(t==Topic.FORMULA){answers.add("**Cách tính điểm trong EduLMS**\nĐiểm quá trình = chuyên cần × 20% + trung bình các bài kiểm tra × 80%. Số bài kiểm tra bằng số tín chỉ. Điểm kết thúc học phần = điểm quá trình × 50% + điểm thi × 50%. Giảng viên nhập điểm quá trình, phòng đào tạo nhập điểm thi. Điểm lịch sử giữ theo dữ liệu đã lưu.");sources.add("Kết quả học tập / Nhập điểm");continue;}
        if(t==Topic.STATS&&admin){answers.add("**Thống kê hệ thống**\nSinh viên: "+students.count()+"; giảng viên: "+teachers.count()+"; môn học: "+courses.count()+"; lớp học phần: "+sections.count()+".");sources.add("Quản lý đào tạo");continue;}
        if(t==Topic.NOTIFICATIONS&&ref!=null){var ns=notifications.findForUser(ref).stream().filter(n->n.getTargetRole()==null||n.getTargetRole().isBlank()||role.equalsIgnoreCase(n.getTargetRole())||"ALL".equalsIgnoreCase(n.getTargetRole())).filter(n->!Boolean.TRUE.equals(n.getRead())).toList();answers.add(list("Thông báo chưa đọc ("+ns.size()+")",ns,n->val(n.getTitle())+" · "+val(n.getCreatedAt()),"Không có thông báo chưa đọc."));sources.add("Thông báo");continue;}
        if(student&&t==Topic.GRADES){var gs=grades.findByMaSV(ref);answers.add(list("Kết quả học tập",gs,g->{String name=sections.findById(g.getMaLHP()).map(c->course(c.getMaMH())).orElse(g.getMaLHP());return name+" ("+g.getMaLHP()+"): chuyên cần "+val(g.getDiemChuyenCan())+", kiểm tra "+val(g.getDiemKiemTra())+", quá trình "+val(g.getDiemQT())+", thi "+val(g.getDiemThi())+", tổng kết "+val(g.getDiemTongKet())+", điểm chữ "+val(g.getXepLoai());},"Chưa có điểm được lưu."));sources.add("Kết quả học tập");continue;}
        if(student&&t==Topic.PROGRESS){if(AssistantIntent.has(AssistantIntent.normalize(question),"he 4"))answers.add("EduLMS hiện thống nhất tính điểm trung bình hệ 10; chưa có quy chế quy đổi hệ 4 được xác nhận.");var p=AcademicProgress.calculate(grades.findByMaSV(ref),registrations.findByMaSV(ref),sections::findById,courses::findById);Integer required=null;if(s.getMajorId()!=null)required=majors.findById(s.getMajorId()).map(Major::getSoTinChiTotNghiep).orElse(null);if(required==null&&s.getNganh()!=null){var matches=majors.findAll().stream().filter(m->s.getNganh().equalsIgnoreCase(m.getMaNganh())||s.getNganh().equalsIgnoreCase(m.getTenNganh())).toList();if(matches.size()==1)required=matches.get(0).getSoTinChiTotNghiep();}answers.add("**Tiến độ học tập**\nTín chỉ tích lũy: "+p.accumulatedCredits()+" (mỗi môn chỉ cộng một lần).\nĐiểm trung bình tích lũy hệ 10 theo Dashboard: "+(p.courseResults().isEmpty()?"Chưa có điểm tổng kết":val(p.gpa()))+".\nTín chỉ yêu cầu: "+val(required)+(required!=null?"; còn thiếu ít nhất "+Math.max(0,required-p.accumulatedCredits())+" tín chỉ.":".")+(p.unresolvedGrades()>0?"\nCó "+p.unresolvedGrades()+" kết quả chưa đối chiếu được, số liệu có thể chưa đầy đủ.":"")+"\nSố tín chỉ không phải điều kiện duy nhất để tốt nghiệp; liên hệ phòng đào tạo để xác nhận.");sources.add("Tiến độ chương trình");continue;}
        if(student&&t==Topic.SUBSIDY){var apps=subsidies.findByMaSVOrderByNgayNopDesc(ref);answers.add(list("Đơn miễn giảm học phí",apps,a->semesterName(a.getMaHK())+" · "+val(a.getDienChinhSach())+" · "+switch(val(a.getTrangThai())){case "approved"->"Đã duyệt";case "rejected"->"Từ chối";case "pending"->"Chờ duyệt";default->val(a.getTrangThai());},"Chưa có đơn miễn giảm học phí."));sources.add("Đơn miễn giảm học phí");continue;}
        if(student&&t==Topic.TUITION){var bills=tuition.findByMaSV(ref);var duplicates=bills.stream().collect(Collectors.groupingBy(b->Objects.toString(b.getMaHK(),""),Collectors.counting())).values().stream().anyMatch(n->n>1);answers.add(list("Học phí theo học kỳ",bills,b->semesterName(b.getMaHK())+": tổng "+money(b.getTongHocPhi())+", giảm "+money(b.getGiamTru())+", chính sách "+(b.getDienChinhSach()==null||b.getDienChinhSach().isBlank()?"Không":b.getDienChinhSach())+", phải đóng "+money(b.getSoTienPhaiDong())+", đã đóng "+money(b.getSoTienDaDong())+", còn phải đóng "+(b.getSoTienPhaiDong()==null||b.getSoTienDaDong()==null?"Chưa xác định":money(b.getSoTienPhaiDong().subtract(b.getSoTienDaDong()).max(BigDecimal.ZERO)))+", hạn "+val(b.getHanDong()),"Chưa có bản ghi học phí.")+(duplicates?"\nCó bản ghi học phí trùng học kỳ, cần phòng đào tạo đối soát; không cộng tổng.":""));sources.add("Học phí");continue;}
        if(student&&t==Topic.WALLET){answers.add("**Ví học phí**\n"+wallets.findById(ref).map(w->"Số dư hiện tại: "+money(w.getBalance())+".").orElse("Chưa có bản ghi ví."));sources.add("Học phí / Ví");continue;}
        if(student&&t==Topic.SEMESTER){if(current==null||current.semester()==null)answers.add(current==null?"Chưa xác định học kỳ.":current.warning());else{Semester h=current.semester();boolean locked=closed(h);answers.add("**Học kỳ hiện hành**\n"+val(h.getName())+" – "+val(h.getAcademicYear())+"\nĐăng ký: "+val(h.getRegistrationStart())+" đến "+val(h.getRegistrationEnd())+".\nTrạng thái khóa: "+(locked?"Đã khóa hoặc hết hạn":"Chưa khóa; cần trong thời hạn đăng ký")+".\nBắt đầu học: "+val(h.getStartDate())+"; kết thúc: "+val(h.getEndDate()));}sources.add("Đăng ký học phần");continue;}
        if((student||teacher)&&Set.of(Topic.CLASSES,Topic.SCHEDULE,Topic.EXAMS,Topic.ASSIGNMENTS,Topic.DOCUMENTS).contains(t)){
          if(student&&(current==null||current.semester()==null)){answers.add(current==null?"Chưa xác định học kỳ.":current.warning());continue;}
          List<ClassSection> cs=student?sections.findAllById(current.classes().stream().map(CurrentLearningService.LearningClass::maLHP).toList()):own;
          if(t==Topic.CLASSES){answers.add(list("Lớp học phần hiện hành",cs,c->course(c.getMaMH())+" · "+c.getMaLHP()+" · "+courses.findById(c.getMaMH()).map(Course::getSoTinChi).map(Object::toString).orElse("Chưa rõ")+" tín chỉ", "Không có lớp học phần hiện hành."));sources.add(student?"Đăng ký học phần":"Lớp của tôi");}
          if(t==Topic.SCHEDULE){if(student&&!published(current.semester())){answers.add("Thời khóa biểu chưa được công bố. Lịch sẽ hiển thị khi khóa đăng ký hoặc hết hạn theo cấu hình học kỳ.");}else{var ss=cs.stream().flatMap(c->schedules.findByMaLHP(c.getMaLHP()).stream()).filter(x->!teacher||Objects.equals(ref,x.getTeacherId())).toList();boolean day=AssistantIntent.today(question)||AssistantIntent.tomorrow(question);LocalDate date=LocalDate.now(VN).plusDays(AssistantIntent.tomorrow(question)?1:0);if(day)ss=ss.stream().filter(x->Objects.equals(x.getDayIndex(),date.getDayOfWeek().getValue()%7+1)).toList();answers.add(list(day?"Lịch theo thứ trong tuần ("+date+")":"Thời khóa biểu hiện hành",ss,x->val(x.getCourse())+" · "+val(x.getDayOfWeek())+" · tiết "+val(x.getPeriod())+" · phòng "+val(x.getRoom())+" · tuần "+val(x.getWeeks()),"Chưa có lịch phù hợp được lưu.")+(day?"\nĐây là khung lịch theo thứ; đối chiếu tuần học và ngày bắt đầu tại Thời khóa biểu.":""));}sources.add("Thời khóa biểu / Lịch dạy");}
          if(t==Topic.EXAMS){var es=cs.stream().flatMap(c->exams.findByMaLHP(c.getMaLHP()).stream()).toList();answers.add(list("Lịch thi của các lớp hiện hành",es,e->val(e.getCourse())+" · ngày "+val(e.getDate())+" · giờ "+val(e.getTime())+" · phòng "+val(e.getRoom()),"Chưa có lịch thi được lưu."));sources.add("Lịch thi");}
          if(t==Topic.ASSIGNMENTS){Set<Long> submitted=student?submissions.findByMaSV(ref).stream().map(Submission::getAssignmentId).collect(Collectors.toSet()):Set.of();var as=cs.stream().flatMap(c->assignments.findByMaLHP(c.getMaLHP()).stream()).toList();answers.add(list("Bài tập học kỳ hiện hành",as,a->val(a.getTieuDe())+" ("+a.getMaLHP()+") · hạn "+val(a.getDeadline())+(student?" · "+(submitted.contains(a.getId())?"Đã nộp":a.getDeadline()!=null&&a.getDeadline().isBefore(LocalDateTime.now(VN))?"Quá hạn":"Chưa nộp"):""),"Chưa có bài tập."));sources.add("Bài tập");}
          if(t==Topic.DOCUMENTS){var ds=cs.stream().flatMap(c->(student?documents.findByMaLHPAndVisibleTrue(c.getMaLHP()):documents.findByMaLHP(c.getMaLHP())).stream()).toList();answers.add(list("Tài liệu học kỳ hiện hành",ds,d->val(d.getTenFile())+" ("+d.getMaLHP()+")", "Chưa có tài liệu."));sources.add("Tài liệu học tập");}
          continue;
        }
        answers.add("Mục này chưa hỗ trợ tra cứu cho vai trò hiện tại. Vui lòng sử dụng chức năng tương ứng trong EduLMS.");
      }
      return new Reply(answers.isEmpty()?OUT:String.join("\n\n",answers),List.copyOf(sources),mode);
    }
    private String course(String id){return id==null?"Chưa xác định":courses.findById(id).map(Course::getTenMH).orElse(id);}
    private String semesterName(String id){return id==null?"Chưa xác định":semesters.findByCode(id).map(h->val(h.getName())+" – "+val(h.getAcademicYear())).orElse(id);}
    private static boolean closed(Semester s){if(Boolean.TRUE.equals(s.getRegistrationLocked()))return true;try{return LocalDate.now(VN).isAfter(LocalDate.parse(s.getRegistrationEnd()));}catch(Exception e){return false;}}
    private static boolean published(Semester s){return closed(s);}
    private static String val(Object x){return x==null||x.toString().isBlank()?"Chưa có":x.toString();}
    private static String money(BigDecimal x){return x==null?"Chưa xác định":NumberFormat.getNumberInstance(Locale.forLanguageTag("vi-VN")).format(x)+" đ";}
    private static <T> String list(String title,List<T> items,Function<T,String> render,String empty){StringBuilder b=new StringBuilder("**"+title+"**\n");if(items.isEmpty())return b.append(empty).toString();items.stream().limit(40).forEach(x->b.append("• ").append(render.apply(x)).append("\n"));if(items.size()>40)b.append("Còn ").append(items.size()-40).append(" mục; xem đầy đủ trong trang chức năng.");return b.toString().stripTrailing();}
}
