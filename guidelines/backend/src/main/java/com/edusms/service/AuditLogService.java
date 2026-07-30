package com.edusms.service;

import com.edusms.entity.AuditLog;
import com.edusms.repository.AuditLogRepository;
import jakarta.servlet.http.HttpServletRequest;
import org.springframework.stereotype.Service;
import java.time.LocalDateTime;

@Service
public class AuditLogService {
    private final AuditLogRepository auditLogRepo;

    public AuditLogService(AuditLogRepository auditLogRepo) {
        this.auditLogRepo = auditLogRepo;
    }

    /** Ghi log với đầy đủ thông tin từ request */
    public void log(String username, String role, String action, String module,
                    String detail, String result, HttpServletRequest request) {
        AuditLog log = AuditLog.builder()
            .username(username)
            .role(role)
            .hanhDong(action)
            .chucNang(module)
            .chiTiet(detail)
            .ketQua(result)
            .thoiGian(LocalDateTime.now())
            .ipAddress(request != null ? getClientIp(request) : "unknown")
            .userAgent(request != null ? request.getHeader("User-Agent") : "unknown")
            .build();
        auditLogRepo.save(log);
    }

    /** Ghi log đơn giản không cần request */
    public void log(String username, String role, String action, String module,
                    String detail, String result) {
        log(username, role, action, module, detail, result, null);
    }

    // ─── Các helper tiện lợi ─────────────────────────────────────────────────

    public void logCreate(String username, String role, String module, String detail) {
        log(username, role, "CREATE", module, detail, "success");
    }

    public void logUpdate(String username, String role, String module, String detail) {
        log(username, role, "UPDATE", module, detail, "success");
    }

    public void logDelete(String username, String role, String module, String detail) {
        log(username, role, "DELETE", module, detail, "success");
    }

    public void logLogin(String username, String role, String detail, String result, HttpServletRequest request) {
        log(username, role, "LOGIN", "Auth", detail, result, request);
    }

    public void logLogout(String username, String role, String detail) {
        log(username, role, "LOGOUT", "Auth", detail, "success");
    }

    // ─── Lấy IP thật của client ──────────────────────────────────────────────

    private String getClientIp(HttpServletRequest request) {
        String ip = request.getHeader("X-Forwarded-For");
        if (ip == null || ip.isBlank() || "unknown".equalsIgnoreCase(ip))
            ip = request.getHeader("X-Real-IP");
        if (ip == null || ip.isBlank() || "unknown".equalsIgnoreCase(ip))
            ip = request.getRemoteAddr();
        // Nếu có nhiều IP (qua proxy), lấy IP đầu tiên
        if (ip != null && ip.contains(","))
            ip = ip.split(",")[0].trim();
        return ip != null ? ip : "unknown";
    }
}
