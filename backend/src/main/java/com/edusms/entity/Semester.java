package com.edusms.entity;

import jakarta.persistence.*;
import lombok.*;

@Entity @Table(name = "semesters")
@Data @NoArgsConstructor @AllArgsConstructor @Builder
public class Semester {
    @Id @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;
    @Column(nullable = false, unique = true, length = 20, columnDefinition = "NVARCHAR(20)") private String code;
    @Column(length = 100, columnDefinition = "NVARCHAR(100)") private String name;
    @Column(length = 20, columnDefinition = "NVARCHAR(20)")  private String academicYear;
    @Column(length = 20, columnDefinition = "NVARCHAR(20)")  private String startDate;
    @Column(length = 20, columnDefinition = "NVARCHAR(20)")  private String endDate;
    @Column(length = 20, columnDefinition = "NVARCHAR(20)")  private String registrationStart;
    @Column(length = 20, columnDefinition = "NVARCHAR(20)")  private String registrationEnd;
    private Integer khoaHoc;
    @Column(nullable = false, length = 20, columnDefinition = "NVARCHAR(20)") @Builder.Default private String status = "upcoming";
    @Column(name = "is_current") @Builder.Default private Boolean current = false;
    @Column(name = "registration_locked") @Builder.Default private Boolean registrationLocked = false;
}
