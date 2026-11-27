package com.edusms.controller;
import com.edusms.dto.ApiResponse;
import com.edusms.entity.*;
import com.edusms.repository.*;
import com.edusms.service.ScheduleNotificationService;
import com.edusms.service.CurrentSemesterRules;
import com.edusms.service.CurrentLearningService;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.web.bind.annotation.*;
import java.time.LocalDate;
import java.time.ZoneId;
import java.time.format.DateTimeParseException;
import java.util.*;
import java.util.stream.Collectors;

@RestController @RequestMapping("/api/schedule")
public class ScheduleController {
    private final ScheduleSessionRepository scheduleRepo;
    private final ExamScheduleRepository examRepo;
    private final SemesterRepository semesterRepo;
    private final StudentRepository studentRepo;
    private final RegistrationRepository regRepo;
    private final ClassSectionRepository classSectionRepo;
    private final CourseRepository courseRepo;
    private final TeacherRepository teacherRepo;
    private final ScheduleNotificationService scheduleNotifications;

    public ScheduleController(ScheduleSessionRepository s, ExamScheduleRepository e,
                               SemesterRepository sem, StudentRepository students, RegistrationRepository r,
                               ClassSectionRepository cs, CourseRepository cr, TeacherRepository tr, ScheduleNotificationService scheduleNotifications) {
        scheduleRepo=s; examRepo=e; semesterRepo=sem; studentRepo=students; regRepo=r;
        classSectionRepo=cs; courseRepo=cr; teacherRepo=tr; this.scheduleNotifications=scheduleNotifications;
    }

    // ─── Schedule Sessions ────────────────────────────────────────────────────

    @GetMapping("/sessions")
    public ResponseEntity<?> sessions(@RequestParam(required=false) String semester,
                                       @RequestParam(required=false) String teacherId) {
        Set<String> codes = semester != null && !semester.isBlank() ? Set.of(semester) : CurrentSemesterRules.codes(semesterRepo.findAllByCurrentTrue());
        for (String code : codes) for (ClassSection cs : classSectionRepo.findByMaHK(code)) {
            if (scheduleRepo.findByMaLHP(cs.getMaLHP()).isEmpty()) syncScheduleSession(cs);
        }
        List<ScheduleSession> result = codes.stream().flatMap(code -> scheduleRepo.findBySemester(code).stream())
                .filter(item -> teacherId == null || teacherId.isBlank() || teacherId.equals(item.getTeacherId())).toList();
        return ResponseEntity.ok(ApiResponse.ok(result));
    }

    @PostMapping("/sessions")
    @Transactional
    @PreAuthorize("hasAnyRole('TRAINING', 'ADMIN')")
    public ResponseEntity<?> createSession(@RequestBody ScheduleSession session) {
        normalizeSession(session, session.getStartTime() == null || session.getEndTime() == null);
        ScheduleSession saved = scheduleRepo.save(session);
        scheduleNotifications.publish(null, scheduleNotifications.capture(saved));
        return ResponseEntity.ok(ApiResponse.ok("Tạo lịch dạy thành công", saved));
    }

    @PutMapping("/sessions/{id}")
    @Transactional
    @PreAuthorize("hasAnyRole('TRAINING', 'ADMIN')")
    public ResponseEntity<?> updateSession(@PathVariable Long id, @RequestBody ScheduleSession body) {
        return scheduleRepo.findById(id).map(s -> {
            var before = scheduleNotifications.capture(s);
            boolean periodChanged = body.getPeriod() != null && !Objects.equals(s.getPeriod(), body.getPeriod());
            if (body.getMaLHP() != null) s.setMaLHP(body.getMaLHP());
            if (body.getCourse() != null) s.setCourse(body.getCourse());
            if (body.getCourseCode() != null) s.setCourseCode(body.getCourseCode());
            if (body.getClassGroup() != null) s.setClassGroup(body.getClassGroup());
            if (body.getDayOfWeek() != null) s.setDayOfWeek(body.getDayOfWeek());
            if (body.getDayIndex() != null) s.setDayIndex(body.getDayIndex());
            if (body.getPeriod() != null) s.setPeriod(body.getPeriod());
            if (body.getRoom() != null) s.setRoom(body.getRoom());
            if (body.getTeacher() != null) s.setTeacher(body.getTeacher());
            if (body.getWeeks() != null) s.setWeeks(body.getWeeks());
            if (body.getStartTime() != null) s.setStartTime(body.getStartTime());
            if (body.getEndTime() != null) s.setEndTime(body.getEndTime());
            if (body.getSemester() != null) s.setSemester(body.getSemester());
            if (body.getTeacherId() != null) s.setTeacherId(body.getTeacherId());
            normalizeSession(s, periodChanged || s.getStartTime() == null || s.getEndTime() == null);
            ScheduleSession saved = scheduleRepo.save(s);
            scheduleNotifications.publish(before, scheduleNotifications.capture(saved));
            return ResponseEntity.ok(ApiResponse.ok("Cập nhật thành công", saved));
        }).orElse(ResponseEntity.status(404).body(ApiResponse.error("Không tìm thấy lịch dạy")));
    }

