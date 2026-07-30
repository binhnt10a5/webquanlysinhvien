package com.edusms.repository;
import com.edusms.entity.ExamSchedule;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;
public interface ExamScheduleRepository extends JpaRepository<ExamSchedule, Long> {
    List<ExamSchedule> findBySemester(String semester);
    List<ExamSchedule> findByMaLHP(String maLHP);
}
