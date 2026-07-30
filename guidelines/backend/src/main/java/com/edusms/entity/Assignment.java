package com.edusms.entity;
import jakarta.persistence.*;
import lombok.*;
import java.time.LocalDateTime;

@Entity @Table(name = "assignments")
@Data @NoArgsConstructor @AllArgsConstructor @Builder
public class Assignment {
    @Id @GeneratedValue(strategy = GenerationType.IDENTITY) private Long id;
    @Column(length = 20, columnDefinition = "NVARCHAR(20)") private String maLHP;
    @Column(length = 200, columnDefinition = "NVARCHAR(200)") private String tieuDe;
    @Column(columnDefinition = "TEXT") private String moTa;
    private LocalDateTime deadline;
    private LocalDateTime createdAt;
    @Column(length = 20, columnDefinition = "NVARCHAR(20)") private String maGV;
    private Integer diemToiDa; // e.g. 10
    @Column(length = 200, columnDefinition = "NVARCHAR(200)") private String fileUrl; // attachment
    @Builder.Default private String trangThai = "open"; // open, closed
}
