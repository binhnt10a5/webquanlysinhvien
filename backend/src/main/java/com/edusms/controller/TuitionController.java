package com.edusms.controller;

import com.edusms.dto.ApiResponse;
import com.edusms.entity.*;
import com.edusms.repository.*;
import org.springframework.http.ResponseEntity;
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

    public TuitionController(TuitionRepository t, RegistrationRepository r,
                             ClassSectionRepository cs, CourseRepository cr,
                             StudentRepository sr, TuitionConfigRepository cfg,
                             SubsidyPolicyRepository pol) {
        tuitionRepo = t; regRepo = r; classSectionRepo = cs; courseRepo = cr;
        studentRepo = sr; configRepo = cfg; policyRepo = pol;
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
                // TODO: khi Student có field dienChinhSach thì bỏ comment dòng dưới
                // m.put("dienChinhSach", s.getDienChinhSach());
            });
            result.add(m);
        }
        return ResponseEntity.ok(ApiResponse.ok(result));
    }

    @PostMapping("/generate/{maHK}")
    @Transactional
    public ResponseEntity<?> generateForSemester(@PathVariable String maHK) {
        // 1. Lấy tất cả lớp HP trong học kỳ → lấy đăng ký → nhóm theo SV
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

        // 2. Lấy chính sách giảm trừ (TODO: cần Student có dienChinhSach để áp dụng)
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
            int[] donGiaTCRef = {0};

            for (String maLHP : maLHPs) {
                Optional<ClassSection> secOpt = classSectionRepo.findById(maLHP);
                if (secOpt.isEmpty()) continue;
                ClassSection sec = secOpt.get();
                if (sec.getMaMH() != null) {
                    Optional<Course> courseOpt = courseRepo.findById(sec.getMaMH());
                    if (courseOpt.isPresent()) {
                        Course course = courseOpt.get();
                        totalTC += (course.getSoTinChi() != null ? course.getSoTinChi() : 0);
                        if (donGiaTCRef[0] == 0 && course.getFacultyId() != null) {
                            Optional<TuitionConfig> cfg =
                                configRepo.findByFacultyIdAndMaHK(course.getFacultyId(), maHK);
                            cfg.ifPresent(c -> donGiaTCRef[0] = c.getDonGiaMotTC());
                        }
                    }
                }
            }

            // fallback: tìm giá theo khoa của sinh viên
            if (donGiaTCRef[0] == 0) {
                Optional<Student> svOpt = studentRepo.findById(maSV);
                if (svOpt.isPresent() && svOpt.get().getFaculty() != null
                        && svOpt.get().getFaculty().getId() != null) {
                    Optional<TuitionConfig> cfg =
                        configRepo.findByFacultyIdAndMaHK(svOpt.get().getFaculty().getId(), maHK);
                    cfg.ifPresent(c -> donGiaTCRef[0] = c.getDonGiaMotTC());
                }
            }
            if (donGiaTCRef[0] == 0) donGiaTCRef[0] = 500000;
            int donGiaTC = donGiaTCRef[0];

            // Tính học phí
            BigDecimal tongHocPhi = BigDecimal.valueOf(totalTC).multiply(BigDecimal.valueOf(donGiaTC));
            BigDecimal giamTru = BigDecimal.ZERO;

            // TODO: khi Student có dienChinhSach thì uncomment block dưới
            // Student sv = studentRepo.findById(maSV).orElse(null);
            // if (sv != null && sv.getDienChinhSach() != null
            //         && policyMap.containsKey(sv.getDienChinhSach())) {
            //     int pct = policyMap.get(sv.getDienChinhSach());
            //     giamTru = tongHocPhi.multiply(BigDecimal.valueOf(pct))
            //                        .divide(BigDecimal.valueOf(100));
            // }

            BigDecimal soTienPhaiDong = tongHocPhi.subtract(giamTru);

            // Tạo hoặc cập nhật Tuition
            Tuition t = tuitionRepo.findByMaSVAndMaHK(maSV, maHK).orElse(new Tuition());
            t.setMaSV(maSV);
            t.setMaHK(maHK);
            t.setSoTinChi(totalTC);
            t.setHocPhiMotTC(BigDecimal.valueOf(donGiaTC));
            t.setTongHocPhi(tongHocPhi);
            t.setGiamTru(giamTru);
            t.setSoTienPhaiDong(soTienPhaiDong);
            if (t.getSoTienDaDong() == null) t.setSoTienDaDong(BigDecimal.ZERO);
            t.setHanDong(hanDong);

            // Trạng thái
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

        // Map kết quả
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

    // ─── Helper ──────────────────────────────────────────────────────────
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
