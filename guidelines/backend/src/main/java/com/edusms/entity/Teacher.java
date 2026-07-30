package com.edusms.entity;

import com.fasterxml.jackson.annotation.JsonIgnoreProperties;
import jakarta.persistence.*;
import lombok.*;

@Entity @Table(name = "teachers")
@Data @NoArgsConstructor @AllArgsConstructor @Builder
public class Teacher {
    @Id @Column(length = 20, columnDefinition = "NVARCHAR(20)") private String maGV;
    @Column(nullable = false, length = 100, columnDefinition = "NVARCHAR(100)") private String hoTen;
    @Column(length = 50, columnDefinition = "NVARCHAR(50)")  private String hocVi;
    @Column(unique = true, length = 100, columnDefinition = "NVARCHAR(100)") private String email;
    @Column(length = 15, columnDefinition = "NVARCHAR(15)")  private String sdt;
    @Column(length = 200, columnDefinition = "NVARCHAR(200)") private String chuyenNganh;
    @Column(nullable = false, length = 20, columnDefinition = "NVARCHAR(20)") @Builder.Default private String trangThai = "active";
    @Column(length = 500, columnDefinition = "NVARCHAR(500)") private String ghiChu;

    @ManyToOne(fetch = FetchType.EAGER)
    @JoinColumn(name = "faculty_id")
    @JsonIgnoreProperties({"hibernateLazyInitializer", "handler"})
    private Faculty faculty;
}
