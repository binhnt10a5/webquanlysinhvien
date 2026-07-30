package com.edusms.repository;

import com.edusms.entity.SubsidyPolicy;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.*;

public interface SubsidyPolicyRepository extends JpaRepository<SubsidyPolicy, Long> {
    Optional<SubsidyPolicy> findByDienChinhSach(String dienChinhSach);
    List<SubsidyPolicy> findByActiveTrue();
}
