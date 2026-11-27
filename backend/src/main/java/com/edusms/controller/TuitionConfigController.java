package com.edusms.controller;

import com.edusms.dto.ApiResponse;
import com.edusms.entity.TuitionConfig;
import com.edusms.entity.Faculty;
import com.edusms.repository.*;
import org.springframework.http.ResponseEntity;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.*;
import com.edusms.service.TuitionService;
import java.util.*;

@RestController @RequestMapping("/api/tuition-config")
public class TuitionConfigController {
    private final TuitionConfigRepository configRepo;
    private final FacultyRepository facultyRepo;
    private final TuitionService tuitionService;

    public TuitionConfigController(TuitionConfigRepository configRepo, FacultyRepository facultyRepo,
                                   TuitionService tuitionService) {
        this.configRepo = configRepo;
        this.facultyRepo = facultyRepo;
        this.tuitionService = tuitionService;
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
    @Transactional
    public ResponseEntity<?> create(@RequestBody TuitionConfig config) {
        var existing = configRepo.findByFacultyIdAndMaHK(config.getFacultyId(), config.getMaHK());
        if (existing.isPresent()) {
            existing.get().setDonGiaMotTC(config.getDonGiaMotTC());
            TuitionConfig saved = configRepo.save(existing.get());
            configRepo.flush();
            tuitionService.synchronizeSemester(saved.getMaHK());
            return ResponseEntity.ok(ApiResponse.ok("Đã cập nhật", saved));
        }
        TuitionConfig saved = configRepo.save(config);
        configRepo.flush();
        tuitionService.synchronizeSemester(saved.getMaHK());
        return ResponseEntity.ok(ApiResponse.ok("Đã thêm", saved));
    }

    @PutMapping("/{id}")
    @Transactional
    public ResponseEntity<?> update(@PathVariable Long id, @RequestBody TuitionConfig data) {
        return configRepo.findById(id).map(existing -> {
            existing.setDonGiaMotTC(data.getDonGiaMotTC());
            TuitionConfig saved = configRepo.save(existing);
            configRepo.flush();
            tuitionService.synchronizeSemester(saved.getMaHK());
            return ResponseEntity.ok(ApiResponse.ok(saved));
        }).orElse(ResponseEntity.status(404).body(ApiResponse.error("Không tìm thấy cấu hình")));
    }

    @DeleteMapping("/{id}")
    @Transactional
    public ResponseEntity<?> delete(@PathVariable Long id) {
        var existing = configRepo.findById(id);
        if (existing.isEmpty())
            return ResponseEntity.status(404).body(ApiResponse.error("Không tìm thấy cấu hình"));
        String maHK = existing.get().getMaHK();
        configRepo.deleteById(id);
        configRepo.flush();
        tuitionService.synchronizeSemester(maHK);
        return ResponseEntity.ok(ApiResponse.ok("Đã xóa"));
    }
}
