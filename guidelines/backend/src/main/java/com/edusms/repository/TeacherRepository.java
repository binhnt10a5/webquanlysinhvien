package com.edusms.repository;
import com.edusms.entity.Teacher;
import org.springframework.data.domain.*;
import org.springframework.data.jpa.repository.*;
import org.springframework.data.repository.query.Param;
import java.util.List;
public interface TeacherRepository extends JpaRepository<Teacher, String> {
    @Query("SELECT t FROM Teacher t WHERE (:search IS NULL OR LOWER(t.hoTen) LIKE LOWER(CONCAT('%',:search,'%')) OR LOWER(t.maGV) LIKE LOWER(CONCAT('%',:search,'%'))) AND (:status IS NULL OR t.trangThai = :status)")
    Page<Teacher> search(@Param("search") String search, @Param("status") String status, Pageable pageable);
    List<Teacher> findByFaculty_Id(Long facultyId);
    long countByFaculty_Id(Long facultyId);
}
