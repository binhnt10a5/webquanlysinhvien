package com.edusms.controller;

import com.edusms.entity.*;
import com.edusms.repository.*;
import com.edusms.service.CourseFeeService;
import com.edusms.service.TuitionService;
import com.edusms.service.WalletService;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.http.ResponseEntity;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.context.SecurityContextHolder;

import java.time.LocalDate;
import java.time.ZoneId;
import java.util.List;
import java.util.Map;
import java.util.Optional;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.*;

class RegistrationControllerTest {
    private RegistrationRepository registrationRepo;
    private ClassSectionRepository classSectionRepo;
    private StudentRepository studentRepo;
    private UserRepository userRepo;
    private SemesterRepository semesterRepo;
    private StudentWalletRepository walletRepo;
    private WalletTransactionRepository walletTransactionRepo;
    private CourseRepository courseRepo;
    private GradeRepository gradeRepo;
    private MajorRepository majorRepo;
    private CourseFeeService courseFeeService;
    private WalletService walletService;
    private TuitionService tuitionService;
    private RegistrationController controller;

    @BeforeEach
    void setUp() {
        registrationRepo = mock(RegistrationRepository.class);
        classSectionRepo = mock(ClassSectionRepository.class);
        studentRepo = mock(StudentRepository.class);
        userRepo = mock(UserRepository.class);
        semesterRepo = mock(SemesterRepository.class);
        walletRepo = mock(StudentWalletRepository.class);
        walletTransactionRepo = mock(WalletTransactionRepository.class);
        courseRepo = mock(CourseRepository.class);
        gradeRepo = mock(GradeRepository.class);
        majorRepo = mock(MajorRepository.class);
        courseFeeService = mock(CourseFeeService.class);
        walletService = mock(WalletService.class);
        tuitionService = mock(TuitionService.class);
        controller = new RegistrationController(registrationRepo, classSectionRepo, studentRepo,
                userRepo, semesterRepo, walletRepo, walletTransactionRepo, courseFeeService, walletService,
                tuitionService,
                courseRepo, gradeRepo, majorRepo);

        SecurityContextHolder.getContext().setAuthentication(
                new UsernamePasswordAuthenticationToken("student-user", "password"));
        when(userRepo.findByUsername("student-user")).thenReturn(Optional.of(
                User.builder().username("student-user").role(User.Role.STUDENT).refId("SV-OWN").build()));
        when(studentRepo.findById("SV-OWN")).thenReturn(Optional.of(
                Student.builder().maSV("SV-OWN").build()));
        when(classSectionRepo.findById("LHP-1")).thenReturn(Optional.of(
                ClassSection.builder().maLHP("LHP-1").maMH("MH-1").maHK("HK-1")
                        .siSoToiDa(40).thu("Thứ 2").tietHoc("1-2").build()));
        when(semesterRepo.findByCode("HK-1")).thenReturn(Optional.of(openSemester()));
        when(courseRepo.findById("MH-1")).thenReturn(Optional.of(Course.builder().maMH("MH-1").build()));
        when(walletRepo.findByMaSVForUpdate("SV-OWN")).thenReturn(Optional.of(
                StudentWallet.builder().maSV("SV-OWN").balance(new java.math.BigDecimal("10000")).build()));
        when(walletRepo.save(any(StudentWallet.class))).thenAnswer(invocation -> invocation.getArgument(0));
        when(courseFeeService.calculate(any(Student.class), any(ClassSection.class)))
                .thenReturn(new java.math.BigDecimal("1000"));
        when(walletTransactionRepo.save(any(WalletTransaction.class)))
                .thenAnswer(invocation -> invocation.getArgument(0));
        when(registrationRepo.existsByMaSVAndMaLHP("SV-OWN", "LHP-1")).thenReturn(false);
        when(registrationRepo.countByMaLHP("LHP-1")).thenReturn(0L);
        when(registrationRepo.findByMaSV("SV-OWN")).thenReturn(List.of());
    }

    @AfterEach
    void tearDown() {
        SecurityContextHolder.clearContext();
    }

    @Test
    void registerUsesAuthenticatedStudentInsteadOfRequestStudentId() {
        when(registrationRepo.save(any(Registration.class)))
                .thenAnswer(invocation -> {
                    Registration saved = invocation.getArgument(0);
                    saved.setId(1L);
                    return saved;
                });

        ResponseEntity<?> response = controller.register(Map.of(
                "maSV", "SV-OTHER",
                "maLHP", "LHP-1"));

        assertEquals(200, response.getStatusCode().value());
        Registration saved = (Registration) ((com.edusms.dto.ApiResponse<?>) response.getBody()).getData();
        assertEquals("SV-OWN", saved.getMaSV());
        assertEquals("MH-1", saved.getMaMH());
        assertEquals("HK-1", saved.getMaHK());
    }

