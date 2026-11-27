package com.edusms.repository;

import com.edusms.entity.SubsidyApplication;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;

public interface SubsidyApplicationRepository extends JpaRepository<SubsidyApplication, Long> {
    List<SubsidyApplication> findByMaSVOrderByNgayNopDesc(String maSV);
    List<SubsidyApplication> findByTrangThaiOrderByNgayNopAsc(String trangThai);
    List<SubsidyApplication> findByMaSVAndTrangThai(String maSV, String trangThai);
    List<SubsidyApplication> findByMaSVAndTrangThaiOrderByNgayDuyetDesc(String maSV, String trangThai);
    List<SubsidyApplication> findAllByOrderByNgayNopDesc();
}
