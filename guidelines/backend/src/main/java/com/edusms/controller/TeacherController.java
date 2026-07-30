package com.edusms.controller;
import com.edusms.dto.ApiResponse;
import com.edusms.entity.*;
import com.edusms.repository.*;
import com.edusms.security.SecurityHelper;
import com.edusms.service.AuditLogService;
import com.edusms.service.NotificationService;
import jakarta.servlet.http.HttpServletResponse;
import org.apache.poi.ss.usermodel.*;
import org.apache.poi.ss.usermodel.DateUtil;
import org.apache.poi.xssf.usermodel.XSSFWorkbook;
import org.springframework.data.domain.*;
import org.springframework.http.ResponseEntity;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;
import java.io.IOException;
import java.util.*;

@RestController @RequestMapping("/api/teachers")
public class TeacherController {
    private final TeacherRepository teacherRepo;
    private final UserRepository userRepo;
    private final FacultyRepository facultyRepo;
    private final ClassSectionRepository classSectionRepo;
    private final PasswordEncoder passwordEncoder;
    private final AuditLogService auditLog;
    private final NotificationService notifService;
    private final SecurityHelper security;

    public TeacherController(TeacherRepository t, UserRepository u, FacultyRepository f,
                             ClassSectionRepository cs, PasswordEncoder p,
                             AuditLogService al, NotificationService ns, SecurityHelper sh) {
        teacherRepo=t; userRepo=u; facultyRepo=f; classSectionRepo=cs; passwordEncoder=p;
        auditLog=al; notifService=ns; security=sh;
    }

    @GetMapping
    @Transactional(readOnly = true)
    public ResponseEntity<?> list(@RequestParam(required=false) String search,
                                   @RequestParam(required=false) String status,
                                   @RequestParam(defaultValue="0") int page,
                                   @RequestParam(defaultValue="50") int size) {
        String s = (search == null || search.isBlank()) ? null : search;
        String st = (status == null || status.isBlank()) ? null : status;
        Page<Teacher> result = teacherRepo.search(s, st, PageRequest.of(page, size, Sort.by("maGV")));
        Map<String,Object> data = new LinkedHashMap<>();
        data.put("content", result.getContent());
        data.put("totalElements", result.getTotalElements());
        data.put("totalPages", result.getTotalPages());
        data.put("page", page);
        return ResponseEntity.ok(ApiResponse.ok(data));
    }

    @GetMapping("/{id}")
    @Transactional(readOnly = true)
    public ResponseEntity<?> get(@PathVariable String id) {
        return teacherRepo.findById(id).map(t -> ResponseEntity.ok(ApiResponse.ok(t)))
            .orElse(ResponseEntity.status(404).body(ApiResponse.error("Không tìm thấy giảng viên")));
    }

    @PostMapping
    @Transactional
    public ResponseEntity<?> create(@RequestBody Teacher teacher) {
        if (teacherRepo.existsById(teacher.getMaGV()))
            return ResponseEntity.status(409).body(ApiResponse.error("Mã giảng viên đã tồn tại"));
        if (teacher.getFaculty() != null && teacher.getFaculty().getId() != null) {
            facultyRepo.findById(teacher.getFaculty().getId()).ifPresent(teacher::setFaculty);
        }
        if (teacher.getTrangThai() == null || teacher.getTrangThai().isBlank()) teacher.setTrangThai("active");
        Teacher saved = teacherRepo.save(teacher);
        if (!userRepo.existsByUsername(saved.getMaGV())) {
            userRepo.save(User.builder().username(saved.getMaGV()).password(passwordEncoder.encode("123456"))
                .role(User.Role.TEACHER).refId(saved.getMaGV()).firstLogin(true).enabled(true).build());
        }
        auditLog.logCreate(security.getCurrentUsername(), security.getCurrentRole(), "Teachers", "Tạo giảng viên: " + saved.getMaGV() + " - " + saved.getHoTen());
        notifService.notifyUser(saved.getMaGV(), "Chào mừng " + saved.getHoTen() + "!", "Tài khoản giảng viên của bạn đã được tạo. Mã GV: " + saved.getMaGV() + ". Mật khẩu: 123456", "account");
        return ResponseEntity.ok(ApiResponse.ok("Tạo giảng viên thành công", saved));
    }

