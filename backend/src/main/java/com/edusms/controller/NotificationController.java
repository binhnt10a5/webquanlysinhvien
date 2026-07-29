package com.edusms.controller;
import com.edusms.dto.ApiResponse;
import com.edusms.entity.Notification;
import com.edusms.repository.NotificationRepository;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.web.bind.annotation.*;
import java.time.LocalDate;
import java.util.*;
@RestController @RequestMapping("/api/notifications")
public class NotificationController {
    private final NotificationRepository notifRepo;
    public NotificationController(NotificationRepository n) { notifRepo=n; }
    @GetMapping
    public ResponseEntity<?> list() {
        String refId = (String) SecurityContextHolder.getContext().getAuthentication().getDetails();
        String userId = refId != null ? refId : "";
        return ResponseEntity.ok(ApiResponse.ok(notifRepo.findForUser(userId)));
    }
    @GetMapping("/unread-count")
    public ResponseEntity<?> unreadCount() {
        String refId = (String) SecurityContextHolder.getContext().getAuthentication().getDetails();
        String userId = refId != null ? refId : "";
        return ResponseEntity.ok(ApiResponse.ok(notifRepo.countUnreadForUser(userId)));
    }
    @PostMapping("/{id}/read")
    public ResponseEntity<?> markRead(@PathVariable Long id) {
        return notifRepo.findById(id).map(n -> {
            n.setRead(true);
            return ResponseEntity.ok(ApiResponse.ok("Đã đánh dấu đã đọc", notifRepo.save(n)));
        }).orElse(ResponseEntity.status(404).body(ApiResponse.error("Không tìm thấy")));
    }
    @PostMapping("/read-all")
    public ResponseEntity<?> markAllRead() {
        String refId = (String) SecurityContextHolder.getContext().getAuthentication().getDetails();
        String userId = refId != null ? refId : "";
        List<Notification> notifs = notifRepo.findForUser(userId);
        notifs.forEach(n -> n.setRead(true));
        notifRepo.saveAll(notifs);
        return ResponseEntity.ok(ApiResponse.ok("Đã đọc tất cả", null));
    }
    @PostMapping
    public ResponseEntity<?> create(@RequestBody Notification notif) {
        if (notif.getCreatedAt() == null) notif.setCreatedAt(LocalDate.now().toString());
        return ResponseEntity.ok(ApiResponse.ok("Tạo thông báo thành công", notifRepo.save(notif)));
    }
    @DeleteMapping("/{id}")
    public ResponseEntity<?> delete(@PathVariable Long id) {
        if (!notifRepo.existsById(id)) return ResponseEntity.status(404).body(ApiResponse.error("Không tìm thấy"));
        notifRepo.deleteById(id);
        return ResponseEntity.ok(ApiResponse.ok("Xóa thành công", null));
    }
}
