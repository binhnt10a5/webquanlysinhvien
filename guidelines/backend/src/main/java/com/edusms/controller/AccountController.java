package com.edusms.controller;
import com.edusms.dto.ApiResponse;
import com.edusms.entity.User;
import com.edusms.repository.UserRepository;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.web.bind.annotation.*;
import java.util.*;

@RestController @RequestMapping("/api/accounts")
@PreAuthorize("hasRole('ADMIN')")
public class AccountController {
    private final UserRepository userRepo;
    private final PasswordEncoder passwordEncoder;

    public AccountController(UserRepository userRepo, PasswordEncoder passwordEncoder) {
        this.userRepo = userRepo;
        this.passwordEncoder = passwordEncoder;
    }

    @GetMapping
    public ResponseEntity<?> list(@RequestParam(required=false) String search,
                                   @RequestParam(required=false) String role) {
        List<User> users = userRepo.findAll();
        if (search != null && !search.isBlank()) {
            String q = search.toLowerCase();
            users = users.stream()
                .filter(u -> u.getUsername().toLowerCase().contains(q) ||
                             (u.getRefId() != null && u.getRefId().toLowerCase().contains(q)))
                .toList();
        }
        if (role != null && !role.isBlank()) {
            users = users.stream()
                .filter(u -> u.getRole().name().equalsIgnoreCase(role))
                .toList();
        }
        // Mask passwords before returning
        return ResponseEntity.ok(ApiResponse.ok(users.stream().map(u -> {
            Map<String, Object> m = new LinkedHashMap<>();
            m.put("id", u.getId());
            m.put("username", u.getUsername());
            m.put("role", u.getRole());
            m.put("refId", u.getRefId());
            m.put("firstLogin", u.getFirstLogin());
            m.put("enabled", u.getEnabled());
            return m;
        }).toList()));
    }

    @GetMapping("/{id}")
    public ResponseEntity<?> get(@PathVariable Long id) {
        return userRepo.findById(id).map(u -> {
            Map<String, Object> m = new LinkedHashMap<>();
            m.put("id", u.getId());
            m.put("username", u.getUsername());
            m.put("role", u.getRole());
            m.put("refId", u.getRefId());
            m.put("firstLogin", u.getFirstLogin());
            m.put("enabled", u.getEnabled());
            return ResponseEntity.ok(ApiResponse.ok(m));
        }).orElse(ResponseEntity.status(404).body(ApiResponse.error("Không tìm thấy tài khoản")));
    }

    @PostMapping
    public ResponseEntity<?> create(@RequestBody Map<String, Object> body) {
        String username = (String) body.get("username");
        if (userRepo.existsByUsername(username))
            return ResponseEntity.status(400).body(ApiResponse.error("Tên đăng nhập đã tồn tại"));
        String rawPwd = body.getOrDefault("password", "123456").toString();
        User.Role role = User.Role.valueOf(body.get("role").toString().toUpperCase());
        User user = User.builder()
            .username(username)
            .password(passwordEncoder.encode(rawPwd))
            .role(role)
            .refId((String) body.get("refId"))
            .firstLogin(true)
            .enabled(true)
            .build();
        User saved = userRepo.save(user);
        Map<String, Object> resp = new LinkedHashMap<>();
        resp.put("id", saved.getId()); resp.put("username", saved.getUsername());
        resp.put("role", saved.getRole()); resp.put("enabled", saved.getEnabled());
        return ResponseEntity.ok(ApiResponse.ok("Tạo tài khoản thành công", resp));
    }

    @PutMapping("/{id}")
    public ResponseEntity<?> update(@PathVariable Long id, @RequestBody Map<String, Object> body) {
        return userRepo.findById(id).map(u -> {
            if (body.get("role") != null)
                u.setRole(User.Role.valueOf(body.get("role").toString().toUpperCase()));
            if (body.get("refId") != null) u.setRefId((String) body.get("refId"));
            if (body.get("enabled") != null) u.setEnabled(Boolean.parseBoolean(body.get("enabled").toString()));
            if (body.get("password") != null && !body.get("password").toString().isBlank())
                u.setPassword(passwordEncoder.encode(body.get("password").toString()));
            userRepo.save(u);
            Map<String, Object> resp = new LinkedHashMap<>();
            resp.put("id", u.getId()); resp.put("username", u.getUsername());
            resp.put("role", u.getRole()); resp.put("enabled", u.getEnabled());
            return ResponseEntity.ok(ApiResponse.ok("Cập nhật tài khoản thành công", resp));
        }).orElse(ResponseEntity.status(404).body(ApiResponse.error("Không tìm thấy tài khoản")));
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<?> delete(@PathVariable Long id) {
        if (!userRepo.existsById(id))
            return ResponseEntity.status(404).body(ApiResponse.error("Không tìm thấy tài khoản"));
        userRepo.deleteById(id);
        return ResponseEntity.ok(ApiResponse.ok("Xóa tài khoản thành công", null));
    }

    @PostMapping("/{id}/lock")
    public ResponseEntity<?> lock(@PathVariable Long id) {
        return userRepo.findById(id).map(u -> {
            u.setEnabled(false);
            userRepo.save(u);
            return ResponseEntity.ok(ApiResponse.ok("Khóa tài khoản thành công", null));
        }).orElse(ResponseEntity.status(404).body(ApiResponse.error("Không tìm thấy tài khoản")));
    }

    @PostMapping("/{id}/unlock")
    public ResponseEntity<?> unlock(@PathVariable Long id) {
        return userRepo.findById(id).map(u -> {
            u.setEnabled(true);
            userRepo.save(u);
            return ResponseEntity.ok(ApiResponse.ok("Mở khóa tài khoản thành công", null));
        }).orElse(ResponseEntity.status(404).body(ApiResponse.error("Không tìm thấy tài khoản")));
    }

    @PostMapping("/{id}/reset-password")
    public ResponseEntity<?> resetPassword(@PathVariable Long id, @RequestBody(required=false) Map<String, Object> body) {
        return userRepo.findById(id).map(u -> {
            String newPwd = (body != null && body.get("newPassword") != null) ? body.get("newPassword").toString() : "123456";
            u.setPassword(passwordEncoder.encode(newPwd));
            u.setFirstLogin(true);
            userRepo.save(u);
            return ResponseEntity.ok(ApiResponse.ok("Đặt lại mật khẩu thành công", null));
        }).orElse(ResponseEntity.status(404).body(ApiResponse.error("Không tìm thấy tài khoản")));
    }
}
