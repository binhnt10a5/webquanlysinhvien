package com.edusms.controller;
import com.edusms.dto.ApiResponse;
import com.edusms.entity.*;
import com.edusms.repository.*;
import com.edusms.security.JwtUtil;
import com.edusms.service.AuditLogService;
import jakarta.servlet.http.HttpServletRequest;
import org.springframework.http.*;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.web.bind.annotation.*;
import java.util.*;

@RestController @RequestMapping("/api/auth")
public class AuthController {
    private final UserRepository userRepo;
    private final StudentRepository studentRepo;
    private final TeacherRepository teacherRepo;
    private final FacultyRepository facultyRepo;
    private final SemesterRepository semesterRepo;
    private final JwtUtil jwtUtil;
    private final PasswordEncoder encoder;
    private final AuditLogService auditLogService;

    public AuthController(UserRepository u, StudentRepository s, TeacherRepository t,
                          FacultyRepository f, SemesterRepository sem, JwtUtil j, 
                          PasswordEncoder e, AuditLogService als) {
        userRepo=u; studentRepo=s; teacherRepo=t; facultyRepo=f; semesterRepo=sem;
        jwtUtil=j; encoder=e; auditLogService=als;
    }

    @PostMapping("/login")
    public ResponseEntity<?> login(@RequestBody Map<String,String> body, HttpServletRequest request) {
        String username = body.get("username");
        String password = body.get("password");
        var userOpt = userRepo.findByUsername(username);
        if (userOpt.isEmpty() || !encoder.matches(password, userOpt.get().getPassword())) {
            auditLogService.log(username, "unknown", "LOGIN", "Auth", 
                "Đăng nhập thất bại (sai tài khoản/mật khẩu)", "failed", request);
            return ResponseEntity.status(401).body(ApiResponse.error("Sai tên đăng nhập hoặc mật khẩu"));
        }
        User user = userOpt.get();
        if (!user.getEnabled()) {
            auditLogService.log(username, user.getRole().name(), "LOGIN", "Auth",
                "Tài khoản bị vô hiệu hóa", "failed", request);
            return ResponseEntity.status(403).body(ApiResponse.error("Tài khoản bị vô hiệu hóa"));
        }
        String role = user.getRole().name();
        auditLogService.logLogin(username, role, "Đăng nhập thành công", "success", request);

        String token = jwtUtil.generateToken(user.getUsername(), role, user.getRefId());
        Map<String,Object> result = new HashMap<>();
        result.put("token", token);
        result.put("role", role.toLowerCase());
        result.put("username", user.getUsername());
        result.put("firstLogin", user.getFirstLogin());
        result.put("refId", user.getRefId());
        if (user.getRole() == User.Role.STUDENT) {
            studentRepo.findById(user.getRefId()).ifPresent(s -> {
                result.put("name", s.getHoTen()); result.put("email", s.getEmail());
            });
        } else if (user.getRole() == User.Role.TEACHER || user.getRole() == User.Role.HEAD) {
            teacherRepo.findById(user.getRefId()).ifPresent(t -> {
                result.put("name", t.getHoTen()); result.put("email", t.getEmail());
            });
        } else if (user.getRole() == User.Role.TRAINING) {
            result.put("name", "Phòng Đào tạo"); result.put("email", "daotao@edu.vn");
        } else if (user.getRole() == User.Role.ADMIN) {
            result.put("name", "Quản trị viên"); result.put("email", "admin@edu.vn");
        }
        return ResponseEntity.ok(ApiResponse.ok("Đăng nhập thành công", result));
    }

    @PostMapping("/logout")
    public ResponseEntity<?> logout() {
        var auth = SecurityContextHolder.getContext().getAuthentication();
        if (auth != null) {
            auditLogService.logLogout(auth.getName(), 
                auth.getAuthorities().stream().findFirst().map(Object::toString).orElse("unknown"),
                "Đăng xuất");
        }
        return ResponseEntity.ok(ApiResponse.ok("Đăng xuất thành công", null));
    }

    @PostMapping("/change-password")
    public ResponseEntity<?> changePassword(@RequestBody Map<String,String> body) {
        String username = (String) SecurityContextHolder.getContext().getAuthentication().getPrincipal();
        var userOpt = userRepo.findByUsername(username);
        if (userOpt.isEmpty()) return ResponseEntity.status(404).body(ApiResponse.error("Không tìm thấy người dùng"));
        User user = userOpt.get();
        if (!encoder.matches(body.get("oldPassword"), user.getPassword())) {
            auditLogService.log(username, user.getRole().name(), "UPDATE", "Auth",
                "Đổi mật khẩu thất bại (sai mật khẩu cũ)", "failed");
            return ResponseEntity.status(400).body(ApiResponse.error("Mật khẩu cũ không đúng"));
        }
        user.setPassword(encoder.encode(body.get("newPassword")));
        user.setFirstLogin(false);
        userRepo.save(user);
        auditLogService.logUpdate(username, user.getRole().name(), "Auth", "Đổi mật khẩu thành công");
        return ResponseEntity.ok(ApiResponse.ok("Đổi mật khẩu thành công", null));
    }

