package com.edusms.controller;

import com.edusms.dto.ApiResponse;
import com.edusms.entity.ClassSection;
import com.edusms.entity.Semester;
import com.edusms.repository.*;
import org.junit.jupiter.api.Test;
import org.springframework.http.ResponseEntity;

import java.util.List;
import java.util.Map;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.when;

class ClassSectionControllerTest {
    @Test
    void listAppliesSemesterAndCohortFiltersTogether() {
        ClassSectionRepository classSections = mock(ClassSectionRepository.class);
        RegistrationRepository registrations = mock(RegistrationRepository.class);
        ScheduleSessionRepository schedules = mock(ScheduleSessionRepository.class);
        GradeRepository grades = mock(GradeRepository.class);
        AttendanceRepository attendance = mock(AttendanceRepository.class);
        ExamScheduleRepository exams = mock(ExamScheduleRepository.class);
        DocumentRepository documents = mock(DocumentRepository.class);
        AssignmentRepository assignments = mock(AssignmentRepository.class);
        SubmissionRepository submissions = mock(SubmissionRepository.class);
        CourseRepository courses = mock(CourseRepository.class);
        TeacherRepository teachers = mock(TeacherRepository.class);
        SemesterRepository semesters = mock(SemesterRepository.class);
        ClassSectionController controller = new ClassSectionController(classSections, registrations, schedules,
                grades, attendance, exams, documents, assignments, submissions, courses, teachers, semesters, mock(com.edusms.service.ScheduleNotificationService.class));

        when(classSections.findAll()).thenReturn(List.of(
                ClassSection.builder().maLHP("HK104-2024").maMH("MH1").maHK("HK104").khoaHoc(2024).build(),
                ClassSection.builder().maLHP("HK2-2024").maMH("MH2").maHK("HK2").khoaHoc(2024).build(),
                ClassSection.builder().maLHP("HK104-2025").maMH("MH3").maHK("HK104").khoaHoc(2025).build()));
        when(semesters.findByKhoaHoc(2024)).thenReturn(List.of(
                Semester.builder().code("HK104").build(),
                Semester.builder().code("HK2").build()));

        ResponseEntity<?> response = controller.list("HK104", null, 2024, false);

        @SuppressWarnings("unchecked")
        List<Map<String, Object>> data = (List<Map<String, Object>>) ((ApiResponse<?>) response.getBody()).getData();
        assertEquals(1, data.size());
        assertEquals("HK104-2024", data.get(0).get("maLHP"));
    }
}
