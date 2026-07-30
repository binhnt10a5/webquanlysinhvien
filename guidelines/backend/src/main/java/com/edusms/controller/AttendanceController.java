package com.edusms.controller;
import com.edusms.dto.ApiResponse;
import com.edusms.entity.Attendance;
import com.edusms.repository.AttendanceRepository;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import java.util.*;

@RestController @RequestMapping("/api/attendance")
public class AttendanceController {
    private final AttendanceRepository attendanceRepo;
    public AttendanceController(AttendanceRepository a) { attendanceRepo=a; }

    @GetMapping("/class/{maLHP}")
    public ResponseEntity<?> getByClass(@PathVariable String maLHP) {
        return ResponseEntity.ok(ApiResponse.ok(attendanceRepo.findByMaLHP(maLHP)));
    }

    @GetMapping("/student/{maSV}")
    public ResponseEntity<?> getByStudent(@PathVariable String maSV) {
        return ResponseEntity.ok(ApiResponse.ok(attendanceRepo.findByMaSV(maSV)));
    }

    @PostMapping
    public ResponseEntity<?> save(@RequestBody Attendance att) {
        resolveSessionNumber(att);
        var existing = attendanceRepo.findByMaLHPAndMaSVAndSessionNumber(
            att.getMaLHP(), att.getMaSV(), att.getSessionNumber());
        Attendance a = existing.orElse(new Attendance());
        a.setMaLHP(att.getMaLHP()); a.setMaSV(att.getMaSV());
        a.setSessionNumber(att.getSessionNumber()); a.setStatus(att.getStatus());
        if (att.getSessionDate() != null) a.setSessionDate(att.getSessionDate());
        return ResponseEntity.ok(ApiResponse.ok("Lưu điểm danh thành công", attendanceRepo.save(a)));
    }

    @PostMapping("/batch")
    public ResponseEntity<?> saveBatch(@RequestBody List<Attendance> list) {
        List<Attendance> saved = new ArrayList<>();
        for (Attendance att : list) {
            resolveSessionNumber(att);
            var existing = attendanceRepo.findByMaLHPAndMaSVAndSessionNumber(
                att.getMaLHP(), att.getMaSV(), att.getSessionNumber());
            Attendance a = existing.orElse(new Attendance());
            a.setMaLHP(att.getMaLHP()); a.setMaSV(att.getMaSV());
            a.setSessionNumber(att.getSessionNumber()); a.setStatus(att.getStatus());
            if (att.getSessionDate() != null) a.setSessionDate(att.getSessionDate());
            saved.add(attendanceRepo.save(a));
        }
        return ResponseEntity.ok(ApiResponse.ok("Lưu điểm danh thành công", saved));
    }

    /**
     * If sessionNumber is missing, derive it from sessionDate ("2024-01-15" → 20240115).
     * This ensures unique attendance per (class, student, date) without the frontend
     * needing to compute a session number.
     */
    private void resolveSessionNumber(Attendance att) {
        if (att.getSessionNumber() == null) {
            if (att.getSessionDate() != null && !att.getSessionDate().isBlank()) {
                try {
                    att.setSessionNumber(Integer.parseInt(att.getSessionDate().replace("-", "")));
                } catch (NumberFormatException e) {
                    att.setSessionNumber(0);
                }
            } else {
                att.setSessionNumber(0);
            }
        }
    }
}
