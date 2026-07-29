package com.edusms.repository;
import com.edusms.entity.AuditLog;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import java.time.LocalDateTime;
import java.util.List;

public interface AuditLogRepository extends JpaRepository<AuditLog, Long> {
    Page<AuditLog> findByUsernameContainingIgnoreCase(String username, Pageable pageable);
    Page<AuditLog> findByHanhDong(String hanhDong, Pageable pageable);
    List<AuditLog> findByThoiGianBetween(LocalDateTime from, LocalDateTime to);
    long countByHanhDong(String hanhDong);
}
