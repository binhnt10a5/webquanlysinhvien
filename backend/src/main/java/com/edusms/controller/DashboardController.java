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
    private final SemesterRepository semesterRepo;
    private final TuitionRepository tuitionRepo;
    public DashboardController(StudentRepository s, TeacherRepository t, CourseRepository c,
                               ClassSectionRepository cs, RegistrationRepository r, GradeRepository g,
                               SemesterRepository sem, TuitionRepository tr) {
        studentRepo=s; teacherRepo=t; courseRepo=c; classSectionRepo=cs; regRepo=r; gradeRepo=g;
        semesterRepo=sem; tuitionRepo=tr;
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
            var currentSem2 = semesterRepo.findByCurrentTrue();
            if (currentSem2.isEmpty()) { var allS2 = semesterRepo.findAll(); if (!allS2.isEmpty()) { allS2.sort((x,y)->Long.compare(y.getId()!=null?y.getId():0,x.getId()!=null?x.getId():0)); currentSem2 = java.util.Optional.of(allS2.get(0)); } }
            String curHK = currentSem2.map(com.edusms.entity.Semester::getCode).orElse(null);
            var allRegs = regRepo.findByMaSV(s.getMaSV());
            long cc = allRegs.size();
            if (curHK != null) cc = allRegs.stream().filter(r->{var so=classSectionRepo.findById(r.getMaLHP());return so.isPresent()&&curHK.equals(so.get().getMaHK());}).count();
            d.put("currentCourseCount", (int) cc);
            var currentSem = semesterRepo.findByCurrentTrue();
            if (currentSem.isEmpty()) { var allS = semesterRepo.findAll(); if (!allS.isEmpty()) { allS.sort((x,y)->Long.compare(y.getId()!=null?y.getId():0,x.getId()!=null?x.getId():0)); currentSem = java.util.Optional.of(allS.get(0)); } }
            long debt = 0;
            currentSem.map(com.edusms.entity.Semester::getCode).ifPresent(hk -> {
                tuitionRepo.findByMaSVAndMaHK(s.getMaSV(), hk).ifPresent(t -> {
                    long pd = t.getSoTienPhaiDong()!=null?t.getSoTienPhaiDong().longValue():0;
                    long dd = t.getSoTienDaDong()!=null?t.getSoTienDaDong().longValue():0;
                });
            });
            if (currentSem.isPresent()) {
                var tOpt = tuitionRepo.findByMaSVAndMaHK(s.getMaSV(), currentSem.get().getCode());
                if (tOpt.isPresent()) {
                    long pd = tOpt.get().getSoTienPhaiDong()!=null?tOpt.get().getSoTienPhaiDong().longValue():0;
                    long dd = tOpt.get().getSoTienDaDong()!=null?tOpt.get().getSoTienDaDong().longValue():0;
                    debt = Math.max(0, pd - dd);
                }
            }
            d.put("tuitionDebt", (int) debt);
        } else {
            d.put("gpa", 0.0); d.put("accumulatedCredits", 0);
            d.put("currentCourseCount", 0); d.put("tuitionDebt", 0);
        }
        return ResponseEntity.ok(ApiResponse.ok(d));
    }
}
