package com.edusms.service;

import com.edusms.entity.*;
import com.edusms.repository.*;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.*;

@Service
public class TuitionService {
    private final TuitionRepository tuitionRepo;
    private final RegistrationRepository registrationRepo;
    private final ClassSectionRepository classSectionRepo;
    private final CourseRepository courseRepo;
    private final StudentRepository studentRepo;
    private final TuitionConfigRepository configRepo;
    private final SubsidyPolicyRepository policyRepo;
    private final SubsidyApplicationRepository applicationRepo;
    private final CourseFeeService courseFeeService;
    private final WalletService walletService;

    public TuitionService(TuitionRepository tuitionRepo, RegistrationRepository registrationRepo,
                          ClassSectionRepository classSectionRepo, CourseRepository courseRepo,
                          StudentRepository studentRepo, TuitionConfigRepository configRepo,
                          SubsidyPolicyRepository policyRepo, SubsidyApplicationRepository applicationRepo,
                          CourseFeeService courseFeeService, WalletService walletService) {
        this.tuitionRepo = tuitionRepo;
        this.registrationRepo = registrationRepo;
        this.classSectionRepo = classSectionRepo;
        this.courseRepo = courseRepo;
        this.studentRepo = studentRepo;
        this.configRepo = configRepo;
        this.policyRepo = policyRepo;
        this.applicationRepo = applicationRepo;
        this.courseFeeService = courseFeeService;
        this.walletService = walletService;
    }

    @Transactional
    public List<Tuition> generateForSemester(String maHK) {
        return synchronizeSemester(maHK);
    }

    @Transactional
    public List<Tuition> synchronizeSemester(String maHK) {
        Set<String> studentIds = new LinkedHashSet<>();
        for (ClassSection section : classSectionRepo.findByMaHK(maHK)) {
            registrationRepo.findByMaLHP(section.getMaLHP()).stream()
                    .map(Registration::getMaSV)
                    .filter(Objects::nonNull)
                    .forEach(studentIds::add);
        }
        studentIds.forEach(maSV -> synchronizeStudentSemester(maSV, maHK));
        return tuitionRepo.findByMaHK(maHK);
    }

    @Transactional
    public void synchronizeCourse(String maMH) {
        Set<StudentSemester> affected = new LinkedHashSet<>();
        for (ClassSection section : classSectionRepo.findByMaMH(maMH)) {
            for (Registration registration : registrationRepo.findByMaLHP(section.getMaLHP())) {
                if (registration.getMaSV() != null && section.getMaHK() != null) {
                    affected.add(new StudentSemester(registration.getMaSV(), section.getMaHK()));
                }
            }
        }
        for (StudentSemester studentSemester : affected) {
            synchronizeStudentSemester(studentSemester.maSV(), studentSemester.maHK());
        }
    }

    @Transactional
    public void synchronizeExistingPaidRegistrations() {
        Set<StudentSemester> affected = new LinkedHashSet<>();
        for (Registration registration : registrationRepo.findAll()) {
            if (registration.getMaSV() != null && registration.getMaHK() != null
                    && registration.getSoTienDaTru() != null
                    && registration.getSoTienDaTru().signum() > 0) {
                affected.add(new StudentSemester(registration.getMaSV(), registration.getMaHK()));
            }
        }
        for (StudentSemester studentSemester : affected) {
            synchronizeStudentSemester(studentSemester.maSV(), studentSemester.maHK());
        }
    }

