package com.edusms.controller;

import com.edusms.entity.*;
import com.edusms.repository.*;
import com.edusms.service.CourseFeeService;
import com.edusms.service.TuitionService;
import com.edusms.service.WalletService;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.Test;
import org.springframework.http.ResponseEntity;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.context.SecurityContextHolder;

import java.math.BigDecimal;
import java.util.List;
import java.util.Map;
import java.util.Optional;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.*;

class TuitionControllerTest {
    @AfterEach
    void clearSecurityContext() {
        SecurityContextHolder.clearContext();
    }

    @Test
    void regeneratingTuitionPreservesApprovedDiscountAndMovesOverpaymentToBalance() {
        TuitionRepository tuitionRepo = mock(TuitionRepository.class);
        RegistrationRepository registrationRepo = mock(RegistrationRepository.class);
        ClassSectionRepository classSectionRepo = mock(ClassSectionRepository.class);
        CourseRepository courseRepo = mock(CourseRepository.class);
        StudentRepository studentRepo = mock(StudentRepository.class);
        TuitionConfigRepository configRepo = mock(TuitionConfigRepository.class);
        SubsidyPolicyRepository policyRepo = mock(SubsidyPolicyRepository.class);
        SubsidyApplicationRepository applicationsRepo = mock(SubsidyApplicationRepository.class);
        CourseFeeService courseFeeService = mock(CourseFeeService.class);
        WalletService walletService = mock(WalletService.class);
        UserRepository userRepo = mock(UserRepository.class);
        TuitionService tuitionService = new TuitionService(tuitionRepo, registrationRepo,
                classSectionRepo, courseRepo, studentRepo, configRepo, policyRepo, applicationsRepo,
                courseFeeService, walletService);

        ClassSection section = ClassSection.builder().maLHP("LHP-1").maMH("MH-1")
                .maHK("HK-1").build();
        Tuition existingTuition = Tuition.builder().maSV("SV-1").maHK("HK-1")
                .soTienDaDong(new BigDecimal("500")).soDu(new BigDecimal("500")).build();
        SubsidyApplication approvedApplication = SubsidyApplication.builder()
                .maSV("SV-1").maHK("HK-1").dienChinhSach("POLICY")
                .trangThai("approved").build();

        when(registrationRepo.findByMaSVAndMaHK("SV-1", "HK-1")).thenReturn(List.of(
                Registration.builder().maSV("SV-1").maLHP("LHP-1").build()));
        when(classSectionRepo.findById("LHP-1")).thenReturn(Optional.of(section));
        when(courseRepo.findById("MH-1")).thenReturn(Optional.of(Course.builder()
                .maMH("MH-1").tenMH("Course").soTinChi(10)
                .faculty(Faculty.builder().id(1L).build()).build()));
        when(courseFeeService.calculate(any(Student.class), any(ClassSection.class)))
                .thenReturn(new BigDecimal("500"));
        when(configRepo.findByMaHK("HK-1")).thenReturn(List.of(
                TuitionConfig.builder().facultyId(1L).maHK("HK-1").donGiaMotTC(100).build()));
        when(policyRepo.findByDienChinhSach("POLICY")).thenReturn(Optional.of(
                SubsidyPolicy.builder().dienChinhSach("POLICY").mucGiam(50).active(true).build()));
        when(applicationsRepo.findByMaSVAndTrangThaiOrderByNgayDuyetDesc("SV-1", "approved"))
                .thenReturn(List.of(approvedApplication));
        when(tuitionRepo.findByMaSVAndMaHK("SV-1", "HK-1")).thenReturn(Optional.of(existingTuition));
        when(tuitionRepo.save(any(Tuition.class))).thenAnswer(invocation -> invocation.getArgument(0));
        when(studentRepo.findById("SV-1")).thenReturn(Optional.of(Student.builder().maSV("SV-1")
                .faculty(Faculty.builder().id(1L).build()).build()));

        Tuition result = tuitionService.synchronizeStudentSemester("SV-1", "HK-1");

        assertNotNull(result);
        assertEquals(new BigDecimal("500"), existingTuition.getGiamTru());
        assertEquals(new BigDecimal("500"), existingTuition.getSoTienPhaiDong());
        assertEquals(new BigDecimal("500"), existingTuition.getSoTienDaDong());
        assertEquals(new BigDecimal("500"), existingTuition.getSoDu());
        assertEquals("paid", existingTuition.getTrangThai());
    }

    @Test
    void trainingPaymentIsRecordedAgainstSelectedStudent() {
        TuitionRepository tuitionRepo = mock(TuitionRepository.class);
        RegistrationRepository registrationRepo = mock(RegistrationRepository.class);
        ClassSectionRepository classSectionRepo = mock(ClassSectionRepository.class);
        CourseRepository courseRepo = mock(CourseRepository.class);
        StudentRepository studentRepo = mock(StudentRepository.class);
        TuitionConfigRepository configRepo = mock(TuitionConfigRepository.class);
        SubsidyPolicyRepository policyRepo = mock(SubsidyPolicyRepository.class);
        SubsidyApplicationRepository applicationsRepo = mock(SubsidyApplicationRepository.class);
        UserRepository userRepo = mock(UserRepository.class);
        TuitionController controller = new TuitionController(tuitionRepo, studentRepo,
                userRepo, mock(TuitionService.class));

        SecurityContextHolder.getContext().setAuthentication(
                new UsernamePasswordAuthenticationToken("training-user", "password"));
        when(userRepo.findByUsername("training-user")).thenReturn(Optional.of(
                User.builder().username("training-user").role(User.Role.TRAINING).build()));
        Tuition tuition = Tuition.builder().maSV("SV-1").maHK("HK-1")
                .soTienPhaiDong(new BigDecimal("1000")).soTienDaDong(BigDecimal.ZERO)
                .trangThai("unpaid").build();
        when(tuitionRepo.findByMaSVAndMaHK("SV-1", "HK-1")).thenReturn(Optional.of(tuition));
        when(tuitionRepo.findByMaSV("SV-1")).thenReturn(List.of(tuition));
        when(tuitionRepo.save(any(Tuition.class))).thenAnswer(invocation -> invocation.getArgument(0));
        when(studentRepo.findById("SV-1")).thenReturn(Optional.of(Student.builder().maSV("SV-1").build()));

        ResponseEntity<?> response = controller.pay(Map.of(
                "maSV", "SV-1",
                "maHK", "HK-1",
                "soTien", "300"));

        assertEquals(200, response.getStatusCode().value());
        assertEquals(new BigDecimal("300"), tuition.getSoTienDaDong());
        assertEquals("partial", tuition.getTrangThai());
        assertTrue(tuition.getGhiChu().contains("Thu trực tiếp"));
    }
}
