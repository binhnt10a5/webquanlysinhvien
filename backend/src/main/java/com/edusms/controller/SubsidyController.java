package com.edusms.controller;

import com.edusms.dto.ApiResponse;
import com.edusms.entity.*;
import com.edusms.repository.*;
import com.edusms.service.TuitionService;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.core.io.*;
import org.springframework.http.*;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;
import java.io.*;
import java.nio.file.*;
import java.time.LocalDateTime;
import java.util.*;

@RestController @RequestMapping("/api/subsidy")
public class SubsidyController {
    private final SubsidyApplicationRepository appRepo;
    private final UserRepository userRepo;
    private final StudentRepository studentRepo;
    private final SubsidyPolicyRepository policyRepo;
    private final TuitionService tuitionService;
    private final SemesterRepository semesterRepo;

    @Value("${app.upload.dir:uploads/subsidy}")
    private String uploadDir;

    public SubsidyController(SubsidyApplicationRepository a, UserRepository u,
                             StudentRepository s, SubsidyPolicyRepository p,
                             TuitionService tuitionService, SemesterRepository semesterRepo) {
        appRepo = a; userRepo = u; studentRepo = s; policyRepo = p;
        this.tuitionService = tuitionService;
        this.semesterRepo = semesterRepo;
    }

    // ─── Sinh viên nộp đơn (có file) ────────────────────────────────────
    @PostMapping(value = "/apply", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    @PreAuthorize("hasRole('STUDENT')")
    public ResponseEntity<?> apply(
            @RequestParam("dienChinhSach") String dienChinhSach,
            @RequestParam(value = "maHK", required = false) String maHK,
            @RequestParam(value = "giayTo", required = false) String giayToNote,
            @RequestParam(value = "file", required = false) MultipartFile file) {
        String username = (String) SecurityContextHolder.getContext().getAuthentication().getPrincipal();
        var userOpt = userRepo.findByUsername(username);
        if (userOpt.isEmpty()) return ResponseEntity.status(404).body(ApiResponse.error("Không tìm thấy"));
        String maSV = userOpt.get().getRefId();
        var policyOpt = policyRepo.findByDienChinhSach(dienChinhSach);
        if (policyOpt.isEmpty() || !Boolean.TRUE.equals(policyOpt.get().getActive())) {
            return ResponseEntity.badRequest().body(ApiResponse.error("Chính sách miễn giảm không tồn tại hoặc đã ngừng áp dụng"));
        }

        if (maHK == null || maHK.isBlank() || !semesterRepo.existsByCode(maHK.trim())) {
            return ResponseEntity.badRequest().body(ApiResponse.error("Vui lòng chọn học kỳ hợp lệ"));
        }
        String semester = maHK.trim();
        boolean duplicate = appRepo.findByMaSVOrderByNgayNopDesc(maSV).stream()
                .anyMatch(a -> ("pending".equals(a.getTrangThai()) || "approved".equals(a.getTrangThai()))
                        && (a.getMaHK() == null || a.getMaHK().isBlank() || semester.equals(a.getMaHK())));
        if (duplicate) return ResponseEntity.badRequest().body(ApiResponse.error("Học kỳ này đã có đơn chờ duyệt hoặc được duyệt"));

        SubsidyApplication app = new SubsidyApplication();
        app.setMaSV(maSV);
        app.setDienChinhSach(dienChinhSach);
        app.setMaHK(semester);
        app.setTrangThai("pending");
        app.setNgayNop(LocalDateTime.now());

        // Nếu có file → lưu vào disk
        if (file != null && !file.isEmpty()) {
            try {
                Path dir = Paths.get(uploadDir).toAbsolutePath().normalize();
                if (!Files.exists(dir)) Files.createDirectories(dir);
                String fileName = System.currentTimeMillis() + "_" + file.getOriginalFilename();
                Path filePath = dir.resolve(fileName);
                file.transferTo(filePath.toFile());
                app.setGiayTo(fileName);
            } catch (IOException e) {
                return ResponseEntity.status(500).body(ApiResponse.error("Lỗi upload file: " + e.getMessage()));
            }
        } else if (giayToNote != null && !giayToNote.isEmpty()) {
            app.setGiayTo(giayToNote);
        }

        SubsidyApplication saved = appRepo.save(app);
        return ResponseEntity.ok(ApiResponse.ok(saved));
    }

    // ─── Danh sách đơn của sinh viên ──────────────────────────────────────
    @GetMapping("/my")
    @PreAuthorize("hasRole('STUDENT')")
    public ResponseEntity<?> getMy() {
        String username = (String) SecurityContextHolder.getContext().getAuthentication().getPrincipal();
        var userOpt = userRepo.findByUsername(username);
        if (userOpt.isEmpty()) return ResponseEntity.status(404).body(ApiResponse.error("Không tìm thấy"));
        return ResponseEntity.ok(ApiResponse.ok(appRepo.findByMaSVOrderByNgayNopDesc(userOpt.get().getRefId())));
    }

    // ─── Phòng đào tạo: danh sách chờ duyệt ───────────────────────────────
    @GetMapping("/pending")
    @PreAuthorize("hasAnyRole('TRAINING', 'ADMIN')")
    public ResponseEntity<?> getPending() {
        List<SubsidyApplication> list = appRepo.findByTrangThaiOrderByNgayNopAsc("pending");
        List<Map<String, Object>> result = new ArrayList<>();
        for (SubsidyApplication a : list) {
            Map<String, Object> m = new LinkedHashMap<>();
            m.put("id", a.getId());
            m.put("maSV", a.getMaSV());
            m.put("dienChinhSach", a.getDienChinhSach());
            m.put("maHK", a.getMaHK());
            m.put("trangThai", a.getTrangThai());
            m.put("giayTo", a.getGiayTo());
            m.put("ghiChu", a.getGhiChu());
            m.put("ngayNop", a.getNgayNop() != null ? a.getNgayNop().toString() : null);
            studentRepo.findById(a.getMaSV()).ifPresent(s -> {
                m.put("hoTen", s.getHoTen());
                m.put("maLop", s.getMaLop());
                m.put("khoaHoc", s.getKhoaHoc());
            });
            result.add(m);
        }
        return ResponseEntity.ok(ApiResponse.ok(result));
    }

    // ─── Phòng đào tạo: tất cả đơn (cả lịch sử) ─────────────────────────
    @GetMapping("/all")
    @PreAuthorize("hasAnyRole('TRAINING', 'ADMIN')")
    public ResponseEntity<?> getAll() {
        List<SubsidyApplication> list = appRepo.findAllByOrderByNgayNopDesc();
        List<Map<String, Object>> result = new ArrayList<>();
        for (SubsidyApplication a : list) {
            Map<String, Object> m = new LinkedHashMap<>();
            m.put("id", a.getId());
            m.put("maSV", a.getMaSV());
            m.put("dienChinhSach", a.getDienChinhSach());
            m.put("maHK", a.getMaHK());
            m.put("trangThai", a.getTrangThai());
            m.put("giayTo", a.getGiayTo());
            m.put("ghiChu", a.getGhiChu());
            m.put("ngayNop", a.getNgayNop() != null ? a.getNgayNop().toString() : null);
            m.put("ngayDuyet", a.getNgayDuyet() != null ? a.getNgayDuyet().toString() : null);
            m.put("nguoiDuyet", a.getNguoiDuyet());
            studentRepo.findById(a.getMaSV()).ifPresent(s -> {
                m.put("hoTen", s.getHoTen());
                m.put("maLop", s.getMaLop());
                m.put("khoaHoc", s.getKhoaHoc());
            });
            result.add(m);
        }
        return ResponseEntity.ok(ApiResponse.ok(result));
    }

    // ─── Duyệt đơn + tự động áp giảm trừ vào học phí ────────────────────
    @PostMapping("/{id}/approve")
    @PreAuthorize("hasAnyRole('TRAINING', 'ADMIN')")
    @Transactional
    public ResponseEntity<?> approve(@PathVariable Long id) {
        var appOpt = appRepo.findByIdForUpdate(id);
        if (appOpt.isEmpty()) return ResponseEntity.status(404).body(ApiResponse.error("Không tìm thấy đơn"));

        SubsidyApplication app = appOpt.get();
        if (!"pending".equals(app.getTrangThai()))
            return ResponseEntity.badRequest().body(ApiResponse.error("Đơn đã được xử lý"));

        var policyOpt = policyRepo.findByDienChinhSach(app.getDienChinhSach());
        if (policyOpt.isEmpty() || !Boolean.TRUE.equals(policyOpt.get().getActive())) {
            return ResponseEntity.badRequest().body(ApiResponse.error("Chính sách miễn giảm không còn hiệu lực"));
        }
        if (app.getMaHK() == null || app.getMaHK().isBlank() || !semesterRepo.existsByCode(app.getMaHK())) {
            return ResponseEntity.badRequest().body(ApiResponse.error("Đơn chưa có học kỳ hợp lệ. Vui lòng từ chối và yêu cầu sinh viên nộp lại"));
        }
        boolean alreadyApproved = appRepo.findByMaSVAndTrangThai(app.getMaSV(), "approved").stream()
                .anyMatch(a -> a.getMaHK() == null || a.getMaHK().isBlank() || app.getMaHK().equals(a.getMaHK()));
        if (alreadyApproved) return ResponseEntity.badRequest().body(ApiResponse.error("Học kỳ này đã có chính sách được duyệt"));
        int mucGiam = policyOpt.get().getMucGiam();

        String username = (String) SecurityContextHolder.getContext().getAuthentication().getPrincipal();
        app.setTrangThai("approved");
        app.setNgayDuyet(LocalDateTime.now());
        app.setNguoiDuyet(username);
        appRepo.save(app);

        studentRepo.findById(app.getMaSV()).ifPresent(sv -> {
            sv.setDienChinhSach(app.getDienChinhSach());
            studentRepo.save(sv);
        });

        TuitionService.SubsidyUpdate update = tuitionService.applyApprovedSubsidy(app, mucGiam);

        Map<String, Object> resp = new LinkedHashMap<>();
        resp.put("message", "Đã duyệt và áp dụng giảm trừ " + mucGiam + "%");
        resp.put("appliedTo", update.appliedTo());
        resp.put("refundedAmount", update.refundedAmount());
        return ResponseEntity.ok(ApiResponse.ok(resp));
    }

    // ─── Từ chối đơn ────────────────────────────────────────────────────
    @PostMapping("/{id}/reject")
    @PreAuthorize("hasAnyRole('TRAINING', 'ADMIN')")
    @Transactional
    public ResponseEntity<?> reject(@PathVariable Long id, @RequestBody(required = false) Map<String, String> body) {
        var appOpt = appRepo.findByIdForUpdate(id);
        if (appOpt.isEmpty()) return ResponseEntity.status(404).body(ApiResponse.error("Không tìm thấy đơn"));
        SubsidyApplication app = appOpt.get();
        if (!"pending".equals(app.getTrangThai()))
            return ResponseEntity.badRequest().body(ApiResponse.error("Đơn đã được xử lý"));
        app.setTrangThai("rejected");
        app.setNgayDuyet(LocalDateTime.now());
        String username = (String) SecurityContextHolder.getContext().getAuthentication().getPrincipal();
        app.setNguoiDuyet(username);
        if (body != null && body.containsKey("ghiChu")) app.setGhiChu(body.get("ghiChu"));
        appRepo.save(app);
        return ResponseEntity.ok(ApiResponse.ok(Map.of("message", "Đã từ chối")));
    }

    // ─── Phục vụ file upload ───────────────────────────────────────────
    @GetMapping("/files/{filename}")
    public ResponseEntity<Resource> serveFile(@PathVariable String filename) {
        try {
            Path filePath = Paths.get(uploadDir).toAbsolutePath().normalize().resolve(filename).normalize();
            Resource resource = new UrlResource(filePath.toUri());
            if (resource.exists() && resource.isReadable()) {
                return ResponseEntity.ok()
                        .contentType(MediaType.APPLICATION_OCTET_STREAM)
                        .body(resource);
            }
            return ResponseEntity.notFound().build();
        } catch (Exception e) {
            return ResponseEntity.notFound().build();
        }
    }
}
