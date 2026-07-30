package com.edusms.entity;

import jakarta.persistence.*;
import lombok.*;

@Entity @Table(name = "attendances",
    uniqueConstraints = @UniqueConstraint(columnNames = {"ma_lhp","ma_sv","session_number"}))
@Data @NoArgsConstructor @AllArgsConstructor @Builder
public class Attendance {
    @Id @GeneratedValue(strategy = GenerationType.IDENTITY) private Long id;
    @Column(name = "ma_lhp", nullable = false, length = 20, columnDefinition = "NVARCHAR(20)") private String maLHP;
    @Column(name = "ma_sv", nullable = false, length = 20, columnDefinition = "NVARCHAR(20)") private String maSV;
    @Column(name = "session_number", nullable = false) private Integer sessionNumber;
    @Column(nullable = false, length = 15, columnDefinition = "NVARCHAR(15)") @Builder.Default private String status = "present";
    @Column(length = 20, columnDefinition = "NVARCHAR(20)") private String sessionDate;
}
