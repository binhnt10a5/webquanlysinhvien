package com.edusms.controller;
import com.edusms.dto.ApiResponse;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;
import java.util.*;
import java.util.concurrent.ConcurrentHashMap;

/**
 * In-memory system configuration store.
 * For production, persist to DB or application.properties.
 */
@RestController @RequestMapping("/api/system")
public class SystemConfigController {

    private static final Map<String, Object> CONFIG = new ConcurrentHashMap<>(Map.ofEntries(
        Map.entry("schoolName", "Trường Đại học XYZ"),
        Map.entry("schoolCode", "XYZ"),
        Map.entry("address", "123 Đường ABC, TP. HCM"),
        Map.entry("phone", "028-1234-5678"),
        Map.entry("email", "lienhe@xyz.edu.vn"),
        Map.entry("website", "https://xyz.edu.vn"),
        Map.entry("tuitionPerCredit", 550000),
        Map.entry("maxCreditsPerSemester", 25),
        Map.entry("minCreditsPerSemester", 12),
        Map.entry("registrationOpen", true),
        Map.entry("maintenanceMode", false),
        Map.entry("academicYear", "2024-2025")
    ));

    @GetMapping("/config")
    public ResponseEntity<?> getConfig() {
        return ResponseEntity.ok(ApiResponse.ok(CONFIG));
    }

    @PutMapping("/config")
    @PreAuthorize("hasRole('ADMIN')")
    public ResponseEntity<?> updateConfig(@RequestBody Map<String, Object> updates) {
        CONFIG.putAll(updates);
        return ResponseEntity.ok(ApiResponse.ok("Cập nhật cấu hình thành công", CONFIG));
    }
}
