package com.edusms.entity;
import jakarta.persistence.*;
import lombok.*;
import java.time.LocalDateTime;

@Entity @Table(name = "submissions")
@Data @NoArgsConstructor @AllArgsConstructor @Builder
public class Submission {
    @Id @GeneratedValue(strategy = GenerationType.IDENTITY) private Long id;
    private Long assignmentId;
    @Column(length = 20, columnDefinition = "NVARCHAR(20)") private String maSV;
    @Column(name = "student_name", length = 100, columnDefinition = "NVARCHAR(100)") private String hoTen;
    @Column(length = 500, columnDefinition = "NVARCHAR(500)") private String fileUrl;
    @Column(columnDefinition = "TEXT") private String nhanXetCuaSV;
    private LocalDateTime nopLuc;
    private Boolean muon; // nộp muộn?
    private Double diem; // null = chưa chấm
    @Column(columnDefinition = "TEXT") private String nhanXetCuaGV;
    private LocalDateTime chamLuc;
    @Builder.Default private String trangThai = "submitted"; // submitted, graded
}
