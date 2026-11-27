package com.edusms.service;

import com.edusms.entity.*;
import com.edusms.repository.*;
import org.junit.jupiter.api.Test;

import java.math.BigDecimal;
import java.util.List;
import java.util.Optional;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.*;

class TuitionServiceTest {
    @Test
    void synchronizeSemesterKeepsExistingTuitionWithoutRegistrations() {
        TuitionRepository tuitionRepo = mock(TuitionRepository.class);
        RegistrationRepository registrationRepo = mock(RegistrationRepository.class);
        ClassSectionRepository classSectionRepo = mock(ClassSectionRepository.class);
        CourseRepository courseRepo = mock(CourseRepository.class);
        StudentRepository studentRepo = mock(StudentRepository.class);
        TuitionConfigRepository configRepo = mock(TuitionConfigRepository.class);
        SubsidyPolicyRepository policyRepo = mock(SubsidyPolicyRepository.class);
        SubsidyApplicationRepository applicationRepo = mock(SubsidyApplicationRepository.class);
        CourseFeeService courseFeeService = mock(CourseFeeService.class);
        WalletService walletService = mock(WalletService.class);
        TuitionService service = new TuitionService(tuitionRepo, registrationRepo, classSectionRepo,
                courseRepo, studentRepo, configRepo, policyRepo, applicationRepo, courseFeeService, walletService);
        Tuition existing = Tuition.builder().maSV("SV-1").maHK("HK-1").build();

        when(classSectionRepo.findByMaHK("HK-1")).thenReturn(List.of());
        when(tuitionRepo.findByMaHK("HK-1")).thenReturn(List.of(existing));

        assertEquals(List.of(existing), service.synchronizeSemester("HK-1"));
        verify(tuitionRepo, never()).save(any(Tuition.class));
    }

    @Test
    void registrationWalletChargeCreatesPaidTuitionForTheSemester() {
        TuitionRepository tuitionRepo = mock(TuitionRepository.class);
        RegistrationRepository registrationRepo = mock(RegistrationRepository.class);
        ClassSectionRepository classSectionRepo = mock(ClassSectionRepository.class);
        CourseRepository courseRepo = mock(CourseRepository.class);
        StudentRepository studentRepo = mock(StudentRepository.class);
        TuitionConfigRepository configRepo = mock(TuitionConfigRepository.class);
        SubsidyPolicyRepository policyRepo = mock(SubsidyPolicyRepository.class);
        SubsidyApplicationRepository applicationRepo = mock(SubsidyApplicationRepository.class);
        CourseFeeService courseFeeService = mock(CourseFeeService.class);
        WalletService walletService = mock(WalletService.class);
        TuitionService service = new TuitionService(tuitionRepo, registrationRepo, classSectionRepo,
                courseRepo, studentRepo, configRepo, policyRepo, applicationRepo, courseFeeService, walletService);

        Student student = Student.builder().maSV("SV-1")
                .faculty(Faculty.builder().id(1L).build()).build();
        ClassSection section = ClassSection.builder().maLHP("LHP-1").maMH("MH-1").maHK("HK-1").build();
        Registration registration = Registration.builder().maSV("SV-1").maLHP("LHP-1").maHK("HK-1")
                .soTienDaTru(new BigDecimal("1000")).build();

        when(studentRepo.findById("SV-1")).thenReturn(Optional.of(student));
        when(registrationRepo.findByMaSVAndMaHK("SV-1", "HK-1")).thenReturn(List.of(registration));
        when(classSectionRepo.findById("LHP-1")).thenReturn(Optional.of(section));
        when(courseRepo.findById("MH-1")).thenReturn(Optional.of(Course.builder().maMH("MH-1")
                .soTinChi(2).faculty(Faculty.builder().id(1L).build()).build()));
        when(configRepo.findByMaHK("HK-1")).thenReturn(List.of(
                TuitionConfig.builder().maHK("HK-1").facultyId(1L).donGiaMotTC(500).build()));
        when(courseFeeService.calculate(student, section)).thenReturn(new BigDecimal("1000"));
        when(tuitionRepo.findByMaSVAndMaHK("SV-1", "HK-1")).thenReturn(Optional.empty());
        when(tuitionRepo.save(any(Tuition.class))).thenAnswer(invocation -> invocation.getArgument(0));

        Tuition tuition = service.synchronizeStudentSemester("SV-1", "HK-1");

        assertEquals(new BigDecimal("1000"), tuition.getSoTienPhaiDong());
        assertEquals(new BigDecimal("1000"), tuition.getSoTienDaDong());
        assertEquals(new BigDecimal("1000"), tuition.getSoTienDaDongTrongVi());
        assertEquals("paid", tuition.getTrangThai());
    }

