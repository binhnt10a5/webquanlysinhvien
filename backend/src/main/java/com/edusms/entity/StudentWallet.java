package com.edusms.entity;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import jakarta.persistence.Version;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.math.BigDecimal;

@Entity
@Table(name = "student_wallets")
@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class StudentWallet {
    @Id
    @Column(name = "ma_sv", length = 20, columnDefinition = "NVARCHAR(20)")
    private String maSV;

    @Column(name = "balance", nullable = false, precision = 19, scale = 0)
    @Builder.Default
    private BigDecimal balance = BigDecimal.ZERO;

    @Version
    private Long version;
}
