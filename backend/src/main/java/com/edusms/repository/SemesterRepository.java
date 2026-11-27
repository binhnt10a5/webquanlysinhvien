package com.edusms.repository;
import com.edusms.entity.Semester;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;
import java.util.Optional;

public interface SemesterRepository extends JpaRepository<Semester, Long> {
    Optional<Semester> findByCurrentTrue();
    Optional<Semester> findByCode(String code);
    List<Semester> findAllByCurrentTrue();
    boolean existsByCode(String code);
    List<Semester> findByKhoaHoc(Integer khoaHoc);
    List<Semester> findByKhoaHocAndCurrentTrue(Integer khoaHoc);
}
