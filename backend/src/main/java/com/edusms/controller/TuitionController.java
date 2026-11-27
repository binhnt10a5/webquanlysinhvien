package com.edusms.controller;

import com.edusms.dto.ApiResponse;
import com.edusms.entity.*;
import com.edusms.repository.*;
import com.edusms.service.TuitionService;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.*;
import java.math.BigDecimal;
import java.time.*;
import java.util.*;

@RestController @RequestMapping("/api/tuition")
public class TuitionController {
    private final TuitionRepository tuitionRepo;
    private final StudentRepository studentRepo;
    private final UserRepository userRepo;
    private final TuitionService tuitionService;

    public TuitionController(TuitionRepository t, StudentRepository sr,
                             UserRepository ur, TuitionService tuitionService) {
        tuitionRepo = t;
        studentRepo = sr;
        userRepo = ur;
        this.tuitionService = tuitionService;
    }

    @GetMapping("/my")
    public ResponseEntity<?> getMy() {
        String username = (String) SecurityContextHolder.getContext().getAuthentication().getPrincipal();
        var userOpt = userRepo.findByUsername(username);
        if (userOpt.isEmpty()) return ResponseEntity.status(404).body(ApiResponse.error("Không tìm thấy"));
        List<Tuition> list = tuitionRepo.findByMaSV(userOpt.get().getRefId());
        return ResponseEntity.ok(ApiResponse.ok(list.stream().map(this::buildTuitionMap).toList()));
    }

    @GetMapping("/my/{maHK}")
    public ResponseEntity<?> getMyBySemester(@PathVariable String maHK) {
        String username = (String) SecurityContextHolder.getContext().getAuthentication().getPrincipal();
        var userOpt = userRepo.findByUsername(username);
        if (userOpt.isEmpty()) return ResponseEntity.status(404).body(ApiResponse.error("Không tìm thấy"));
        var t = tuitionRepo.findByMaSVAndMaHK(userOpt.get().getRefId(), maHK);
        if (t.isEmpty()) { var empty = new java.util.LinkedHashMap<String,Object>(); empty.put("maHK",maHK); empty.put("trangThai","unpaid"); empty.put("soTienPhaiDong",0); empty.put("soTienDaDong",0); empty.put("tongHocPhi",0); empty.put("giamTru",0); empty.put("soTinChi",0); return ResponseEntity.ok(ApiResponse.ok(empty)); }
        return ResponseEntity.ok(ApiResponse.ok(buildTuitionMap(t.get())));
    }

    @GetMapping("/semester/{maHK}")
    @PreAuthorize("hasAnyRole('TRAINING', 'ADMIN')")
    public ResponseEntity<?> getBySemester(@PathVariable String maHK) {
        List<Tuition> list = tuitionRepo.findByMaHK(maHK);
        List<Map<String, Object>> result = new ArrayList<>();
        for (Tuition t : list) {
            Map<String, Object> m = buildTuitionMap(t);
            studentRepo.findById(t.getMaSV()).ifPresent(s -> {
                m.put("hoTen", s.getHoTen());
                m.put("maLop", s.getMaLop());
            });
            result.add(m);
        }
        return ResponseEntity.ok(ApiResponse.ok(result));
    }

    @PostMapping("/generate/{maHK}")
    @PreAuthorize("hasAnyRole('TRAINING', 'ADMIN')")
    @Transactional
    public ResponseEntity<?> generateForSemester(@PathVariable String maHK) {
        return synchronizeForSemester(maHK);
    }

    @PostMapping("/synchronize/{maHK}")
    @PreAuthorize("hasAnyRole('TRAINING', 'ADMIN')")
    @Transactional
    public ResponseEntity<?> synchronizeForSemester(@PathVariable String maHK) {
        List<Map<String, Object>> mapped = new ArrayList<>();
        for (Tuition t : tuitionService.synchronizeSemester(maHK)) {
            Map<String, Object> m = buildTuitionMap(t);
            studentRepo.findById(t.getMaSV()).ifPresent(s -> {
                m.put("hoTen", s.getHoTen());
                m.put("maLop", s.getMaLop());
            });
            mapped.add(m);
        }
        return ResponseEntity.ok(ApiResponse.ok(mapped));
    }

