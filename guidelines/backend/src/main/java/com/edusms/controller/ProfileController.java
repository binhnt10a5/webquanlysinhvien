package com.edusms.controller;
import com.edusms.dto.ApiResponse;
import com.edusms.entity.*;
import com.edusms.repository.*;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.web.bind.annotation.*;
import java.util.*;
@RestController @RequestMapping("/api/profile")
public class ProfileController {
    private final UserRepository userRepo;
    private final StudentRepository studentRepo;
    private final TeacherRepository teacherRepo;
    private final FacultyRepository facultyRepo;
    public ProfileController(UserRepository u, StudentRepository s, TeacherRepository t, FacultyRepository f) {
        userRepo=u; studentRepo=s; teacherRepo=t; facultyRepo=f;
    }
    @GetMapping
    public ResponseEntity<?> get() {
        String username = (String) SecurityContextHolder.getContext().getAuthentication().getPrincipal();
        var userOpt = userRepo.findByUsername(username);
        if (userOpt.isEmpty()) return ResponseEntity.status(404).body(ApiResponse.error("Không tìm thấy"));
        User user = userOpt.get();
        String dbRefId = user.getRefId(); // Luôn dùng refId từ DB (đảm bảo luôn mới nhất)
        Map<String,Object> profile = new HashMap<>();
        profile.put("username", user.getUsername()); profile.put("role", user.getRole().name().toLowerCase());
        profile.put("refId", dbRefId);
        if (user.getRole() == User.Role.STUDENT) {
            studentRepo.findById(dbRefId).ifPresent(s -> {
                profile.put("hoTen", s.getHoTen()); profile.put("email", s.getEmail());
                profile.put("sdt", s.getSdt()); profile.put("ngaySinh", s.getNgaySinh());
                profile.put("gioiTinh", s.getGioiTinh()); profile.put("diaChi", s.getDiaChi());
                profile.put("maLop", s.getMaLop()); profile.put("nganh", s.getNganh());
                profile.put("khoaHoc", s.getKhoaHoc());
            });
        } else if (user.getRole() == User.Role.TEACHER || user.getRole() == User.Role.HEAD) {
            teacherRepo.findById(dbRefId).ifPresent(t -> {
                profile.put("hoTen", t.getHoTen()); profile.put("email", t.getEmail());
                profile.put("sdt", t.getSdt()); profile.put("hocVi", t.getHocVi());
                profile.put("chuyenNganh", t.getChuyenNganh());
                // Trả về thông tin khoa cho Trưởng khoa
                if (t.getFaculty() != null) {
                    profile.put("facultyId", t.getFaculty().getId());
                    profile.put("facultyName", t.getFaculty().getName());
                } else if (user.getRole() == User.Role.HEAD) {
                    // Fallback: tìm khoa có headTeacherId = dbRefId
                    facultyRepo.findByHeadTeacherId(dbRefId).ifPresent(fac -> {
                        profile.put("facultyId", fac.getId());
                        profile.put("facultyName", fac.getName());
                    });
                }
            });
        } else if (user.getRole() == User.Role.TRAINING) {
            profile.put("hoTen", "Phòng Đào tạo"); profile.put("email", "daotao@edu.vn");
        } else {
            profile.put("hoTen", "Quản trị viên"); profile.put("email", "admin@edu.vn");
        }
        return ResponseEntity.ok(ApiResponse.ok(profile));
    }
    @PutMapping
    public ResponseEntity<?> update(@RequestBody Map<String,Object> body) {
        String username = (String) SecurityContextHolder.getContext().getAuthentication().getPrincipal();
        var userOpt = userRepo.findByUsername(username);
        if (userOpt.isEmpty()) return ResponseEntity.status(404).body(ApiResponse.error("Không tìm thấy"));
        User user = userOpt.get();
        String dbRefId = user.getRefId(); // Luôn dùng refId từ DB
        if (user.getRole() == User.Role.STUDENT) {
            studentRepo.findById(dbRefId).ifPresent(s -> {
                if (body.get("sdt") != null) s.setSdt((String)body.get("sdt"));
                if (body.get("diaChi") != null) s.setDiaChi((String)body.get("diaChi"));
                if (body.get("email") != null) s.setEmail((String)body.get("email"));
                studentRepo.save(s);
            });
        } else if (user.getRole() == User.Role.TEACHER || user.getRole() == User.Role.HEAD) {
            teacherRepo.findById(dbRefId).ifPresent(t -> {
                if (body.get("sdt") != null) t.setSdt((String)body.get("sdt"));
                if (body.get("email") != null) t.setEmail((String)body.get("email"));
                teacherRepo.save(t);
            });
        }
        return ResponseEntity.ok(ApiResponse.ok("Cập nhật hồ sơ thành công", null));
    }
}