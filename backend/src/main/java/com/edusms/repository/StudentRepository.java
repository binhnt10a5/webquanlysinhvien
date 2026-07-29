package com.edusms.repository;
import com.edusms.entity.Student;
import org.springframework.data.domain.*;
import org.springframework.data.jpa.repository.*;
import org.springframework.data.repository.query.Param;
import java.util.List;
public interface StudentRepository extends JpaRepository<Student, String> {
    @Query("SELECT s FROM Student s WHERE " +
           "(:search IS NULL OR LOWER(s.hoTen) LIKE LOWER(CONCAT('%',:search,'%')) OR LOWER(s.maSV) LIKE LOWER(CONCAT('%',:search,'%'))) " +
           "AND (:status IS NULL OR s.trangThai = :status) " +
           "AND (:maLop IS NULL OR s.maLop = :maLop)")
    Page<Student> search(@Param("search") String search, @Param("status") String status, @Param("maLop") String maLop, Pageable pageable);
    List<Student> findByFaculty_Id(Long facultyId);
    long countByFaculty_Id(Long facultyId);
}
