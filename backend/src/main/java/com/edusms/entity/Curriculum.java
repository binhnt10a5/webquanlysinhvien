package com.edusms.entity;

import jakarta.persistence.*;
import lombok.*;

@Entity @Table(name = "curriculum")
@Data @NoArgsConstructor @AllArgsConstructor @Builder
public class Curriculum {
    @Id @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false, length = 20, columnDefinition = "NVARCHAR(20)")
    private String maMH;           // mã môn học

    @Column(nullable = false, length = 20, columnDefinition = "NVARCHAR(20)")
    private String maNganh;        // mã ngành (null nếu là môn đại cương cho tất cả)

    @Column(length = 20, columnDefinition = "NVARCHAR(20)")
    @Builder.Default
    private String loaiMon = "CHUYEN_NGANH";
    // DAI_CUONG | CO_SO_NGANH | CHUYEN_NGANH

    private Integer hocKy;         // học kỳ trong chương trình (1-8)

    @Builder.Default
    private Boolean batBuoc = true; // bắt buộc hay tự chọn
}
