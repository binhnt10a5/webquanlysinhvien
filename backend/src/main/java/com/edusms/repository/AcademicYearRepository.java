package com.edusms.repository;
import com.edusms.entity.AcademicYear;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.Optional;

public interface AcademicYearRepository extends JpaRepository<AcademicYear, Long> {
    boolean existsByCode(String code);
    Optional<AcademicYear> findByActiveTrue();
}
