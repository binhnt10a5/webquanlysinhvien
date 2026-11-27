package com.edusms.service;

import com.edusms.entity.*;
import com.edusms.repository.*;
import org.springframework.stereotype.Service;
import java.util.*;

@Service
public class CurrentLearningService {
    private final StudentRepository students;
    private final SemesterRepository semesters;
    private final RegistrationRepository registrations;
    private final ClassSectionRepository sections;
    private final CourseRepository courses;

    public CurrentLearningService(StudentRepository students, SemesterRepository semesters,
            RegistrationRepository registrations, ClassSectionRepository sections, CourseRepository courses) {
        this.students = students;
        this.semesters = semesters;
        this.registrations = registrations;
        this.sections = sections;
        this.courses = courses;
    }

    public record LearningClass(String maLHP, String maHK, String maMH, String tenMH) {}
    public record CurrentLearning(Semester semester, List<LearningClass> classes, String warning) {}

    public static List<Semester> applicableSemesters(List<Semester> semesters, Integer cohort) {
        var active = semesters.stream().filter(CurrentSemesterRules::active).toList();
        if (cohort != null) {
            var own = active.stream().filter(s -> Objects.equals(cohort, s.getKhoaHoc())).toList();
            if (!own.isEmpty()) return own;
        }
        return active.stream().filter(s -> s.getKhoaHoc() == null).toList();
    }

    public CurrentLearning currentFor(String maSV) {
        var student = students.findById(maSV).orElse(null);
        if (student == null) return new CurrentLearning(null, List.of(), "Không tìm thấy hồ sơ sinh viên.");
        var candidates = applicableSemesters(semesters.findAllByCurrentTrue(), student.getKhoaHoc());
        if (candidates.size() != 1) return new CurrentLearning(null, List.of(), candidates.isEmpty()
                ? "Chưa cấu hình học kỳ hiện tại cho khóa của bạn."
                : "Có nhiều học kỳ hiện tại cho khóa của bạn. Vui lòng liên hệ phòng đào tạo.");
        Semester semester = candidates.get(0);
        var ids = registrations.findByMaSV(maSV).stream().map(Registration::getMaLHP)
                .filter(Objects::nonNull).distinct().toList();
        List<LearningClass> result = new ArrayList<>();
        for (ClassSection section : sections.findAllById(ids)) {
            if (!Objects.equals(semester.getCode(), section.getMaHK())) continue;
            String name = section.getMaMH() == null ? section.getMaLHP() : courses.findById(section.getMaMH())
                    .map(Course::getTenMH).orElse(section.getMaMH());
            result.add(new LearningClass(section.getMaLHP(), section.getMaHK(), section.getMaMH(), name));
        }
        result.sort(Comparator.comparing(LearningClass::tenMH, Comparator.nullsLast(String.CASE_INSENSITIVE_ORDER))
                .thenComparing(LearningClass::maLHP));
        return new CurrentLearning(semester, List.copyOf(result), null);
    }

    public boolean canSubmit(String maSV, String maLHP) {
        if (maLHP == null) return false;
        return currentFor(maSV).classes().stream().anyMatch(c -> maLHP.equals(c.maLHP()));
    }
}
