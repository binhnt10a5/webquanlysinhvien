package com.edusms.entity;
import jakarta.persistence.*;
import com.fasterxml.jackson.annotation.JsonIgnore;
import java.util.*;
@Entity @Table(name="grades", uniqueConstraints=@UniqueConstraint(columnNames={"ma_sv","ma_lhp"}))
public class Grade {
    @Id @GeneratedValue(strategy=GenerationType.IDENTITY) private Long id;
    @Column(name="ma_sv",nullable=false,length=20,columnDefinition="NVARCHAR(20)") private String maSV;
    @Column(name="ma_lhp",nullable=false,length=20,columnDefinition="NVARCHAR(20)") private String maLHP;
    private Double diemQT, diemThi, diemTongKet;
    @Column(length=5,columnDefinition="NVARCHAR(5)") private String xepLoai;
    @Column(length=30,columnDefinition="NVARCHAR(30)") private String updatedAt;
    @Column(name="diem_chuyen_can") private Double diemChuyenCan;
    @JsonIgnore @Column(name="diem_kiem_tra",columnDefinition="NVARCHAR(MAX)") private String diemKiemTraRaw;
    public Grade() {}
    public Grade(Long id, String maSV, String maLHP, Double diemQT, Double diemThi, Double diemTongKet, String xepLoai, String updatedAt) { this.id=id; this.maSV=maSV; this.maLHP=maLHP; this.diemQT=diemQT; this.diemThi=diemThi; this.diemTongKet=diemTongKet; this.xepLoai=xepLoai; this.updatedAt=updatedAt; }
    // Nullable positions are represented as empty entries; existing grades retain null components.
    public List<Double> getDiemKiemTra() {
        if (diemKiemTraRaw == null) return null;
        List<Double> result = new ArrayList<>();
        for (String part : diemKiemTraRaw.split(",", -1)) result.add(part.isEmpty()?null:Double.valueOf(part));
        return result;
    }
    public void setDiemKiemTra(List<Double> values) {
        diemKiemTraRaw = values == null ? null : String.join(",", values.stream().map(v -> v == null ? "" : v.toString()).toList());
    }
    public Long getId() { return id; }
    public void setId(Long v) { this.id=v; }
    public String getMaSV() { return maSV; }
    public void setMaSV(String v) { this.maSV=v; }
    public String getMaLHP() { return maLHP; }
    public void setMaLHP(String v) { this.maLHP=v; }
    public Double getDiemQT() { return diemQT; }
    public void setDiemQT(Double v) { this.diemQT=v; }
    public Double getDiemThi() { return diemThi; }
    public void setDiemThi(Double v) { this.diemThi=v; }
    public Double getDiemTongKet() { return diemTongKet; }
    public void setDiemTongKet(Double v) { this.diemTongKet=v; }
    public String getXepLoai() { return xepLoai; }
    public void setXepLoai(String v) { this.xepLoai=v; }
    public String getUpdatedAt() { return updatedAt; }
    public void setUpdatedAt(String v) { this.updatedAt=v; }
    public Double getDiemChuyenCan() { return diemChuyenCan; }
    public void setDiemChuyenCan(Double v) { this.diemChuyenCan=v; }
    public static GradeBuilder builder() { return new GradeBuilder(); }
    public static class GradeBuilder {
        private final Grade value = new Grade();
        public GradeBuilder id(Long v) { value.setId(v); return this; }
        public GradeBuilder maSV(String v) { value.setMaSV(v); return this; }
        public GradeBuilder maLHP(String v) { value.setMaLHP(v); return this; }
        public GradeBuilder diemQT(Double v) { value.setDiemQT(v); return this; }
        public GradeBuilder diemThi(Double v) { value.setDiemThi(v); return this; }
        public GradeBuilder diemTongKet(Double v) { value.setDiemTongKet(v); return this; }
        public GradeBuilder xepLoai(String v) { value.setXepLoai(v); return this; }
        public GradeBuilder updatedAt(String v) { value.setUpdatedAt(v); return this; }
        public GradeBuilder diemChuyenCan(Double v) { value.setDiemChuyenCan(v); return this; }
        public Grade build() { return value; }
    }
}