    @PutMapping("/{id}")
    @Transactional
    public ResponseEntity<?> update(@PathVariable String id, @RequestBody Teacher body) {
        return teacherRepo.findById(id).map(t -> {
            if (body.getHoTen() != null) t.setHoTen(body.getHoTen());
            if (body.getHocVi() != null) t.setHocVi(body.getHocVi());
            if (body.getEmail() != null) t.setEmail(body.getEmail());
            if (body.getSdt() != null) t.setSdt(body.getSdt());
            if (body.getChuyenNganh() != null) t.setChuyenNganh(body.getChuyenNganh());
            if (body.getTrangThai() != null) t.setTrangThai(body.getTrangThai());
            if (body.getGhiChu() != null) t.setGhiChu(body.getGhiChu());
            if (body.getFaculty() != null && body.getFaculty().getId() != null) {
                facultyRepo.findById(body.getFaculty().getId()).ifPresent(t::setFaculty);
            }
            return ResponseEntity.ok(ApiResponse.ok("Cập nhật thành công", teacherRepo.save(t)));
        }).orElse(ResponseEntity.status(404).body(ApiResponse.error("Không tìm thấy giảng viên")));
    }

    @DeleteMapping("/{id}")
    @Transactional
    public ResponseEntity<?> delete(@PathVariable String id) {
        var teacher = teacherRepo.findById(id).orElse(null);
        if (teacher == null)
            return ResponseEntity.status(404).body(ApiResponse.error("Không tìm thấy giảng viên"));

        String tenGV = teacher.getHoTen();
        List<ClassSection> sections = classSectionRepo.findByMaGV(id);
        if (!sections.isEmpty()) {
            return ResponseEntity.status(409).body(ApiResponse.error(
                String.format("Không thể xóa giảng viên vì đang phụ trách %d lớp học phần. Vui lòng chuyển lớp sang giảng viên khác trước.", sections.size())));
        }
        userRepo.findByUsername(id).ifPresent(userRepo::delete);
        teacherRepo.deleteById(id);
        auditLog.logDelete(security.getCurrentUsername(), security.getCurrentRole(), "Teachers", "Xóa giảng viên: " + id + " - " + tenGV);
        return ResponseEntity.ok(ApiResponse.ok("Xóa giảng viên thành công", null));
    }

    // ─── IMPORT EXCEL ─────────────────────────────────────────────────────────
    @PostMapping("/import")
    @Transactional
    public ResponseEntity<?> importExcel(@RequestParam("file") MultipartFile file) {
        try (Workbook workbook = WorkbookFactory.create(file.getInputStream())) {
            Sheet sheet = workbook.getSheetAt(0);
            int imported = 0, updated = 0, errors_count = 0;
            List<String> errors = new ArrayList<>();
            for (int i = 1; i <= sheet.getLastRowNum(); i++) {
                Row row = sheet.getRow(i);
                if (row == null) continue;
                String maGV = getCellStr(row, 0);
                if (maGV == null || maGV.isBlank()) continue;
                boolean isNew = !teacherRepo.existsById(maGV);
                try {
                    Teacher t = isNew ? new Teacher() : teacherRepo.findById(maGV).get();
                    t.setMaGV(maGV.trim());
                    // Update all fields from Excel (both new and existing), except maGV
                    String hoTen = getCellStr(row, 1); if (hoTen != null && !hoTen.isBlank()) t.setHoTen(hoTen);
                    String hocVi = getCellStr(row, 2); if (hocVi != null && !hocVi.isBlank()) t.setHocVi(hocVi);
                    String email = getCellStr(row, 3); if (email != null && !email.isBlank()) t.setEmail(email);
                    String sdt = getCellStr(row, 4); if (sdt != null && !sdt.isBlank()) t.setSdt(sdt);
                    String chuyenNganh = getCellStr(row, 5); if (chuyenNganh != null && !chuyenNganh.isBlank()) t.setChuyenNganh(chuyenNganh);
                    String trangThai = getCellStr(row, 6); if (trangThai != null && !trangThai.isBlank()) t.setTrangThai(trangThai);
                    String facId = getCellStr(row, 7);
                    if (facId != null && !facId.isBlank())
                        try { facultyRepo.findById(Long.parseLong(facId)).ifPresent(t::setFaculty); }
                        catch (NumberFormatException ignored) {}
                    if (t.getTrangThai() == null || t.getTrangThai().isBlank()) t.setTrangThai("active");
                    teacherRepo.save(t);
                    if (isNew && !userRepo.existsByUsername(t.getMaGV())) {
                        userRepo.save(User.builder().username(t.getMaGV())
                            .password(passwordEncoder.encode("123456"))
                            .role(User.Role.TEACHER).refId(t.getMaGV())
                            .firstLogin(true).enabled(true).build());
                    }
                    if (isNew) imported++; else updated++;
                } catch (Exception e) {
                    errors.add("Dòng " + (i+1) + ": " + e.getMessage());
                    errors_count++;
                }
            }
            String msg = String.format("Đã import %d giảng viên mới, cập nhật %d", imported, updated);
            if (errors_count > 0) msg += ". Lỗi: " + String.join("; ", errors);
            return ResponseEntity.ok(ApiResponse.ok(msg, Map.of("imported", imported, "updated", updated)));
        } catch (Exception e) {
            return ResponseEntity.status(400).body(ApiResponse.error("Lỗi đọc file Excel: " + e.getMessage()));
        }
    }

