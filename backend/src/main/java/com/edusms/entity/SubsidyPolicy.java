package com.edusms.entity;

import jakarta.persistence.*;
import lombok.*;

@Entity @Table(name = "subsidy_policies")
@Data @NoArgsConstructor @AllArgsConstructor @Builder
public class SubsidyPolicy {
    @Id @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "dien_chinh_sach", nullable = false, unique = true, length = 50)
    private String dienChinhSach; // HO_NGHEO | CAN_NGHEO | DAN_TOC | ...

    @Column(name = "ten_chinh_sach", nullable = false)
    private String tenChinhSach; // "Hộ nghèo", "Hộ cận nghèo"...

    @Column(name = "muc_giam", nullable = false)
    private Integer mucGiam; // Phần trăm giảm: 100 = miễn 100%, 50 = giảm 50%

    @Column(name = "mo_ta", length = 500)
    private String moTa;

    @Builder.Default
    @Column(nullable = false)
    private Boolean active = true;
}
