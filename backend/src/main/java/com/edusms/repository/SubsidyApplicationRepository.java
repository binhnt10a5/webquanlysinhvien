package com.edusms.repository;

import com.edusms.entity.SubsidyApplication;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;
import java.util.Optional;
import jakarta.persistence.LockModeType;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

public interface SubsidyApplicationRepository extends JpaRepository<SubsidyApplication, Long> {
    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("select a from SubsidyApplication a where a.id = :id")
    Optional<SubsidyApplication> findByIdForUpdate(@Param("id") Long id);
    List<SubsidyApplication> findByMaSVOrderByNgayNopDesc(String maSV);
    List<SubsidyApplication> findByTrangThaiOrderByNgayNopAsc(String trangThai);
    List<SubsidyApplication> findByMaSVAndTrangThai(String maSV, String trangThai);
    List<SubsidyApplication> findByMaSVAndTrangThaiOrderByNgayDuyetDesc(String maSV, String trangThai);
    List<SubsidyApplication> findAllByOrderByNgayNopDesc();
}
