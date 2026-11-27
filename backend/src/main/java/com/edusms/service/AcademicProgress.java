package com.edusms.service;

import com.edusms.entity.*;
import java.util.*;
import java.util.function.Function;

/** One earned-credit award per course code, not per class section or attempt. */
public final class AcademicProgress {
    private AcademicProgress() {}
    public record CourseResult(String maMH, String tenMH, String maLHP, int soTinChi,
                               double diemTongKet, String xepLoai, boolean passed, int attempts) {}
    public record Summary(int accumulatedCredits, List<CourseResult> courseResults,
                          int unresolvedGrades, double gpa) {}

    public static Summary calculate(List<Grade> grades, List<Registration> registrations,
                                    Function<String, Optional<ClassSection>> sectionLookup,
                                    Function<String, Optional<Course>> courseLookup) {
        Map<String, Registration> registrationsBySection = new HashMap<>();
        for (Registration registration : registrations) {
            registrationsBySection.put(registration.getMaLHP(), registration);
        }
        Map<String, Optional<Course>> courses = new HashMap<>();
        Map<String, CourseResult> best = new TreeMap<>();
        int unresolved = 0;
        double weighted = 0;
        int gpaCredits = 0;
        for (Grade grade : grades) {
            Double score = grade.getDiemTongKet();
            if (score == null) continue;
            if (!Double.isFinite(score) || score < 0 || score > 10) { unresolved++; continue; }
            String sectionId = grade.getMaLHP();
            String code = sectionId == null ? null : sectionLookup.apply(sectionId).map(ClassSection::getMaMH).orElse(null);
            // Historic registrations store the explicit course code. Never infer it from the section identifier.
            Registration registration = registrationsBySection.get(sectionId);
            if (code == null || code.isBlank()) code = registration == null ? null : registration.getMaMH();
            if (code == null || code.isBlank()) { unresolved++; continue; }
            Course course = courses.computeIfAbsent(code, courseLookup).orElse(null);
            if (course == null || course.getMaMH() == null || course.getSoTinChi() == null || course.getSoTinChi() < 0) {
                unresolved++; continue;
            }
            int credits = course.getSoTinChi();
            // Preserve the existing progress-page pass threshold and dashboard GPA formula.
            boolean passed = score >= 5.0;
            weighted += score * credits;
            gpaCredits += credits;
            String key = course.getMaMH();
            CourseResult previous = best.get(key);
            boolean replace = previous == null || score > previous.diemTongKet();
            int attempts = previous == null ? 1 : previous.attempts() + 1;
            CourseResult selected = replace
                ? new CourseResult(key, course.getTenMH(), sectionId, credits, score, grade.getXepLoai(), passed, attempts)
                : new CourseResult(previous.maMH(), previous.tenMH(), previous.maLHP(), previous.soTinChi(),
                    previous.diemTongKet(), previous.xepLoai(), previous.passed(), attempts);
            best.put(key, selected);
        }
        List<CourseResult> results = List.copyOf(best.values());
        int earned = results.stream().filter(CourseResult::passed).mapToInt(CourseResult::soTinChi).sum();
        double gpa = gpaCredits == 0 ? 0 : Math.round(weighted / gpaCredits * 100.0) / 100.0;
        return new Summary(earned, results, unresolved, gpa);
    }
}