    @Test
    void registrationIsRejectedWhenTheSemesterIsLocked() {
        when(semesterRepo.findByCode("HK-1")).thenReturn(Optional.of(
                Semester.builder().code("HK-1").registrationStart(LocalDate.now(ZoneId.of("Asia/Ho_Chi_Minh")).toString())
                        .registrationEnd(LocalDate.now(ZoneId.of("Asia/Ho_Chi_Minh")).toString())
                        .registrationLocked(true).build()));

        ResponseEntity<?> response = controller.register(Map.of("maLHP", "LHP-1"));

        assertEquals(409, response.getStatusCode().value());
        verify(registrationRepo, never()).save(any(Registration.class));
    }

    @Test
    void registrationIsRejectedOutsideTheConfiguredWindow() {
        LocalDate yesterday = LocalDate.now(ZoneId.of("Asia/Ho_Chi_Minh")).minusDays(1);
        when(semesterRepo.findByCode("HK-1")).thenReturn(Optional.of(
                Semester.builder().code("HK-1").registrationStart(yesterday.minusDays(2).toString())
                        .registrationEnd(yesterday.toString()).registrationLocked(false).build()));

        ResponseEntity<?> response = controller.register(Map.of("maLHP", "LHP-1"));

        assertEquals(409, response.getStatusCode().value());
        verify(registrationRepo, never()).save(any(Registration.class));
    }

    @Test
    void registrationIsRejectedWhenWalletCannotCoverCourseAndMinimumBalance() {
        when(walletRepo.findByMaSVForUpdate("SV-OWN")).thenReturn(Optional.of(
                StudentWallet.builder().maSV("SV-OWN").balance(new java.math.BigDecimal("1199")).build()));

        ResponseEntity<?> response = controller.register(Map.of("maLHP", "LHP-1"));

        assertEquals(409, response.getStatusCode().value());
        verify(registrationRepo, never()).save(any(Registration.class));
    }

    @Test
    void registrationIsRejectedWhenTheStudentAlreadyRegisteredAnotherSectionOfTheCourse() {
        when(registrationRepo.findByMaSV("SV-OWN")).thenReturn(List.of(
                Registration.builder().maSV("SV-OWN").maLHP("LHP-OLD").build()));
        when(classSectionRepo.findById("LHP-OLD")).thenReturn(Optional.of(
                ClassSection.builder().maLHP("LHP-OLD").maMH("MH-1").maHK("HK-1").build()));

        ResponseEntity<?> response = controller.register(Map.of("maLHP", "LHP-1"));

        assertEquals(409, response.getStatusCode().value());
        verify(registrationRepo, never()).save(any(Registration.class));
        verify(walletRepo, never()).save(any(StudentWallet.class));
    }

    @Test
    void registrationIsRejectedWhenTheClassIsForAnotherMajor() {
        when(classSectionRepo.findById("LHP-1")).thenReturn(Optional.of(
                ClassSection.builder().maLHP("LHP-1").maMH("MH-1").maHK("HK-1")
                        .maNganh("CNTT").siSoToiDa(40).thu("Thứ 2").tietHoc("1-2").build()));
        when(majorRepo.findByMaNganh("CNTT")).thenReturn(Optional.of(
                Major.builder().id(7L).maNganh("CNTT").tenNganh("Công nghệ thông tin").build()));

        ResponseEntity<?> response = controller.register(Map.of("maLHP", "LHP-1"));

        assertEquals(409, response.getStatusCode().value());
        verify(registrationRepo, never()).save(any(Registration.class));
    }

    @Test
    void registrationIsRejectedWhenCoursePrerequisiteHasNotBeenPassed() {
        when(courseRepo.findById("MH-1")).thenReturn(Optional.of(
                Course.builder().maMH("MH-1").hocPhanTienQuyet("IT102").build()));
        when(gradeRepo.findByMaSV("SV-OWN")).thenReturn(List.of());

        ResponseEntity<?> response = controller.register(Map.of("maLHP", "LHP-1"));

        assertEquals(409, response.getStatusCode().value());
        verify(registrationRepo, never()).save(any(Registration.class));
    }