    @DeleteMapping("/sessions/{id}")
    public ResponseEntity<?> deleteSession(@PathVariable Long id) {
        if (!scheduleRepo.existsById(id))
            return ResponseEntity.status(404).body(ApiResponse.error("Không tìm thấy lịch dạy"));
        scheduleRepo.deleteById(id);
        return ResponseEntity.ok(ApiResponse.ok("Xóa thành công", null));
    }

    // ─── Exam Schedules ───────────────────────────────────────────────────────

    @GetMapping("/exams")
    public ResponseEntity<?> exams(@RequestParam(required=false) String semester) {
        Set<String> codes = semester != null && !semester.isBlank() ? Set.of(semester) : CurrentSemesterRules.codes(semesterRepo.findAllByCurrentTrue());
        List<ExamSchedule> result = codes.stream().flatMap(code -> examRepo.findBySemester(code).stream()).toList();
        return ResponseEntity.ok(ApiResponse.ok(result));
    }

    @PostMapping("/exams")
    @Transactional
    @PreAuthorize("hasAnyRole('TRAINING', 'ADMIN')")
    public ResponseEntity<?> createExam(@RequestBody ExamSchedule exam) {
        ExamSchedule saved = examRepo.save(exam);
        scheduleNotifications.publish(null, scheduleNotifications.capture(saved));
        return ResponseEntity.ok(ApiResponse.ok("Tạo lịch thi thành công", saved));
    }

    @PutMapping("/exams/{id}")
    @Transactional
    @PreAuthorize("hasAnyRole('TRAINING', 'ADMIN')")
    public ResponseEntity<?> updateExam(@PathVariable Long id, @RequestBody ExamSchedule body) {
        return examRepo.findById(id).map(e -> {
            var before = scheduleNotifications.capture(e);
            if (body.getMaLHP() != null) e.setMaLHP(body.getMaLHP());
            if (body.getCourse() != null) e.setCourse(body.getCourse());
            if (body.getCourseCode() != null) e.setCourseCode(body.getCourseCode());
            if (body.getClassGroup() != null) e.setClassGroup(body.getClassGroup());
            if (body.getDate() != null) e.setDate(body.getDate());
            if (body.getTime() != null) e.setTime(body.getTime());
            if (body.getEndTime() != null) e.setEndTime(body.getEndTime());
            if (body.getRoom() != null) e.setRoom(body.getRoom());
            if (body.getDuration() != null) e.setDuration(body.getDuration());
            if (body.getType() != null) e.setType(body.getType());
            if (body.getSupervisor() != null) e.setSupervisor(body.getSupervisor());
            if (body.getSemester() != null) e.setSemester(body.getSemester());
            ExamSchedule saved = examRepo.save(e);
            scheduleNotifications.publish(before, scheduleNotifications.capture(saved));
            return ResponseEntity.ok(ApiResponse.ok("Cập nhật thành công", saved));
        }).orElse(ResponseEntity.status(404).body(ApiResponse.error("Không tìm thấy lịch thi")));
    }

    @DeleteMapping("/exams/{id}")
    @Transactional
    @PreAuthorize("hasAnyRole('TRAINING', 'ADMIN')")
    public ResponseEntity<?> deleteExam(@PathVariable Long id) {
        var existing = examRepo.findById(id);
        if (existing.isEmpty())
            return ResponseEntity.status(404).body(ApiResponse.error("Không tìm thấy lịch thi"));
        var before = scheduleNotifications.capture(existing.get());
        examRepo.deleteById(id);
        scheduleNotifications.publish(before, null);
        return ResponseEntity.ok(ApiResponse.ok("Xóa thành công", null));
    }

    // ─── Personal Schedule ────────────────────────────────────────────────────

