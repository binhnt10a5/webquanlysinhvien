package com.edusms.controller;
import com.edusms.dto.ApiResponse;
import com.edusms.entity.AuditLog;
import com.edusms.repository.AuditLogRepository;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;
import java.time.LocalDateTime;
import java.util.*;

@RestController @RequestMapping("/api/audit-logs")
@PreAuthorize("hasRole('ADMIN')")
public class AuditLogController {
    private final AuditLogRepository auditLogRepo;
    public AuditLogController(AuditLogRepository auditLogRepo) {
        this.auditLogRepo = auditLogRepo;
    }

    @GetMapping
    public ResponseEntity<?> list(
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "20") int size,
            @RequestParam(required = false) String username,
            @RequestParam(required = false) String action) {
        Pageable pageable = PageRequest.of(page, size, Sort.by(Sort.Direction.DESC, "thoiGian"));
        Page<AuditLog> result;
        if (username != null && !username.isBlank()) {
            result = auditLogRepo.findByUsernameContainingIgnoreCase(username, pageable);
        } else if (action != null && !action.isBlank()) {
            result = auditLogRepo.findByHanhDong(action, pageable);
        } else {
            result = auditLogRepo.findAll(pageable);
        }
        return ResponseEntity.ok(ApiResponse.ok(result));
    }

    @GetMapping("/stats")
    public ResponseEntity<?> stats() {
        List<String> actions = List.of("LOGIN", "LOGOUT", "CREATE", "UPDATE", "DELETE");
        Map<String, Long> stats = new LinkedHashMap<>();
        for (String action : actions) {
            stats.put(action, auditLogRepo.countByHanhDong(action));
        }
        stats.put("TOTAL", auditLogRepo.count());
        return ResponseEntity.ok(ApiResponse.ok(stats));
    }

    @PostMapping
    public ResponseEntity<?> create(@RequestBody AuditLog body) {
        if (body.getThoiGian() == null) body.setThoiGian(LocalDateTime.now());
        return ResponseEntity.ok(ApiResponse.ok("Ghi log thành công", auditLogRepo.save(body)));
    }

    @DeleteMapping("/before/{days}")
    public ResponseEntity<?> deleteBefore(@PathVariable int days) {
        LocalDateTime cutoff = LocalDateTime.now().minusDays(days);
        List<AuditLog> old = auditLogRepo.findByThoiGianBetween(LocalDateTime.of(2000, 1, 1, 0, 0), cutoff);
        auditLogRepo.deleteAll(old);
        return ResponseEntity.ok(ApiResponse.ok("Đã xóa " + old.size() + " bản ghi log cũ hơn " + days + " ngày", null));
    }

    /** Alias: DELETE /audit-logs/cleanup → delete logs older than 30 days */
    @DeleteMapping("/cleanup")
    public ResponseEntity<?> cleanup() {
        LocalDateTime cutoff = LocalDateTime.now().minusDays(30);
        List<AuditLog> old = auditLogRepo.findByThoiGianBetween(LocalDateTime.of(2000, 1, 1, 0, 0), cutoff);
        auditLogRepo.deleteAll(old);
        return ResponseEntity.ok(ApiResponse.ok("Đã xóa " + old.size() + " bản ghi log cũ hơn 30 ngày", null));
    }
}
