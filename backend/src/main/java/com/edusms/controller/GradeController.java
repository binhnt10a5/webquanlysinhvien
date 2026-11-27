package com.edusms.controller;
import com.edusms.dto.ApiResponse;
import com.edusms.entity.*;
import com.edusms.repository.*;
import com.edusms.service.*;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.web.bind.annotation.*;
import org.springframework.transaction.annotation.Transactional;
import java.time.LocalDate;
import java.util.*;
@RestController @RequestMapping("/api/grades")
public class GradeController {
    private final GradeRepository grades;
    private final ClassSectionRepository sections;
    private final RegistrationRepository registrations;
    private final CourseRepository courses;
    private final SemesterRepository semesters;
    private final TeacherRepository teachers;
    public GradeController(GradeRepository grades, ClassSectionRepository sections, RegistrationRepository registrations, CourseRepository courses, SemesterRepository semesters, TeacherRepository teachers) {
        this.grades=grades;this.sections=sections;this.registrations=registrations;this.courses=courses;this.semesters=semesters;this.teachers=teachers;
    }
    private boolean role(String r) { return SecurityContextHolder.getContext().getAuthentication().getAuthorities().stream().anyMatch(a->a.getAuthority().equals("ROLE_"+r)); }
    private String ref() { return (String) SecurityContextHolder.getContext().getAuthentication().getDetails(); }
    private ResponseEntity<?> deny() { return ResponseEntity.status(403).body(ApiResponse.error("Không có quyền thao tác điểm này")); }
    private ResponseEntity<?> invalid(String msg) { return ResponseEntity.badRequest().body(ApiResponse.error(msg)); }
    private boolean owner(ClassSection c) { return role("TEACHER") && ref()!=null && ref().equals(c.getMaGV()); }
    private boolean active(ClassSection c) { return semesters.findByCode(c.getMaHK()).map(CurrentSemesterRules::active).orElse(false); }
    private boolean canRead(ClassSection c) {
        if (role("TRAINING") || role("ADMIN") || owner(c)) return true;
        if (!role("HEAD") || ref()==null) return false;
        var head = teachers.findById(ref()).orElse(null);
        var course = courses.findById(c.getMaMH()).orElse(null);
        return head != null && head.getFaculty()!=null && course!=null && course.getFacultyId()!=null && Objects.equals(head.getFaculty().getId(), course.getFacultyId());
    }
    @GetMapping("/class/{maLHP}")
    public ResponseEntity<?> getByClass(@PathVariable String maLHP) {
        var c=sections.findById(maLHP).orElse(null);
        if(c==null)return ResponseEntity.notFound().build();
        if(!canRead(c))return deny();
        return ResponseEntity.ok(ApiResponse.ok(grades.findByMaLHP(maLHP)));
    }
    @GetMapping("/student/{maSV}")
    public ResponseEntity<?> getByStudent(@PathVariable String maSV) {
        if(role("STUDENT") && Objects.equals(ref(),maSV) || role("TRAINING") || role("ADMIN")) return ResponseEntity.ok(ApiResponse.ok(studentGrades(maSV)));
        return deny();
    }
    @GetMapping("/my")
    public ResponseEntity<?> getMy() { if(!role("STUDENT") || ref()==null)return deny(); return ResponseEntity.ok(ApiResponse.ok(studentGrades(ref()))); }
    // Transcript is a read-only view: registered courses without grades never create Grade rows.
    @GetMapping("/my/transcript") @Transactional(readOnly=true)
    public ResponseEntity<?> getMyTranscript() {
        if(!role("STUDENT") || ref()==null)return deny();
        return ResponseEntity.ok(ApiResponse.ok(studentTranscript(ref())));
    }
    private List<Map<String,Object>> studentGrades(String maSV) {
        List<Map<String,Object>> result=new ArrayList<>();
        for(Grade g:grades.findByMaSV(maSV)) result.add(gradeView(maSV,g.getMaLHP(),g));
        return result;
    }
    List<Map<String,Object>> studentTranscript(String maSV) {
        Map<String,Grade> bySection=new LinkedHashMap<>();
        for(Grade g:grades.findByMaSV(maSV)) bySection.putIfAbsent(g.getMaLHP(),g);
        Set<String> registered=new LinkedHashSet<>();
        for(Registration r:registrations.findByMaSV(maSV)) registered.add(r.getMaLHP());
        Map<String,Map<String,Object>> result=new LinkedHashMap<>();
        for(String section:registered) {
            Map<String,Object> row=gradeView(maSV,section,bySection.get(section));
            if(Boolean.TRUE.equals(row.get("currentSemester")) || bySection.containsKey(section)) result.put(section,row);
        }
        // Keep historical results even if the old registration was archived; do not display
        // cancelled current registrations from leftover grade records.
        for(Grade g:bySection.values()) {
            if(result.containsKey(g.getMaLHP()))continue;
            Map<String,Object> row=gradeView(maSV,g.getMaLHP(),g);
            if(!Boolean.TRUE.equals(row.get("currentSemester")))result.put(g.getMaLHP(),row);
        }
        return new ArrayList<>(result.values());
    }
    private Map<String,Object> gradeView(String maSV,String maLHP,Grade g) {
        Map<String,Object> m=new LinkedHashMap<>();
        m.put("id",g==null?null:g.getId());m.put("maSV",maSV);m.put("maLHP",maLHP);
        m.put("diemQT",g==null?null:g.getDiemQT());m.put("diemThi",g==null?null:g.getDiemThi());m.put("diemTongKet",g==null?null:g.getDiemTongKet());m.put("xepLoai",g==null?null:g.getXepLoai());m.put("updatedAt",g==null?null:g.getUpdatedAt());m.put("diemChuyenCan",g==null?null:g.getDiemChuyenCan());m.put("diemKiemTra",g==null?null:g.getDiemKiemTra());
        m.put("currentSemester",false);m.put("hasGrade",g!=null);
        var c=sections.findById(maLHP).orElse(null);
        if(c!=null){
            m.put("maMH",c.getMaMH());m.put("maHK",c.getMaHK());
            courses.findById(c.getMaMH()).ifPresent(co->{m.put("tenMH",co.getTenMH());m.put("soTinChi",co.getSoTinChi());});
            semesters.findByCode(c.getMaHK()).ifPresent(se->{m.put("semesterName",se.getName());m.put("academicYear",se.getAcademicYear());m.put("semesterStart",se.getStartDate());m.put("currentSemester",CurrentSemesterRules.active(se));});
        }
        return m;
    }
    public record ProcessRow(String maSV, Double diemChuyenCan, List<Double> diemKiemTra) {}
    public record ExamRow(String maSV, Double diemThi) {}
    public record ProcessBatch(String maLHP, List<ProcessRow> grades) {}
    public record ExamBatch(String maLHP, List<ExamRow> grades) {}
    // Explicit role-specific endpoints; old API cannot bypass role separation.
    @PostMapping({"","/batch"}) public ResponseEntity<?> oldSave() { return invalid("Vui lòng cập nhật giao diện và dùng API điểm quá trình hoặc điểm thi."); }
    @PostMapping("/process") @Transactional
    public ResponseEntity<?> process(@RequestBody ProcessBatch body) {
        if(!role("TEACHER"))return deny();
        if(body.maLHP()==null || body.grades()==null || body.grades().isEmpty())return invalid("Thiếu lớp hoặc danh sách điểm");
        var c=sections.findForGradeUpdate(body.maLHP()).orElse(null);
        if(c==null)return ResponseEntity.notFound().build(); if(!owner(c))return deny();
        if(!active(c))return invalid("Lớp không thuộc học kỳ hiện hành");
        if(Boolean.TRUE.equals(c.getGradesLocked()))return invalid("Điểm quá trình đã khóa");
        int count=GradeRules.tests(courses.findById(c.getMaMH()).orElseThrow().getSoTinChi());
        Set<String> ids=new HashSet<>();
        // Validate whole batch before touching persistent records.
        for(var r:body.grades()){if(r==null || r.maSV()==null || !ids.add(r.maSV()) || !registrations.existsByMaSVAndMaLHP(r.maSV(),c.getMaLHP()))return invalid("Sinh viên không hợp lệ hoặc bị trùng"); GradeRules.process(r.diemChuyenCan(),r.diemKiemTra(),count);}
        List<Grade> saved=new ArrayList<>();
        for(var r:body.grades()) { Grade g=get(r.maSV(),c.getMaLHP());g.setDiemChuyenCan(r.diemChuyenCan());g.setDiemKiemTra(r.diemKiemTra());g.setDiemQT(GradeRules.process(r.diemChuyenCan(),r.diemKiemTra(),count));finish(g);saved.add(grades.save(g)); }
        return ResponseEntity.ok(ApiResponse.ok("Đã lưu điểm quá trình",saved));
    }
    @PostMapping("/exam") @Transactional
    public ResponseEntity<?> exam(@RequestBody ExamBatch body) {
        if(!role("TRAINING"))return deny();
        if(body.maLHP()==null || body.grades()==null || body.grades().isEmpty())return invalid("Thiếu lớp hoặc danh sách điểm");
        var c=sections.findForGradeUpdate(body.maLHP()).orElse(null);if(c==null)return ResponseEntity.notFound().build();
        if(!active(c))return invalid("Chỉ nhập điểm thi cho học kỳ hiện hành");
        Set<String> ids=new HashSet<>();
        for(var r:body.grades()){if(r==null || r.maSV()==null || !ids.add(r.maSV()) || !registrations.existsByMaSVAndMaLHP(r.maSV(),c.getMaLHP()))return invalid("Sinh viên không hợp lệ hoặc bị trùng");GradeRules.score(r.diemThi());}
        List<Grade> saved=new ArrayList<>();
        for(var r:body.grades()){Grade g=get(r.maSV(),c.getMaLHP());g.setDiemThi(r.diemThi());finish(g);saved.add(grades.save(g));}
        return ResponseEntity.ok(ApiResponse.ok("Đã lưu điểm thi",saved));
    }
    private Grade get(String sv,String lhp){return grades.findByMaSVAndMaLHP(sv,lhp).orElseGet(()->Grade.builder().maSV(sv).maLHP(lhp).build());}
    private void finish(Grade g){g.setDiemTongKet(GradeRules.finalScore(g.getDiemQT(),g.getDiemThi()));g.setXepLoai(GradeRules.letter(g.getDiemTongKet()));g.setUpdatedAt(LocalDate.now().toString());}
    @PostMapping("/lock/{maLHP}") @Transactional
    public ResponseEntity<?> lock(@PathVariable String maLHP){var c=sections.findForGradeUpdate(maLHP).orElse(null);if(c==null)return ResponseEntity.notFound().build();if(!owner(c)&&!role("TRAINING"))return deny();if(!active(c))return invalid("Lớp không thuộc học kỳ hiện hành");
        var roster=registrations.findByMaLHP(maLHP);var rows=grades.findByMaLHP(maLHP);if(roster.isEmpty()||roster.stream().anyMatch(r->rows.stream().noneMatch(g->Objects.equals(g.getMaSV(),r.getMaSV())&&g.getDiemQT()!=null)))return invalid("Cần nhập đủ điểm quá trình trước khi khóa");c.setGradesLocked(true);sections.save(c);return ResponseEntity.ok(ApiResponse.ok("Đã khóa điểm quá trình",null));}
    @PostMapping("/unlock/{maLHP}") @Transactional
    public ResponseEntity<?> unlock(@PathVariable String maLHP){if(!role("TRAINING"))return deny();var c=sections.findForGradeUpdate(maLHP).orElse(null);if(c==null)return ResponseEntity.notFound().build();if(!active(c))return invalid("Lớp không thuộc học kỳ hiện hành");c.setGradesLocked(false);sections.save(c);return ResponseEntity.ok(ApiResponse.ok("Đã mở khóa điểm quá trình",null));}
}
