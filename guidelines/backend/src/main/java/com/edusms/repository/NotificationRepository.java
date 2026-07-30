package com.edusms.repository;
import com.edusms.entity.Notification;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import java.util.List;
public interface NotificationRepository extends JpaRepository<Notification, Long> {
    @Query("SELECT n FROM Notification n WHERE n.targetUserId = :userId OR n.targetUserId IS NULL ORDER BY n.id DESC")
    List<Notification> findForUser(@Param("userId") String userId);
    @Query("SELECT COUNT(n) FROM Notification n WHERE (n.targetUserId = :userId OR n.targetUserId IS NULL) AND n.read = false")
    long countUnreadForUser(@Param("userId") String userId);
}
