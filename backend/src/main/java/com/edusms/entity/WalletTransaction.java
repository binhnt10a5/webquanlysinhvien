package com.edusms.entity;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import jakarta.persistence.UniqueConstraint;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.math.BigDecimal;
import java.time.LocalDateTime;

@Entity
@Table(name = "wallet_transactions", uniqueConstraints = {
        @UniqueConstraint(columnNames = {"reference_id", "type"})
})
@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class WalletTransaction {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "ma_sv", nullable = false, length = 20, columnDefinition = "NVARCHAR(20)")
    private String maSV;

    @Column(nullable = false, length = 24)
    private String type;

    @Column(nullable = false, precision = 19, scale = 0)
    private BigDecimal amount;

    @Column(name = "ma_hk", length = 20, columnDefinition = "NVARCHAR(20)")
    private String maHK;

    @Column(name = "ma_lhp", length = 20, columnDefinition = "NVARCHAR(20)")
    private String maLHP;

    @Column(name = "reference_id", nullable = false, length = 80)
    private String referenceId;

    @Column(name = "created_at", nullable = false)
    @Builder.Default
    private LocalDateTime createdAt = LocalDateTime.now();
}
