package com.edusms.entity;

import jakarta.persistence.*;
import lombok.*;

@Entity @Table(name = "notifications")
@Data @NoArgsConstructor @AllArgsConstructor @Builder
public class Notification {
    @Id @GeneratedValue(strategy = GenerationType.IDENTITY) private Long id;
    @Column(nullable = false, length = 300, columnDefinition = "NVARCHAR(300)") private String title;
    @Column(columnDefinition = "NVARCHAR(MAX)") private String content;
    @Column(length = 20, columnDefinition = "NVARCHAR(20)")  @Builder.Default private String type = "info";
    @Column(length = 30, columnDefinition = "NVARCHAR(30)")  @Builder.Default private String category = "system";
    @Column(name = "is_read") @Builder.Default private Boolean read = false;
    @Column(length = 30, columnDefinition = "NVARCHAR(30)")  private String createdAt;
    @Column(length = 50, columnDefinition = "NVARCHAR(50)")  private String targetUserId;
    @Column(length = 20, columnDefinition = "NVARCHAR(20)")  private String targetRole;
}
