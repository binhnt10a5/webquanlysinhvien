package com.edusms.entity;

import jakarta.persistence.*;
import lombok.*;

@Entity @Table(name = "tuition_config")
@Data @NoArgsConstructor @AllArgsConstructor @Builder
public class TuitionConfig {
    @Id @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "faculty_id", nullable = false)
    private Long facultyId;

    @Column(name = "ma_hk", nullable = false)
    private String maHK;

    @Column(name = "don_gia_mot_tc", nullable = false)
    private Integer donGiaMotTC; // VND / 1 tín chỉ

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "faculty_id", insertable = false, updatable = false)
    private Faculty faculty;
}
