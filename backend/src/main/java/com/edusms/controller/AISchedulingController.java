package com.edusms.controller;

import com.edusms.dto.ApiResponse;
import com.edusms.entity.*;
import com.edusms.repository.*;
import com.edusms.service.ScheduleNotificationService;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.*;

import java.util.*;

@RestController
@RequestMapping("/api/schedule/ai-auto")
public class AISchedulingController {

    private final ClassSectionRepository classSectionRepo;
    private final CourseRepository courseRepo;
    private final TeacherRepository teacherRepo;
    private final RoomRepository roomRepo;
    private final ScheduleSessionRepository scheduleSessionRepo;
    private final ScheduleNotificationService scheduleNotifications;

    public AISchedulingController(ClassSectionRepository classSectionRepo,
                                  CourseRepository courseRepo,
                                  TeacherRepository teacherRepo,
                                  RoomRepository roomRepo,
                                  ScheduleSessionRepository scheduleSessionRepo, ScheduleNotificationService scheduleNotifications) {
        this.classSectionRepo = classSectionRepo;
        this.courseRepo = courseRepo;
        this.teacherRepo = teacherRepo;
        this.roomRepo = roomRepo;
        this.scheduleSessionRepo = scheduleSessionRepo;
        this.scheduleNotifications = scheduleNotifications;
    }

