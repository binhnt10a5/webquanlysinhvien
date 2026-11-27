package com.edusms.entity;

import jakarta.persistence.*;
import lombok.*;
import java.math.BigDecimal;
import java.time.LocalDateTime;

@Entity
@Table(name = "momo_payment_transactions", uniqueConstraints = {
        @UniqueConstraint(columnNames = "order_id"),
        @UniqueConstraint(columnNames = "request_id")
})
@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class PaymentTransaction {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "order_id", nullable = false, length = 50)
    private String orderId;

    @Column(name = "request_id", nullable = false, length = 50)
    private String requestId;

    @Column(name = "ma_sv", nullable = false, length = 20, columnDefinition = "NVARCHAR(20)")
    private String maSV;

    @Column(name = "ma_hk", nullable = false, length = 20, columnDefinition = "NVARCHAR(20)")
    private String maHK;

    @Column(name = "purpose", length = 24)
    @Builder.Default
    private String purpose = "TUITION";

    @Column(nullable = false, precision = 19, scale = 0)
    private BigDecimal amount;

    @Column(nullable = false, length = 20)
    @Builder.Default
    private String status = "PENDING";

    @Column(name = "gateway_transaction_id", length = 100)
    private String gatewayTransactionId;

    @Column(name = "created_at", nullable = false)
    @Builder.Default
    private LocalDateTime createdAt = LocalDateTime.now();

    @Column(name = "updated_at")
    private LocalDateTime updatedAt;

    @Version
    private Long version;
}
