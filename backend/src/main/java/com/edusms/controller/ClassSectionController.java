package com.edusms.controller;
import com.edusms.dto.ApiResponse;
import com.edusms.entity.*;
import com.edusms.repository.*;
import com.edusms.service.ScheduleNotificationService;
import com.edusms.service.CurrentSemesterRules;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.http.ResponseEntity;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.*;
import java.util.*;
import java.util.stream.Collectors;

@RestController @RequestMapping("/api/class-sections")
public class ClassSectionController {
    private final ClassSectionRepository classSectionRepo;
    private final RegistrationRepository regRepo;
    private final ScheduleSessionRepository scheduleRepo;
    private final GradeRepository gradeRepo;
    private final AttendanceRepository attendanceRepo;
    private final ExamScheduleRepository examRepo;
    private final DocumentRepository documentRepo;
    private final AssignmentRepository assignmentRepo;
    private final SubmissionRepository submissionRepo;
    private final CourseRepository courseRepo;
    private final TeacherRepository teacherRepo;
    private final SemesterRepository semesterRepo;
    private final ScheduleNotificationService scheduleNotifications;

    public ClassSectionController(ClassSectionRepository c, RegistrationRepository r,
                                   ScheduleSessionRepository sr,
                                   GradeRepository gr, AttendanceRepository ar,
                                   ExamScheduleRepository er, DocumentRepository dr,
                                   AssignmentRepository asr, SubmissionRepository sur,
                                   CourseRepository cr, TeacherRepository tr,
                                   SemesterRepository smr, ScheduleNotificationService scheduleNotifications) {
        classSectionRepo=c; regRepo=r; scheduleRepo=sr;
        gradeRepo=gr; attendanceRepo=ar; examRepo=er;
        documentRepo=dr; assignmentRepo=asr; submissionRepo=sur;
        courseRepo=cr; teacherRepo=tr; semesterRepo=smr; this.scheduleNotifications=scheduleNotifications;
    }

    @GetMapping
    public ResponseEntity<?> list(@RequestParam(required=false) String maHK,
                                   @RequestParam(required=false) String maGV,
                                   @RequestParam(required=false) Integer khoaHoc,
                                   @RequestParam(defaultValue="false") boolean currentOnly) {
        List<ClassSection> result = classSectionRepo.findAll();
        if (currentOnly) { var current = CurrentSemesterRules.codes(semesterRepo.findAllByCurrentTrue()); result = result.stream().filter(c -> current.contains(c.getMaHK())).toList(); }
        if (maHK != null && !maHK.isBlank()) {
            result = result.stream()
                    .filter(cs -> maHK.equals(cs.getMaHK()))
                    .collect(Collectors.toList());
        }
        if (khoaHoc != null) {
            List<Semester> semesters = semesterRepo.findByKhoaHoc(khoaHoc);
            Set<String> maHKs = semesters.stream().map(Semester::getCode).collect(Collectors.toSet());
            result = result.stream()
                .filter(cs -> maHKs.contains(cs.getMaHK())
                        && (cs.getKhoaHoc() == null || cs.getKhoaHoc().equals(khoaHoc)))
                .collect(Collectors.toList());
        }
        if (maGV != null && !maGV.isBlank()) {
            result = result.stream()
                    .filter(cs -> maGV.equals(cs.getMaGV()))
                    .collect(Collectors.toList());
        }

        List<Map<String,Object>> enriched = new ArrayList<>();
        for (ClassSection cs : result) {
            Map<String,Object> m = new HashMap<>();
            m.put("maLHP", cs.getMaLHP()); m.put("maMH", cs.getMaMH()); m.put("maGV", cs.getMaGV());
            m.put("maHK", cs.getMaHK()); m.put("phongHoc", cs.getPhongHoc()); m.put("thu", cs.getThu());
            m.put("tietHoc", cs.getTietHoc()); m.put("siSoToiDa", cs.getSiSoToiDa());
            m.put("maNganh", cs.getMaNganh());
            if (cs.getFacultyId() != null) m.put("facultyId", cs.getFacultyId());
            if (cs.getKhoaHoc() != null) m.put("khoaHoc", cs.getKhoaHoc());
            m.put("isRetake", cs.getIsRetake());
            m.put("gradesLocked", cs.getGradesLocked());
            m.put("siSoHienTai", regRepo.countByMaLHP(cs.getMaLHP()));
            courseRepo.findById(cs.getMaMH()).ifPresent(c -> {
                m.put("tenMH", c.getTenMH()); m.put("soTinChi", c.getSoTinChi());
            });
            teacherRepo.findById(cs.getMaGV()).ifPresent(t -> m.put("tenGV", t.getHoTen()));
            enriched.add(m);
        }
        return ResponseEntity.ok(ApiResponse.ok(enriched));
    }