    @GetMapping("/my-schedule")
    public ResponseEntity<?> mySchedule(@RequestParam(required=false) String semester) {
        var auth = SecurityContextHolder.getContext().getAuthentication();
        String refId = (String) auth.getDetails();
        if (refId == null) return ResponseEntity.status(400).body(ApiResponse.error("Không xác định người dùng"));

        boolean isStudent = auth.getAuthorities().stream()
            .anyMatch(a -> a.getAuthority().equals("ROLE_STUDENT"));

        Optional<Semester> selectedSemester;
        if (semester != null && !semester.isBlank()) {
            selectedSemester = semesterRepo.findByCode(semester);
            if (selectedSemester.isEmpty()) {
                return ResponseEntity.status(404).body(ApiResponse.error("Không tìm thấy học kỳ"));
            }
        } else {
            selectedSemester = isStudent ? findCurrentSemester(refId, true) : Optional.empty();
        }
        String semesterCode = selectedSemester.map(Semester::getCode).orElse(null);

        List<ScheduleSession> result;
        if (isStudent) {
            if (selectedSemester.isEmpty() || !isSchedulePublished(selectedSemester.get(),
                    LocalDate.now(ZoneId.of("Asia/Ho_Chi_Minh")))) {
                return ResponseEntity.ok(ApiResponse.ok(Collections.emptyList()));
            }
            Set<String> maLHPs = regRepo.findByMaSV(refId).stream()
                .filter(reg -> classSectionRepo.findById(reg.getMaLHP())
                        .map(section -> semesterCode.equals(section.getMaHK())).orElse(false))
                .map(Registration::getMaLHP)
                .collect(Collectors.toSet());
            if (maLHPs.isEmpty()) {
                result = Collections.emptyList();
            } else {
                // Auto-sync ClassSections that don't have ScheduleSessions
                for (String maLHP : maLHPs) {
                    if (scheduleRepo.findByMaLHP(maLHP).isEmpty()) {
                        classSectionRepo.findById(maLHP).ifPresent(this::syncScheduleSession);
                    }
                }
                List<ScheduleSession> allSessions = selectedSemester
                    .map(s -> scheduleRepo.findBySemester(s.getCode()))
                    .orElse(scheduleRepo.findAll());
                result = allSessions.stream()
                    .filter(s -> maLHPs.contains(s.getMaLHP()))
                    .toList();
            }
        } else {
            // A teacher can teach multiple cohorts; use every current semester, not just one.
            Set<String> codes = semester != null && !semester.isBlank()
                ? Set.of(semester) : CurrentSemesterRules.codes(semesterRepo.findAllByCurrentTrue());
            for (ClassSection cs : classSectionRepo.findByMaGV(refId)) {
                if (codes.contains(cs.getMaHK()) && scheduleRepo.findByMaLHP(cs.getMaLHP()).isEmpty()) syncScheduleSession(cs);
            }
            result = codes.stream().flatMap(code -> scheduleRepo.findBySemester(code).stream())
                .filter(s -> refId.equals(s.getTeacherId())).toList();
        }
        return ResponseEntity.ok(ApiResponse.ok(result));
    }

    @GetMapping("/my-exams")
    public ResponseEntity<?> myExams() {
        var auth = SecurityContextHolder.getContext().getAuthentication();
        String refId = (String) auth.getDetails();
        if (refId == null) return ResponseEntity.status(400).body(ApiResponse.error("Không xác định người dùng"));

        boolean isStudent = auth.getAuthorities().stream()
            .anyMatch(a -> a.getAuthority().equals("ROLE_STUDENT"));

        Set<String> codes = isStudent ? findCurrentSemester(refId, true).map(s -> Set.of(s.getCode())).orElse(Set.of())
                : CurrentSemesterRules.codes(semesterRepo.findAllByCurrentTrue());
        List<ExamSchedule> allExams = codes.stream().flatMap(code -> examRepo.findBySemester(code).stream()).toList();

        List<ExamSchedule> result;
        if (isStudent) {
            Set<String> maLHPs = regRepo.findByMaSV(refId).stream()
                .map(Registration::getMaLHP)
                .collect(Collectors.toSet());
            result = allExams.stream()
                .filter(e -> maLHPs.contains(e.getMaLHP()))
                .toList();
        } else {
            result = allExams;
        }
        return ResponseEntity.ok(ApiResponse.ok(result));
    }

    static boolean isSchedulePublished(Semester semester, LocalDate today) {
        // An explicit lock closes registration immediately, even before the deadline.
        if (Boolean.TRUE.equals(semester.getRegistrationLocked())) return true;
        if (semester.getRegistrationEnd() == null || semester.getStartDate() == null) return false;
        try {
            LocalDate registrationEnd = LocalDate.parse(semester.getRegistrationEnd());
            LocalDate startDate = LocalDate.parse(semester.getStartDate());
            return today.isAfter(registrationEnd) && startDate.isAfter(registrationEnd);
        } catch (DateTimeParseException e) {
            return false;
        }
    }

