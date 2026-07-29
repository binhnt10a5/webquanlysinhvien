package com.edusms.entity;

import jakarta.persistence.*;
import lombok.*;

@Entity @Table(name = "grades",
    uniqueConstraints = @UniqueConstraint(columnNames = {"ma_sv","ma_lhp"}))
@Data @NoArgsConstructor @AllArgsConstructor @Builder
public class Grade {
    @Id @GeneratedValue(strategy = GenerationType.IDENTITY) private Long id;
    @Column(name = "ma_sv", nullable = false, length = 20, columnDefinition = "NVARCHAR(20)") private String maSV;
    @Column(name = "ma_lhp", nullable = false, length = 20, columnDefinition = "NVARCHAR(20)") private String maLHP;
    private Double diemQT;
    private Double diemThi;
    private Double diemTongKet;
    @Column(length = 5, columnDefinition = "NVARCHAR(5)") private String xepLoai;
    @Column(length = 30, columnDefinition = "NVARCHAR(30)") private String updatedAt;
}
