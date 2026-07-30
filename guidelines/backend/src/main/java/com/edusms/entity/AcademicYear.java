package com.edusms.entity;
import jakarta.persistence.*;
import lombok.*;
import java.time.LocalDate;

@Entity @Table(name = "academic_years")
@Data @NoArgsConstructor @AllArgsConstructor @Builder
public class AcademicYear {
    @Id @GeneratedValue(strategy = GenerationType.IDENTITY) private Long id;
    @Column(length = 20, unique = true, nullable = false, columnDefinition = "NVARCHAR(20)") private String code; // "2025-2026"
    @Column(length = 50, columnDefinition = "NVARCHAR(50)") private String name; // "Năm học 2025-2026"
    private LocalDate startDate;
    private LocalDate endDate;
    @Builder.Default private Boolean active = false;
    @Column(length = 20, columnDefinition = "NVARCHAR(20)") @Builder.Default private String status = "upcoming"; // upcoming, active, closed
}