    private Optional<Semester> findCurrentSemester(String refId, boolean isStudent) {
        if (!isStudent) return Optional.empty();
        var student = studentRepo.findById(refId).orElse(null);
        if (student == null) return Optional.empty();
        var candidates = CurrentLearningService.applicableSemesters(semesterRepo.findAllByCurrentTrue(), student.getKhoaHoc());
        return candidates.size() == 1 ? Optional.of(candidates.get(0)) : Optional.empty();
    }

    // ─── Auto-sync ClassSection → ScheduleSession ────────────────────────────

    private void syncScheduleSession(ClassSection cs) {
        if (cs.getThu() == null || cs.getTietHoc() == null) return;
        String courseName = courseRepo.findById(cs.getMaMH()).map(Course::getTenMH).orElse(cs.getMaMH());
        String teacherName = cs.getMaGV() != null
            ? teacherRepo.findById(cs.getMaGV()).map(Teacher::getHoTen).orElse(cs.getMaGV())
            : "";
        int dayIdx = parseDayIndex(cs.getThu());
        String[] parts = cs.getTietHoc().split("-");
        int startTiet = 0, endTiet = 0;
        try {
            startTiet = Integer.parseInt(parts[0].trim());
            endTiet = parts.length >= 2 ? Integer.parseInt(parts[1].trim()) : startTiet;
        } catch (NumberFormatException ignored) {}

        List<ScheduleSession> existing = scheduleRepo.findByMaLHP(cs.getMaLHP());
        ScheduleSession session = existing.isEmpty() ? new ScheduleSession() : existing.get(0);
        session.setMaLHP(cs.getMaLHP());
        session.setCourse(courseName);
        session.setCourseCode(cs.getMaMH());
        session.setClassGroup(cs.getMaLHP());
        String thuVal = cs.getThu();
        if (thuVal != null && thuVal.trim().startsWith("Thứ")) {
            session.setDayOfWeek(thuVal.trim());
        } else {
            session.setDayOfWeek("Thứ " + (thuVal != null ? thuVal.trim() : ""));
        }
        session.setDayIndex(dayIdx);
        session.setPeriod(cs.getTietHoc());
        session.setRoom(cs.getPhongHoc());
        session.setTeacher(teacherName);
        session.setTeacherId(cs.getMaGV());
        session.setSemester(cs.getMaHK());
        session.setWeeks("1-15");
        if (startTiet > 0) session.setStartTime(tietToTime(startTiet, true));
        if (endTiet > 0) session.setEndTime(tietToTime(endTiet, false));
        scheduleRepo.save(session);
    }

    private void normalizeSession(ScheduleSession session, boolean deriveTimes) {
        if (session.getMaLHP() != null) classSectionRepo.findById(session.getMaLHP()).ifPresent(c -> {
            session.setCourseCode(c.getMaMH());
            session.setCourse(courseRepo.findById(c.getMaMH()).map(Course::getTenMH).orElse(c.getMaMH()));
            session.setClassGroup(c.getMaLHP());
            session.setSemester(c.getMaHK());
            session.setTeacherId(c.getMaGV());
            if (c.getMaGV() != null) session.setTeacher(teacherRepo.findById(c.getMaGV()).map(Teacher::getHoTen).orElse(c.getMaGV()));
        });
        if (deriveTimes && session.getPeriod() != null) {
            try {
                String[] p = session.getPeriod().split("-");
                int start = Integer.parseInt(p[0].trim());
                int end = p.length > 1 ? Integer.parseInt(p[1].trim()) : start;
                if (start >= 1 && end >= start && end <= 10) {
                    session.setStartTime(tietToTime(start, true)); session.setEndTime(tietToTime(end, false));
                }
            } catch (NumberFormatException ignored) {}
        }
    }

    private int parseDayIndex(String thu) {
        if (thu == null) return 0;
        try { return Integer.parseInt(thu.trim()); }
        catch (NumberFormatException e) {
            String[] parts = thu.split("\\s+");
            try { return Integer.parseInt(parts[parts.length - 1]); }
            catch (NumberFormatException ex) { return 0; }
        }
    }

    private String tietToTime(int tiet, boolean start) {
        String[][] times = {
            {"07:00","07:50"}, {"08:00","08:50"}, {"09:00","09:50"},
            {"09:45","10:35"}, {"10:45","11:35"}, {"11:45","12:35"},
            {"13:00","13:50"}, {"14:00","14:50"}, {"15:00","15:50"}, {"16:00","16:50"}
        };
        int idx = Math.min(Math.max(tiet - 1, 0), times.length - 1);
        return start ? times[idx][0] : times[idx][1];
    }
}
