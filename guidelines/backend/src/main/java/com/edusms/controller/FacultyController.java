package com.edusms.controller;
import com.edusms.dto.ApiResponse;
import com.edusms.entity.*;
import com.edusms.repository.*;
import com.edusms.security.SecurityHelper;
import com.edusms.service.AuditLogService;
import org.springframework.http.ResponseEntity;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.*;
import java.util.*;

@RestController @RequestMapping("/api/faculties")
public class FacultyController {
    private final FacultyRepository facultyRepo;
    private final StudentRepository studentRepo;
    private final TeacherRepository teacherRepo;
    private final MajorRepository majorRepo;
    private final AuditLogService auditLog;
    private final SecurityHelper security;

    public FacultyController(FacultyRepository f, StudentRepository s, TeacherRepository t, MajorRepository m,
                             AuditLogService al, SecurityHelper sh) {
        facultyRepo = f; studentRepo = s; teacherRepo = t; majorRepo = m;
        auditLog = al; security = sh;
    }

    @GetMapping
    public ResponseEntity<?> list() {
        List<Faculty> faculties = facultyRepo.findAll();
        List<Map<String, Object>> result = new ArrayList<>();
        for (Faculty f : faculties) {
            Map<String, Object> m = new HashMap<>();
            m.put("id", f.getId());
            m.put("name", f.getName());
            m.put("code", f.getCode());
            m.put("headTeacherId", f.getHeadTeacherId());
            m.put("headTeacherName", f.getHeadTeacherName());
            m.put("studentCount", studentRepo.countByFaculty_Id(f.getId()));
            m.put("teacherCount", teacherRepo.countByFaculty_Id(f.getId()));
            result.add(m);
        }
        return ResponseEntity.ok(ApiResponse.ok(result));
    }

    @GetMapping("/{id}")
    public ResponseEntity<?> get(@PathVariable Long id) {
        return facultyRepo.findById(id)
            .map(f -> ResponseEntity.ok(ApiResponse.ok(f)))
            .orElse(ResponseEntity.status(404).body(ApiResponse.error("Không tìm thấy khoa")));
    }

    @PostMapping
    public ResponseEntity<?> create(@RequestBody Faculty faculty) {
        if (faculty.getCode() != null && !faculty.getCode().isBlank()
            && facultyRepo.existsByCode(faculty.getCode()))
            return ResponseEntity.status(409).body(ApiResponse.error("Mã khoa đã tồn tại"));
        Faculty saved = facultyRepo.save(faculty);
        auditLog.logCreate(security.getCurrentUsername(), security.getCurrentRole(), "Faculties", "Tạo khoa: " + saved.getName() + " (" + (saved.getCode() != null ? saved.getCode() : "") + ")");
        return ResponseEntity.ok(ApiResponse.ok("Tạo khoa thành công", saved));
    }

    @PutMapping("/{id}")
    public ResponseEntity<?> update(@PathVariable Long id, @RequestBody Faculty body) {
        return facultyRepo.findById(id).map(f -> {
            if (body.getName() != null) f.setName(body.getName());
            if (body.getCode() != null) f.setCode(body.getCode());
            if (body.getHeadTeacherId() != null) f.setHeadTeacherId(body.getHeadTeacherId());
            if (body.getHeadTeacherName() != null) f.setHeadTeacherName(body.getHeadTeacherName());
            Faculty updated = facultyRepo.save(f);
            auditLog.logUpdate(security.getCurrentUsername(), security.getCurrentRole(), "Faculties", "Cập nhật khoa: " + updated.getName());
            return ResponseEntity.ok(ApiResponse.ok("Cập nhật thành công", updated));
        }).orElse(ResponseEntity.status(404).body(ApiResponse.error("Không tìm thấy khoa")));
    }

    @DeleteMapping("/{id}")
    @Transactional
    public ResponseEntity<?> delete(@PathVariable Long id) {
        Faculty faculty = facultyRepo.findById(id)
            .orElse(null);
        if (faculty == null)
            return ResponseEntity.status(404).body(ApiResponse.error("Không tìm thấy khoa"));

        // Kiểm tra và xóa các liên kết trước khi xóa khoa
        long studentCount = studentRepo.countByFaculty_Id(id);
        long teacherCount = teacherRepo.countByFaculty_Id(id);
        List<Major> majors = majorRepo.findByFacultyId(id);

        if (studentCount > 0 || teacherCount > 0 || !majors.isEmpty()) {
            return ResponseEntity.status(409).body(ApiResponse.error(
                String.format("Không thể xóa khoa \"%s\" vì có %d sinh viên, %d giảng viên và %d ngành học đang tham chiếu. Vui lòng chuyển hoặc xóa dữ liệu liên quan trước.",
                    faculty.getName(), studentCount, teacherCount, majors.size())));
        }

        String tenKhoa = faculty.getName();
        facultyRepo.delete(faculty);
        auditLog.logDelete(security.getCurrentUsername(), security.getCurrentRole(), "Faculties", "Xóa khoa: " + tenKhoa);
        return ResponseEntity.ok(ApiResponse.ok("Xóa khoa thành công", null));
    }
}
