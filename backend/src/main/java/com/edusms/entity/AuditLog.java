package com.edusms.entity;
import com.fasterxml.jackson.annotation.JsonProperty;
import jakarta.persistence.*;
import lombok.*;
import java.time.LocalDateTime;

@Entity @Table(name = "audit_logs")
@Data @NoArgsConstructor @AllArgsConstructor @Builder
public class AuditLog {
    @Id @GeneratedValue(strategy = GenerationType.IDENTITY) private Long id;
    @Column(length = 50, columnDefinition = "NVARCHAR(50)") private String username;
    @Column(length = 20, columnDefinition = "NVARCHAR(20)") private String role;
    private LocalDateTime thoiGian;
    @Column(length = 50, columnDefinition = "NVARCHAR(50)") private String hanhDong;
    @Column(length = 100, columnDefinition = "NVARCHAR(100)") private String chucNang;
    @Column(columnDefinition = "TEXT") private String chiTiet;
    @Column(length = 50, columnDefinition = "NVARCHAR(50)") private String ipAddress;
    @Column(length = 200, columnDefinition = "NVARCHAR(200)") private String userAgent;
    @Column(length = 20, columnDefinition = "NVARCHAR(20)") private String ketQua;

    // Frontend-compatible field aliases
    @JsonProperty("action")     public String getAction()    { return hanhDong; }
    @JsonProperty("createdAt")  public String getCreatedAt() { return thoiGian != null ? thoiGian.toString() : null; }
    @JsonProperty("result")     public String getResult()    { return ketQua; }
    @JsonProperty("detail")     public String getDetail()    { return chiTiet; }
    @JsonProperty("module")     public String getModule()    { return chucNang; }
}