    @GetMapping("/{id}")
    public ResponseEntity<?> get(@PathVariable String id) {
        return classSectionRepo.findById(id).map(c -> ResponseEntity.ok(ApiResponse.ok(c)))
            .orElse(ResponseEntity.status(404).body(ApiResponse.error("Không tìm thấy lớp học phần")));
    }

    @PostMapping
    @Transactional
    @PreAuthorize("hasAnyRole('TRAINING', 'ADMIN')")
    public ResponseEntity<?> create(@RequestBody ClassSection cs) {
        if (classSectionRepo.existsById(cs.getMaLHP()))
            return ResponseEntity.status(409).body(ApiResponse.error("Mã lớp học phần đã tồn tại"));
        ClassSection saved = classSectionRepo.save(cs);
        syncScheduleSession(saved);
        scheduleNotifications.publish(null, scheduleNotifications.capture(saved));
        return ResponseEntity.ok(ApiResponse.ok("Tạo thành công", saved));
    }

    @PutMapping("/{id}")
    @Transactional
    @PreAuthorize("hasAnyRole('TRAINING', 'ADMIN', 'HEAD')")
    public ResponseEntity<?> update(@PathVariable String id, @RequestBody ClassSection body) {
        return classSectionRepo.findById(id).map(c -> {
            var before = scheduleNotifications.capture(c);
            boolean scheduleChanged = (body.getMaGV() != null && !Objects.equals(c.getMaGV(), body.getMaGV()))
                || (body.getPhongHoc() != null && !Objects.equals(c.getPhongHoc(), body.getPhongHoc()))
                || (body.getThu() != null && !Objects.equals(c.getThu(), body.getThu()))
                || (body.getTietHoc() != null && !Objects.equals(c.getTietHoc(), body.getTietHoc()));
            if (body.getMaGV() != null) c.setMaGV(body.getMaGV());
            if (body.getPhongHoc() != null) c.setPhongHoc(body.getPhongHoc());
            if (body.getThu() != null) c.setThu(body.getThu());
            if (body.getTietHoc() != null) c.setTietHoc(body.getTietHoc());
            if (body.getMaNganh() != null) c.setMaNganh(body.getMaNganh());
            if (body.getFacultyId() != null) c.setFacultyId(body.getFacultyId());
            if (body.getKhoaHoc() != null) c.setKhoaHoc(body.getKhoaHoc());
            if (body.getIsRetake() != null) c.setIsRetake(body.getIsRetake());
            if (body.getSiSoToiDa() != null) c.setSiSoToiDa(body.getSiSoToiDa());
            if (body.getGradesLocked() != null) c.setGradesLocked(body.getGradesLocked());
            ClassSection updated = classSectionRepo.save(c);
            if (scheduleChanged) {
                syncScheduleSession(updated);
                if (updated.getMaGV() != null) {
                    String name = teacherRepo.findById(updated.getMaGV()).map(Teacher::getHoTen).orElse(updated.getMaGV());
                    for (ScheduleSession session : scheduleRepo.findByMaLHP(updated.getMaLHP())) {
                        if (!Objects.equals(session.getTeacherId(), updated.getMaGV())) {
                            session.setTeacherId(updated.getMaGV()); session.setTeacher(name);
                            scheduleRepo.save(session);
                        }
                    }
                }
                scheduleNotifications.publish(before, scheduleNotifications.capture(updated));
            }
            return ResponseEntity.ok(ApiResponse.ok("Cập nhật thành công", updated));
        }).orElse(ResponseEntity.status(404).body(ApiResponse.error("Không tìm thấy")));
    }

