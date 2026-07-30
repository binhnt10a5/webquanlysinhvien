package com.edusms.repository;
import com.edusms.entity.Attendance;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;
import java.util.Optional;
public interface AttendanceRepository extends JpaRepository<Attendance, Long> {
    List<Attendance> findByMaLHP(String maLHP);
    List<Attendance> findByMaSV(String maSV);
    List<Attendance> findByMaLHPAndMaSV(String maLHP, String maSV);
    Optional<Attendance> findByMaLHPAndMaSVAndSessionNumber(String maLHP, String maSV, Integer sessionNumber);
}