    @Transactional
    public Tuition synchronizeStudentSemester(String maSV, String maHK) {
        Student student = studentRepo.findById(maSV)
                .orElseThrow(() -> new IllegalStateException("Không tìm thấy sinh viên khi đồng bộ học phí"));
        List<Registration> registrations = registrationRepo.findByMaSVAndMaHK(maSV, maHK);
        List<ClassSection> sections = registrations.stream()
                .map(Registration::getMaLHP)
                .map(classSectionRepo::findById)
                .flatMap(Optional::stream)
                .toList();
        if (sections.size() != registrations.size()) {
            throw new IllegalStateException("Không thể đồng bộ học phí vì có đăng ký thiếu lớp học phần");
        }

        List<TuitionConfig> configs = configRepo.findByMaHK(maHK);
        Map<Long, Integer> priceByFaculty = new HashMap<>();
        for (TuitionConfig config : configs) {
            if (config.getFacultyId() != null && config.getDonGiaMotTC() != null) {
                priceByFaculty.putIfAbsent(config.getFacultyId(), config.getDonGiaMotTC());
            }
        }

        int totalCredits = 0;
        Integer pricePerCredit = null;
        BigDecimal grossFee = BigDecimal.ZERO;
        BigDecimal discount = BigDecimal.ZERO;
        BigDecimal amountDue = BigDecimal.ZERO;
        for (ClassSection section : sections) {
            Course course = courseRepo.findById(section.getMaMH())
                    .orElseThrow(() -> new IllegalStateException("Không tìm thấy môn học khi đồng bộ học phí"));
            int credits = course.getSoTinChi() == null ? 0 : course.getSoTinChi();
            totalCredits += credits;
            Integer coursePrice = course.getFacultyId() == null
                    ? null : priceByFaculty.get(course.getFacultyId());
            if (coursePrice == null && student.getFaculty() != null
                    && student.getFaculty().getId() != null) {
                coursePrice = priceByFaculty.get(student.getFaculty().getId());
            }
            if (coursePrice == null && !priceByFaculty.isEmpty()) {
                coursePrice = priceByFaculty.values().iterator().next();
            }
            if (coursePrice == null || coursePrice <= 0) coursePrice = 500_000;
            if (pricePerCredit == null) pricePerCredit = coursePrice;

            BigDecimal courseGrossFee = BigDecimal.valueOf(credits).multiply(BigDecimal.valueOf(coursePrice));
            BigDecimal courseNetFee = courseFeeService.calculate(student, section);
            grossFee = grossFee.add(courseGrossFee);
            amountDue = amountDue.add(courseNetFee);
            discount = discount.add(courseGrossFee.subtract(courseNetFee).max(BigDecimal.ZERO));
        }
        if (pricePerCredit == null || pricePerCredit <= 0) pricePerCredit = 500_000;

        SubsidyApplication approvedApplication = applicationRepo
                .findByMaSVAndTrangThaiOrderByNgayDuyetDesc(maSV, "approved")
                .stream()
                .filter(application -> application.getMaHK() == null || application.getMaHK().isBlank()
                        || maHK.equals(application.getMaHK()))
                .filter(application -> policyRepo.findByDienChinhSach(application.getDienChinhSach()).isPresent())
                .findFirst()
                .orElse(null);
        Tuition tuition = tuitionRepo.findByMaSVAndMaHK(maSV, maHK).orElseGet(Tuition::new);
        BigDecimal oldPaid = amountOrZero(tuition.getSoTienDaDong());
        BigDecimal oldWalletPaid = amountOrZero(tuition.getSoTienDaDongTrongVi());
        BigDecimal carriedBalance = amountOrZero(tuition.getSoDu());
        BigDecimal manualPaid = oldPaid.subtract(oldWalletPaid).max(BigDecimal.ZERO);
        BigDecimal walletPaid = registrations.stream()
                .map(Registration::getSoTienDaTru)
                .map(TuitionService::amountOrZero)
                .reduce(BigDecimal.ZERO, BigDecimal::add);
        BigDecimal directWalletPaid = amountOrZero(walletService.getTuitionPayments(maSV, maHK));
        BigDecimal totalWalletPaid = walletPaid.add(directWalletPaid);
        BigDecimal availablePayments = manualPaid.add(totalWalletPaid).add(carriedBalance);
        BigDecimal paid = availablePayments.min(amountDue);

        tuition.setMaSV(maSV);
        tuition.setMaHK(maHK);
        tuition.setSoTinChi(totalCredits);
        tuition.setHocPhiMotTC(BigDecimal.valueOf(pricePerCredit));
        tuition.setTongHocPhi(grossFee);
        tuition.setGiamTru(discount);
        tuition.setSoTienPhaiDong(amountDue);
        tuition.setSoTienDaDong(paid);
        tuition.setSoTienDaDongTrongVi(totalWalletPaid.min(paid));
        tuition.setSoDu(availablePayments.subtract(paid));
        tuition.setDienChinhSach(approvedApplication == null ? null : approvedApplication.getDienChinhSach());
        if (tuition.getHanDong() == null) tuition.setHanDong(LocalDate.now().plusMonths(3));
        tuition.setTrangThai(paid.compareTo(amountDue) >= 0 ? "paid"
                : paid.signum() > 0 ? "partial" : "unpaid");
        tuition.setThoiGianCapNhat(LocalDateTime.now());
        Tuition saved = tuitionRepo.save(tuition);
        updateStudentTuitionStatus(maSV);
        return saved;
    }

