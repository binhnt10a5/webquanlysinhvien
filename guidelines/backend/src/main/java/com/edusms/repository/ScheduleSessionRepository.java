package com.edusms.repository;
import com.edusms.entity.ScheduleSession;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;
public interface ScheduleSessionRepository extends JpaRepository<ScheduleSession, Long> {
    List<ScheduleSession> findBySemester(String semester);
    List<ScheduleSession> findByTeacherId(String teacherId);
    List<ScheduleSession> findByMaLHP(String maLHP);
}
