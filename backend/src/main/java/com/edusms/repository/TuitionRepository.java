package com.edusms.repository;
import com.edusms.entity.Tuition;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;
import java.util.Optional;

public interface TuitionRepository extends JpaRepository<Tuition, Long> {
    List<Tuition> findByMaSV(String maSV);
    Optional<Tuition> findByMaSVAndMaHK(String maSV, String maHK);
    List<Tuition> findByMaHK(String maHK);
    long countByMaHKAndTrangThai(String maHK, String trangThai);
    void deleteByMaSV(String maSV);
}
