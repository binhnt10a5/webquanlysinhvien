package com.edusms.controller;

import com.edusms.dto.ApiResponse;
import com.edusms.entity.*;
import com.edusms.repository.*;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import java.time.LocalDate;
import java.util.*;

@RestController
@RequestMapping("/api/registrations")
public class RegistrationController {
    private final RegistrationRepository registrationRepo;
    private final ClassSectionRepository classSectionRepo;
    private final StudentRepository studentRepo;
    private final UserRepository userRepo;

    public RegistrationController(RegistrationRepository r, ClassSectionRepository cs,
                                   StudentRepository s, UserRepository u) {
        this.registrationRepo = r;
        this.classSectionRepo = cs;
        this.studentRepo = s;
        this.userRepo = u;
    }

    // ─── GET: My registrations ────────────────────────────────────────────
    @GetMapping("/my")
    public ResponseEntity<?> getMy() {
        String username = (String) org.springframework.security.core.context.SecurityContextHolder
                .getContext().getAuthentication().getPrincipal();
        var userOpt = userRepo.findByUsername(username);
        if (userOpt.isEmpty()) return ResponseEntity.status(404).body(ApiResponse.error("Không tìm thấy"));
        List<Registration> regs = registrationRepo.findByMaSV(userOpt.get().getRefId());
        return ResponseEntity.ok(ApiResponse.ok(regs));
    }

    // ─── GET: By student ──────────────────────────────────────────────────
    @GetMapping("/student/{maSV}")
    public ResponseEntity<?> getByStudent(@PathVariable String maSV) {
        List<Registration> regs = registrationRepo.findByMaSV(maSV);
        return ResponseEntity.ok(ApiResponse.ok(regs));
    }

    // ─── GET: By class section ─────────────────────────────────────────────
    @GetMapping("/class/{maLHP}")
    public ResponseEntity<?> getByClass(@PathVariable String maLHP) {
        List<Registration> regs = registrationRepo.findByMaLHP(maLHP);
        return ResponseEntity.ok(ApiResponse.ok(regs));
    }

    // ─── POST: Register ───────────────────────────────────────────────────
    @PostMapping
    public ResponseEntity<?> register(@RequestBody Map<String, String> body) {
        String maSV = body.get("maSV");
        String maLHP = body.get("maLHP");

        if (maSV == null || maSV.isBlank() || maLHP == null || maLHP.isBlank()) {
            return ResponseEntity.badRequest().body(ApiResponse.error("Thiếu mã sinh viên hoặc mã lớp học phần"));
        }

        // 1. Kiểm tra SV tồn tại
        var studentOpt = studentRepo.findById(maSV);
        if (studentOpt.isEmpty()) {
            return ResponseEntity.status(404).body(ApiResponse.error("Không tìm thấy sinh viên"));
        }

        // 2. Kiểm tra LHP tồn tại
        var sectionOpt = classSectionRepo.findById(maLHP);
        if (sectionOpt.isEmpty()) {
            return ResponseEntity.status(404).body(ApiResponse.error("Không tìm thấy lớp học phần"));
        }

        ClassSection newSection = sectionOpt.get();
        Student student = studentOpt.get();

        // 3. Kiểm tra trùng đăng ký
        if (registrationRepo.existsByMaSVAndMaLHP(maSV, maLHP)) {
            return ResponseEntity.status(409).body(ApiResponse.error("Bạn đã đăng ký lớp học phần này rồi"));
        }

        // 4. Kiểm tra sĩ số
        long currentCount = registrationRepo.countByMaLHP(maLHP);
        int maxSize = newSection.getSiSoToiDa() != null ? newSection.getSiSoToiDa() : 40;
        if (currentCount >= maxSize) {
            return ResponseEntity.status(409).body(ApiResponse.error("Lớp học phần đã đầy (" + currentCount + "/" + maxSize + ")"));
        }

        // 5. Kiểm tra cohort (khoaHoc)
        if (newSection.getKhoaHoc() != null && student.getKhoaHoc() != null
                && !newSection.getKhoaHoc().equals(student.getKhoaHoc())) {
            return ResponseEntity.status(409).body(ApiResponse.error(
                "Lớp học phần này dành cho khóa K" + newSection.getKhoaHoc()
                + ", bạn thuộc khóa K" + student.getKhoaHoc()));
        }

        // 6. ✅ KIỂM TRA TRÙNG LỊCH HỌC
        // Lấy tất cả đăng ký hiện tại của sinh viên
        List<Registration> existingRegs = registrationRepo.findByMaSV(maSV);
        List<ClassSection> registeredSections = new ArrayList<>();
        for (Registration reg : existingRegs) {
            classSectionRepo.findById(reg.getMaLHP()).ifPresent(registeredSections::add);
        }

        // Kiểm tra trùng lịch với từng lớp đã đăng ký
        String conflictDetail = checkScheduleConflict(newSection, registeredSections);
        if (conflictDetail != null) {
            return ResponseEntity.status(409).body(ApiResponse.error(
                "❌ Trùng lịch học! " + conflictDetail
            ));
        }

        // 7. Lưu đăng ký
        Registration registration = Registration.builder()
                .maSV(maSV)
                .maLHP(maLHP)
                .ngayDangKy(LocalDate.now().toString())
                .build();
        Registration saved = registrationRepo.save(registration);

        return ResponseEntity.ok(ApiResponse.ok("Đăng ký thành công", saved));
    }

