package com.edusms.controller;

import com.edusms.dto.ApiResponse;
import com.edusms.entity.TuitionConfig;
import com.edusms.entity.Faculty;
import com.edusms.repository.*;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import java.util.*;

@RestController @RequestMapping("/api/tuition-config")
public class TuitionConfigController {
    private final TuitionConfigRepository configRepo;
    private final FacultyRepository facultyRepo;

    public TuitionConfigController(TuitionConfigRepository configRepo, FacultyRepository facultyRepo) {
        this.configRepo = configRepo;
        this.facultyRepo = facultyRepo;
    }

    @GetMapping("/semester/{maHK}")
    public ResponseEntity<?> getBySemester(@PathVariable String maHK) {
        List<TuitionConfig> configs = configRepo.findByMaHK(maHK);
        // Thêm facultyName
        List<Map<String, Object>> result = new ArrayList<>();
        for (TuitionConfig c : configs) {
            Map<String, Object> item = new LinkedHashMap<>();
            item.put("id", c.getId());
            item.put("facultyId", c.getFacultyId());
            item.put("maHK", c.getMaHK());
            item.put("donGiaMotTC", c.getDonGiaMotTC());
            facultyRepo.findById(c.getFacultyId())
                .ifPresent(f -> item.put("facultyName", f.getName()));
            result.add(item);
        }
        return ResponseEntity.ok(ApiResponse.ok(result));
    }

    @GetMapping("/price")
    public ResponseEntity<?> getPrice(@RequestParam Long facultyId, @RequestParam String maHK) {
        return configRepo.findByFacultyIdAndMaHK(facultyId, maHK)
                .map(c -> ResponseEntity.ok(ApiResponse.ok(c.getDonGiaMotTC())))
                .orElse(ResponseEntity.ok(ApiResponse.ok(0)));
    }

    @PostMapping
    public ResponseEntity<?> create(@RequestBody TuitionConfig config) {
        var existing = configRepo.findByFacultyIdAndMaHK(config.getFacultyId(), config.getMaHK());
        if (existing.isPresent()) {
            existing.get().setDonGiaMotTC(config.getDonGiaMotTC());
            return ResponseEntity.ok(ApiResponse.ok("Đã cập nhật", configRepo.save(existing.get())));
        }
        TuitionConfig saved = configRepo.save(config);
        return ResponseEntity.ok(ApiResponse.ok("Đã thêm", saved));
    }

    @PutMapping("/{id}")
    public ResponseEntity<?> update(@PathVariable Long id, @RequestBody TuitionConfig data) {
        return configRepo.findById(id).map(existing -> {
            existing.setDonGiaMotTC(data.getDonGiaMotTC());
            TuitionConfig saved = configRepo.save(existing);
            return ResponseEntity.ok(ApiResponse.ok(saved));
        }).orElse(ResponseEntity.status(404).body(ApiResponse.error("Không tìm thấy cấu hình")));
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<?> delete(@PathVariable Long id) {
        if (!configRepo.existsById(id))
            return ResponseEntity.status(404).body(ApiResponse.error("Không tìm thấy cấu hình"));
        configRepo.deleteById(id);
        return ResponseEntity.ok(ApiResponse.ok("Đã xóa"));
    }
}
