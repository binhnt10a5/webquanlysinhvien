package com.edusms.service;

import com.edusms.entity.Notification;
import com.edusms.repository.NotificationRepository;
import org.springframework.stereotype.Service;
import java.time.LocalDate;

@Service
public class NotificationService {
    private final NotificationRepository notifRepo;

    public NotificationService(NotificationRepository notifRepo) {
        this.notifRepo = notifRepo;
    }

    /** Gửi thông báo đến một user cụ thể */
    public void notifyUser(String userId, String title, String content, String category) {
        Notification n = Notification.builder()
            .title(title)
            .content(content)
            .type("info")
            .category(category != null ? category : "system")
            .targetUserId(userId)
            .createdAt(LocalDate.now().toString())
            .build();
        notifRepo.save(n);
    }

    /** Gửi thông báo đến tất cả user thuộc một role */
    public void notifyRole(String role, String title, String content, String category) {
        Notification n = Notification.builder()
            .title(title)
            .content(content)
            .type("info")
            .category(category != null ? category : "system")
            .targetRole(role.toUpperCase())
            .createdAt(LocalDate.now().toString())
            .build();
        notifRepo.save(n);
    }

    /** Gửi thông báo đến tất cả mọi người */
    public void notifyAll(String title, String content, String category) {
        Notification n = Notification.builder()
            .title(title)
            .content(content)
            .type("info")
            .category(category != null ? category : "system")
            .createdAt(LocalDate.now().toString())
            .build();
        notifRepo.save(n);
    }

    /** Gửi thông báo cảnh báo đến một user */
    public void warnUser(String userId, String title, String content) {
        Notification n = Notification.builder()
            .title(title)
            .content(content)
            .type("warning")
            .category("academic")
            .targetUserId(userId)
            .createdAt(LocalDate.now().toString())
            .build();
        notifRepo.save(n);
    }
}