    @GetMapping("/me")
    public ResponseEntity<?> me() {
        String username = (String) SecurityContextHolder.getContext().getAuthentication().getPrincipal();
        var userOpt = userRepo.findByUsername(username);
        if (userOpt.isEmpty()) return ResponseEntity.status(404).body(ApiResponse.error("Không tìm thấy"));
        User user = userOpt.get();
        Map<String,Object> res = new HashMap<>();
        res.put("username", user.getUsername()); res.put("role", user.getRole().name().toLowerCase());
        res.put("refId", user.getRefId()); res.put("firstLogin", user.getFirstLogin());
        if (user.getRole() == User.Role.STUDENT) {
            studentRepo.findById(user.getRefId()).ifPresent(s -> {
                res.put("name", s.getHoTen()); res.put("email", s.getEmail());
            });
        } else if (user.getRole() == User.Role.TEACHER || user.getRole() == User.Role.HEAD) {
            teacherRepo.findById(user.getRefId()).ifPresent(t -> {
                res.put("name", t.getHoTen()); res.put("email", t.getEmail());
            });
        } else if (user.getRole() == User.Role.TRAINING) {
            res.put("name", "Phòng Đào tạo"); res.put("email", "daotao@edu.vn");
        } else if (user.getRole() == User.Role.ADMIN) {
            res.put("name", "Quản trị viên"); res.put("email", "admin@edu.vn");
        }
        return ResponseEntity.ok(ApiResponse.ok(res));
    }

    @PostMapping("/init-demo")
    public ResponseEntity<?> initDemo() {
        List<String> created = new ArrayList<>();
        final String pwd = encoder.encode("123456");

        if (!userRepo.existsByUsername("admin")) {
            userRepo.save(User.builder().username("admin").password(pwd)
                .role(User.Role.ADMIN).refId("admin").firstLogin(false).enabled(true).build());
            created.add("admin (Quản trị viên)");
        }
        if (!userRepo.existsByUsername("training")) {
            userRepo.save(User.builder().username("training").password(pwd)
                .role(User.Role.TRAINING).refId("training").firstLogin(false).enabled(true).build());
            created.add("training (Phòng Đào tạo)");
        }
        Faculty faculty = facultyRepo.findAll().stream().findFirst().orElseGet(() -> {
            Faculty f = new Faculty(); f.setName("Công nghệ Thông tin"); return facultyRepo.save(f);
        });
        if (!teacherRepo.existsById("GV_TRUONG")) {
            Teacher head = new Teacher();
            head.setMaGV("GV_TRUONG"); head.setHoTen("Trần Văn Trưởng");
            head.setHocVi("PGS.TS"); head.setEmail("truong@edu.vn");
            head.setSdt("0901000001"); head.setChuyenNganh("Khoa học máy tính");
            head.setTrangThai("active"); head.setFaculty(faculty);
            teacherRepo.save(head);
        }
        if (!userRepo.existsByUsername("GV_TRUONG")) {
            userRepo.save(User.builder().username("GV_TRUONG").password(pwd)
                .role(User.Role.HEAD).refId("GV_TRUONG").firstLogin(false).enabled(true).build());
            created.add("GV_TRUONG (Trưởng khoa)");
        }
        if (!teacherRepo.existsById("GV001")) {
            Teacher teacher = new Teacher();
            teacher.setMaGV("GV001"); teacher.setHoTen("Nguyễn Văn Giảng");
            teacher.setHocVi("ThS"); teacher.setEmail("gv001@edu.vn");
            teacher.setSdt("0901000002"); teacher.setChuyenNganh("Lập trình Web");
            teacher.setTrangThai("active"); teacher.setFaculty(faculty);
            teacherRepo.save(teacher);
        }
        if (!userRepo.existsByUsername("GV001")) {
            userRepo.save(User.builder().username("GV001").password(pwd)
                .role(User.Role.TEACHER).refId("GV001").firstLogin(false).enabled(true).build());
            created.add("GV001 (Giảng viên)");
        }
        if (!studentRepo.existsById("SV001")) {
            Student student = new Student();
            student.setMaSV("SV001"); student.setHoTen("Lê Thị Sinh Viên");
            student.setGioiTinh("Nữ"); student.setEmail("sv001@edu.vn");
            student.setSdt("0901000003"); student.setMaLop("CNTT01");
            student.setNganh("Công nghệ Thông tin"); student.setKhoaHoc(2023);
            student.setTrangThai("active"); student.setTrangThaiHocPhi("unpaid");
            student.setDiemTBTichLuy(3.2); student.setTinChiTichLuy(30);
            student.setFaculty(faculty);
            studentRepo.save(student);
        }
        if (!userRepo.existsByUsername("SV001")) {
            userRepo.save(User.builder().username("SV001").password(pwd)
                .role(User.Role.STUDENT).refId("SV001").firstLogin(false).enabled(true).build());
            created.add("SV001 (Sinh viên)");
        }
        if (semesterRepo.findByCurrentTrue().isEmpty()) {
            Semester sem = new Semester();
            sem.setCode("HK1-2024-2025");
            sem.setName("Học kỳ 1 năm học 2024-2025");
            sem.setAcademicYear("2024-2025");
            sem.setStartDate("2024-09-02"); sem.setEndDate("2025-01-10");
            sem.setRegistrationStart("2024-08-01"); sem.setRegistrationEnd("2024-08-30");
            sem.setStatus("active"); sem.setCurrent(true);
            semesterRepo.save(sem);
            created.add("Học kỳ 1 2024-2025");
        }
        if (created.isEmpty())
            return ResponseEntity.ok(ApiResponse.ok("Tất cả tài khoản demo đã tồn tại rồi.", null));
        return ResponseEntity.ok(ApiResponse.ok(
            "Đã tạo: " + String.join(", ", created) + ". Mật khẩu tất cả: 123456", created));
    }
}
