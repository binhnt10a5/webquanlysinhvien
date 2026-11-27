package com.edusms.service;

import com.edusms.entity.*;
import com.edusms.repository.*;
import org.springframework.stereotype.Service;
import java.time.*;
import java.time.format.DateTimeFormatter;
import java.util.*;

/** Capture recipients before a mutation, then persist one personal notice per recipient. */
@Service
public class ScheduleNotificationService {
    private final ClassSectionRepository sections;
    private final RegistrationRepository registrations;
    private final CourseRepository courses;
    private final TeacherRepository teachers;
    private final FacultyRepository faculties;
    private final SemesterRepository semesters;
    private final NotificationRepository notifications;

    public ScheduleNotificationService(ClassSectionRepository sections, RegistrationRepository registrations,
            CourseRepository courses, TeacherRepository teachers, FacultyRepository faculties,
            SemesterRepository semesters, NotificationRepository notifications) {
        this.sections = sections; this.registrations = registrations; this.courses = courses;
        this.teachers = teachers; this.faculties = faculties; this.semesters = semesters;
        this.notifications = notifications;
    }

    public record Snapshot(String category, String heading, String details, Set<String> recipients) {}

    private static boolean present(String s) { return s != null && !s.isBlank(); }
    private static String show(String s) { return present(s) ? s : "Chưa xác định"; }
    private static String day(String s) { return present(s) && s.trim().matches("[2-7]") ? "Thứ " + s.trim() : show(s); }
    private static void add(Set<String> ids, String id) { if (present(id)) ids.add(id); }
    private Optional<ClassSection> section(String id) { return present(id) ? sections.findById(id) : Optional.empty(); }
    private Optional<Teacher> teacher(String id) { return present(id) ? teachers.findById(id) : Optional.empty(); }
    private Optional<Course> course(String id) { return present(id) ? courses.findById(id) : Optional.empty(); }
    private String teacherLabel(String id) { return teacher(id).map(t -> t.getHoTen() + " (" + id + ")").orElse(show(id)); }
    private String semesterLabel(String code) {
        return present(code) ? semesters.findByCode(code).map(s ->
            (present(s.getName()) ? s.getName() : code) + (present(s.getAcademicYear()) ? " – " + s.getAcademicYear() : "")).orElse(code) : show(code);
    }
    private void faculty(Set<String> ids, Faculty f) { if (f != null) add(ids, f.getHeadTeacherId()); }
    private void teacherFaculty(Set<String> ids, String id) { teacher(id).ifPresent(t -> faculty(ids, t.getFaculty())); }
    private Set<String> recipients(String classId, String semester, ClassSection sec, String teacherId, String supervisorId) {
        Set<String> ids = new LinkedHashSet<>();
        if (sec != null && Objects.equals(sec.getMaHK(), semester)) {
            for (Registration reg : registrations.findByMaLHP(classId)) {
                if (!present(reg.getMaHK()) || Objects.equals(reg.getMaHK(), semester)) add(ids, reg.getMaSV());
            }
            add(ids, sec.getMaGV());
            if (sec.getFacultyId() != null) faculties.findById(sec.getFacultyId().longValue()).ifPresent(f -> faculty(ids, f));
            course(sec.getMaMH()).ifPresent(c -> faculty(ids, c.getFaculty()));
            teacherFaculty(ids, sec.getMaGV());
        }
        add(ids, teacherId); add(ids, supervisorId);
        teacherFaculty(ids, teacherId); teacherFaculty(ids, supervisorId);
        return Set.copyOf(ids);
    }
    private String supervisorId(String value) {
        if (!present(value)) return null;
        if (teacher(value).isPresent()) return value;
        // Older demo records stored a name. Never guess between duplicate names.
        var matching = teachers.findAll().stream().filter(t -> value.trim().equalsIgnoreCase(t.getHoTen())).toList();
        return matching.size() == 1 ? matching.get(0).getMaGV() : null;
    }
    private String heading(String classId, String courseCode, String fallback, String semester) {
        return "Môn học: " + course(courseCode).map(Course::getTenMH).orElse(show(fallback))
            + "\nLớp học phần: " + show(classId) + "\nHọc kỳ: " + semesterLabel(semester);
    }
    public Snapshot capture(ClassSection c) {
        return new Snapshot("schedule", heading(c.getMaLHP(), c.getMaMH(), c.getMaMH(), c.getMaHK()),
            day(c.getThu()) + ", tiết " + show(c.getTietHoc()) + ", phòng " + show(c.getPhongHoc())
            + "; giảng viên: " + teacherLabel(c.getMaGV()),
            recipients(c.getMaLHP(), c.getMaHK(), c, c.getMaGV(), null));
    }
    public Snapshot capture(ScheduleSession s) {
        ClassSection c = section(s.getMaLHP()).orElse(null);
        String code = c != null ? c.getMaMH() : s.getCourseCode();
        String teacherId = present(s.getTeacherId()) ? s.getTeacherId() : c != null ? c.getMaGV() : null;
        return new Snapshot("schedule", heading(s.getMaLHP(), code, s.getCourse(), s.getSemester()),
            day(s.getDayOfWeek()) + ", tiết " + show(s.getPeriod()) + ", phòng " + show(s.getRoom())
            + "; giờ: " + show(s.getStartTime()) + " – " + show(s.getEndTime()) + "; tuần: " + show(s.getWeeks())
            + "; giảng viên: " + teacherLabel(teacherId),
            recipients(s.getMaLHP(), s.getSemester(), c, teacherId, null));
    }
    public Snapshot capture(ExamSchedule e) {
        ClassSection c = section(e.getMaLHP()).orElse(null);
        String code = c != null ? c.getMaMH() : e.getCourseCode();
        String supervisor = supervisorId(e.getSupervisor());
        String date = show(e.getDate());
        try { date = LocalDate.parse(date).format(DateTimeFormatter.ofPattern("dd/MM/yyyy")); } catch (RuntimeException ignored) {}
        return new Snapshot("exam", heading(e.getMaLHP(), code, e.getCourse(), e.getSemester()),
            "Ngày " + date + ", giờ " + show(e.getTime()) + " – " + show(e.getEndTime())
            + ", phòng " + show(e.getRoom()) + "; hình thức: " + show(e.getType()) + "; thời lượng: " + show(e.getDuration())
            + "; cán bộ coi thi: " + (supervisor != null ? teacherLabel(supervisor) : show(e.getSupervisor())),
            recipients(e.getMaLHP(), e.getSemester(), c, null, supervisor));
    }
    public void publish(Snapshot before, Snapshot after) {
        if (before == null && after == null) return;
        if (before != null && after != null && before.equals(after)) return;
        Snapshot current = after != null ? after : before;
        String kind = "exam".equals(current.category()) ? "lịch thi" : "lịch học";
        String title = (before == null ? "Thông báo " : after == null ? "Hủy " : "Thay đổi ") + kind;
        Set<String> ids = new LinkedHashSet<>();
        if (before != null) ids.addAll(before.recipients());
        if (after != null) ids.addAll(after.recipients());
        String timestamp = LocalDateTime.now(ZoneId.of("Asia/Ho_Chi_Minh")).format(DateTimeFormatter.ISO_LOCAL_DATE_TIME);
        // SQL Server createdAt is NVARCHAR(30); omit fractional seconds.
        timestamp = timestamp.substring(0, 19);
        List<Notification> rows = new ArrayList<>();
        for (String id : ids) {
            String content = "Thông báo từ hệ thống đào tạo.\n";
            if (before != null) content += "Lịch cũ:\n" + before.heading() + "\n" + before.details() + "\n";
            if (after != null && after.recipients().contains(id)) content += "Lịch mới:\n" + after.heading() + "\n" + after.details() + "\n";
            else if (after != null) content += "Bạn không còn thuộc danh sách liên quan đến lịch mới.\n";
            else content += "Lịch trên đã bị hủy.\n";
            content += "Vui lòng kiểm tra lại lịch trên hệ thống.";
            rows.add(Notification.builder().title(title).content(content).type("info").category(current.category())
                .targetUserId(id).createdAt(timestamp).read(false).build());
        }
        if (!rows.isEmpty()) notifications.saveAll(rows);
    }
}
