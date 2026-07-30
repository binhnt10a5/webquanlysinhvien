package com.edusms.controller;
import com.edusms.dto.ApiResponse;
import com.edusms.entity.AcademicYear;
import com.edusms.repository.AcademicYearRepository;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;
import java.util.List;

@RestController @RequestMapping("/api/academic-years")
public class AcademicYearController {
    private final AcademicYearRepository academicYearRepo;
    public AcademicYearController(AcademicYearRepository academicYearRepo) {
        this.academicYearRepo = academicYearRepo;
    }

    @GetMapping
    public ResponseEntity<?> list() {
        List<AcademicYear> years = academicYearRepo.findAll();
        return ResponseEntity.ok(ApiResponse.ok(years));
    }

    @GetMapping("/active")
    public ResponseEntity<?> getActive() {
        return academicYearRepo.findByActiveTrue()
            .map(y -> ResponseEntity.ok(ApiResponse.ok(y)))
            .orElse(ResponseEntity.status(404).body(ApiResponse.error("Không có năm học đang hoạt động")));
    }

    @PostMapping
    @PreAuthorize("hasRole('ADMIN')")
    public ResponseEntity<?> create(@RequestBody AcademicYear body) {
        if (academicYearRepo.existsByCode(body.getCode()))
            return ResponseEntity.status(409).body(ApiResponse.error("Mã năm học đã tồn tại"));
        AcademicYear saved = academicYearRepo.save(body);
        return ResponseEntity.ok(ApiResponse.ok("Tạo năm học thành công", saved));
    }

    @PutMapping("/{id}")
    @PreAuthorize("hasRole('ADMIN')")
    public ResponseEntity<?> update(@PathVariable Long id, @RequestBody AcademicYear body) {
        return academicYearRepo.findById(id).map(y -> {
            if (body.getName() != null) y.setName(body.getName());
            if (body.getStartDate() != null) y.setStartDate(body.getStartDate());
            if (body.getEndDate() != null) y.setEndDate(body.getEndDate());
            if (body.getStatus() != null) y.setStatus(body.getStatus());
            return ResponseEntity.ok(ApiResponse.ok("Cập nhật thành công", academicYearRepo.save(y)));
        }).orElse(ResponseEntity.status(404).body(ApiResponse.error("Không tìm thấy năm học")));
    }

    @PutMapping("/{id}/activate")
    @PreAuthorize("hasRole('ADMIN')")
    public ResponseEntity<?> activate(@PathVariable Long id) {
        return academicYearRepo.findById(id).map(y -> {
            // Deactivate all others
            List<AcademicYear> all = academicYearRepo.findAll();
            for (AcademicYear a : all) {
                if (a.getActive()) {
                    a.setActive(false);
                    a.setStatus("closed");
                    academicYearRepo.save(a);
                }
            }
            // Activate this one
            y.setActive(true);
            y.setStatus("active");
            return ResponseEntity.ok(ApiResponse.ok("Kích hoạt năm học thành công", academicYearRepo.save(y)));
        }).orElse(ResponseEntity.status(404).body(ApiResponse.error("Không tìm thấy năm học")));
    }

    @DeleteMapping("/{id}")
    @PreAuthorize("hasRole('ADMIN')")
    public ResponseEntity<?> delete(@PathVariable Long id) {
        if (!academicYearRepo.existsById(id))
            return ResponseEntity.status(404).body(ApiResponse.error("Không tìm thấy năm học"));
        academicYearRepo.deleteById(id);
        return ResponseEntity.ok(ApiResponse.ok("Xóa thành công", null));
    }
}
