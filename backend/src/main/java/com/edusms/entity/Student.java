package com.edusms.entity;

import com.fasterxml.jackson.annotation.JsonIgnoreProperties;
import jakarta.persistence.*;
import lombok.*;

@Entity @Table(name = "students")
@Data @NoArgsConstructor @AllArgsConstructor @Builder
public class Student {
    @Id @Column(length = 20, columnDefinition = "NVARCHAR(20)") private String maSV;
    @Column(nullable = false, length = 100, columnDefinition = "NVARCHAR(100)") private String hoTen;
    @Column(length = 20, columnDefinition = "NVARCHAR(20)")  private String ngaySinh;
    @Column(length = 10, columnDefinition = "NVARCHAR(10)")  private String gioiTinh;
    @Column(length = 300, columnDefinition = "NVARCHAR(300)") private String diaChi;
    @Column(unique = true, length = 100, columnDefinition = "NVARCHAR(100)") private String email;
    @Column(length = 15, columnDefinition = "NVARCHAR(15)")  private String sdt;
    @Column(length = 20, columnDefinition = "NVARCHAR(20)")  private String maLop;
    @Column(length = 200, columnDefinition = "NVARCHAR(200)") private String nganh;
    @Column(name = "major_id") private Long majorId;
    private Integer khoaHoc;
    @Column(length = 15, columnDefinition = "NVARCHAR(15)")  private String cccd;
    private Double diemTBTichLuy;
    private Integer tinChiTichLuy;
    @Column(nullable = false, length = 20, columnDefinition = "NVARCHAR(20)") @Builder.Default private String trangThai = "active";
    @Column(length = 20, columnDefinition = "NVARCHAR(20)") @Builder.Default private String trangThaiHocPhi = "unpaid";
    @Column(length = 500, columnDefinition = "NVARCHAR(500)") private String ghiChu;

    // Diện chính sách: HO_NGHEO, CAN_NGHEO, ... — được set khi phòng đào tạo duyệt đơn
    @Column(length = 50, columnDefinition = "NVARCHAR(50)")
    private String dienChinhSach;

    @ManyToOne(fetch = FetchType.EAGER)
    @JoinColumn(name = "faculty_id")
    @JsonIgnoreProperties({"hibernateLazyInitializer", "handler"})
    private Faculty faculty;
}
