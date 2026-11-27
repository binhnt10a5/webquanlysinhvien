package com.edusms.entity;
import jakarta.persistence.*;
import lombok.*;
import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;

@Entity @Table(name = "tuitions")
@Data @NoArgsConstructor @AllArgsConstructor @Builder
public class Tuition {
    @Id @GeneratedValue(strategy = GenerationType.IDENTITY) private Long id;
    @Column(length = 20, columnDefinition = "NVARCHAR(20)") private String maSV;
    @Column(length = 20, columnDefinition = "NVARCHAR(20)") private String maHK;
    private Integer soTinChi;
    private BigDecimal hocPhiMotTC;
    private BigDecimal tongHocPhi;
    private BigDecimal giamTru;
    private BigDecimal soTienPhaiDong;
    private BigDecimal soTienDaDong;
    @Column(name = "so_tien_da_dong_trong_vi", precision = 19, scale = 0)
    private BigDecimal soTienDaDongTrongVi;

    @Column(name = "so_du")
    @Builder.Default
    private BigDecimal soDu = BigDecimal.ZERO; // Tiền dư khi đóng > phải đóng (sau giảm trừ)

    @Column(name = "dien_chinh_sach", length = 50, columnDefinition = "NVARCHAR(50)")
    private String dienChinhSach; // Chính sách được duyệt

    @Column(length = 20, columnDefinition = "NVARCHAR(20)") @Builder.Default private String trangThai = "unpaid";
    private LocalDate hanDong;
    private LocalDateTime thoiGianCapNhat;
    @Column(length = 200, columnDefinition = "NVARCHAR(200)") private String ghiChu;
}
