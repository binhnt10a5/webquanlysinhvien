package com.edusms.service;

import com.edusms.repository.SemesterRepository;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import java.time.LocalDate;
import java.time.ZoneId;
import java.time.format.DateTimeParseException;

@Service
public class RegistrationDeadlineService {
    private final SemesterRepository semesters;
    public RegistrationDeadlineService(SemesterRepository semesters) { this.semesters = semesters; }

    public static LocalDate today() {
        return LocalDate.now(ZoneId.of("Asia/Ho_Chi_Minh"));
    }

    public static boolean expired(String deadline, LocalDate today) {
        if (deadline == null || deadline.isBlank()) return false;
        try { return today.isAfter(LocalDate.parse(deadline)); }
        catch (DateTimeParseException ex) { return false; }
    }

    // Last registration day is inclusive. Never reopen a manually/automatically locked semester.
    @Scheduled(fixedDelay = 15000, initialDelay = 0)
    @Transactional
    public void lockExpiredSemesters() {
        LocalDate date = today();
        for (var semester : semesters.findUnlockedWithDeadline()) {
            if (expired(semester.getRegistrationEnd(), date)) {
                // Do not overwrite a deadline that was extended concurrently.
                semesters.lockIfDeadlineUnchanged(semester.getId(), semester.getRegistrationEnd());
            }
        }
    }
}
