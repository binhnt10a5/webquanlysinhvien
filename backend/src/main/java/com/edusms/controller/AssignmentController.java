package com.edusms.controller;
import com.edusms.dto.ApiResponse;
import com.edusms.entity.Assignment;
import com.edusms.entity.ClassSection;
import com.edusms.entity.Semester;
import com.edusms.entity.Submission;
import com.edusms.repository.AssignmentRepository;
import com.edusms.repository.ClassSectionRepository;
import com.edusms.repository.SemesterRepository;
import com.edusms.repository.SubmissionRepository;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.web.bind.annotation.*;
import java.time.LocalDateTime;
import java.util.Map;

@RestController @RequestMapping("/api/assignments")
public class AssignmentController {
    private final AssignmentRepository assignmentRepo;
    private final SubmissionRepository submissionRepo;
    private final ClassSectionRepository classSectionRepo;
    private final SemesterRepository semesterRepo;
    public AssignmentController(AssignmentRepository assignmentRepo, SubmissionRepository submissionRepo,
                                ClassSectionRepository classSectionRepo, SemesterRepository semesterRepo) {
        this.assignmentRepo = assignmentRepo;
        this.submissionRepo = submissionRepo;
        this.classSectionRepo = classSectionRepo;
        this.semesterRepo = semesterRepo;
    }

    @GetMapping("/section/{maLHP}")
    public ResponseEntity<?> bySection(@PathVariable String maLHP) {
        return ResponseEntity.ok(ApiResponse.ok(assignmentRepo.findByMaLHP(maLHP)));
    }

    @GetMapping("/teacher")
    @PreAuthorize("hasAnyRole('TEACHER', 'HEAD')")
    public ResponseEntity<?> teacherAssignments() {
        String maGV = (String) SecurityContextHolder.getContext().getAuthentication().getDetails();
        return ResponseEntity.ok(ApiResponse.ok(assignmentRepo.findByMaGV(maGV)));
    }

    @PostMapping
    @PreAuthorize("hasAnyRole('TEACHER', 'HEAD')")
    public ResponseEntity<?> create(@RequestBody Assignment body) {
        String maGV = (String) SecurityContextHolder.getContext().getAuthentication().getDetails();
        body.setMaGV(maGV);
        body.setCreatedAt(LocalDateTime.now());
        return ResponseEntity.ok(ApiResponse.ok("Tạo bài tập thành công", assignmentRepo.save(body)));
    }

    @PutMapping("/{id}")
    @PreAuthorize("hasAnyRole('TEACHER', 'HEAD')")
    public ResponseEntity<?> update(@PathVariable Long id, @RequestBody Assignment body) {
        return assignmentRepo.findById(id).map(a -> {
            if (body.getTieuDe() != null) a.setTieuDe(body.getTieuDe());
            if (body.getMoTa() != null) a.setMoTa(body.getMoTa());
            if (body.getDeadline() != null) a.setDeadline(body.getDeadline());
            if (body.getDiemToiDa() != null) a.setDiemToiDa(body.getDiemToiDa());
            if (body.getFileUrl() != null) a.setFileUrl(body.getFileUrl());
            if (body.getTrangThai() != null) a.setTrangThai(body.getTrangThai());
            return ResponseEntity.ok(ApiResponse.ok("Cập nhật thành công", assignmentRepo.save(a)));
        }).orElse(ResponseEntity.status(404).body(ApiResponse.error("Không tìm thấy bài tập")));
    }

    @DeleteMapping("/{id}")
    @PreAuthorize("hasAnyRole('TEACHER', 'HEAD')")
    public ResponseEntity<?> delete(@PathVariable Long id) {
        if (!assignmentRepo.existsById(id))
            return ResponseEntity.status(404).body(ApiResponse.error("Không tìm thấy bài tập"));
        assignmentRepo.deleteById(id);
        return ResponseEntity.ok(ApiResponse.ok("Xóa thành công", null));
    }

    @GetMapping("/{id}/submissions")
    @PreAuthorize("hasAnyRole('TEACHER', 'HEAD')")
    public ResponseEntity<?> submissions(@PathVariable Long id) {
        return ResponseEntity.ok(ApiResponse.ok(submissionRepo.findByAssignmentId(id)));
    }

    @PostMapping("/{assignmentId}/submit")
    public ResponseEntity<?> submit(@PathVariable Long assignmentId, @RequestBody Map<String, Object> body) {
        String maSV = (String) SecurityContextHolder.getContext().getAuthentication().getDetails();
        return assignmentRepo.findById(assignmentId).map(a -> {
            if ("closed".equalsIgnoreCase(a.getTrangThai())) {
                return ResponseEntity.badRequest().body(ApiResponse.error("Bài tập đã đóng"));
            }
            if (a.getMaLHP() != null) {
                ClassSection section = classSectionRepo.findById(a.getMaLHP()).orElse(null);
                Semester currentSemester = semesterRepo.findByCurrentTrue().orElse(null);
                if (section != null && currentSemester != null
                        && !currentSemester.getCode().equals(section.getMaHK())) {
                    return ResponseEntity.badRequest().body(ApiResponse.error("Học kỳ đã lưu trữ, không thể nộp bài"));
                }
            }
            LocalDateTime now = LocalDateTime.now();
            boolean muon = a.getDeadline() != null && now.isAfter(a.getDeadline());
            // Check if already submitted
            var existing = submissionRepo.findByAssignmentIdAndMaSV(assignmentId, maSV);
            Submission sub;
            if (existing.isPresent()) {
                sub = existing.get();
            } else {
                sub = Submission.builder()
                    .assignmentId(assignmentId)
                    .maSV(maSV)
                    .build();
            }
            sub.setFileUrl((String) body.get("fileUrl"));
            sub.setNhanXetCuaSV((String) body.get("nhanXetCuaSV"));
            sub.setNopLuc(now);
            sub.setMuon(muon);
            return ResponseEntity.ok(ApiResponse.ok("Nộp bài thành công", submissionRepo.save(sub)));
        }).orElse(ResponseEntity.status(404).body(ApiResponse.error("Không tìm thấy bài tập")));
    }

    @GetMapping("/my-submissions")
    public ResponseEntity<?> mySubmissions() {
        String maSV = (String) SecurityContextHolder.getContext().getAuthentication().getDetails();
        return ResponseEntity.ok(ApiResponse.ok(submissionRepo.findByMaSV(maSV)));
    }

    @PutMapping("/submissions/{id}/grade")
    @PreAuthorize("hasAnyRole('TEACHER', 'HEAD')")
    public ResponseEntity<?> grade(@PathVariable Long id, @RequestBody Map<String, Object> body) {
        return submissionRepo.findById(id).map(s -> {
            if (body.get("diem") != null) s.setDiem(Double.valueOf(body.get("diem").toString()));
            if (body.get("nhanXetCuaGV") != null) s.setNhanXetCuaGV((String) body.get("nhanXetCuaGV"));
            s.setChamLuc(LocalDateTime.now());
            s.setTrangThai("graded");
            return ResponseEntity.ok(ApiResponse.ok("Chấm điểm thành công", submissionRepo.save(s)));
        }).orElse(ResponseEntity.status(404).body(ApiResponse.error("Không tìm thấy bài nộp")));
    }
}
