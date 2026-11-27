package com.edusms.repository;
import com.edusms.entity.ClassSection;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;
import java.util.Optional;
import jakarta.persistence.LockModeType;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
public interface ClassSectionRepository extends JpaRepository<ClassSection, String> {
    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("select c from ClassSection c where c.maLHP = :id")
    Optional<ClassSection> findForGradeUpdate(@Param("id") String id);
    List<ClassSection> findByMaHK(String maHK);
    List<ClassSection> findByMaGV(String maGV);
    List<ClassSection> findByMaMH(String maMH);
}
