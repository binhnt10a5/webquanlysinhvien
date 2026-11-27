package com.edusms.config;

import com.edusms.entity.Semester;
import com.edusms.entity.ClassSection;
import com.edusms.entity.Course;
import com.edusms.entity.Student;
import com.edusms.entity.Tuition;
import com.edusms.entity.User;
import com.edusms.repository.ClassSectionRepository;
import com.edusms.repository.CourseRepository;
import com.edusms.repository.SemesterRepository;
import com.edusms.repository.StudentRepository;
import com.edusms.repository.TeacherRepository;
import com.edusms.repository.TuitionRepository;
import com.edusms.repository.UserRepository;
import org.junit.jupiter.api.Test;

import java.math.BigDecimal;
import java.util.List;
import java.util.Optional;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.*;

class DataInitializerTest {
    @Test
    void keepsExplicitCurrentSemesterWhenNewerHistoricalSemestersExist() {
        Semester current = Semester.builder().id(10L).code("HK104").current(true).build();
        Semester newerHistory = Semester.builder().id(20L).code("DEMO22T1").current(false).build();
        SemesterRepository repository = mock(SemesterRepository.class);
        when(repository.findAllByCurrentTrue()).thenReturn(List.of(current));

        DataInitializer.ensureCurrentSemester(List.of(current, newerHistory), repository);

        assertTrue(current.getCurrent());
        verify(repository, never()).save(newerHistory);
    }

    @Test
    void choosesLatestSemesterOnlyWhenNoCurrentSemesterIsSet() {
        Semester older = Semester.builder().id(10L).code("HK1-2425").current(false).build();
        Semester latest = Semester.builder().id(20L).code("HK104").current(false).build();
        SemesterRepository repository = mock(SemesterRepository.class);
        when(repository.findAllByCurrentTrue()).thenReturn(List.of());

        DataInitializer.ensureCurrentSemester(List.of(older, latest), repository);

        assertTrue(latest.getCurrent());
        verify(repository).save(latest);
    }

    @Test
    void seedsMissingTuitionRowsOnlyForDemoStudents() {
        UserRepository userRepo = mock(UserRepository.class);
        StudentRepository studentRepo = mock(StudentRepository.class);
        SemesterRepository semesterRepo = mock(SemesterRepository.class);
        TuitionRepository tuitionRepo = mock(TuitionRepository.class);
        when(semesterRepo.existsByCode("HK1-2425")).thenReturn(true);
        when(userRepo.findByUsername(any())).thenAnswer(invocation -> Optional.of(
                User.builder().username(invocation.getArgument(0)).role(User.Role.STUDENT)
                        .refId(invocation.getArgument(0)).build()));
        when(studentRepo.existsById(any())).thenReturn(true);
        when(tuitionRepo.findByMaSVAndMaHK(any(), any())).thenReturn(Optional.empty());
        when(tuitionRepo.save(any(Tuition.class))).thenAnswer(invocation -> invocation.getArgument(0));

        DataInitializer.ensureDemoTuitionData(userRepo, studentRepo, semesterRepo, tuitionRepo);

        verify(tuitionRepo, times(3)).save(any(Tuition.class));
        verify(tuitionRepo).save(argThat(tuition ->
                "SV002".equals(tuition.getMaSV())
                        && new BigDecimal("4800000").equals(tuition.getSoTienPhaiDong())
                        && "unpaid".equals(tuition.getTrangThai())));
    }

    @Test
    void doesNotOverwriteExistingDemoTuition() {
        UserRepository userRepo = mock(UserRepository.class);
        StudentRepository studentRepo = mock(StudentRepository.class);
        SemesterRepository semesterRepo = mock(SemesterRepository.class);
        TuitionRepository tuitionRepo = mock(TuitionRepository.class);
        when(semesterRepo.existsByCode("HK1-2425")).thenReturn(true);
        when(userRepo.findByUsername(any())).thenAnswer(invocation -> Optional.of(
                User.builder().username(invocation.getArgument(0)).role(User.Role.STUDENT)
                        .refId(invocation.getArgument(0)).build()));
        when(studentRepo.existsById(any())).thenReturn(true);
        when(tuitionRepo.findByMaSVAndMaHK(any(), any())).thenReturn(Optional.of(new Tuition()));

        DataInitializer.ensureDemoTuitionData(userRepo, studentRepo, semesterRepo, tuitionRepo);

        verify(tuitionRepo, never()).save(any(Tuition.class));
    }

    @Test
    void repairsCohortSemesterAndSeedsMissingRegistrationSections() {
        SemesterRepository semesterRepo = mock(SemesterRepository.class);
        ClassSectionRepository classSectionRepo = mock(ClassSectionRepository.class);
        CourseRepository courseRepo = mock(CourseRepository.class);
        TeacherRepository teacherRepo = mock(TeacherRepository.class);
        Semester semester = Semester.builder().code("hk1").khoaHoc(2022).build();
        when(semesterRepo.findByCode("hk1")).thenReturn(Optional.of(semester));
        when(semesterRepo.save(any(Semester.class))).thenAnswer(invocation -> invocation.getArgument(0));
        when(classSectionRepo.existsById(any())).thenReturn(false);
        when(courseRepo.findById(any())).thenAnswer(invocation -> Optional.of(
                Course.builder().maMH(invocation.getArgument(0)).build()));
        when(teacherRepo.existsById(any())).thenReturn(true);

        DataInitializer.ensureDemoRegistrationData(semesterRepo, classSectionRepo, courseRepo, teacherRepo);

        assertTrue(semester.getCurrent());
        assertEquals("active", semester.getStatus());
        assertNotNull(semester.getRegistrationStart());
        assertNotNull(semester.getRegistrationEnd());
        assertTrue(semester.getRegistrationEnd().compareTo(semester.getRegistrationStart()) >= 0);
        verify(classSectionRepo, times(4)).save(any(ClassSection.class));
        verify(classSectionRepo).save(argThat(section ->
                "CS001".equals(section.getMaMH())
                        && "hk1".equals(section.getMaHK())
                        && Integer.valueOf(2022).equals(section.getKhoaHoc())));
    }
}