    @PostMapping("/pay")
    @PreAuthorize("hasAnyRole('TRAINING', 'ADMIN')")
    @Transactional
    public ResponseEntity<?> pay(@RequestBody Map<String, Object> body) {
        String username = (String) SecurityContextHolder.getContext().getAuthentication().getPrincipal();
        var userOpt = userRepo.findByUsername(username);
        if (userOpt.isEmpty()) return ResponseEntity.status(404).body(ApiResponse.error("Không tìm thấy người dùng"));
        String maSV;
        Object requestedStudentId = body.get("maSV");
        maSV = requestedStudentId == null ? null : requestedStudentId.toString();
        if (maSV == null || maSV.isBlank()) {
            return ResponseEntity.badRequest().body(ApiResponse.error("Thiếu mã sinh viên cần ghi nhận thanh toán"));
        }

        String maHK = (String) body.get("maHK");
        if (maHK == null || maHK.isBlank()) {
            return ResponseEntity.badRequest().body(ApiResponse.error("Thiếu mã học kỳ"));
        }

        BigDecimal soTien;
        try {
            soTien = new BigDecimal(body.get("soTien").toString());
        } catch (Exception e) {
            return ResponseEntity.badRequest().body(ApiResponse.error("Số tiền không hợp lệ"));
        }

        if (soTien.compareTo(BigDecimal.ZERO) <= 0) {
            return ResponseEntity.badRequest().body(ApiResponse.error("Số tiền thanh toán phải lớn hơn 0"));
        }
        if (soTien.stripTrailingZeros().scale() > 0) {
            return ResponseEntity.badRequest().body(ApiResponse.error("Số tiền phải là số nguyên đồng"));
        }

        String phuongThuc = (String) body.get("phuongThuc");
        if (phuongThuc == null || phuongThuc.isBlank()) {
            phuongThuc = "manual";
        }
        if (!Set.of("bank", "manual").contains(phuongThuc.toLowerCase(Locale.ROOT))) {
            return ResponseEntity.badRequest().body(ApiResponse.error("Phương thức thanh toán không hợp lệ"));
        }

        var tOpt = tuitionRepo.findByMaSVAndMaHK(maSV, maHK);
        if (tOpt.isEmpty()) {
            return ResponseEntity.status(404).body(ApiResponse.error("Không tìm thấy thông tin học phí học kỳ này"));
        }

        Tuition t = tOpt.get();
        BigDecimal phaiDong = t.getSoTienPhaiDong() != null ? t.getSoTienPhaiDong() : BigDecimal.ZERO;
        BigDecimal daDongCu = t.getSoTienDaDong() != null ? t.getSoTienDaDong() : BigDecimal.ZERO;
        
        BigDecimal conPhaiDong = phaiDong.subtract(daDongCu);
        if (conPhaiDong.compareTo(BigDecimal.ZERO) <= 0) {
            return ResponseEntity.badRequest().body(ApiResponse.error("Học phí học kỳ này đã được đóng đủ"));
        }

        BigDecimal daDongMoi = daDongCu.add(soTien);

        if (daDongMoi.compareTo(phaiDong) > 0) {
            t.setSoDu(daDongMoi.subtract(phaiDong));
            t.setSoTienDaDong(phaiDong);
            t.setTrangThai("paid");
        } else {
            t.setSoTienDaDong(daDongMoi);
            if (daDongMoi.compareTo(phaiDong) == 0) {
                t.setTrangThai("paid");
            } else {
                t.setTrangThai("partial");
            }
        }

        t.setThoiGianCapNhat(LocalDateTime.now());
        
        String ptText = "manual".equalsIgnoreCase(phuongThuc) ? "Thu trực tiếp" : "Chuyển khoản";
        
        String formattedTime = LocalDateTime.now().format(java.time.format.DateTimeFormatter.ofPattern("HH:mm dd/MM/yyyy"));
        String newGhiChu = "Đã đóng " + String.format("%,d", soTien.longValue()) + " đ qua " + ptText + " lúc " + formattedTime;
        if (t.getGhiChu() != null && !t.getGhiChu().isBlank()) {
            t.setGhiChu(t.getGhiChu() + " | " + newGhiChu);
        } else {
            t.setGhiChu(newGhiChu);
        }
                    
        tuitionRepo.save(t);
        
        // Cập nhật trạng thái đóng học phí tổng quan của sinh viên
        studentRepo.findById(maSV).ifPresent(sv -> {
            List<Tuition> svTuitions = tuitionRepo.findByMaSV(maSV);
            boolean allPaid = true;
            boolean hasPartial = false;
            boolean hasPaid = false;
            
            for (Tuition tu : svTuitions) {
                if ("paid".equalsIgnoreCase(tu.getTrangThai())) {
                    hasPaid = true;
                } else if ("partial".equalsIgnoreCase(tu.getTrangThai())) {
                    allPaid = false;
                    hasPartial = true;
                } else {
                    allPaid = false;
                }
            }
            
            if (allPaid) {
                sv.setTrangThaiHocPhi("paid");
            } else if (hasPartial || hasPaid) {
                sv.setTrangThaiHocPhi("partial");
            } else {
                sv.setTrangThaiHocPhi("unpaid");
            }
            studentRepo.save(sv);
        });

        return ResponseEntity.ok(ApiResponse.ok("Thanh toán học phí thành công", buildTuitionMap(t)));
    }

    private Map<String, Object> buildTuitionMap(Tuition t) {
        Map<String, Object> m = new LinkedHashMap<>();
        m.put("id", t.getId());
        m.put("maSV", t.getMaSV());
        m.put("maHK", t.getMaHK());
        m.put("soTinChi", t.getSoTinChi());
        m.put("hocPhiMotTC", t.getHocPhiMotTC());
        m.put("tongHocPhi", t.getTongHocPhi());
        m.put("giamTru", t.getGiamTru());
        m.put("dienChinhSach", t.getDienChinhSach());
        m.put("soTienPhaiDong", t.getSoTienPhaiDong());
        m.put("soTienDaDong", t.getSoTienDaDong());
        m.put("soDu", t.getSoDu());
        m.put("trangThai", t.getTrangThai());
        m.put("hanDong", t.getHanDong());
        m.put("thoiGianCapNhat", t.getThoiGianCapNhat() != null
                ? t.getThoiGianCapNhat().toString() : null);
        m.put("ghiChu", t.getGhiChu());
        return m;
    }
}
