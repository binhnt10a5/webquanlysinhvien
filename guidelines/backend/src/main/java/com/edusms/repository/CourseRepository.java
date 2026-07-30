package com.edusms.repository;
import com.edusms.entity.Course;
import org.springframework.data.domain.*;
import org.springframework.data.jpa.repository.*;
import org.springframework.data.repository.query.Param;
import java.util.List;
public interface CourseRepository extends JpaRepository<Course, String> {
    @Query("SELECT c FROM Course c WHERE :search IS NULL OR LOWER(c.tenMH) LIKE LOWER(CONCAT('%',:search,'%')) OR LOWER(c.maMH) LIKE LOWER(CONCAT('%',:search,'%'))")
    Page<Course> search(@Param("search") String search, Pageable pageable);
    List<Course> findByFaculty_Id(Long facultyId);
}
