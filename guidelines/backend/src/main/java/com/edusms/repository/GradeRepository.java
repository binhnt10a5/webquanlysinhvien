package com.edusms.repository;
import com.edusms.entity.Grade;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;
import java.util.Optional;
public interface GradeRepository extends JpaRepository<Grade, Long> {
    List<Grade> findByMaLHP(String maLHP);
    List<Grade> findByMaSV(String maSV);
    Optional<Grade> findByMaSVAndMaLHP(String maSV, String maLHP);
    void deleteByMaSV(String maSV);
    void deleteByMaLHP(String maLHP);
}