    @PostMapping
    @Transactional
    @PreAuthorize("hasAnyRole('TRAINING', 'ADMIN')")
    public ResponseEntity<?> autoSchedule(@RequestBody Map<String, Object> body) {
        String maHK = (String) body.get("maHK");
        String maNganh = (String) body.get("maNganh"); // can be "*" or specific e.g. "KTPM"
        Integer facultyId = body.get("facultyId") != null ? Integer.parseInt(body.get("facultyId").toString()) : null;
        Integer khoaHoc = body.get("khoaHoc") != null ? Integer.parseInt(body.get("khoaHoc").toString()) : null;
        Integer siSoToiDa = body.get("siSoToiDa") != null ? Integer.parseInt(body.get("siSoToiDa").toString()) : 40;

        @SuppressWarnings("unchecked")
        List<String> courseCodes = (List<String>) body.get("courseCodes");

        if (maHK == null || maHK.isBlank() || courseCodes == null || courseCodes.isEmpty()) {
            return ResponseEntity.badRequest().body(ApiResponse.error("Thiếu mã học kỳ hoặc danh sách môn học"));
        }

        // 1. Load active teachers
        List<Teacher> teachers = teacherRepo.findAll().stream()
                .filter(t -> "active".equalsIgnoreCase(t.getTrangThai()))
                .toList();

        // 2. Load active rooms
        List<Room> rooms = roomRepo.findAll().stream()
                .filter(r -> r.getTrangThai() == null || r.getTrangThai())
                .toList();

        if (rooms.isEmpty()) {
            return ResponseEntity.badRequest().body(ApiResponse.error("Không tìm thấy phòng học trống khả dụng trong hệ thống"));
        }

        // 3. Load existing ClassSections for conflict checking in this semester
        List<ClassSection> existingSections = new ArrayList<>(classSectionRepo.findByMaHK(maHK));

        // 4. Slots definition
        String[] days = {"2", "3", "4", "5", "6", "7"}; // Thứ 2 -> Thứ 7
        String[] periods = {"1-3", "4-6", "7-9"}; // 3 ca học chuẩn

        List<Map<String, Object>> scheduledList = new ArrayList<>();
        List<Map<String, Object>> failedList = new ArrayList<>();

        // 5. Greedy CSP Scheduling
        for (String courseCode : courseCodes) {
            Optional<Course> courseOpt = courseRepo.findById(courseCode);
            if (courseOpt.isEmpty()) {
                failedList.add(Map.of("courseCode", courseCode, "reason", "Không tìm thấy môn học trong cơ sở dữ liệu"));
                continue;
            }
            Course course = courseOpt.get();

            // Filter compatible teachers based on course category
            List<Teacher> compatibleTeachers = new ArrayList<>();
            String loaiMon = course.getLoaiMon() != null ? course.getLoaiMon() : "CHUYEN_NGANH";

            if ("DAI_CUONG".equalsIgnoreCase(loaiMon)) {
                // Môn đại cương: ai cũng dạy được
                compatibleTeachers.addAll(teachers);
            } else {
                // Môn cơ sở ngành hoặc chuyên ngành: giáo viên cùng khoa mới dạy được
                Long courseFacultyId = course.getFacultyId();
                if (courseFacultyId != null) {
                    compatibleTeachers = teachers.stream()
                            .filter(t -> t.getFaculty() != null && courseFacultyId.equals(t.getFaculty().getId()))
                            .toList();
                } else if (facultyId != null) {
                    compatibleTeachers = teachers.stream()
                            .filter(t -> t.getFaculty() != null && Long.valueOf(facultyId).equals(t.getFaculty().getId()))
                            .toList();
                } else {
                    // Fallback nếu không có khoa: chọn tất cả giảng viên
                    compatibleTeachers.addAll(teachers);
                }
            }

            if (compatibleTeachers.isEmpty()) {
                failedList.add(Map.of("courseCode", courseCode, "courseName", course.getTenMH(), "reason", "Không tìm thấy giảng viên phù hợp thuộc khoa của môn học này"));
                continue;
            }

            boolean scheduled = false;

            // Xáo trộn ngẫu nhiên một chút các slot để tránh dồn hết lớp vào Thứ 2 tiết 1-3
            List<String> dayList = Arrays.asList(days);
            List<String> periodList = Arrays.asList(periods);
            Collections.shuffle(dayList);
            Collections.shuffle(periodList);

            // Duyệt tìm slot trống không xung đột
            outerLoop:
            for (String day : dayList) {
                for (String period : periodList) {
                    for (Room room : rooms) {
                        for (Teacher teacher : compatibleTeachers) {

                            // Check conflicts:
                            boolean conflict = false;

                            for (ClassSection cs : existingSections) {
                                // 1. Trùng lịch giảng viên
                                if (cs.getMaGV().equals(teacher.getMaGV()) && day.equals(cs.getThu()) && period.equals(cs.getTietHoc())) {
                                    conflict = true;
                                    break;
                                }
                                // 2. Trùng phòng học
                                if (room.getMaPhong().equals(cs.getPhongHoc()) && day.equals(cs.getThu()) && period.equals(cs.getTietHoc())) {
                                    conflict = true;
                                    break;
                                }
                                // 3. Trùng lịch nhóm lớp học (sinh viên cùng ngành + cùng khóa không thể học 2 môn cùng lúc)
                                if (khoaHoc != null && cs.getKhoaHoc() != null && cs.getKhoaHoc().equals(khoaHoc) &&
                                        maNganh != null && cs.getMaNganh() != null && cs.getMaNganh().equals(maNganh) &&
                                        day.equals(cs.getThu()) && period.equals(cs.getTietHoc())) {
                                    conflict = true;
                                    break;
                                }
                            }

                            if (!conflict) {
                                // Tìm thấy slot phù hợp! Tạo lớp học phần
                                String maLHP = "LHP_" + courseCode + "_" + (100 + new Random().nextInt(900));
                                while (classSectionRepo.existsById(maLHP)) {
                                    maLHP = "LHP_" + courseCode + "_" + (100 + new Random().nextInt(900));
                                }

                                ClassSection newSection = ClassSection.builder()
                                        .maLHP(maLHP)
                                        .maMH(courseCode)
                                        .maGV(teacher.getMaGV())
                                        .maHK(maHK)
                                        .phongHoc(room.getMaPhong())
                                        .thu(day)
                                        .tietHoc(period)
                                        .maNganh(maNganh != null ? maNganh : course.getMaNganh())
                                        .facultyId(course.getFacultyId() != null ? course.getFacultyId().intValue() : facultyId)
                                        .khoaHoc(khoaHoc)
                                        .siSoToiDa(siSoToiDa)
                                        .isRetake(false)
                                        .gradesLocked(false)
                                        .build();

                                ClassSection saved = classSectionRepo.save(newSection);
                                existingSections.add(saved); // Cập nhật danh sách để tránh trùng môn tiếp theo

                                // Đồng bộ sang bảng lịch dạy cá nhân ScheduleSession
                                syncScheduleSession(saved, course.getTenMH(), teacher.getHoTen());
                                scheduleNotifications.publish(null, scheduleNotifications.capture(saved));

                                scheduledList.add(Map.of(
                                        "maLHP", saved.getMaLHP(),
                                        "maMH", saved.getMaMH(),
                                        "tenMH", course.getTenMH(),
                                        "giangVien", teacher.getHoTen(),
                                        "maGV", teacher.getMaGV(),
                                        "phongHoc", saved.getPhongHoc(),
                                        "thu", "Thứ " + saved.getThu(),
                                        "tietHoc", saved.getTietHoc()
                                ));

                                scheduled = true;
                                break outerLoop;
                            }
                        }
                    }
                }
            }

            if (!scheduled) {
                failedList.add(Map.of(
                        "courseCode", courseCode,
                        "courseName", course.getTenMH(),
                        "reason", "Không tìm thấy khe thời gian hoặc phòng học/giảng viên trống (bị trùng lịch hoàn toàn)"
                ));
            }
        }

        Map<String, Object> response = new LinkedHashMap<>();
        response.put("successCount", scheduledList.size());
        response.put("failedCount", failedList.size());
        response.put("scheduled", scheduledList);
        response.put("failed", failedList);

        return ResponseEntity.ok(ApiResponse.ok("Xếp lịch tự động bằng AI hoàn tất", response));
    }

    private void syncScheduleSession(ClassSection cs, String courseName, String teacherName) {
        if (cs.getThu() == null || cs.getTietHoc() == null) return;
        int dayIdx = parseDayIndex(cs.getThu());
        String[] parts = cs.getTietHoc().split("-");
        int startTiet = 0, endTiet = 0;
        try {
            startTiet = Integer.parseInt(parts[0].trim());
            endTiet = parts.length >= 2 ? Integer.parseInt(parts[1].trim()) : startTiet;
        } catch (NumberFormatException ignored) {}

        List<ScheduleSession> existing = scheduleSessionRepo.findByMaLHP(cs.getMaLHP());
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
        scheduleSessionRepo.save(session);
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