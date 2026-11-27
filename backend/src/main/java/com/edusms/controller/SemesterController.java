package com.edusms.controller;
import com.edusms.dto.ApiResponse;
import com.edusms.entity.Semester;
import com.edusms.repository.*;
import com.edusms.service.RegistrationDeadlineService;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.http.ResponseEntity;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.*;
import java.time.LocalDate;
import java.time.format.DateTimeParseException;
import java.util.*;

@RestController @RequestMapping("/api/semesters")
public class SemesterController {
    private final SemesterRepository semesterRepo;
    private final ClassSectionRepository classSectionRepo;
    private final RegistrationRepository regRepo;
    private final GradeRepository gradeRepo;
    private final TuitionRepository tuitionRepo;

    public SemesterController(SemesterRepository s, ClassSectionRepository cs,
                              RegistrationRepository r, GradeRepository g, TuitionRepository t) {
        semesterRepo=s; classSectionRepo=cs; regRepo=r; gradeRepo=g; tuitionRepo=t;
    }

    @GetMapping
    public ResponseEntity<?> list(@RequestParam(required=false) Integer khoaHoc) {
        List<Semester> result;
        if (khoaHoc != null) result = semesterRepo.findByKhoaHoc(khoaHoc);
        else result = semesterRepo.findAll();
        return ResponseEntity.ok(ApiResponse.ok(result));
    }

    @GetMapping("/current")
    public ResponseEntity<?> current(@RequestParam(required=false) Integer khoaHoc) {
        List<Semester> list;
        if (khoaHoc != null) list = semesterRepo.findByKhoaHocAndCurrentTrue(khoaHoc);
        else list = semesterRepo.findAllByCurrentTrue();
        if (list.isEmpty()) { var all = semesterRepo.findAll(); if (!all.isEmpty()) { all.sort((a,b)->Long.compare(b.getId()!=null?b.getId():0,a.getId()!=null?a.getId():0)); list = java.util.List.of(all.get(0)); } }
        return list.isEmpty()
            ? ResponseEntity.status(404).body(ApiResponse.error("Không có học kỳ hiện tại"))
            : ResponseEntity.ok(ApiResponse.ok(list.get(0)));
    }

    @GetMapping("/{id}")
    public ResponseEntity<?> get(@PathVariable Long id) {
        return semesterRepo.findById(id).map(s -> ResponseEntity.ok(ApiResponse.ok(s)))
            .orElse(ResponseEntity.status(404).body(ApiResponse.error("Không tìm thấy học kỳ")));
    }

    @PostMapping
    @PreAuthorize("hasAnyRole('TRAINING', 'ADMIN')")
    public ResponseEntity<?> create(@RequestBody Semester semester) {
        String dateError = scheduleDateError(semester);
        if (dateError != null) return ResponseEntity.badRequest().body(ApiResponse.error(dateError));
        if (semesterRepo.existsByCode(semester.getCode()))
            return ResponseEntity.status(409).body(ApiResponse.error("Mã học kỳ đã tồn tại"));
        if (Boolean.TRUE.equals(semester.getCurrent())) {
            if (semester.getKhoaHoc() != null) {
                semesterRepo.findByKhoaHocAndCurrentTrue(semester.getKhoaHoc())
                    .forEach(s -> { s.setCurrent(false); semesterRepo.save(s); });
            } else {
                semesterRepo.findAllByCurrentTrue()
                    .forEach(s -> { s.setCurrent(false); semesterRepo.save(s); });
            }
        }
        if (RegistrationDeadlineService.expired(semester.getRegistrationEnd(), RegistrationDeadlineService.today())) semester.setRegistrationLocked(true);
        return ResponseEntity.ok(ApiResponse.ok("Tạo học kỳ thành công", semesterRepo.save(semester)));
    }

    // Use a patch DTO without entity defaults: omitted lock/status fields must stay unchanged.
    public record SemesterPatch(String code, String name, String academicYear, String status,
            String startDate, String endDate, String registrationStart, String registrationEnd,
            Integer khoaHoc, Boolean current, Boolean registrationLocked) {}

