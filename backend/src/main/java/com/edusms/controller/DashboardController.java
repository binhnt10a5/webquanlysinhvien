package com.edusms.controller;
import com.edusms.repository.*;
import com.edusms.dto.ApiResponse;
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
    public DashboardController(StudentRepository s, TeacherRepository t, CourseRepository c,
                               ClassSectionRepository cs, RegistrationRepository r, GradeRepository g) {
        studentRepo=s; teacherRepo=t; courseRepo=c; classSectionRepo=cs; regRepo=r; gradeRepo=g;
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
        var sections = classSectionRepo.findByMaGV(refId != null ? refId : "");
        long totalStudents = sections.stream().mapToLong(s -> regRepo.countByMaLHP(s.getMaLHP())).sum();
        long pendingGrades = sections.stream()
            .flatMap(s -> gradeRepo.findByMaLHP(s.getMaLHP()).stream())
            .filter(g -> g.getDiemThi() == null).count();
        Map<String,Object> d = new HashMap<>();
        d.put("classCount", sections.size());
        d.put("totalStudents", totalStudents);
        d.put("todaySessionCount", sections.isEmpty() ? 0 : 1);
        d.put("pendingGradeCount", pendingGrades);
        return ResponseEntity.ok(ApiResponse.ok(d));
    }
    @GetMapping("/student")
    public ResponseEntity<?> studentStats() {
        String refId = (String) SecurityContextHolder.getContext().getAuthentication().getDetails();
        var studentOpt = studentRepo.findById(refId != null ? refId : "");
        Map<String,Object> d = new HashMap<>();
        if (studentOpt.isPresent()) {
            var s = studentOpt.get();
            
            // Tính toán động số tín chỉ tích lũy và GPA dựa trên bảng điểm thực tế
            List<com.edusms.entity.Grade> studentGrades = gradeRepo.findByMaSV(s.getMaSV());
            int calculatedCredits = 0;
            double totalWeightedGrade = 0.0;
            int totalCreditsForGpa = 0;

            for (com.edusms.entity.Grade g : studentGrades) {
                if (g.getDiemTongKet() != null) {
                    var secOpt = classSectionRepo.findById(g.getMaLHP());
                    if (secOpt.isPresent()) {
                        var sec = secOpt.get();
                        if (sec.getMaMH() != null) {
                            var courseOpt = courseRepo.findById(sec.getMaMH());
                            if (courseOpt.isPresent()) {
                                var course = courseOpt.get();
                                int credits = course.getSoTinChi() != null ? course.getSoTinChi() : 0;
                                
                                // Chỉ tích lũy tín chỉ nếu điểm tổng kết >= 5.0 (Đạt)
                                if (g.getDiemTongKet() >= 5.0) {
                                    calculatedCredits += credits;
                                }
                                
                                // Tính điểm trung bình tích lũy (GPA)
                                totalWeightedGrade += g.getDiemTongKet() * credits;
                                totalCreditsForGpa += credits;
                            }
                        }
                    }
                }
            }

            double calculatedGpa = totalCreditsForGpa > 0 
                ? Math.round((totalWeightedGrade / totalCreditsForGpa) * 100.0) / 100.0 
                : 0.0;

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
            if (changed) {
                studentRepo.save(s);
            }

            d.put("gpa", calculatedGpa);
            d.put("accumulatedCredits", calculatedCredits);
            d.put("currentCourseCount", regRepo.findByMaSV(s.getMaSV()).size());
            d.put("tuitionDebt", "unpaid".equals(s.getTrangThaiHocPhi()) ? 1500000 : 0);
        } else {
            d.put("gpa", 0.0); d.put("accumulatedCredits", 0);
            d.put("currentCourseCount", 0); d.put("tuitionDebt", 0);
        }
        return ResponseEntity.ok(ApiResponse.ok(d));
    }
}
