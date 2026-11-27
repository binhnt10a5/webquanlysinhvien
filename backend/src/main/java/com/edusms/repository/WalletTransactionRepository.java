package com.edusms.repository;

import com.edusms.entity.WalletTransaction;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface WalletTransactionRepository extends JpaRepository<WalletTransaction, Long> {
    List<WalletTransaction> findTop50ByMaSVOrderByCreatedAtDesc(String maSV);
    List<WalletTransaction> findByMaSVAndType(String maSV, String type);
    boolean existsByReferenceIdAndType(String referenceId, String type);
}