    @Transactional
    public SubsidyUpdate applyApprovedSubsidy(SubsidyApplication application, int discountPercent) {
        String maSV = application.getMaSV();
        Student student = studentRepo.findById(maSV)
                .orElseThrow(() -> new IllegalStateException("Không tìm thấy sinh viên khi áp dụng miễn giảm"));
        boolean allSemesters = application.getMaHK() == null || application.getMaHK().isBlank();
        int boundedPercent = Math.min(100, Math.max(0, discountPercent));
        BigDecimal refundedAmount = BigDecimal.ZERO;
        Map<String, List<Registration>> registrationsBySemester = new LinkedHashMap<>();
        List<Tuition> existingTuitions = tuitionRepo.findByMaSV(maSV).stream()
                .filter(tuition -> allSemesters || application.getMaHK().equals(tuition.getMaHK()))
                .toList();

        for (Tuition tuition : existingTuitions) {
            BigDecimal walletOverhang = amountOrZero(tuition.getSoTienDaDongTrongVi())
                    .subtract(amountOrZero(tuition.getSoTienDaDong())).max(BigDecimal.ZERO);
            BigDecimal balance = amountOrZero(tuition.getSoDu());
            BigDecimal duplicateWalletBalance = balance.min(walletOverhang);
            if (duplicateWalletBalance.signum() > 0) {
                tuition.setSoDu(balance.subtract(duplicateWalletBalance));
                tuitionRepo.save(tuition);
            }
        }

        for (Registration registration : registrationRepo.findByMaSV(maSV)) {
            if (!allSemesters && !application.getMaHK().equals(registration.getMaHK())) continue;
            if (registration.getMaHK() == null || registration.getMaHK().isBlank()) continue;

            ClassSection section = classSectionRepo.findById(registration.getMaLHP())
                    .orElseThrow(() -> new IllegalStateException(
                            "Không thể áp dụng miễn giảm vì có đăng ký thiếu lớp học phần"));
            BigDecimal chargedAmount = amountOrZero(registration.getSoTienDaTru());
            BigDecimal discountedAmount = courseFeeService.calculate(student, section);
            if (chargedAmount.compareTo(discountedAmount) > 0) {
                BigDecimal refund = chargedAmount.subtract(discountedAmount);
                boolean credited = walletService.refundSubsidy(maSV, refund, registration.getMaHK(),
                        "SUB-" + application.getId() + "-REG-" + registration.getId());
                if (credited) refundedAmount = refundedAmount.add(refund);
                registration.setSoTienDaTru(discountedAmount);
                registrationRepo.save(registration);
            }
            registrationsBySemester.computeIfAbsent(registration.getMaHK(), ignored -> new ArrayList<>())
                    .add(registration);
        }

        Set<String> semesters = new LinkedHashSet<>(registrationsBySemester.keySet());
        existingTuitions.stream()
                .map(Tuition::getMaHK)
                .filter(Objects::nonNull)
                .filter(semester -> !semester.isBlank())
                .forEach(semesters::add);

        int appliedTo = 0;
        for (String maHK : semesters) {
            List<Registration> semesterRegistrations = registrationsBySemester.getOrDefault(maHK, List.of());
            if (!semesterRegistrations.isEmpty()) {
                Tuition existingTuition = tuitionRepo.findByMaSVAndMaHK(maSV, maHK).orElse(null);
                if (existingTuition != null) {
                    BigDecimal oldPaid = amountOrZero(existingTuition.getSoTienDaDong());
                    BigDecimal oldWalletPaid = amountOrZero(existingTuition.getSoTienDaDongTrongVi());
                    BigDecimal manualPaid = oldPaid.subtract(oldWalletPaid).max(BigDecimal.ZERO);
                    BigDecimal manualBalance = amountOrZero(existingTuition.getSoDu());
                    existingTuition.setSoTienDaDong(manualPaid);
                    existingTuition.setSoTienDaDongTrongVi(BigDecimal.ZERO);
                    existingTuition.setSoDu(manualBalance);
                    tuitionRepo.save(existingTuition);
                }

                Tuition synchronizedTuition = synchronizeStudentSemester(maSV, maHK);
                BigDecimal surplus = amountOrZero(synchronizedTuition.getSoDu());
                if (surplus.signum() > 0) {
                    boolean credited = walletService.refundSubsidy(maSV, surplus, maHK,
                            "SUB-" + application.getId() + "-TUITION-" + synchronizedTuition.getId());
                    if (credited) refundedAmount = refundedAmount.add(surplus);
                    synchronizedTuition.setSoDu(BigDecimal.ZERO);
                    synchronizedTuition.setThoiGianCapNhat(LocalDateTime.now());
                    tuitionRepo.save(synchronizedTuition);
                }
                appliedTo++;
                continue;
            }

            Tuition tuition = existingTuitions.stream()
                    .filter(item -> maHK.equals(item.getMaHK()))
                    .findFirst()
                    .orElse(null);
            if (tuition == null || tuition.getTongHocPhi() == null) continue;

            BigDecimal grossFee = tuition.getTongHocPhi();
            BigDecimal discount = grossFee.multiply(BigDecimal.valueOf(boundedPercent))
                    .divide(BigDecimal.valueOf(100), 0, RoundingMode.HALF_UP);
            BigDecimal amountDue = grossFee.subtract(discount).max(BigDecimal.ZERO);
            BigDecimal availablePayments = amountOrZero(tuition.getSoTienDaDong())
                    .add(amountOrZero(tuition.getSoDu()));
            BigDecimal paid = availablePayments.min(amountDue);
            BigDecimal surplus = availablePayments.subtract(paid).max(BigDecimal.ZERO);

            tuition.setGiamTru(discount);
            tuition.setSoTienPhaiDong(amountDue);
            tuition.setSoTienDaDong(paid);
            tuition.setSoTienDaDongTrongVi(amountOrZero(tuition.getSoTienDaDongTrongVi()).min(paid));
            tuition.setDienChinhSach(application.getDienChinhSach());
            tuition.setSoDu(BigDecimal.ZERO);
            tuition.setTrangThai(paid.compareTo(amountDue) >= 0 ? "paid"
                    : paid.signum() > 0 ? "partial" : "unpaid");
            tuition.setThoiGianCapNhat(LocalDateTime.now());
            tuitionRepo.save(tuition);

            if (surplus.signum() > 0 && walletService.refundSubsidy(maSV, surplus, maHK,
                    "SUB-" + application.getId() + "-TUITION-" + tuition.getId())) {
                refundedAmount = refundedAmount.add(surplus);
            }
            appliedTo++;
        }

        updateStudentTuitionStatus(maSV);
        return new SubsidyUpdate(appliedTo, refundedAmount);
    }

    private void updateStudentTuitionStatus(String maSV) {
        List<Tuition> tuitions = tuitionRepo.findByMaSV(maSV);
        if (tuitions.isEmpty()) return;

        studentRepo.findById(maSV).ifPresent(student -> {
            boolean allPaid = tuitions.stream().allMatch(t -> "paid".equalsIgnoreCase(t.getTrangThai()));
            boolean anyPaid = tuitions.stream().anyMatch(t ->
                    "paid".equalsIgnoreCase(t.getTrangThai()) || "partial".equalsIgnoreCase(t.getTrangThai()));
            student.setTrangThaiHocPhi(allPaid ? "paid" : anyPaid ? "partial" : "unpaid");
            studentRepo.save(student);
        });
    }

    private static BigDecimal amountOrZero(BigDecimal amount) {
        return amount == null ? BigDecimal.ZERO : amount;
    }

    public record SubsidyUpdate(int appliedTo, BigDecimal refundedAmount) {}

    private record StudentSemester(String maSV, String maHK) {}
}