    @Test
    void scheduleConflictRecognizesPrefixedDayAndPeriodFormats() {
        when(classSectionRepo.findById("LHP-1")).thenReturn(Optional.of(
                ClassSection.builder().maLHP("LHP-1").maMH("MH-1").maHK("HK-1")
                        .siSoToiDa(40).thu("T2").tietHoc("T4-6").build()));
        when(registrationRepo.findByMaSV("SV-OWN")).thenReturn(List.of(
                Registration.builder().maSV("SV-OWN").maLHP("LHP-OLD").build()));
        when(classSectionRepo.findById("LHP-OLD")).thenReturn(Optional.of(
                ClassSection.builder().maLHP("LHP-OLD").maMH("MH-2").maHK("HK-1")
                        .thu("Thứ 2").tietHoc("4-6").build()));

        ResponseEntity<?> response = controller.register(Map.of("maLHP", "LHP-1"));

        assertEquals(409, response.getStatusCode().value());
        verify(registrationRepo, never()).save(any(Registration.class));
    }

    @Test
    void registrationDeductsCourseFeeAndKeepsMinimumBalance() {
        StudentWallet wallet = StudentWallet.builder().maSV("SV-OWN")
                .balance(new java.math.BigDecimal("1200")).build();
        when(walletRepo.findByMaSVForUpdate("SV-OWN")).thenReturn(Optional.of(wallet));
        when(registrationRepo.save(any(Registration.class))).thenAnswer(invocation -> {
            Registration saved = invocation.getArgument(0);
            saved.setId(12L);
            return saved;
        });

        ResponseEntity<?> response = controller.register(Map.of("maLHP", "LHP-1"));

        assertEquals(200, response.getStatusCode().value());
        assertEquals(new java.math.BigDecimal("200"), wallet.getBalance());
        verify(walletTransactionRepo).save(argThat(tx ->
                "COURSE_CHARGE".equals(tx.getType())
                        && new java.math.BigDecimal("1000").equals(tx.getAmount())
                        && "REG-12".equals(tx.getReferenceId())));
        verify(tuitionService).synchronizeStudentSemester("SV-OWN", "HK-1");
    }

    @Test
    void cancellingRegistrationRefundsTheOriginalCourseFee() {
        Registration registration = Registration.builder().id(21L).maSV("SV-OWN").maLHP("LHP-1")
                .maHK("HK-1").soTienDaTru(new java.math.BigDecimal("1000")).build();
        StudentWallet wallet = StudentWallet.builder().maSV("SV-OWN")
                .balance(new java.math.BigDecimal("200")).build();
        when(registrationRepo.findById(21L)).thenReturn(Optional.of(registration));
        when(walletRepo.findByMaSVForUpdate("SV-OWN")).thenReturn(Optional.of(wallet));

        ResponseEntity<?> response = controller.cancel(21L);

        assertEquals(200, response.getStatusCode().value());
        assertEquals(new java.math.BigDecimal("1200"), wallet.getBalance());
        verify(walletTransactionRepo).save(argThat(tx ->
                "COURSE_REFUND".equals(tx.getType())
                        && new java.math.BigDecimal("1000").equals(tx.getAmount())
                        && "CANCEL-21".equals(tx.getReferenceId())));
        verify(registrationRepo).delete(registration);
        verify(tuitionService).synchronizeStudentSemester("SV-OWN", "HK-1");
    }

    @Test
    void trainingCanRegisterOnBehalfWhenTheSemesterIsLocked() {
        when(semesterRepo.findByCode("HK-1")).thenReturn(Optional.of(
                Semester.builder().code("HK-1").registrationLocked(true).build()));
        when(registrationRepo.save(any(Registration.class))).thenAnswer(invocation -> {
            Registration saved = invocation.getArgument(0);
            saved.setId(22L);
            return saved;
        });

        ResponseEntity<?> response = controller.registerOnBehalf(Map.of("maSV", "SV-OWN", "maLHP", "LHP-1"));

        assertEquals(200, response.getStatusCode().value());
        verify(registrationRepo).save(any(Registration.class));
        verify(walletTransactionRepo).save(argThat(tx -> "COURSE_CHARGE".equals(tx.getType())));
    }

    private Semester openSemester() {
        String today = LocalDate.now(ZoneId.of("Asia/Ho_Chi_Minh")).toString();
        return Semester.builder().code("HK-1").registrationStart(today).registrationEnd(today)
                .registrationLocked(false).build();
    }
}
