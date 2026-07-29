package com.edusms.security;
import io.jsonwebtoken.*;
import io.jsonwebtoken.security.Keys;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Component;
import javax.crypto.SecretKey;
import java.util.Date;
@Component
public class JwtUtil {
    @Value("${app.jwt.secret}") private String secret;
    @Value("${app.jwt.expiration}") private long expiration;
    private SecretKey key() { return Keys.hmacShaKeyFor(secret.getBytes()); }
    public String generateToken(String username, String role, String refId) {
        return Jwts.builder()
            .subject(username)
            .claim("role", role)
            .claim("refId", refId)
            .issuedAt(new Date())
            .expiration(new Date(System.currentTimeMillis() + expiration))
            .signWith(key())
            .compact();
    }
    private Claims claims(String token) {
        return Jwts.parser().verifyWith(key()).build().parseSignedClaims(token).getPayload();
    }
    public String extractUsername(String token) { return claims(token).getSubject(); }
    public String extractRole(String token) { return claims(token).get("role", String.class); }
    public String extractRefId(String token) { return claims(token).get("refId", String.class); }
    public boolean isValid(String token) {
        try { return claims(token).getExpiration().after(new Date()); }
        catch (Exception e) { return false; }
    }
}
