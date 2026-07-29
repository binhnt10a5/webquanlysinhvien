package com.edusms.entity;
import jakarta.persistence.*;
import lombok.*;
import java.time.LocalDateTime;

@Entity @Table(name = "documents")
@Data @NoArgsConstructor @AllArgsConstructor @Builder
public class Document {
    @Id @GeneratedValue(strategy = GenerationType.IDENTITY) private Long id;
    @Column(length = 20, columnDefinition = "NVARCHAR(20)") private String maLHP; // class section code
    @Column(length = 200, columnDefinition = "NVARCHAR(200)") private String tenFile;
    @Column(length = 500, columnDefinition = "NVARCHAR(500)") private String duongDan; // file path/URL
    @Column(length = 50, columnDefinition = "NVARCHAR(50)") private String loaiFile; // pdf, docx, pptx, etc.
    private Long kichThuoc; // bytes
    @Column(length = 20, columnDefinition = "NVARCHAR(20)") private String uploadedBy; // maGV
    @Column(length = 100, columnDefinition = "NVARCHAR(100)") private String uploaderName;
    private LocalDateTime uploadedAt;
    @Column(length = 200, columnDefinition = "NVARCHAR(200)") private String moTa;
    @Builder.Default private Boolean visible = true;
}
