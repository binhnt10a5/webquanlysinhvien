package com.edusms.security;

import org.springframework.security.core.GrantedAuthority;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.stereotype.Component;

@Component
public class SecurityHelper {
    /** Lấy refId (mã user) từ JWT */
    public String getCurrentUserId() {
        var auth = SecurityContextHolder.getContext().getAuthentication();
        if (auth == null) return "unknown";
        Object details = auth.getDetails();
        return details != null ? details.toString() : auth.getName();
    }

    /** Lấy username từ JWT */
    public String getCurrentUsername() {
        var auth = SecurityContextHolder.getContext().getAuthentication();
        return auth != null ? auth.getName() : "unknown";
    }

    /** Lấy role từ JWT (vd: "STUDENT", "TEACHER", "TRAINING") */
    public String getCurrentRole() {
        var auth = SecurityContextHolder.getContext().getAuthentication();
        if (auth == null) return "unknown";
        return auth.getAuthorities().stream()
            .map(GrantedAuthority::getAuthority)
            .filter(a -> a.startsWith("ROLE_"))
            .map(a -> a.substring(5))
            .findFirst()
            .orElse("unknown");
    }
}
