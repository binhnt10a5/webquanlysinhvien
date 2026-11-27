package com.edusms.controller;

import com.edusms.entity.Assignment;
import com.edusms.entity.Submission;
import com.edusms.repository.AssignmentRepository;
import com.edusms.repository.SubmissionRepository;
import com.edusms.service.CurrentLearningService;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.http.HttpStatus;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.context.SecurityContextHolder;

import java.util.Map;
import java.util.Optional;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.*;

class AssignmentControllerTest {
    private AssignmentRepository assignmentRepo;
    private SubmissionRepository submissionRepo;
    private CurrentLearningService learning;
    private AssignmentController controller;

    @BeforeEach
    void setUp() {
        assignmentRepo = mock(AssignmentRepository.class);
        submissionRepo = mock(SubmissionRepository.class);
        learning = mock(CurrentLearningService.class);
        controller = new AssignmentController(assignmentRepo, submissionRepo, learning);

        var authentication = new UsernamePasswordAuthenticationToken("student-user", "password");
        authentication.setDetails("SV-1");
        SecurityContextHolder.getContext().setAuthentication(authentication);
    }

    @AfterEach
    void tearDown() {
        SecurityContextHolder.clearContext();
    }

    @Test
    void submitRejectsClosedAssignment() {
        when(assignmentRepo.findById(1L)).thenReturn(Optional.of(Assignment.builder()
                .id(1L).maLHP("DEMO-OLD").trangThai("closed").build()));

        var response = controller.submit(1L, Map.of());

        assertEquals(HttpStatus.BAD_REQUEST, response.getStatusCode());
        verifyNoInteractions(submissionRepo);
    }

    @Test
    void submitRejectsAssignmentFromArchivedSemester() {
        when(assignmentRepo.findById(1L)).thenReturn(Optional.of(Assignment.builder()
                .id(1L).maLHP("DEMO-OLD").trangThai("open").build()));
        when(learning.canSubmit("SV-1", "DEMO-OLD")).thenReturn(false);

        var response = controller.submit(1L, Map.of());

        assertEquals(HttpStatus.BAD_REQUEST, response.getStatusCode());
        verifyNoInteractions(submissionRepo);
    }

    @Test
    void submitAllowsOpenAssignmentInCurrentSemester() {
        when(assignmentRepo.findById(1L)).thenReturn(Optional.of(Assignment.builder()
                .id(1L).maLHP("CURRENT-SECTION").trangThai("open").build()));
        when(learning.canSubmit("SV-1", "CURRENT-SECTION")).thenReturn(true);
        when(submissionRepo.findByAssignmentIdAndMaSV(1L, "SV-1")).thenReturn(Optional.empty());
        when(submissionRepo.save(any(Submission.class))).thenAnswer(invocation -> invocation.getArgument(0));

        var response = controller.submit(1L, Map.of());

        assertEquals(HttpStatus.OK, response.getStatusCode());
        verify(submissionRepo).save(any(Submission.class));
    }
}