    // ─── DELETE: Cancel registration ───────────────────────────────────────
    @DeleteMapping("/{id}")
    public ResponseEntity<?> cancel(@PathVariable Long id) {
        if (!registrationRepo.existsById(id)) {
            return ResponseEntity.status(404).body(ApiResponse.error("Không tìm thấy đăng ký"));
        }
        registrationRepo.deleteById(id);
        return ResponseEntity.ok(ApiResponse.ok("Hủy đăng ký thành công", null));
    }

    // ─── Helper: Detect schedule conflict ──────────────────────────────────
    /**
     * Kiểm tra xem newSection có bị trùng lịch với bất kỳ lớp nào trong registeredSections không.
     * @return Chuỗi mô tả xung đột, hoặc null nếu không có xung đột.
     */
    private String checkScheduleConflict(ClassSection newSection, List<ClassSection> registeredSections) {
        String newThu = newSection.getThu();
        String newTiet = newSection.getTietHoc();

        // Nếu lớp mới không có lịch học, bỏ qua kiểm tra
        if (newThu == null || newThu.isBlank() || newTiet == null || newTiet.isBlank()) {
            return null;
        }

        int[] newRange = parsePeriodRange(newTiet);
        if (newRange == null) return null;

        for (ClassSection regSec : registeredSections) {
            String regThu = regSec.getThu();
            String regTiet = regSec.getTietHoc();
            if (regThu == null || regThu.isBlank() || regTiet == null || regTiet.isBlank()) {
                continue;
            }

            // Cùng thứ?
            if (!newThu.trim().equals(regThu.trim())) {
                continue;
            }

            // Cùng thứ → kiểm tra trùng tiết
            int[] regRange = parsePeriodRange(regTiet);
            if (regRange == null) continue;

            // Overlap: [a,b] overlaps [c,d] when a <= d AND c <= b
            if (newRange[0] <= regRange[1] && regRange[0] <= newRange[1]) {
                return String.format(
                    "Lớp %s (Thứ %s, Tiết %s) trùng lịch với lớp %s (Thứ %s, Tiết %s)",
                    newSection.getMaLHP(), newThu, newTiet,
                    regSec.getMaLHP(), regThu, regTiet
                );
            }
        }
        return null;
    }

    /**
     * Parse chuỗi tiết học như "1-3", "4-6", "7-9" thành mảng [start, end].
     * @return int[2] hoặc null nếu parse thất bại.
     */
    private int[] parsePeriodRange(String tietHoc) {
        if (tietHoc == null || tietHoc.isBlank()) return null;
        try {
            String[] parts = tietHoc.trim().split("-");
            if (parts.length == 1) {
                int single = Integer.parseInt(parts[0].trim());
                return new int[]{single, single};
            }
            if (parts.length >= 2) {
                int start = Integer.parseInt(parts[0].trim());
                int end = Integer.parseInt(parts[1].trim());
                return new int[]{Math.min(start, end), Math.max(start, end)};
            }
        } catch (NumberFormatException e) {
            return null;
        }
        return null;
    }
}
