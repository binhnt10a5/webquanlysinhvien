package com.edusms.entity;

import jakarta.persistence.*;
import lombok.*;

@Entity @Table(name = "registrations",
    uniqueConstraints = @UniqueConstraint(columnNames = {"ma_sv","ma_lhp"}))
@Data @NoArgsConstructor @AllArgsConstructor @Builder
public class Registration {
    @Id @GeneratedValue(strategy = GenerationType.IDENTITY) private Long id;
    @Column(name = "ma_sv", nullable = false, length = 20, columnDefinition = "NVARCHAR(20)") private String maSV;
    @Column(name = "ma_lhp", nullable = false, length = 20, columnDefinition = "NVARCHAR(20)") private String maLHP;
    @Column(name = "ma_mh", length = 20, columnDefinition = "NVARCHAR(20)") private String maMH;
    @Column(name = "ma_hk", length = 20, columnDefinition = "NVARCHAR(20)") private String maHK;
    @Column(length = 20, columnDefinition = "NVARCHAR(20)") private String ngayDangKy;
}
