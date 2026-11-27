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
        for (Registration registration : registrationRepo.findByMaSV(maSV)) {
            String semester = registration.getMaHK();
            if (semester == null || semester.isBlank()) continue;
            if (!allSemesters && !application.getMaHK().equals(semester)) continue;
            registrationsBySemester.computeIfAbsent(semester, ignored -> new ArrayList<>()).add(registration);
        }
        List<Tuition> existingTuitions = tuitionRepo.findByMaSV(maSV).stream()
                .filter(t -> allSemesters || application.getMaHK().equals(t.getMaHK())).toList();
        Set<String> semesters = new LinkedHashSet<>(registrationsBySemester.keySet());
        existingTuitions.stream().map(Tuition::getMaHK).filter(Objects::nonNull)
                .filter(hk -> !hk.isBlank()).forEach(semesters::add);

        int appliedTo = 0;
        for (String maHK : semesters) {
            List<Registration> registrations = registrationsBySemester.getOrDefault(maHK, List.of());
            Tuition tuition = existingTuitions.stream().filter(t -> maHK.equals(t.getMaHK()))
                    .findFirst().orElse(null);
            BigDecimal directPaid = amountOrZero(walletService.getTuitionPayments(maSV, maHK));
            BigDecimal walletPaid;
            BigDecimal available;
            BigDecimal due;

            if (!registrations.isEmpty()) {
                BigDecimal registrationPaid = registrations.stream().map(Registration::getSoTienDaTru)
                        .map(TuitionService::amountOrZero).reduce(BigDecimal.ZERO, BigDecimal::add);
                walletPaid = registrationPaid.add(directPaid);
                if (tuition != null) {
                    BigDecimal oldPaid = amountOrZero(tuition.getSoTienDaDong());
                    BigDecimal recordedWallet = amountOrZero(tuition.getSoTienDaDongTrongVi()).min(oldPaid);
                    BigDecimal manualPaid = oldPaid.subtract(recordedWallet).max(BigDecimal.ZERO);
                    // A previously synchronized surplus may already include wallet charges.
                    BigDecimal duplicateBalance = walletPaid.subtract(recordedWallet).max(BigDecimal.ZERO);
                    BigDecimal manualBalance = amountOrZero(tuition.getSoDu())
                            .subtract(duplicateBalance).max(BigDecimal.ZERO);
                    tuition.setSoTienDaDong(manualPaid);
                    tuition.setSoTienDaDongTrongVi(BigDecimal.ZERO);
                    tuition.setSoDu(manualBalance);
                    tuitionRepo.save(tuition);
                }
                tuition = synchronizeStudentSemester(maSV, maHK);
                due = amountOrZero(tuition.getSoTienPhaiDong());
                available = amountOrZero(tuition.getSoTienDaDong()).add(amountOrZero(tuition.getSoDu()));
            } else {
                if (tuition == null || tuition.getTongHocPhi() == null) continue;
                BigDecimal gross = tuition.getTongHocPhi();
                BigDecimal discount = gross.multiply(BigDecimal.valueOf(boundedPercent))
                        .divide(BigDecimal.valueOf(100), 0, RoundingMode.HALF_UP);
                due = gross.subtract(discount).max(BigDecimal.ZERO);
                available = amountOrZero(tuition.getSoTienDaDong()).add(amountOrZero(tuition.getSoDu()));
                walletPaid = amountOrZero(tuition.getSoTienDaDongTrongVi()).min(available);
                tuition.setGiamTru(discount);
                tuition.setSoTienPhaiDong(due);
            }

            // Only the excess for this semester is refundable, not the entire discount.
            BigDecimal surplus = available.subtract(due).max(BigDecimal.ZERO);
            BigDecimal remaining = surplus;
            tuition.setSoDu(BigDecimal.ZERO);
            tuition.setDienChinhSach(application.getDienChinhSach());
            tuitionRepo.save(tuition); // Clear surplus before any wallet legacy migration.
            for (Registration registration : registrations) {
                if (remaining.signum() <= 0) break;
                ClassSection section = classSectionRepo.findById(registration.getMaLHP()).orElseThrow();
                BigDecimal charged = amountOrZero(registration.getSoTienDaTru());
                BigDecimal refund = charged.subtract(courseFeeService.calculate(student, section))
                        .max(BigDecimal.ZERO).min(remaining);
                if (refund.signum() <= 0) continue;
                registration.setSoTienDaTru(charged.subtract(refund));
                registrationRepo.save(registration);
                remaining = remaining.subtract(refund);
                walletPaid = walletPaid.subtract(refund).max(BigDecimal.ZERO);
            }
            // Direct wallet payments have their own ledger entry: subtract these refunds
            // when synchronizing again, without subtracting registration refunds twice.
            BigDecimal directRefund = remaining.min(directPaid).min(walletPaid);
            if (directRefund.signum() > 0) {
                remaining = remaining.subtract(directRefund);
                walletPaid = walletPaid.subtract(directRefund);
            }
            // One wallet credit for the entire semester. The direct-payment component
            // is retained in the reference for later reconciliation; registration
            // allocations above are internal only (needed for course cancellation).
            if (surplus.signum() > 0) {
                creditSubsidy(maSV, surplus, maHK, "SUB-" + application.getId()
                        + "-SEM-" + tuition.getId() + "-DIR-" + directRefund.toBigIntegerExact());
            }
            BigDecimal paid = available.subtract(surplus).min(due);
            tuition.setSoTienDaDong(paid);
            tuition.setSoTienDaDongTrongVi(walletPaid.min(paid));
            tuition.setTrangThai(paid.compareTo(due) >= 0 ? "paid" : paid.signum() > 0 ? "partial" : "unpaid");
            tuition.setThoiGianCapNhat(LocalDateTime.now());
            tuitionRepo.save(tuition);
            refundedAmount = refundedAmount.add(surplus);
            appliedTo++;
        }

        updateStudentTuitionStatus(maSV);
        return new SubsidyUpdate(appliedTo, refundedAmount);
    }

    private void creditSubsidy(String maSV, BigDecimal amount, String maHK, String reference) {
        if (!walletService.refundSubsidy(maSV, amount, maHK, reference)) {
            throw new IllegalStateException("Khoản hoàn miễn giảm đã được xử lý");
        }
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