    @PutMapping("/{id}")
    @PreAuthorize("hasAnyRole('TRAINING', 'ADMIN')")
    public ResponseEntity<?> update(@PathVariable Long id, @RequestBody SemesterPatch body) {
        return semesterRepo.findById(id).map(s -> {
            String effectiveEnd = body.registrationEnd() != null ? body.registrationEnd() : s.getRegistrationEnd();
            LocalDate today = RegistrationDeadlineService.today();
            boolean expired = RegistrationDeadlineService.expired(effectiveEnd, today);
            boolean wasExpired = RegistrationDeadlineService.expired(s.getRegistrationEnd(), today);
            if (Boolean.FALSE.equals(body.registrationLocked()) && expired) {
                return ResponseEntity.badRequest().body(ApiResponse.error("Đã hết hạn đăng ký. Vui lòng gia hạn trước khi mở lại."));
            }
            if (body.code() != null && !body.code().isEmpty()) s.setCode(body.code());
            if (body.name() != null) s.setName(body.name());
            if (body.academicYear() != null) s.setAcademicYear(body.academicYear());
            if (body.status() != null) s.setStatus(body.status());
            if (body.startDate() != null) s.setStartDate(body.startDate());
            if (body.endDate() != null) s.setEndDate(body.endDate());
            if (body.registrationStart() != null) s.setRegistrationStart(body.registrationStart());
            if (body.registrationEnd() != null) s.setRegistrationEnd(body.registrationEnd());
            if (body.khoaHoc() != null) s.setKhoaHoc(body.khoaHoc());
            String dateError = scheduleDateError(s);
            if (dateError != null) return ResponseEntity.badRequest().body(ApiResponse.error(dateError));
            if (Boolean.TRUE.equals(body.current())) {
                if (s.getKhoaHoc() != null) {
                    semesterRepo.findByKhoaHocAndCurrentTrue(s.getKhoaHoc())
                        .forEach(old -> { if (!old.getId().equals(id)) { old.setCurrent(false); semesterRepo.save(old); } });
                }
                s.setCurrent(true);
            }
            if (expired) s.setRegistrationLocked(true);
            else if (body.registrationLocked() != null) s.setRegistrationLocked(body.registrationLocked());
            else if (wasExpired) s.setRegistrationLocked(true);
            return ResponseEntity.ok(ApiResponse.ok("Cập nhật thành công", semesterRepo.save(s)));
        }).orElse(ResponseEntity.status(404).body(ApiResponse.error("Không tìm thấy học kỳ")));
    }

    @DeleteMapping("/{id}")
    @PreAuthorize("hasAnyRole('TRAINING', 'ADMIN')")
    @Transactional
    public ResponseEntity<?> delete(@PathVariable Long id) {
        Semester semester = semesterRepo.findById(id).orElse(null);
        if (semester == null)
            return ResponseEntity.status(404).body(ApiResponse.error("Không tìm thấy học kỳ"));

        List<com.edusms.entity.ClassSection> sections = classSectionRepo.findByMaHK(semester.getCode());
        if (!sections.isEmpty()) {
            return ResponseEntity.status(409).body(ApiResponse.error(
                String.format("Không thể xóa học kỳ \"%s\" vì có %d lớp học phần đang tham chiếu. Vui lòng xóa các lớp học phần trước.", 
                    semester.getName(), sections.size())
            ));
        }

        tuitionRepo.deleteAll(tuitionRepo.findByMaHK(semester.getCode()));
        semesterRepo.delete(semester);
        return ResponseEntity.ok(ApiResponse.ok("Đã xóa học kỳ thành công", null));
    }

    static String scheduleDateError(Semester semester) {
        String registrationEnd = semester.getRegistrationEnd();
        String startDate = semester.getStartDate();
        if (registrationEnd == null || registrationEnd.isBlank()
                || startDate == null || startDate.isBlank()) return null;
        try {
            LocalDate end = LocalDate.parse(registrationEnd);
            LocalDate start = LocalDate.parse(startDate);
            if (!start.isAfter(end)) return "Ngày bắt đầu học phải sau ngày kết thúc đăng ký.";
            if (semester.getRegistrationStart() != null && !semester.getRegistrationStart().isBlank()
                    && LocalDate.parse(semester.getRegistrationStart()).isAfter(end)) {
                return "Ngày bắt đầu đăng ký không được sau ngày kết thúc đăng ký.";
            }
            return null;
        } catch (DateTimeParseException e) {
            return "Ngày học kỳ và thời hạn đăng ký phải có định dạng yyyy-MM-dd.";
        }
    }
}
