package com.edusms.controller;

import com.edusms.dto.ApiResponse;
import com.edusms.entity.*;
import com.edusms.repository.*;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.core.io.*;
import org.springframework.http.*;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;
import java.io.*;
import java.math.BigDecimal;
import java.nio.file.*;
import java.time.LocalDateTime;
import java.util.*;

@RestController @RequestMapping("/api/subsidy")
public class SubsidyController {
    private final SubsidyApplicationRepository appRepo;
    private final UserRepository userRepo;
    private final StudentRepository studentRepo;
    private final TuitionRepository tuitionRepo;
    private final SubsidyPolicyRepository policyRepo;

    @Value("${app.upload.dir:uploads/subsidy}")
    private String uploadDir;

    public SubsidyController(SubsidyApplicationRepository a, UserRepository u,
                             StudentRepository s, TuitionRepository t,
                             SubsidyPolicyRepository p) {
        appRepo = a; userRepo = u; studentRepo = s; tuitionRepo = t; policyRepo = p;
    }

    // ─── Sinh viên nộp đơn (có file) ────────────────────────────────────
    @PostMapping(value = "/apply", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    public ResponseEntity<?> apply(
            @RequestParam("dienChinhSach") String dienChinhSach,
            @RequestParam(value = "maHK", required = false) String maHK,
            @RequestParam(value = "giayTo", required = false) String giayToNote,
            @RequestParam(value = "file", required = false) MultipartFile file) {
        String username = (String) SecurityContextHolder.getContext().getAuthentication().getPrincipal();
        var userOpt = userRepo.findByUsername(username);
        if (userOpt.isEmpty()) return ResponseEntity.status(404).body(ApiResponse.error("Không tìm thấy"));
        String maSV = userOpt.get().getRefId();

        SubsidyApplication app = new SubsidyApplication();
        app.setMaSV(maSV);
        app.setDienChinhSach(dienChinhSach);
        app.setMaHK((maHK != null && !maHK.isEmpty()) ? maHK : null);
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
    public ResponseEntity<?> getMy() {
        String username = (String) SecurityContextHolder.getContext().getAuthentication().getPrincipal();
        var userOpt = userRepo.findByUsername(username);
        if (userOpt.isEmpty()) return ResponseEntity.status(404).body(ApiResponse.error("Không tìm thấy"));
        return ResponseEntity.ok(ApiResponse.ok(appRepo.findByMaSVOrderByNgayNopDesc(userOpt.get().getRefId())));
    }

    // ─── Phòng đào tạo: danh sách chờ duyệt ───────────────────────────────
    @GetMapping("/pending")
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
    @Transactional
    public ResponseEntity<?> approve(@PathVariable Long id) {
        var appOpt = appRepo.findById(id);
        if (appOpt.isEmpty()) return ResponseEntity.status(404).body(ApiResponse.error("Không tìm thấy đơn"));

        SubsidyApplication app = appOpt.get();
        if (!"pending".equals(app.getTrangThai()))
            return ResponseEntity.badRequest().body(ApiResponse.error("Đơn đã được xử lý"));

        // Lấy người duyệt
        String username = (String) SecurityContextHolder.getContext().getAuthentication().getPrincipal();
        app.setTrangThai("approved");
        app.setNgayDuyet(LocalDateTime.now());
        app.setNguoiDuyet(username);
        appRepo.save(app);

        // Cập nhật dienChinhSach cho Student
        studentRepo.findById(app.getMaSV()).ifPresent(sv -> {
            sv.setDienChinhSach(app.getDienChinhSach());
            studentRepo.save(sv);
        });

        // Lấy mức giảm từ SubsidyPolicy
        int mucGiam = 0;
        var policyOpt = policyRepo.findByDienChinhSach(app.getDienChinhSach());
        if (policyOpt.isPresent()) mucGiam = policyOpt.get().getMucGiam();

        // Lấy danh sách học phí cần áp dụng
        List<Tuition> tList;
        if (app.getMaHK() != null && !app.getMaHK().isEmpty()) {
            var tOpt = tuitionRepo.findByMaSVAndMaHK(app.getMaSV(), app.getMaHK());
            tList = tOpt.map(List::of).orElse(List.of());
        } else {
            tList = tuitionRepo.findByMaSV(app.getMaSV());
        }

        for (Tuition t : tList) {
            if (t.getTongHocPhi() == null || t.getTongHocPhi().compareTo(BigDecimal.ZERO) == 0) continue;

            BigDecimal giamTru = t.getTongHocPhi()
                .multiply(BigDecimal.valueOf(mucGiam))
                .divide(BigDecimal.valueOf(100));
            t.setGiamTru(giamTru);
            t.setSoTienPhaiDong(t.getTongHocPhi().subtract(giamTru));
            t.setDienChinhSach(app.getDienChinhSach());

            // Số dư: nếu đã đóng > phải đóng
            BigDecimal daDong = t.getSoTienDaDong() != null ? t.getSoTienDaDong() : BigDecimal.ZERO;
            if (daDong.compareTo(t.getSoTienPhaiDong()) > 0) {
                t.setSoDu(daDong.subtract(t.getSoTienPhaiDong()));
            }

            // Cập nhật trạng thái
            if (daDong.compareTo(t.getSoTienPhaiDong()) >= 0) t.setTrangThai("paid");
            else if (daDong.compareTo(BigDecimal.ZERO) > 0) t.setTrangThai("partial");

            t.setThoiGianCapNhat(LocalDateTime.now());
            tuitionRepo.save(t);
        }

        Map<String, Object> resp = new LinkedHashMap<>();
        resp.put("message", "Đã duyệt và áp dụng giảm trừ " + mucGiam + "%");
        resp.put("appliedTo", tList.size());
        return ResponseEntity.ok(ApiResponse.ok(resp));
    }

    // ─── Từ chối đơn ────────────────────────────────────────────────────
    @PostMapping("/{id}/reject")
    @Transactional
    public ResponseEntity<?> reject(@PathVariable Long id, @RequestBody(required = false) Map<String, String> body) {
        var appOpt = appRepo.findById(id);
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
