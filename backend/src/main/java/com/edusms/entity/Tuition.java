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
    @Column(length = 20, columnDefinition = "NVARCHAR(20)") private String maHK; // semester code
    private Integer soTinChi;
    private BigDecimal hocPhiMotTC; // học phí/tín chỉ
    private BigDecimal tongHocPhi;
    private BigDecimal giamTru; // miễn giảm
    private BigDecimal soTienPhaiDong;
    private BigDecimal soTienDaDong;
    @Column(length = 20, columnDefinition = "NVARCHAR(20)") @Builder.Default private String trangThai = "unpaid"; // unpaid, partial, paid
    private LocalDate hanDong; // deadline
    private LocalDateTime thoiGianCapNhat;
    @Column(length = 200, columnDefinition = "NVARCHAR(200)") private String ghiChu;
}
