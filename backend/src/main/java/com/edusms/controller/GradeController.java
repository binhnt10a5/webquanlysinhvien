package com.edusms.controller;
import com.edusms.dto.ApiResponse;
import com.edusms.entity.Grade;
import com.edusms.repository.*;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.web.bind.annotation.*;
import java.time.LocalDate;
import java.util.*;
@RestController @RequestMapping("/api/grades")
public class GradeController {
    private final GradeRepository gradeRepo;
    private final ClassSectionRepository classSectionRepo;
    public GradeController(GradeRepository g, ClassSectionRepository c) { gradeRepo=g; classSectionRepo=c; }
    private String calcXepLoai(double d) {
        if (d>=8.0) return "A"; if (d>=7.0) return "B+"; if (d>=6.5) return "B";
        if (d>=5.5) return "C+"; if (d>=5.0) return "C"; if (d>=3.5) return "D"; return "F";
    }
    @GetMapping("/class/{maLHP}")
    public ResponseEntity<?> getByClass(@PathVariable String maLHP) {
        return ResponseEntity.ok(ApiResponse.ok(gradeRepo.findByMaLHP(maLHP)));
    }
    @GetMapping("/student/{maSV}")
    public ResponseEntity<?> getByStudent(@PathVariable String maSV) {
        return ResponseEntity.ok(ApiResponse.ok(gradeRepo.findByMaSV(maSV)));
    }
    @GetMapping("/my")
    public ResponseEntity<?> getMy() {
        String refId = (String) SecurityContextHolder.getContext().getAuthentication().getDetails();
        if (refId == null) return ResponseEntity.status(400).body(ApiResponse.error("Không xác định người dùng"));
        return ResponseEntity.ok(ApiResponse.ok(gradeRepo.findByMaSV(refId)));
    }
    @PostMapping
    public ResponseEntity<?> save(@RequestBody Grade grade) {
        var existing = gradeRepo.findByMaSVAndMaLHP(grade.getMaSV(), grade.getMaLHP());
        Grade g = existing.orElse(new Grade());
        g.setMaSV(grade.getMaSV()); g.setMaLHP(grade.getMaLHP());
        if (grade.getDiemQT() != null) g.setDiemQT(grade.getDiemQT());
        if (grade.getDiemThi() != null) g.setDiemThi(grade.getDiemThi());
        if (g.getDiemQT() != null && g.getDiemThi() != null) {
            double tk = g.getDiemQT()*0.4 + g.getDiemThi()*0.6;
            g.setDiemTongKet(Math.round(tk*10.0)/10.0);
            g.setXepLoai(calcXepLoai(g.getDiemTongKet()));
        }
        g.setUpdatedAt(LocalDate.now().toString());
        return ResponseEntity.ok(ApiResponse.ok("Lưu điểm thành công", gradeRepo.save(g)));
    }
    @PostMapping("/batch")
    public ResponseEntity<?> saveBatch(@RequestBody Map<String,Object> body) {
        String maLHP = (String) body.get("maLHP");
        var cs = classSectionRepo.findById(maLHP);
        if (cs.isPresent() && Boolean.TRUE.equals(cs.get().getGradesLocked()))
            return ResponseEntity.status(400).body(ApiResponse.error("Điểm đã bị khóa"));
        @SuppressWarnings("unchecked")
        List<Map<String,Object>> grades = (List<Map<String,Object>>) body.get("grades");
        List<Grade> saved = new ArrayList<>();
        for (Map<String,Object> gm : grades) {
            String maSV = (String) gm.get("maSV");
            var existing = gradeRepo.findByMaSVAndMaLHP(maSV, maLHP);
            Grade g = existing.orElse(new Grade());
            g.setMaSV(maSV); g.setMaLHP(maLHP);
            if (gm.get("diemQT") != null) g.setDiemQT(Double.parseDouble(gm.get("diemQT").toString()));
            if (gm.get("diemThi") != null) g.setDiemThi(Double.parseDouble(gm.get("diemThi").toString()));
            if (g.getDiemQT() != null && g.getDiemThi() != null) {
                double tk = g.getDiemQT()*0.4 + g.getDiemThi()*0.6;
                g.setDiemTongKet(Math.round(tk*10.0)/10.0);
                g.setXepLoai(calcXepLoai(g.getDiemTongKet()));
            }
            g.setUpdatedAt(LocalDate.now().toString());
            saved.add(gradeRepo.save(g));
        }
        return ResponseEntity.ok(ApiResponse.ok("Lưu điểm thành công", saved));
    }
    @PostMapping("/lock/{maLHP}")
    public ResponseEntity<?> lock(@PathVariable String maLHP) {
        return classSectionRepo.findById(maLHP).map(cs -> {
            cs.setGradesLocked(true);
            classSectionRepo.save(cs);
            return ResponseEntity.ok(ApiResponse.ok("Khóa điểm thành công", null));
        }).orElse(ResponseEntity.status(404).body(ApiResponse.error("Không tìm thấy lớp")));
    }
    @PostMapping("/unlock/{maLHP}")
    public ResponseEntity<?> unlock(@PathVariable String maLHP) {
        return classSectionRepo.findById(maLHP).map(cs -> {
            cs.setGradesLocked(false);
            classSectionRepo.save(cs);
            return ResponseEntity.ok(ApiResponse.ok("Mở khóa điểm thành công", null));
        }).orElse(ResponseEntity.status(404).body(ApiResponse.error("Không tìm thấy lớp")));
    }
}
