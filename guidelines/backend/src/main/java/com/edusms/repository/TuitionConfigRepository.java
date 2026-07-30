package com.edusms.repository;

import com.edusms.entity.TuitionConfig;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.*;

public interface TuitionConfigRepository extends JpaRepository<TuitionConfig, Long> {
    List<TuitionConfig> findByMaHK(String maHK);
    Optional<TuitionConfig> findByFacultyIdAndMaHK(Long facultyId, String maHK);
    boolean existsByFacultyIdAndMaHK(Long facultyId, String maHK);
}
