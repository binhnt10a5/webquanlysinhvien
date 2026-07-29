package com.edusms.repository;
import com.edusms.entity.ClassSection;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;
public interface ClassSectionRepository extends JpaRepository<ClassSection, String> {
    List<ClassSection> findByMaHK(String maHK);
    List<ClassSection> findByMaGV(String maGV);
    List<ClassSection> findByMaMH(String maMH);
}
