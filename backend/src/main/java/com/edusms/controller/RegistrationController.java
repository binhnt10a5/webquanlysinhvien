package com.edusms.controller;

import com.edusms.dto.ApiResponse;
import com.edusms.entity.*;
import com.edusms.repository.*;
import com.edusms.service.CourseFeeService;
import com.edusms.service.TuitionService;
import com.edusms.service.WalletService;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.http.ResponseEntity;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.*;
import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.ZoneId;
import java.time.format.DateTimeParseException;
import java.util.*;

@RestController
@RequestMapping("/api/registrations")
public class RegistrationController {
    private final RegistrationRepository registrationRepo;
    private final ClassSectionRepository classSectionRepo;
    private final StudentRepository studentRepo;
    private final UserRepository userRepo;
    private final SemesterRepository semesterRepo;
    private final StudentWalletRepository walletRepo;
    private final WalletTransactionRepository walletTransactionRepo;
    private final CourseFeeService courseFeeService;
    private final TuitionService tuitionService;
    private final WalletService walletService;
    private final CourseRepository courseRepo;
    private final GradeRepository gradeRepo;
    private final MajorRepository majorRepo;

    private static final BigDecimal MINIMUM_REMAINING_BALANCE = BigDecimal.valueOf(200);

    public RegistrationController(RegistrationRepository r, ClassSectionRepository cs,
                                   StudentRepository s, UserRepository u,
                                   SemesterRepository semesters, StudentWalletRepository wallets,
                                   WalletTransactionRepository walletTransactions,
                                   CourseFeeService courseFeeService, WalletService walletService,
                                   TuitionService tuitionService,
                                   CourseRepository courses, GradeRepository grades,
                                   MajorRepository majors) {
        this.registrationRepo = r;
        this.classSectionRepo = cs;
        this.studentRepo = s;
        this.userRepo = u;
        this.semesterRepo = semesters;
        this.walletRepo = wallets;
        this.walletTransactionRepo = walletTransactions;
        this.courseFeeService = courseFeeService;
        this.tuitionService = tuitionService;
        this.walletService = walletService;
        this.courseRepo = courses;
        this.gradeRepo = grades;
        this.majorRepo = majors;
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
    @PreAuthorize("hasAnyRole('STUDENT', 'TRAINING', 'HEAD', 'ADMIN')")
    public ResponseEntity<?> getByStudent(@PathVariable String maSV) {
        var userOpt = userRepo.findByUsername(currentUsername());
        if (userOpt.isEmpty()) return ResponseEntity.status(404).body(ApiResponse.error("Không tìm thấy người dùng"));
        User user = userOpt.get();
        if (user.getRole() == User.Role.STUDENT && !Objects.equals(user.getRefId(), maSV)) {
            return ResponseEntity.status(403).body(ApiResponse.error("Bạn không có quyền xem đăng ký của sinh viên khác"));
        }
        List<Registration> regs = registrationRepo.findByMaSV(maSV);
        return ResponseEntity.ok(ApiResponse.ok(regs));
    }

    // ─── GET: By class section ─────────────────────────────────────────────
    @GetMapping("/class/{maLHP}")
    @PreAuthorize("hasAnyRole('TEACHER', 'HEAD', 'TRAINING', 'ADMIN')")
    public ResponseEntity<?> getByClass(@PathVariable String maLHP) {
        List<Registration> regs = registrationRepo.findByMaLHP(maLHP);
        return ResponseEntity.ok(ApiResponse.ok(regs));
    }

    // ─── POST: Register ───────────────────────────────────────────────────
    @PostMapping
    @PreAuthorize("hasRole('STUDENT')")
    @Transactional
    public ResponseEntity<?> register(@RequestBody Map<String, String> body) {
        String maLHP = body.get("maLHP");
        if (maLHP == null || maLHP.isBlank()) {
            return ResponseEntity.badRequest().body(ApiResponse.error("Thiếu mã lớp học phần"));
        }
        var userOpt = userRepo.findByUsername(currentUsername());
        if (userOpt.isEmpty() || userOpt.get().getRefId() == null || userOpt.get().getRefId().isBlank()) {
            return ResponseEntity.status(404).body(ApiResponse.error("Không tìm thấy sinh viên của tài khoản"));
        }
        return registerForStudent(userOpt.get().getRefId(), maLHP, false);
    }

    @PostMapping("/on-behalf")
    @PreAuthorize("hasAnyRole('TRAINING', 'ADMIN')")
    @Transactional
    public ResponseEntity<?> registerOnBehalf(@RequestBody Map<String, String> body) {
        String maSV = body.get("maSV");
        String maLHP = body.get("maLHP");
        if (maSV == null || maSV.isBlank() || maLHP == null || maLHP.isBlank()) {
            return ResponseEntity.badRequest().body(ApiResponse.error("Cần mã sinh viên và mã lớp học phần"));
        }
        return registerForStudent(maSV, maLHP, true);
    }

    @GetMapping("/fee/{maLHP}")
    @PreAuthorize("hasRole('STUDENT')")
    @Transactional
    public ResponseEntity<?> getCourseFee(@PathVariable String maLHP) {
        User user = userRepo.findByUsername(currentUsername()).orElse(null);
        if (user == null || user.getRefId() == null) {
            return ResponseEntity.status(404).body(ApiResponse.error("Không tìm thấy sinh viên của tài khoản"));
        }
        Optional<ClassSection> section = classSectionRepo.findById(maLHP);
        Optional<Student> student = studentRepo.findById(user.getRefId());
        if (section.isEmpty() || student.isEmpty()) {
            return ResponseEntity.status(404).body(ApiResponse.error("Không tìm thấy lớp học phần hoặc sinh viên"));
        }
        try {
            return ResponseEntity.ok(ApiResponse.ok(Map.of("maLHP", maLHP,
                    "soTien", courseFeeService.calculate(student.get(), section.get()),
                    "soDuToiThieuSauDangKy", MINIMUM_REMAINING_BALANCE)));
        } catch (IllegalStateException e) {
            return ResponseEntity.status(409).body(ApiResponse.error(e.getMessage()));
        }
    }

    private ResponseEntity<?> registerForStudent(String maSV, String maLHP, boolean staffOverride) {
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
        Course course = courseRepo.findById(newSection.getMaMH()).orElse(null);
        if (course == null) {
            return ResponseEntity.status(409).body(ApiResponse.error("Môn học của lớp chưa được cấu hình"));
        }
        String eligibilityError = eligibilityError(student, newSection, course);
        if (eligibilityError != null) {
            return ResponseEntity.status(409).body(ApiResponse.error(eligibilityError));
        }

        // 3. Kiểm tra trạng thái và thời hạn đăng ký ở backend
        var semesterOpt = semesterRepo.findByCode(newSection.getMaHK());
        if (semesterOpt.isEmpty()) {
            return ResponseEntity.status(409).body(ApiResponse.error("Không tìm thấy học kỳ của lớp học phần"));
        }
        Semester semester = semesterOpt.get();
        if (semester.getKhoaHoc() != null && student.getKhoaHoc() != null
                && !semester.getKhoaHoc().equals(student.getKhoaHoc())) {
            return ResponseEntity.status(409).body(ApiResponse.error(
                    "Học kỳ này dành cho khóa K" + semester.getKhoaHoc()
                            + ", sinh viên thuộc khóa K" + student.getKhoaHoc()));
        }
        if (!staffOverride) {
            if (Boolean.TRUE.equals(semester.getRegistrationLocked())) {
                return ResponseEntity.status(409).body(ApiResponse.error("Đăng ký học phần đang bị khóa"));
            }
            String windowError = registrationWindowError(semester);
            if (windowError != null) {
                return ResponseEntity.status(409).body(ApiResponse.error(windowError));
            }
        }

        if (registrationRepo.existsByMaSVAndMaLHP(maSV, maLHP)) {
            return ResponseEntity.status(409).body(ApiResponse.error("Bạn đã đăng ký lớp học phần này rồi"));
        }

        long currentCount = registrationRepo.countByMaLHP(maLHP);
        int maxSize = newSection.getSiSoToiDa() != null ? newSection.getSiSoToiDa() : 40;
        if (currentCount >= maxSize) {
            return ResponseEntity.status(409).body(ApiResponse.error("Lớp học phần đã đầy (" + currentCount + "/" + maxSize + ")"));
        }

        if (newSection.getKhoaHoc() != null && student.getKhoaHoc() != null
                && !newSection.getKhoaHoc().equals(student.getKhoaHoc())) {
            return ResponseEntity.status(409).body(ApiResponse.error(
                "Lớp học phần này dành cho khóa K" + newSection.getKhoaHoc()
                + ", bạn thuộc khóa K" + student.getKhoaHoc()));
        }

        List<Registration> existingRegs = registrationRepo.findByMaSV(maSV);
        List<ClassSection> registeredSections = new ArrayList<>();
        boolean alreadyRegisteredCourse = false;
        for (Registration reg : existingRegs) {
            if (Objects.equals(reg.getMaHK(), newSection.getMaHK())
                    && Objects.equals(reg.getMaMH(), newSection.getMaMH())) {
                alreadyRegisteredCourse = true;
            }
            Optional<ClassSection> registeredSection = classSectionRepo.findById(reg.getMaLHP())
                    .filter(section -> Objects.equals(section.getMaHK(), newSection.getMaHK()));
            if (registeredSection.isPresent()) {
                ClassSection section = registeredSection.get();
                registeredSections.add(section);
                if (Objects.equals(section.getMaMH(), newSection.getMaMH())) {
                    alreadyRegisteredCourse = true;
                }
            }
        }
        if (alreadyRegisteredCourse) {
            return ResponseEntity.status(409).body(ApiResponse.error(
                    "Bạn đã đăng ký môn học này trong học kỳ hiện tại"));
        }

        String conflictDetail = checkScheduleConflict(newSection, registeredSections);
        if (conflictDetail != null) {
            return ResponseEntity.status(409).body(ApiResponse.error(
                "❌ Trùng lịch học! " + conflictDetail
            ));
        }

        BigDecimal courseFee;
        try {
            courseFee = courseFeeService.calculate(student, newSection);
        } catch (IllegalStateException e) {
            return ResponseEntity.status(409).body(ApiResponse.error(e.getMessage()));
        }
        walletService.getOrCreateWallet(maSV);
        StudentWallet wallet = walletRepo.findByMaSVForUpdate(maSV)
                .orElseThrow(() -> new IllegalStateException("Không thể khởi tạo ví sinh viên"));
        BigDecimal balance = wallet.getBalance() == null ? BigDecimal.ZERO : wallet.getBalance();
        BigDecimal requiredBalance = courseFee.add(MINIMUM_REMAINING_BALANCE);
        if (balance.compareTo(requiredBalance) < 0) {
            return ResponseEntity.status(409).body(ApiResponse.error(
                    "Ví chưa đủ tiền. Môn học cần " + courseFee.toPlainString()
                            + "đ và phải còn tối thiểu 200đ sau đăng ký; số dư hiện tại "
                            + balance.toPlainString() + "đ. Vui lòng nạp qua VNPay."));
        }

        wallet.setBalance(balance.subtract(courseFee));
        walletRepo.save(wallet);
        Registration registration = Registration.builder()
                .maSV(maSV)
                .maLHP(maLHP)
                .maMH(newSection.getMaMH())
                .maHK(newSection.getMaHK())
                .ngayDangKy(LocalDate.now(ZoneId.of("Asia/Ho_Chi_Minh")).toString())
                .soTienDaTru(courseFee)
                .build();
        Registration saved = registrationRepo.save(registration);
        walletTransactionRepo.save(WalletTransaction.builder()
                .maSV(maSV)
                .type("COURSE_CHARGE")
                .amount(courseFee)
                .maHK(newSection.getMaHK())
                .maLHP(maLHP)
                .referenceId("REG-" + saved.getId())
                .build());
        tuitionService.synchronizeStudentSemester(maSV, newSection.getMaHK());

        return ResponseEntity.ok(ApiResponse.ok("Đăng ký thành công, đã trừ "
                + courseFee.toPlainString() + "đ khỏi ví", saved));
    }

    // ─── DELETE: Cancel registration ───────────────────────────────────────
    @DeleteMapping("/{id}")
    @PreAuthorize("hasRole('STUDENT')")
    @Transactional
    public ResponseEntity<?> cancel(@PathVariable Long id) {
        String maSV = userRepo.findByUsername(currentUsername())
                .map(User::getRefId).orElse(null);
        if (maSV == null || maSV.isBlank()) {
            return ResponseEntity.status(404).body(ApiResponse.error("Không tìm thấy sinh viên của tài khoản"));
        }
        Optional<Registration> registrationOpt = registrationRepo.findById(id);
        if (registrationOpt.isEmpty() || !maSV.equals(registrationOpt.get().getMaSV())) {
            return ResponseEntity.status(404).body(ApiResponse.error("Không tìm thấy đăng ký"));
        }
        Registration registration = registrationOpt.get();
        var sectionOpt = classSectionRepo.findById(registration.getMaLHP());
        if (sectionOpt.isEmpty()) {
            return ResponseEntity.status(409).body(ApiResponse.error("Không xác định được lớp học phần để kiểm tra quyền hủy"));
        }
        var semesterOpt = semesterRepo.findByCode(sectionOpt.get().getMaHK());
        if (semesterOpt.isEmpty()) {
            return ResponseEntity.status(409).body(ApiResponse.error("Không tìm thấy học kỳ của lớp học phần"));
        }
        Semester semester = semesterOpt.get();
        if (Boolean.TRUE.equals(semester.getRegistrationLocked())) {
            return ResponseEntity.status(409).body(ApiResponse.error("Đăng ký học phần đang bị khóa, không thể hủy"));
        }
        String windowError = registrationWindowError(semester);
        if (windowError != null) {
            return ResponseEntity.status(409).body(ApiResponse.error(windowError));
        }
        BigDecimal refund = registration.getSoTienDaTru() == null
                ? BigDecimal.ZERO : registration.getSoTienDaTru();
        if (refund.signum() > 0) {
            walletService.getOrCreateWallet(maSV);
            StudentWallet wallet = walletRepo.findByMaSVForUpdate(maSV)
                    .orElseThrow(() -> new IllegalStateException("Không thể khởi tạo ví sinh viên"));
            BigDecimal balance = wallet.getBalance() == null ? BigDecimal.ZERO : wallet.getBalance();
            wallet.setBalance(balance.add(refund));
            walletRepo.save(wallet);
            walletTransactionRepo.save(WalletTransaction.builder()
                    .maSV(maSV)
                    .type("COURSE_REFUND")
                    .amount(refund)
                    .maHK(registration.getMaHK())
                    .maLHP(registration.getMaLHP())
                    .referenceId("CANCEL-" + registration.getId())
                    .build());
        }
        registrationRepo.delete(registration);
        registrationRepo.flush();
        tuitionService.synchronizeStudentSemester(maSV, registration.getMaHK());
        return ResponseEntity.ok(ApiResponse.ok("Hủy đăng ký thành công, hoàn "
                + refund.toPlainString() + "đ vào ví", null));
    }

    private String registrationWindowError(Semester semester) {
        String startValue = semester.getRegistrationStart();
        String endValue = semester.getRegistrationEnd();
        if (startValue == null || startValue.isBlank() || endValue == null || endValue.isBlank()) {
            return "Học kỳ chưa được cấu hình thời hạn đăng ký";
        }
        try {
            LocalDate today = LocalDate.now(ZoneId.of("Asia/Ho_Chi_Minh"));
            LocalDate start = LocalDate.parse(startValue);
            LocalDate end = LocalDate.parse(endValue);
            if (end.isBefore(start)) return "Thời hạn đăng ký học phần được cấu hình không hợp lệ";
            if (today.isBefore(start) || today.isAfter(end)) return "Ngoài thời hạn đăng ký học phần";
            return null;
        } catch (DateTimeParseException e) {
            return "Học kỳ chưa được cấu hình thời hạn đăng ký hợp lệ";
        }
    }

    private String currentUsername() {
        return (String) SecurityContextHolder.getContext().getAuthentication().getPrincipal();
    }

    private String eligibilityError(Student student, ClassSection section, Course course) {
        Long studentFacultyId = student.getFaculty() == null ? null : student.getFaculty().getId();
        Long requiredFacultyId = course.getFacultyId();
        if (section.getFacultyId() != null) {
            requiredFacultyId = section.getFacultyId().longValue();
        }
        if (requiredFacultyId != null && !requiredFacultyId.equals(studentFacultyId)) {
            return "Lớp học phần không thuộc khoa của sinh viên";
        }

        String requiredMajor = section.getMaNganh();
        if (requiredMajor == null || requiredMajor.isBlank()) {
            requiredMajor = course.getMaNganh();
        }
        if (requiredMajor != null && !requiredMajor.isBlank() && !"*".equals(requiredMajor.trim())
                && !isMajorEligible(student, requiredMajor.trim())) {
            return "Lớp học phần không dành cho ngành của sinh viên";
        }

        String prerequisiteCodes = course.getHocPhanTienQuyet();
        if (prerequisiteCodes != null && !prerequisiteCodes.isBlank()) {
            for (String code : prerequisiteCodes.split("[,;|]")) {
                String prerequisite = code.trim();
                if (!prerequisite.isEmpty() && !hasPassedPrerequisite(student.getMaSV(), prerequisite,
                        section.getMaHK())) {
                    return "Chưa đạt học phần tiên quyết " + prerequisite;
                }
            }
        }
        return null;
    }

    private boolean isMajorEligible(Student student, String requiredMajorCode) {
        Optional<Major> requiredMajor = majorRepo.findByMaNganh(requiredMajorCode);
        if (requiredMajor.isEmpty()) return false;
        Major major = requiredMajor.get();
        if (student.getMajorId() != null && student.getMajorId().equals(major.getId())) return true;
        String studentMajorName = student.getNganh();
        return studentMajorName != null
                && (requiredMajorCode.equalsIgnoreCase(studentMajorName.trim())
                || major.getTenNganh() != null
                && major.getTenNganh().equalsIgnoreCase(studentMajorName.trim()));
    }

    private boolean hasPassedPrerequisite(String maSV, String courseCode, String targetSemester) {
        for (Grade grade : gradeRepo.findByMaSV(maSV)) {
            if (grade.getDiemTongKet() == null || grade.getDiemTongKet() < 5.0) continue;
            Optional<ClassSection> section = classSectionRepo.findById(grade.getMaLHP());
            if (section.isPresent()
                    && !Objects.equals(section.get().getMaHK(), targetSemester)
                    && courseCode.equalsIgnoreCase(section.get().getMaMH())) {
                return true;
            }
        }
        return false;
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

        Integer newDay = parseDayIndex(newThu);
        int[] newRange = parsePeriodRange(newTiet);
        if (newDay == null || newRange == null) {
            return "Lịch học của lớp " + newSection.getMaLHP() + " chưa được cấu hình đúng định dạng";
        }

        for (ClassSection regSec : registeredSections) {
            String regThu = regSec.getThu();
            String regTiet = regSec.getTietHoc();
            if (regThu == null || regThu.isBlank() || regTiet == null || regTiet.isBlank()) {
                continue;
            }

            // Cùng thứ?
            Integer registeredDay = parseDayIndex(regThu);
            int[] regRange = parsePeriodRange(regTiet);
            if (registeredDay == null || regRange == null) {
                return "Lịch học của lớp " + regSec.getMaLHP() + " chưa được cấu hình đúng định dạng";
            }
            if (!newDay.equals(registeredDay)) {
                continue;
            }

            // Cùng thứ → kiểm tra trùng tiết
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

    private Integer parseDayIndex(String thu) {
        if (thu == null || thu.isBlank()) return null;
        String normalized = thu.trim().toLowerCase(Locale.ROOT);
        if (normalized.contains("chủ nhật") || "cn".equals(normalized)) return 8;
        String digits = normalized.replaceAll("\\D", "");
        if (digits.isEmpty()) return null;
        try {
            int day = Integer.parseInt(digits);
            return day >= 2 && day <= 8 ? day : null;
        } catch (NumberFormatException e) {
            return null;
        }
    }

    /**
     * Parse chuỗi tiết học như "1-3", "4-6", "7-9" thành mảng [start, end].
     * @return int[2] hoặc null nếu parse thất bại.
     */
    private int[] parsePeriodRange(String tietHoc) {
        if (tietHoc == null || tietHoc.isBlank()) return null;
        try {
            String normalized = tietHoc.trim().replaceFirst("(?i)^t\\s*(?=\\d)", "")
                    .replaceAll("\\s+", "");
            String[] parts = normalized.split("-", -1);
            if (parts.length == 1) {
                int single = Integer.parseInt(parts[0].trim());
                return new int[]{single, single};
            }
            if (parts.length == 2) {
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
