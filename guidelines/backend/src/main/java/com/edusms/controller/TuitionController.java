package com.edusms.controller;

import com.edusms.dto.ApiResponse;
import com.edusms.entity.*;
import com.edusms.repository.*;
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
    private final RegistrationRepository regRepo;
    private final ClassSectionRepository classSectionRepo;
    private final CourseRepository courseRepo;
    private final StudentRepository studentRepo;
    private final TuitionConfigRepository configRepo;
    private final SubsidyPolicyRepository policyRepo;
    private final UserRepository userRepo;

    public TuitionController(TuitionRepository t, RegistrationRepository r,
                             ClassSectionRepository cs, CourseRepository cr,
                             StudentRepository sr, TuitionConfigRepository cfg,
                             SubsidyPolicyRepository pol, UserRepository ur) {
        tuitionRepo = t; regRepo = r; classSectionRepo = cs; courseRepo = cr;
        studentRepo = sr; configRepo = cfg; policyRepo = pol; userRepo = ur;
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
        if (t.isEmpty()) return ResponseEntity.status(404).body(ApiResponse.error("Chưa có"));
        return ResponseEntity.ok(ApiResponse.ok(buildTuitionMap(t.get())));
    }

    @GetMapping("/semester/{maHK}")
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
    @Transactional
    public ResponseEntity<?> generateForSemester(@PathVariable String maHK) {
        List<ClassSection> sections = classSectionRepo.findByMaHK(maHK);
        Map<String, Set<String>> svClasses = new LinkedHashMap<>();
        for (ClassSection sec : sections) {
            List<Registration> regs = regRepo.findByMaLHP(sec.getMaLHP());
            for (Registration r : regs) {
                svClasses.computeIfAbsent(r.getMaSV(), k -> new LinkedHashSet<>())
                        .add(r.getMaLHP());
            }
        }
        if (svClasses.isEmpty())
            return ResponseEntity.ok(ApiResponse.ok(Collections.emptyList()));

        // Load all tuition configs for this semester once (cache)
        List<TuitionConfig> allConfigs = configRepo.findByMaHK(maHK);
        Map<Long, Integer> configMap = new LinkedHashMap<>();
        for (TuitionConfig c : allConfigs)
            configMap.put(c.getFacultyId(), c.getDonGiaMotTC());
        System.out.println("=== Generate tuition for maHK=" + maHK + ", configs found=" + allConfigs.size());
        for (TuitionConfig c : allConfigs)
            System.out.println("  Config: facultyId=" + c.getFacultyId() + " price=" + c.getDonGiaMotTC());

        Map<String, Integer> policyMap = new LinkedHashMap<>();
        for (SubsidyPolicy p : policyRepo.findByActiveTrue())
            policyMap.put(p.getDienChinhSach(), p.getMucGiam());

        List<Tuition> result = new ArrayList<>();
        LocalDate today = LocalDate.now();
        LocalDate hanDong = today.plusMonths(3);

        for (Map.Entry<String, Set<String>> e : svClasses.entrySet()) {
            String maSV = e.getKey();
            Set<String> maLHPs = e.getValue();

            int totalTC = 0;
            int donGiaTC = 0;

            // Bước 1: tìm giá theo khoa của môn học
            for (String maLHP : maLHPs) {
                Optional<ClassSection> secOpt = classSectionRepo.findById(maLHP);
                if (secOpt.isEmpty()) continue;
                ClassSection sec = secOpt.get();
                if (sec.getMaMH() != null) {
                    Optional<Course> courseOpt = courseRepo.findById(sec.getMaMH());
                    if (courseOpt.isPresent()) {
                        Course course = courseOpt.get();
                        totalTC += (course.getSoTinChi() != null ? course.getSoTinChi() : 0);
                        if (donGiaTC == 0 && course.getFacultyId() != null) {
                            Integer price = configMap.get(course.getFacultyId());
                            if (price != null) donGiaTC = price;
                        }
                    }
                }
            }

            // Bước 2: tìm giá theo khoa của sinh viên
            if (donGiaTC == 0) {
                Optional<Student> svOpt = studentRepo.findById(maSV);
                if (svOpt.isPresent() && svOpt.get().getFaculty() != null
                        && svOpt.get().getFaculty().getId() != null) {
                    Integer price = configMap.get(svOpt.get().getFaculty().getId());
                    if (price != null) donGiaTC = price;
                }
            }

            // Bước 3: dùng config đầu tiên của học kỳ (nếu có)
            if (donGiaTC == 0 && !configMap.isEmpty()) {
                donGiaTC = configMap.values().iterator().next();
            }

            // Bước 4: mặc định cuối cùng
            if (donGiaTC == 0) donGiaTC = 500000;
            System.out.println("  SV=" + maSV + " totalTC=" + totalTC + " donGiaTC=" + donGiaTC);

            BigDecimal tongHocPhi = BigDecimal.valueOf(totalTC).multiply(BigDecimal.valueOf(donGiaTC));
            BigDecimal giamTru = BigDecimal.ZERO;
            String dienChinhSach = null;

            Optional<Student> svOpt = studentRepo.findById(maSV);
            if (svOpt.isPresent()) {
                Student sv = svOpt.get();
                dienChinhSach = sv.getDienChinhSach();
                if (dienChinhSach != null && !dienChinhSach.isBlank()) {
                    Integer percent = policyMap.get(dienChinhSach);
                    if (percent != null && percent > 0) {
                        giamTru = tongHocPhi.multiply(BigDecimal.valueOf(percent))
                                            .divide(BigDecimal.valueOf(100), 2, java.math.RoundingMode.HALF_UP);
                    }
                }
            }

            BigDecimal soTienPhaiDong = tongHocPhi.subtract(giamTru);

            Tuition t = tuitionRepo.findByMaSVAndMaHK(maSV, maHK).orElse(new Tuition());
            t.setMaSV(maSV);
            t.setMaHK(maHK);
            t.setSoTinChi(totalTC);
            t.setHocPhiMotTC(BigDecimal.valueOf(donGiaTC));
            t.setTongHocPhi(tongHocPhi);
            t.setGiamTru(giamTru);
            t.setSoTienPhaiDong(soTienPhaiDong);
            t.setDienChinhSach(dienChinhSach);
            if (t.getSoTienDaDong() == null) t.setSoTienDaDong(BigDecimal.ZERO);
            t.setHanDong(hanDong);

            BigDecimal daDong = t.getSoTienDaDong();
            if (daDong.compareTo(soTienPhaiDong) >= 0) {
                t.setTrangThai("paid");
            } else if (daDong.compareTo(BigDecimal.ZERO) > 0) {
                t.setTrangThai("partial");
            } else {
                t.setTrangThai("unpaid");
            }
            t.setThoiGianCapNhat(LocalDateTime.now());

            result.add(tuitionRepo.save(t));
        }

        List<Map<String, Object>> mapped = new ArrayList<>();
        for (Tuition t : result) {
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
    @Transactional
    public ResponseEntity<?> pay(@RequestBody Map<String, Object> body) {
        String username = (String) SecurityContextHolder.getContext().getAuthentication().getPrincipal();
        var userOpt = userRepo.findByUsername(username);
        if (userOpt.isEmpty()) return ResponseEntity.status(404).body(ApiResponse.error("Không tìm thấy người dùng"));
        String maSV = userOpt.get().getRefId();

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

        String phuongThuc = (String) body.get("phuongThuc");
        if (phuongThuc == null) phuongThuc = "vnpay";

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
        
        String ptText = "vnpay".equalsIgnoreCase(phuongThuc) ? "VNPay" : 
                       "momo".equalsIgnoreCase(phuongThuc) ? "MoMo" : "Chuyển khoản";
        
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
        m.put("soTienPhaiDong", t.getSoTienPhaiDong());
        m.put("soTienDaDong", t.getSoTienDaDong());
        m.put("trangThai", t.getTrangThai());
        m.put("hanDong", t.getHanDong());
        m.put("thoiGianCapNhat", t.getThoiGianCapNhat() != null
                ? t.getThoiGianCapNhat().toString() : null);
        m.put("ghiChu", t.getGhiChu());
        return m;
    }
}
