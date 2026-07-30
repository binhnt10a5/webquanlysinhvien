package com.edusms.controller;

import com.edusms.dto.ApiResponse;
import com.edusms.entity.Major;
import com.edusms.repository.MajorRepository;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/majors")
public class MajorController {
    private final MajorRepository majorRepo;

    public MajorController(MajorRepository majorRepo) {
        this.majorRepo = majorRepo;
    }

    @GetMapping
    public ResponseEntity<?> list() {
        return ResponseEntity.ok(ApiResponse.ok(majorRepo.findAll()));
    }

    @GetMapping("/faculty/{facultyId}")
    public ResponseEntity<?> getByFaculty(@PathVariable Long facultyId) {
        List<Major> majors = majorRepo.findByFacultyId(facultyId);
        return ResponseEntity.ok(ApiResponse.ok(majors));
    }

    @GetMapping("/{id}")
    public ResponseEntity<?> get(@PathVariable Long id) {
        return majorRepo.findById(id)
            .map(m -> ResponseEntity.ok(ApiResponse.ok(m)))
            .orElse(ResponseEntity.status(404).body(ApiResponse.error("Không tìm thấy ngành")));
    }

    @PostMapping
    public ResponseEntity<?> create(@RequestBody Major major) {
        Major saved = majorRepo.save(major);
        return ResponseEntity.ok(ApiResponse.ok("Tạo ngành thành công", saved));
    }

    @PutMapping("/{id}")
    public ResponseEntity<?> update(@PathVariable Long id, @RequestBody Major body) {
        return majorRepo.findById(id).map(m -> {
            if (body.getMaNganh() != null) m.setMaNganh(body.getMaNganh());
            if (body.getTenNganh() != null) m.setTenNganh(body.getTenNganh());
            if (body.getFaculty() != null) m.setFaculty(body.getFaculty());
            if (body.getSoTinChiTotNghiep() != null) m.setSoTinChiTotNghiep(body.getSoTinChiTotNghiep());
            if (body.getMoTa() != null) m.setMoTa(body.getMoTa());
            if (body.getActive() != null) m.setActive(body.getActive());
            return ResponseEntity.ok(ApiResponse.ok("Cập nhật thành công", majorRepo.save(m)));
        }).orElse(ResponseEntity.status(404).body(ApiResponse.error("Không tìm thấy ngành")));
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<?> delete(@PathVariable Long id) {
        if (!majorRepo.existsById(id))
            return ResponseEntity.status(404).body(ApiResponse.error("Không tìm thấy ngành"));
        majorRepo.deleteById(id);
        return ResponseEntity.ok(ApiResponse.ok("Đã xóa ngành", null));
    }
}