    // ─── EXPORT EXCEL ─────────────────────────────────────────────────────────
    @GetMapping("/export")
    public void exportExcel(HttpServletResponse response) throws IOException {
        response.setContentType("application/vnd.openxmlformats-officedocument.spreadsheetml.sheet");
        response.setHeader("Content-Disposition", "attachment; filename=danh_sach_giang_vien.xlsx");
        List<Teacher> teachers = teacherRepo.findAll();
        try (Workbook wb = new XSSFWorkbook()) {
            Sheet sheet = wb.createSheet("Giảng viên");
            Row hdr = sheet.createRow(0);
            String[] hdrs = {"Mã GV","Họ tên","Học vị","Email","SĐT","Chuyên ngành","Trạng thái","Khoa"};
            CellStyle hdrStyle = wb.createCellStyle();
            Font hdrFont = wb.createFont();
            hdrFont.setBold(true);
            hdrStyle.setFont(hdrFont);
            for (int i=0;i<hdrs.length;i++) { Cell c=hdr.createCell(i); c.setCellValue(hdrs[i]); c.setCellStyle(hdrStyle); }
            int r=1;
            for (Teacher t : teachers) {
                Row row=sheet.createRow(r++);
                row.createCell(0).setCellValue(t.getMaGV()!=null?t.getMaGV():"");
                row.createCell(1).setCellValue(t.getHoTen()!=null?t.getHoTen():"");
                row.createCell(2).setCellValue(t.getHocVi()!=null?t.getHocVi():"");
                row.createCell(3).setCellValue(t.getEmail()!=null?t.getEmail():"");
                row.createCell(4).setCellValue(t.getSdt()!=null?t.getSdt():"");
                row.createCell(5).setCellValue(t.getChuyenNganh()!=null?t.getChuyenNganh():"");
                row.createCell(6).setCellValue(t.getTrangThai()!=null?t.getTrangThai():"");
                row.createCell(7).setCellValue(t.getFaculty()!=null?t.getFaculty().getName():"");
            }
            for(int i=0;i<hdrs.length;i++) sheet.autoSizeColumn(i);
            wb.write(response.getOutputStream());
        }
    }

    private String getCellStr(Row row, int idx) {
        Cell cell = row.getCell(idx);
        if (cell == null) return null;
        return switch (cell.getCellType()) {
            case STRING -> cell.getStringCellValue().trim();
            case NUMERIC -> {
                if (DateUtil.isCellDateFormatted(cell)) {
                    yield cell.getLocalDateTimeCellValue().toLocalDate().toString();
                }
                double v = cell.getNumericCellValue();
                yield v == Math.floor(v) ? String.valueOf((long) v) : String.valueOf(v);
            }
            case BOOLEAN -> String.valueOf(cell.getBooleanCellValue());
            default -> null;
        };
    }

    private void setIfBlank(boolean isNew, String dbValue, String excelValue, java.util.function.Consumer<String> setter) {
        if (excelValue != null && !excelValue.isBlank() && (isNew || dbValue == null || dbValue.isBlank()))
            setter.accept(excelValue);
    }
}
