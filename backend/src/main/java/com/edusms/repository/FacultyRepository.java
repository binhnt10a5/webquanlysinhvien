package com.edusms.repository;
import com.edusms.entity.Faculty;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.Optional;
public interface FacultyRepository extends JpaRepository<Faculty, Long> {
    boolean existsByCode(String code);
    Optional<Faculty> findByHeadTeacherId(String headTeacherId);
}