    @Test
    void synchronizationKeepsDirectWalletTuitionPayments() {
        TuitionRepository tuitionRepo = mock(TuitionRepository.class);
        RegistrationRepository registrationRepo = mock(RegistrationRepository.class);
        ClassSectionRepository classSectionRepo = mock(ClassSectionRepository.class);
        CourseRepository courseRepo = mock(CourseRepository.class);
        StudentRepository studentRepo = mock(StudentRepository.class);
        TuitionConfigRepository configRepo = mock(TuitionConfigRepository.class);
        SubsidyPolicyRepository policyRepo = mock(SubsidyPolicyRepository.class);
        SubsidyApplicationRepository applicationRepo = mock(SubsidyApplicationRepository.class);
        CourseFeeService courseFeeService = mock(CourseFeeService.class);
        WalletService walletService = mock(WalletService.class);
        TuitionService service = new TuitionService(tuitionRepo, registrationRepo, classSectionRepo,
                courseRepo, studentRepo, configRepo, policyRepo, applicationRepo, courseFeeService, walletService);
        Student student = Student.builder().maSV("SV-1")
                .faculty(Faculty.builder().id(1L).build()).build();
        ClassSection section = ClassSection.builder().maLHP("LHP-1").maMH("MH-1").maHK("HK-1").build();
        Registration registration = Registration.builder().maSV("SV-1").maLHP("LHP-1").maHK("HK-1")
                .soTienDaTru(new BigDecimal("1000")).build();

        when(studentRepo.findById("SV-1")).thenReturn(Optional.of(student));
        when(registrationRepo.findByMaSVAndMaHK("SV-1", "HK-1")).thenReturn(List.of(registration));
        when(classSectionRepo.findById("LHP-1")).thenReturn(Optional.of(section));
        when(courseRepo.findById("MH-1")).thenReturn(Optional.of(Course.builder().maMH("MH-1")
                .soTinChi(4).faculty(Faculty.builder().id(1L).build()).build()));
        when(configRepo.findByMaHK("HK-1")).thenReturn(List.of(
                TuitionConfig.builder().maHK("HK-1").facultyId(1L).donGiaMotTC(500).build()));
        when(courseFeeService.calculate(student, section)).thenReturn(new BigDecimal("2000"));
        when(applicationRepo.findByMaSVAndTrangThaiOrderByNgayDuyetDesc("SV-1", "approved"))
                .thenReturn(List.of());
        when(tuitionRepo.findByMaSVAndMaHK("SV-1", "HK-1")).thenReturn(Optional.empty());
        when(walletService.getTuitionPayments("SV-1", "HK-1")).thenReturn(new BigDecimal("500"));
        when(tuitionRepo.save(any(Tuition.class))).thenAnswer(invocation -> invocation.getArgument(0));

        Tuition tuition = service.synchronizeStudentSemester("SV-1", "HK-1");

        assertEquals(new BigDecimal("2000"), tuition.getSoTienPhaiDong());
        assertEquals(new BigDecimal("1500"), tuition.getSoTienDaDong());
        assertEquals(new BigDecimal("1500"), tuition.getSoTienDaDongTrongVi());
        assertEquals("partial", tuition.getTrangThai());
    }

