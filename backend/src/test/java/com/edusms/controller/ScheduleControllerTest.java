package com.edusms.controller;

import com.edusms.entity.Semester;
import org.junit.jupiter.api.Test;

import java.time.LocalDate;

import static org.junit.jupiter.api.Assertions.*;

class ScheduleControllerTest {
    @Test
    void scheduleIsVisibleOnlyAfterRegistrationClosesAndClassesStartLater() {
        Semester semester = Semester.builder().registrationEnd("2026-11-26")
                .startDate("2026-12-07").build();

        assertTrue(ScheduleController.isSchedulePublished(semester, LocalDate.parse("2026-11-27")));
        assertFalse(ScheduleController.isSchedulePublished(semester, LocalDate.parse("2026-11-26")));
    }

    @Test
    void scheduleStaysHiddenWhenItsStartDateIsNotAfterRegistrationDeadline() {
        Semester semester = Semester.builder().registrationEnd("2026-11-26")
                .startDate("2026-11-26").build();

        assertFalse(ScheduleController.isSchedulePublished(semester, LocalDate.parse("2026-11-27")));
    }

    @Test
    void semesterRejectsAClassStartDateBeforeTheRegistrationDeadline() {
        Semester semester = Semester.builder().registrationStart("2026-11-01")
                .registrationEnd("2026-11-26").startDate("2026-11-25").build();

        assertNotNull(SemesterController.scheduleDateError(semester));
    }

    @Test
    void semesterAcceptsAClassStartDateAfterTheRegistrationDeadline() {
        Semester semester = Semester.builder().registrationStart("2026-11-01")
                .registrationEnd("2026-11-26").startDate("2026-12-07").build();

        assertNull(SemesterController.scheduleDateError(semester));
    }
}
