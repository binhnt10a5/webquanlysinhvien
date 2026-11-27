package com.edusms.service;

import com.edusms.entity.*;
import com.edusms.repository.*;
import org.springframework.stereotype.Service;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.util.List;

@Service
public class CourseFeeService {
    private final CourseRepository courseRepo;
    private final TuitionConfigRepository configRepo;
    private final SubsidyApplicationRepository applicationRepo;
    private final SubsidyPolicyRepository policyRepo;

    public CourseFeeService(CourseRepository courseRepo, TuitionConfigRepository configRepo,
                            SubsidyApplicationRepository applicationRepo, SubsidyPolicyRepository policyRepo) {
        this.courseRepo = courseRepo;
        this.configRepo = configRepo;
        this.applicationRepo = applicationRepo;
        this.policyRepo = policyRepo;
    }

    public BigDecimal calculate(Student student, ClassSection section) {
        Course course = courseRepo.findById(section.getMaMH())
                .orElseThrow(() -> new IllegalStateException("Không tìm thấy môn học của lớp học phần"));
        int credits = course.getSoTinChi() == null ? 0 : course.getSoTinChi();
        if (credits <= 0) throw new IllegalStateException("Môn học chưa được cấu hình số tín chỉ hợp lệ");

        List<TuitionConfig> configs = configRepo.findByMaHK(section.getMaHK());
        Integer pricePerCredit = findPrice(configs, course.getFacultyId());
        if (pricePerCredit == null && student.getFaculty() != null) {
            pricePerCredit = findPrice(configs, student.getFaculty().getId());
        }
        if (pricePerCredit == null && !configs.isEmpty()) pricePerCredit = configs.get(0).getDonGiaMotTC();
        if (pricePerCredit == null || pricePerCredit <= 0) pricePerCredit = 500_000;

        BigDecimal grossFee = BigDecimal.valueOf(credits).multiply(BigDecimal.valueOf(pricePerCredit));
        int discountPercent = applicationRepo
                .findByMaSVAndTrangThaiOrderByNgayDuyetDesc(student.getMaSV(), "approved")
                .stream()
                .filter(application -> application.getMaHK() == null || application.getMaHK().isBlank()
                        || section.getMaHK().equals(application.getMaHK()))
                .map(application -> policyRepo.findByDienChinhSach(application.getDienChinhSach()).orElse(null))
                .filter(policy -> policy != null)
                .map(SubsidyPolicy::getMucGiam)
                .filter(percent -> percent != null)
                .findFirst()
                .orElse(0);
        discountPercent = Math.min(100, Math.max(0, discountPercent));

        return grossFee.multiply(BigDecimal.valueOf(100L - discountPercent))
                .divide(BigDecimal.valueOf(100), 0, RoundingMode.HALF_UP);
    }

    private Integer findPrice(List<TuitionConfig> configs, Long facultyId) {
        if (facultyId == null) return null;
        return configs.stream()
                .filter(config -> facultyId.equals(config.getFacultyId()))
                .map(TuitionConfig::getDonGiaMotTC)
                .findFirst()
                .orElse(null);
    }
}