    @Test
    void approvedSubsidyRepricesRegistrationAndRefundsWalletOverpayment() {
        TuitionRepository tuitionRepo = mock(TuitionRepository.class);
        RegistrationRepository registrationRepo = mock(RegistrationRepository.class);
        ClassSectionRepository classSectionRepo = mock(ClassSectionRepository.class);
        CourseRepository courseRepo = mock(CourseRepository.class);
        StudentRepository studentRepo = mock(StudentRepository.class);
        TuitionConfigRepository configRepo = mock(TuitionConfigRepository.class);
        SubsidyPolicyRepository policyRepo = mock(SubsidyPolicyRepository.class);
        SubsidyApplicationRepository applicationRepo = mock(SubsidyApplicationRepository.class);
        CourseFeeService courseFeeService = mock(CourseFeeService.class);
        WalletService walletService = mock(WalletService.class);
        TuitionService service = new TuitionService(tuitionRepo, registrationRepo, classSectionRepo,
                courseRepo, studentRepo, configRepo, policyRepo, applicationRepo, courseFeeService, walletService);

        Student student = Student.builder().maSV("SV-1")
                .faculty(Faculty.builder().id(1L).build()).build();
        ClassSection section = ClassSection.builder().maLHP("LHP-1").maMH("MH-1").maHK("HK-1").build();
        Registration registration = Registration.builder().id(3L).maSV("SV-1").maLHP("LHP-1")
                .maHK("HK-1").soTienDaTru(new BigDecimal("1000")).build();
        Tuition tuition = Tuition.builder().id(8L).maSV("SV-1").maHK("HK-1")
                .tongHocPhi(new BigDecimal("1000")).soTienPhaiDong(new BigDecimal("500"))
                .soTienDaDong(new BigDecimal("500")).soTienDaDongTrongVi(new BigDecimal("1000"))
                .soDu(new BigDecimal("500")).trangThai("paid").build();
        SubsidyApplication application = SubsidyApplication.builder().id(7L).maSV("SV-1")
                .maHK("HK-1").dienChinhSach("POLICY").trangThai("approved").build();

        when(studentRepo.findById("SV-1")).thenReturn(Optional.of(student));
        when(registrationRepo.findByMaSV("SV-1")).thenReturn(List.of(registration));
        when(registrationRepo.findByMaSVAndMaHK("SV-1", "HK-1")).thenReturn(List.of(registration));
        when(classSectionRepo.findById("LHP-1")).thenReturn(Optional.of(section));
        when(courseRepo.findById("MH-1")).thenReturn(Optional.of(Course.builder().maMH("MH-1")
                .soTinChi(2).faculty(Faculty.builder().id(1L).build()).build()));
        when(configRepo.findByMaHK("HK-1")).thenReturn(List.of(
                TuitionConfig.builder().facultyId(1L).donGiaMotTC(500).build()));
        when(courseFeeService.calculate(student, section)).thenReturn(new BigDecimal("500"));
        when(applicationRepo.findByMaSVAndTrangThaiOrderByNgayDuyetDesc("SV-1", "approved"))
                .thenReturn(List.of(application));
        when(policyRepo.findByDienChinhSach("POLICY")).thenReturn(Optional.of(
                SubsidyPolicy.builder().dienChinhSach("POLICY").mucGiam(50).active(true).build()));
        when(tuitionRepo.findByMaSV("SV-1")).thenReturn(List.of(tuition));
        when(tuitionRepo.findByMaSVAndMaHK("SV-1", "HK-1")).thenReturn(Optional.of(tuition));
        when(tuitionRepo.save(any(Tuition.class))).thenAnswer(invocation -> invocation.getArgument(0));
        when(walletService.refundSubsidy("SV-1", new BigDecimal("500"), "HK-1", "SUB-7-SEM-8-DIR-0"))
                .thenReturn(true);

        TuitionService.SubsidyUpdate result = service.applyApprovedSubsidy(application, 50);

        assertEquals(new BigDecimal("500"), registration.getSoTienDaTru());
        assertEquals(new BigDecimal("500"), tuition.getSoTienPhaiDong());
        assertEquals(new BigDecimal("500"), tuition.getSoTienDaDong());
        assertEquals(BigDecimal.ZERO, tuition.getSoDu());
        assertEquals(1, result.appliedTo());
        assertEquals(new BigDecimal("500"), result.refundedAmount());
        verify(walletService).refundSubsidy("SV-1", new BigDecimal("500"), "HK-1", "SUB-7-SEM-8-DIR-0");
    }

    @Test
    void approvedSubsidyRefundsManualTuitionOverpaymentToWallet() {
        TuitionRepository tuitionRepo = mock(TuitionRepository.class);
        RegistrationRepository registrationRepo = mock(RegistrationRepository.class);
        ClassSectionRepository classSectionRepo = mock(ClassSectionRepository.class);
        CourseRepository courseRepo = mock(CourseRepository.class);
        StudentRepository studentRepo = mock(StudentRepository.class);
        TuitionConfigRepository configRepo = mock(TuitionConfigRepository.class);
        SubsidyPolicyRepository policyRepo = mock(SubsidyPolicyRepository.class);
        SubsidyApplicationRepository applicationRepo = mock(SubsidyApplicationRepository.class);
        CourseFeeService courseFeeService = mock(CourseFeeService.class);
        WalletService walletService = mock(WalletService.class);
        TuitionService service = new TuitionService(tuitionRepo, registrationRepo, classSectionRepo,
                courseRepo, studentRepo, configRepo, policyRepo, applicationRepo, courseFeeService, walletService);

        Student student = Student.builder().maSV("SV-1").build();
        Tuition tuition = Tuition.builder().id(9L).maSV("SV-1").maHK("HK-1")
                .tongHocPhi(new BigDecimal("1000")).soTienDaDong(new BigDecimal("1000"))
                .soTienDaDongTrongVi(BigDecimal.ZERO).soDu(BigDecimal.ZERO).build();
        SubsidyApplication application = SubsidyApplication.builder().id(10L).maSV("SV-1")
                .maHK("HK-1").dienChinhSach("POLICY").trangThai("approved").build();

        when(studentRepo.findById("SV-1")).thenReturn(Optional.of(student));
        when(registrationRepo.findByMaSV("SV-1")).thenReturn(List.of());
        when(tuitionRepo.findByMaSV("SV-1")).thenReturn(List.of(tuition));
        when(tuitionRepo.save(any(Tuition.class))).thenAnswer(invocation -> invocation.getArgument(0));
        when(walletService.refundSubsidy("SV-1", new BigDecimal("500"), "HK-1", "SUB-10-SEM-9-DIR-0"))
                .thenReturn(true);

        TuitionService.SubsidyUpdate result = service.applyApprovedSubsidy(application, 50);

        assertEquals(new BigDecimal("500"), tuition.getSoTienPhaiDong());
        assertEquals(new BigDecimal("500"), tuition.getSoTienDaDong());
        assertEquals(BigDecimal.ZERO, tuition.getSoDu());
        assertEquals(new BigDecimal("500"), result.refundedAmount());
        verify(walletService).refundSubsidy("SV-1", new BigDecimal("500"), "HK-1", "SUB-10-SEM-9-DIR-0");
    }
}
