package com.edusms.repository;
import com.edusms.entity.Major;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;
import java.util.Optional;

public interface MajorRepository extends JpaRepository<Major, Long> {
    boolean existsByMaNganh(String maNganh);
    List<Major> findByFacultyId(Long facultyId);
    Optional<Major> findByMaNganh(String maNganh);
}
