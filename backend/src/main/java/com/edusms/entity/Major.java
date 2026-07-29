package com.edusms.entity;
import com.fasterxml.jackson.annotation.JsonIgnoreProperties;
import jakarta.persistence.*;
import lombok.*;

@Entity @Table(name = "majors")
@Data @NoArgsConstructor @AllArgsConstructor @Builder
@JsonIgnoreProperties(ignoreUnknown = true)
public class Major {
    @Id @GeneratedValue(strategy = GenerationType.IDENTITY) private Long id;
    @Column(length = 20, unique = true, columnDefinition = "NVARCHAR(20)") private String maNganh;
    @Column(length = 100, columnDefinition = "NVARCHAR(100)") private String tenNganh;
    @ManyToOne(fetch = FetchType.EAGER)
    @JoinColumn(name = "faculty_id")
    private Faculty faculty;
    private Integer soTinChiTotNghiep;
    @Column(length = 200, columnDefinition = "NVARCHAR(200)") private String moTa;
    @Builder.Default private Boolean active = true;
}
