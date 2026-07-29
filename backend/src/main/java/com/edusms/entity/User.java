package com.edusms.entity;

import jakarta.persistence.*;
import lombok.*;

@Entity @Table(name = "users")
@Data @NoArgsConstructor @AllArgsConstructor @Builder
public class User {
    @Id @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false, unique = true, length = 50, columnDefinition = "NVARCHAR(50)")
    private String username;

    @Column(nullable = false)
    private String password;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 20, columnDefinition = "NVARCHAR(20)")
    private Role role;

    @Column(length = 50, columnDefinition = "NVARCHAR(50)")
    private String refId;

    @Column(name = "first_login") @Builder.Default
    private Boolean firstLogin = true;

    @Builder.Default
    private Boolean enabled = true;

    public enum Role { ADMIN, TRAINING, HEAD, TEACHER, STUDENT }
}
