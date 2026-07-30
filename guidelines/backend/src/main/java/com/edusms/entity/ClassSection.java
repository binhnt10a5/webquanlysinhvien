package com.edusms.entity;

import jakarta.persistence.*;
import lombok.*;

@Entity @Table(name = "class_sections")
@Data @NoArgsConstructor @AllArgsConstructor @Builder
public class ClassSection {
    @Id @Column(length = 20, columnDefinition = "NVARCHAR(20)") private String maLHP;
    @Column(nullable = false, length = 20, columnDefinition = "NVARCHAR(20)") private String maMH;
    @Column(nullable = false, length = 20, columnDefinition = "NVARCHAR(20)") private String maGV;
    @Column(nullable = false, length = 20, columnDefinition = "NVARCHAR(20)") private String maHK;
    @Column(length = 20, columnDefinition = "NVARCHAR(20)") private String phongHoc;
    @Column(length = 20, columnDefinition = "NVARCHAR(20)") private String thu;
    @Column(length = 50, columnDefinition = "NVARCHAR(50)") private String tietHoc;
    @Column(length = 50, columnDefinition = "NVARCHAR(50)") private String maNganh;
    private Integer facultyId;
    private Integer khoaHoc;
    @Builder.Default private Integer siSoToiDa = 40;
    @Column(name = "is_retake") @Builder.Default private Boolean isRetake = false;
    @Column(name = "grades_locked") @Builder.Default private Boolean gradesLocked = false;
}
