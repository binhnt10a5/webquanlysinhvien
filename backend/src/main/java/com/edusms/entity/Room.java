package com.edusms.entity;
import jakarta.persistence.*;
import lombok.*;

@Entity @Table(name = "rooms")
@Data @NoArgsConstructor @AllArgsConstructor @Builder
public class Room {
    @Id @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false, unique = true, length = 20, columnDefinition = "NVARCHAR(20)")
    private String maPhong;

    @Column(nullable = false, length = 100, columnDefinition = "NVARCHAR(100)")
    private String tenPhong;

    @Column(length = 50, columnDefinition = "NVARCHAR(50)")
    private String loaiPhong; // "lecture", "lab", "seminar"

    private Integer sucChua;

    @Column(length = 50, columnDefinition = "NVARCHAR(50)")
    private String toa; // Building/block

    @Column(length = 10, columnDefinition = "NVARCHAR(10)")
    private String tang; // Floor

    @Builder.Default
    private Boolean trangThai = true; // active
}
