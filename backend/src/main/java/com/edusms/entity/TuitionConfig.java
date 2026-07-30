package com.edusms.entity;

import jakarta.persistence.*;
import lombok.*;

@Entity @Table(name = "tuition_config", uniqueConstraints = @UniqueConstraint(columnNames = {"faculty_id", "ma_hk"}))
@Data @NoArgsConstructor @AllArgsConstructor @Builder
public class TuitionConfig {
    @Id @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "faculty_id", nullable = false)
    private Long facultyId;

    @Column(name = "ma_hk", nullable = false)
    private String maHK;

    @Column(name = "gia_mot_tin_chi", nullable = false)
    private Integer donGiaMotTC; // VND / 1 tín chỉ

}