    @DeleteMapping("/{id}")
    @Transactional
    public ResponseEntity<?> delete(@PathVariable String id) {
        if (!classSectionRepo.existsById(id))
            return ResponseEntity.status(404).body(ApiResponse.error("Không tìm thấy lớp học phần"));

        List<Assignment> assignments = assignmentRepo.findByMaLHP(id);
        for (Assignment a : assignments) {
            submissionRepo.deleteAll(submissionRepo.findByAssignmentId(a.getId()));
        }
        assignmentRepo.deleteAll(assignments);
        documentRepo.deleteAll(documentRepo.findByMaLHP(id));
        examRepo.deleteAll(examRepo.findByMaLHP(id));
        attendanceRepo.deleteAll(attendanceRepo.findByMaLHP(id));
        gradeRepo.deleteByMaLHP(id);
        regRepo.deleteByMaLHP(id);
        scheduleRepo.deleteAll(scheduleRepo.findByMaLHP(id));
        classSectionRepo.deleteById(id);

        return ResponseEntity.ok(ApiResponse.ok("Đã xóa lớp học phần và toàn bộ dữ liệu liên quan", null));
    }

    private void syncScheduleSession(ClassSection cs) {
        if (cs.getThu() == null || cs.getTietHoc() == null) return;
        String courseName = courseRepo.findById(cs.getMaMH()).map(Course::getTenMH).orElse(cs.getMaMH());
        String teacherName = teacherRepo.findById(cs.getMaGV()).map(Teacher::getHoTen).orElse(cs.getMaGV());
        int dayIdx = parseDayIndex(cs.getThu());
        String[] parts = cs.getTietHoc().split("-");
        int startTiet = 0, endTiet = 0;
        try { startTiet = Integer.parseInt(parts[0].trim()); endTiet = parts.length >= 2 ? Integer.parseInt(parts[1].trim()) : startTiet; } catch (NumberFormatException ignored) {}
        List<ScheduleSession> existing = scheduleRepo.findByMaLHP(cs.getMaLHP());
        ScheduleSession session = existing.isEmpty() ? new ScheduleSession() : existing.get(0);
        session.setMaLHP(cs.getMaLHP()); session.setCourse(courseName); session.setCourseCode(cs.getMaMH());
        session.setClassGroup(cs.getMaLHP());
        String thuVal = cs.getThu();
        if (thuVal != null && thuVal.trim().startsWith("Thứ")) {
            session.setDayOfWeek(thuVal.trim());
        } else {
            session.setDayOfWeek("Thứ " + (thuVal != null ? thuVal.trim() : ""));
        }
        session.setDayIndex(dayIdx); session.setPeriod(cs.getTietHoc()); session.setRoom(cs.getPhongHoc());
        session.setTeacher(teacherName); session.setTeacherId(cs.getMaGV());
        session.setSemester(cs.getMaHK()); session.setWeeks("1-15");
        if (startTiet > 0) session.setStartTime(tietToTime(startTiet, true));
        if (endTiet > 0) session.setEndTime(tietToTime(endTiet, false));
        scheduleRepo.save(session);
    }
    private int parseDayIndex(String thu) {
        if (thu == null) return 0;
        try { return Integer.parseInt(thu.trim()); } catch (NumberFormatException e) {
            String[] parts = thu.split("\\s+");
            try { return Integer.parseInt(parts[parts.length - 1]); } catch (NumberFormatException ex) { return 0; }
        }
    }
    private String tietToTime(int tiet, boolean start) {
        String[][] times = {{"07:00","07:50"},{"08:00","08:50"},{"09:00","09:50"},{"09:45","10:35"},{"10:45","11:35"},{"11:45","12:35"},{"13:00","13:50"},{"14:00","14:50"},{"15:00","15:50"},{"16:00","16:50"}};
        int idx = Math.min(Math.max(tiet - 1, 0), times.length - 1);
        return start ? times[idx][0] : times[idx][1];
    }
}
