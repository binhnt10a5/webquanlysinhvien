package com.edusms.entity;

import jakarta.persistence.*;
import lombok.*;
import java.time.LocalDateTime;

@Entity @Table(name = "subsidy_applications")
@Data @NoArgsConstructor @AllArgsConstructor @Builder
public class SubsidyApplication {
    @Id @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "ma_sv", nullable = false, length = 20, columnDefinition = "NVARCHAR(20)")
    private String maSV;

    @Column(name = "dien_chinh_sach", nullable = false, length = 50)
    private String dienChinhSach; // HO_NGHEO, CAN_NGHEO, etc.

    @Column(name = "ma_hk", length = 20, columnDefinition = "NVARCHAR(20)")
    private String maHK; // Học kỳ áp dụng (null = tất cả)

    @Column(name = "trang_thai", nullable = false, length = 20)
    @Builder.Default
    private String trangThai = "pending"; // pending, approved, rejected

    @Column(name = "giay_to", length = 500, columnDefinition = "NVARCHAR(500)")
    private String giayTo; // Mô tả / link giấy tờ

    @Column(length = 500, columnDefinition = "NVARCHAR(500)")
    private String ghiChu;

    @Column(name = "ngay_nop")
    @Builder.Default
    private LocalDateTime ngayNop = LocalDateTime.now();

    @Column(name = "ngay_duyet")
    private LocalDateTime ngayDuyet;

    @Column(name = "nguoi_duyet", length = 50, columnDefinition = "NVARCHAR(50)")
    private String nguoiDuyet;
}
