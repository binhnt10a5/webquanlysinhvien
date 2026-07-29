package com.edusms.repository;

import com.edusms.entity.Curriculum;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;

public interface CurriculumRepository extends JpaRepository<Curriculum, Long> {
    List<Curriculum> findByMaNganh(String maNganh);
    List<Curriculum> findByLoaiMon(String loaiMon);
    void deleteByMaMHAndMaNganh(String maMH, String maNganh);
    boolean existsByMaMHAndMaNganh(String maMH, String maNganh);
}
