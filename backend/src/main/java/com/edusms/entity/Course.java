package com.edusms.entity;

import com.fasterxml.jackson.annotation.JsonIgnoreProperties;
import jakarta.persistence.*;
import lombok.*;

@Entity @Table(name = "courses")
@Data @NoArgsConstructor @AllArgsConstructor @Builder
@JsonIgnoreProperties(ignoreUnknown = true)
public class Course {
    @Id @Column(length = 20, columnDefinition = "NVARCHAR(20)")
    private String maMH;

    @Column(nullable = false, length = 200, columnDefinition = "NVARCHAR(200)")
    private String tenMH;

    private Integer soTinChi;
    private Integer soTiet;

    @ManyToOne(fetch = FetchType.EAGER)
    @JoinColumn(name = "faculty_id")
    private Faculty faculty;

    @Column(length = 20, columnDefinition = "NVARCHAR(20)")
    private String maNganh; // '*' = áp dụng tất cả ngành

    @Column(length = 20, columnDefinition = "NVARCHAR(20)")
    private String hocPhanTienQuyet;

    @Column(length = 20, columnDefinition = "NVARCHAR(20)")
    @Builder.Default
    private String loaiMon = "CHUYEN_NGANH";
    // DAI_CUONG | CO_SO_NGANH | CHUYEN_NGANH

    @Builder.Default private Double hocPhi = 0.0;
    @Builder.Default private Double phiThucHanh = 0.0;

    // Frontend compatibility
    public Long getFacultyId() { return faculty != null ? faculty.getId() : null; }
    public String getFacultyName() { return faculty != null ? faculty.getName() : null; }
    public void setFacultyId(Long facultyId) {
        if (facultyId != null) this.faculty = Faculty.builder().id(facultyId).build();
    }
}
