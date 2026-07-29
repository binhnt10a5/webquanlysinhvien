package com.edusms.repository;
import com.edusms.entity.Assignment;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;

public interface AssignmentRepository extends JpaRepository<Assignment, Long> {
    List<Assignment> findByMaLHP(String maLHP);
    List<Assignment> findByMaGV(String maGV);
}
