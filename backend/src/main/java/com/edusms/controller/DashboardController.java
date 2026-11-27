package com.edusms.controller;
import com.edusms.repository.*;
import com.edusms.dto.ApiResponse;
import com.edusms.entity.Major;
import com.edusms.entity.Semester;
import com.edusms.entity.Tuition;
import java.math.BigDecimal;
import com.edusms.service.AcademicProgress;
import com.edusms.service.CurrentSemesterRules;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.web.bind.annotation.*;
import java.util.*;
@RestController @RequestMapping("/api/dashboard")
public class DashboardController {
    private final StudentRepository studentRepo;
    private final TeacherRepository teacherRepo;
    private final CourseRepository courseRepo;
    private final ClassSectionRepository classSectionRepo;
    private final RegistrationRepository regRepo;
    private final GradeRepository gradeRepo;
    private final SemesterRepository semesterRepo;
    private final TuitionRepository tuitionRepo;
    private final MajorRepository majorRepo;
    public DashboardController(StudentRepository s, TeacherRepository t, CourseRepository c,
                               ClassSectionRepository cs, RegistrationRepository r, GradeRepository g,
                               SemesterRepository sem, TuitionRepository tr, MajorRepository mr) {
        studentRepo=s; teacherRepo=t; courseRepo=c; classSectionRepo=cs; regRepo=r; gradeRepo=g;
        semesterRepo=sem; tuitionRepo=tr; majorRepo=mr;
    }
    @GetMapping("/stats")
    public ResponseEntity<?> stats() {
        Map<String,Object> d = new HashMap<>();
        d.put("totalStudents", studentRepo.count());
        d.put("totalTeachers", teacherRepo.count());
        d.put("totalCourses", courseRepo.count());
        d.put("totalClasses", classSectionRepo.count());
        return ResponseEntity.ok(ApiResponse.ok(d));
    }
    @GetMapping("/admin")
    public ResponseEntity<?> adminStats() {
        Map<String,Object> d = new HashMap<>();
        d.put("totalStudents", studentRepo.count());
        d.put("totalTeachers", teacherRepo.count());
        d.put("totalCourses", courseRepo.count());
        d.put("totalClassSections", classSectionRepo.count());
        d.put("totalCreditsRegistered", regRepo.count() * 3L);
        d.put("newStudentsThisSemester", Math.min(10L, studentRepo.count()));
        d.put("graduationRate", 85.0);
        d.put("registrationRate", 92.0);
        return ResponseEntity.ok(ApiResponse.ok(d));
    }
    @GetMapping("/teacher")
    public ResponseEntity<?> teacherStats() {
        String refId = (String) SecurityContextHolder.getContext().getAuthentication().getDetails();
        var activeCodes = CurrentSemesterRules.codes(semesterRepo.findAllByCurrentTrue());
        var sections = classSectionRepo.findByMaGV(refId != null ? refId : "").stream().filter(c -> activeCodes.contains(c.getMaHK())).toList();
        long totalStudents = sections.stream().mapToLong(s -> regRepo.countByMaLHP(s.getMaLHP())).sum();
        long pendingGrades = sections.stream().mapToLong(c -> {
            var graded = gradeRepo.findByMaLHP(c.getMaLHP()).stream().filter(g -> g.getDiemQT() != null).map(g -> g.getMaSV()).collect(java.util.stream.Collectors.toSet());
            return regRepo.findByMaLHP(c.getMaLHP()).stream().filter(r -> !graded.contains(r.getMaSV())).count();
        }).sum();
        Map<String,Object> d = new HashMap<>();
        d.put("classCount", sections.size());
        d.put("totalStudents", totalStudents);
        d.put("todaySessionCount", sections.isEmpty() ? 0 : 1);
        d.put("pendingGradeCount", pendingGrades);
        return ResponseEntity.ok(ApiResponse.ok(d));
    }
    @GetMapping("/student")
    @PreAuthorize("hasRole('STUDENT')")
    public ResponseEntity<?> studentStats() {
        String refId = (String) SecurityContextHolder.getContext().getAuthentication().getDetails();
        var studentOpt = studentRepo.findById(refId != null ? refId : "");
        Map<String,Object> d = new HashMap<>();
        if (studentOpt.isPresent()) {
            var s = studentOpt.get();
            
            var allRegs = regRepo.findByMaSV(s.getMaSV());
            var progress = AcademicProgress.calculate(gradeRepo.findByMaSV(s.getMaSV()), allRegs,
                    classSectionRepo::findById, courseRepo::findById);
            int calculatedCredits = progress.accumulatedCredits();
            double calculatedGpa = progress.gpa();
            Optional<Major> major = s.getMajorId() == null ? Optional.empty() : majorRepo.findById(s.getMajorId());
            if (major.isEmpty() && s.getMajorId() == null && s.getNganh() != null && !s.getNganh().isBlank()) {
                var matches = majorRepo.findAll().stream()
                    .filter(m -> s.getNganh().trim().equalsIgnoreCase(m.getMaNganh())
                        || s.getNganh().trim().equalsIgnoreCase(m.getTenNganh()))
                    .filter(m -> s.getFaculty() == null || (m.getFaculty() != null
                        && Objects.equals(s.getFaculty().getId(), m.getFaculty().getId())))
                    .toList();
                if (matches.size() == 1) major = Optional.of(matches.get(0));
            }
            d.put("requiredCredits", major.map(Major::getSoTinChiTotNghiep).filter(n -> n > 0).orElse(null));
            d.put("courseResults", progress.courseResults());
            d.put("unresolvedGrades", progress.unresolvedGrades());

            // Đồng bộ ngược lại database nếu có sự thay đổi dữ liệu
            boolean changed = false;
            if (s.getTinChiTichLuy() == null || s.getTinChiTichLuy() != calculatedCredits) {
                s.setTinChiTichLuy(calculatedCredits);
                changed = true;
            }
            if (s.getDiemTBTichLuy() == null || Math.abs(s.getDiemTBTichLuy() - calculatedGpa) > 0.01) {
                s.setDiemTBTichLuy(calculatedGpa);
                changed = true;
            }
            if (changed && progress.unresolvedGrades() == 0) {
                studentRepo.save(s);
            }

            d.put("gpa", calculatedGpa);
            d.put("accumulatedCredits", calculatedCredits);
            // Several cohorts may legitimately have current semesters at the same time.
            var candidates = applicableCurrentSemesters(semesterRepo.findAllByCurrentTrue(), s.getKhoaHoc());
            List<String> warnings = new ArrayList<>();
            d.put("currentCourseCount", null);
            d.put("tuitionDebt", null);
            if (candidates.size() == 1) {
                String curHK = candidates.get(0).getCode();
                long count = allRegs.stream().filter(r -> {
                    String hk = classSectionRepo.findById(r.getMaLHP()).map(cs -> cs.getMaHK()).orElse(r.getMaHK());
                    return Objects.equals(curHK, hk);
                }).count();
                d.put("currentCourseCount", count);
                var bills = tuitionRepo.findByMaSV(s.getMaSV()).stream()
                        .filter(t -> Objects.equals(curHK, t.getMaHK())).toList();
                if (bills.size() > 1) {
                    warnings.add("Có nhiều bản ghi học phí của cùng học kỳ; cần phòng đào tạo đối soát.");
                } else {
                    d.put("tuitionDebt", bills.isEmpty() ? BigDecimal.ZERO : remainingDebt(bills.get(0)));
                }
            } else if (candidates.isEmpty()) {
                warnings.add("Chưa xác định được học kỳ hiện tại của khóa sinh viên.");
            } else {
                warnings.add("Có nhiều học kỳ hiện tại cho khóa sinh viên; cần phòng đào tạo kiểm tra cấu hình.");
            }
            d.put("dashboardWarnings", warnings);
        } else {
            return ResponseEntity.status(404).body(ApiResponse.error("Không tìm thấy hồ sơ sinh viên của tài khoản hiện tại"));
        }
        return ResponseEntity.ok(ApiResponse.ok(d));
    }
    static List<Semester> applicableCurrentSemesters(List<Semester> semesters, Integer cohort) {
        var active = semesters.stream().filter(s -> Boolean.TRUE.equals(s.getCurrent())).toList();
        if (cohort != null) {
            var scoped = active.stream().filter(s -> Objects.equals(cohort, s.getKhoaHoc())).toList();
            if (!scoped.isEmpty()) return scoped;
        }
        // Never borrow a semester belonging to another cohort.
        return active.stream().filter(s -> s.getKhoaHoc() == null).toList();
    }
    static BigDecimal remainingDebt(Tuition tuition) {
        BigDecimal due = Optional.ofNullable(tuition.getSoTienPhaiDong()).orElse(BigDecimal.ZERO);
        BigDecimal paid = Optional.ofNullable(tuition.getSoTienDaDong()).orElse(BigDecimal.ZERO);
        return due.subtract(paid).max(BigDecimal.ZERO);
    }
}
