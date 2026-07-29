package com.edusms.controller;
import com.edusms.dto.ApiResponse;
import com.edusms.entity.*;
import com.edusms.repository.*;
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

@RestController @RequestMapping("/api/students")
public class StudentController {
    private final StudentRepository studentRepo;
    private final UserRepository userRepo;
    private final FacultyRepository facultyRepo;
    private final RegistrationRepository registrationRepo;
    private final GradeRepository gradeRepo;
    private final TuitionRepository tuitionRepo;
    private final PasswordEncoder passwordEncoder;

    public StudentController(StudentRepository s, UserRepository u, FacultyRepository f,
                             RegistrationRepository r, GradeRepository g, TuitionRepository t,
                             PasswordEncoder p) {
        studentRepo=s; userRepo=u; facultyRepo=f; registrationRepo=r; gradeRepo=g; tuitionRepo=t; passwordEncoder=p;
    }

    @GetMapping
    @Transactional(readOnly = true)
    public ResponseEntity<?> list(@RequestParam(required=false) String search,
                                   @RequestParam(required=false) String status,
                                   @RequestParam(required=false) String maLop,
                                   @RequestParam(defaultValue="0") int page,
                                   @RequestParam(defaultValue="50") int size) {
        String s = (search == null || search.isBlank()) ? null : search;
        String st = (status == null || status.isBlank()) ? null : status;
        String ml = (maLop == null || maLop.isBlank()) ? null : maLop;
        Page<Student> result = studentRepo.search(s, st, ml, PageRequest.of(page, size, Sort.by("maSV")));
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
        return studentRepo.findById(id).map(s -> ResponseEntity.ok(ApiResponse.ok(s)))
            .orElse(ResponseEntity.status(404).body(ApiResponse.error("Không tìm thấy sinh viên")));
    }

    @PostMapping
    @Transactional
    public ResponseEntity<?> create(@RequestBody Student student) {
        if (studentRepo.existsById(student.getMaSV()))
            return ResponseEntity.status(409).body(ApiResponse.error("Mã sinh viên đã tồn tại"));
        if (student.getFaculty() != null && student.getFaculty().getId() != null) {
            facultyRepo.findById(student.getFaculty().getId()).ifPresent(student::setFaculty);
        }
        if (student.getTrangThai() == null || student.getTrangThai().isBlank()) student.setTrangThai("active");
        Student saved = studentRepo.save(student);
        if (!userRepo.existsByUsername(saved.getMaSV())) {
            userRepo.save(User.builder().username(saved.getMaSV()).password(passwordEncoder.encode("123456"))
                .role(User.Role.STUDENT).refId(saved.getMaSV()).firstLogin(true).enabled(true).build());
        }
        return ResponseEntity.ok(ApiResponse.ok("Tạo sinh viên thành công", saved));
    }

    @PutMapping("/{id}")
    @Transactional
    public ResponseEntity<?> update(@PathVariable String id, @RequestBody Student body) {
        return studentRepo.findById(id).map(s -> {
            if (body.getHoTen() != null) s.setHoTen(body.getHoTen());
            if (body.getNgaySinh() != null) s.setNgaySinh(body.getNgaySinh());
            if (body.getGioiTinh() != null) s.setGioiTinh(body.getGioiTinh());
            if (body.getDiaChi() != null) s.setDiaChi(body.getDiaChi());
            if (body.getEmail() != null) s.setEmail(body.getEmail());
            if (body.getSdt() != null) s.setSdt(body.getSdt());
            if (body.getMaLop() != null) s.setMaLop(body.getMaLop());
            if (body.getNganh() != null) s.setNganh(body.getNganh());
            if (body.getKhoaHoc() != null) s.setKhoaHoc(body.getKhoaHoc());
            if (body.getTrangThai() != null) s.setTrangThai(body.getTrangThai());
            if (body.getTrangThaiHocPhi() != null) s.setTrangThaiHocPhi(body.getTrangThaiHocPhi());
            if (body.getGhiChu() != null) s.setGhiChu(body.getGhiChu());
            if (body.getFaculty() != null && body.getFaculty().getId() != null) {
                facultyRepo.findById(body.getFaculty().getId()).ifPresent(s::setFaculty);
            }
            return ResponseEntity.ok(ApiResponse.ok("Cập nhật thành công", studentRepo.save(s)));
        }).orElse(ResponseEntity.status(404).body(ApiResponse.error("Không tìm thấy sinh viên")));
    }

    @DeleteMapping("/{id}")
    @Transactional
    public ResponseEntity<?> delete(@PathVariable String id) {
        if (!studentRepo.existsById(id))
            return ResponseEntity.status(404).body(ApiResponse.error("Không tìm thấy sinh viên"));
        // Xóa dữ liệu liên quan trước để tránh FK constraint
        gradeRepo.deleteByMaSV(id);
        registrationRepo.deleteByMaSV(id);
        tuitionRepo.deleteByMaSV(id);
        studentRepo.deleteById(id);
        userRepo.findByUsername(id).ifPresent(userRepo::delete);
        return ResponseEntity.ok(ApiResponse.ok("Xóa sinh viên thành công", null));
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
                String maSV = getCellStr(row, 0);
                if (maSV == null || maSV.isBlank()) continue;
                boolean isNew = !studentRepo.existsById(maSV);
                try {
                    Student s = isNew ? new Student() : studentRepo.findById(maSV).get();
                    s.setMaSV(maSV.trim());
                    // Update all fields from Excel (both new and existing), except maSV
                    String hoTen = getCellStr(row, 1); if (hoTen != null && !hoTen.isBlank()) s.setHoTen(hoTen);
                    String ngaySinh = getCellStr(row, 2); if (ngaySinh != null && !ngaySinh.isBlank()) s.setNgaySinh(ngaySinh);
                    String gioiTinh = getCellStr(row, 3); if (gioiTinh != null && !gioiTinh.isBlank()) s.setGioiTinh(gioiTinh);
                    String email = getCellStr(row, 4); if (email != null && !email.isBlank()) s.setEmail(email);
                    String sdt = getCellStr(row, 5); if (sdt != null && !sdt.isBlank()) s.setSdt(sdt);
                    String maLop = getCellStr(row, 6); if (maLop != null && !maLop.isBlank()) s.setMaLop(maLop);
                    String nganh = getCellStr(row, 7); if (nganh != null && !nganh.isBlank()) s.setNganh(nganh);
                    String khoaHoc = getCellStr(row, 8);
                    if (khoaHoc != null && !khoaHoc.isBlank())
                        try { s.setKhoaHoc(Integer.parseInt(khoaHoc)); } catch (NumberFormatException ignored) {}
                    String trangThai = getCellStr(row, 9); if (trangThai != null && !trangThai.isBlank()) s.setTrangThai(trangThai);
                    String facId = getCellStr(row, 11);
                    if (facId != null && !facId.isBlank())
                        try { facultyRepo.findById(Long.parseLong(facId)).ifPresent(s::setFaculty); }
                        catch (NumberFormatException ignored) {}
                    if (s.getTrangThai() == null || s.getTrangThai().isBlank()) s.setTrangThai("active");
                    studentRepo.save(s);
                    if (isNew && !userRepo.existsByUsername(s.getMaSV())) {
                        userRepo.save(User.builder().username(s.getMaSV())
                            .password(passwordEncoder.encode("123456"))
                            .role(User.Role.STUDENT).refId(s.getMaSV())
                            .firstLogin(true).enabled(true).build());
                    }
                    if (isNew) imported++; else updated++;
                } catch (Exception e) {
                    errors.add("Dòng " + (i+1) + ": " + e.getMessage());
                    errors_count++;
                }
            }
            String msg = String.format("Đã import %d sinh viên mới, cập nhật %d", imported, updated);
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
        response.setHeader("Content-Disposition", "attachment; filename=danh_sach_sinh_vien.xlsx");
        List<Student> students = studentRepo.findAll();
        try (Workbook wb = new XSSFWorkbook()) {
            Sheet sheet = wb.createSheet("Sinh viên");
            Row hdr = sheet.createRow(0);
            String[] hdrs = {"MSSV","Họ tên","Ngày sinh","Giới tính","Email","SĐT","Mã lớp","Ngành","Khóa","Trạng thái","Khoa","Mã khoa","GPA","TC tích lũy"};
            CellStyle hdrStyle = wb.createCellStyle();
            Font hdrFont = wb.createFont();
            hdrFont.setBold(true);
            hdrStyle.setFont(hdrFont);
            for (int i=0;i<hdrs.length;i++) { Cell c=hdr.createCell(i); c.setCellValue(hdrs[i]); c.setCellStyle(hdrStyle); }
            int r=1;
            for (Student s : students) {
                Row row=sheet.createRow(r++);
                row.createCell(0).setCellValue(s.getMaSV()!=null?s.getMaSV():"");
                row.createCell(1).setCellValue(s.getHoTen()!=null?s.getHoTen():"");
                row.createCell(2).setCellValue(s.getNgaySinh()!=null?s.getNgaySinh():"");
                row.createCell(3).setCellValue(s.getGioiTinh()!=null?s.getGioiTinh():"");
                row.createCell(4).setCellValue(s.getEmail()!=null?s.getEmail():"");
                row.createCell(5).setCellValue(s.getSdt()!=null?s.getSdt():"");
                row.createCell(6).setCellValue(s.getMaLop()!=null?s.getMaLop():"");
                row.createCell(7).setCellValue(s.getNganh()!=null?s.getNganh():"");
                row.createCell(8).setCellValue(s.getKhoaHoc()!=null?s.getKhoaHoc().doubleValue():0);
                row.createCell(9).setCellValue(s.getTrangThai()!=null?s.getTrangThai():"");
                row.createCell(10).setCellValue(s.getFaculty()!=null?s.getFaculty().getName():"");
                row.createCell(11).setCellValue(s.getFaculty()!=null?s.getFaculty().getId().doubleValue():0);
                row.createCell(12).setCellValue(s.getDiemTBTichLuy()!=null?s.getDiemTBTichLuy():0);
                row.createCell(13).setCellValue(s.getTinChiTichLuy()!=null?s.getTinChiTichLuy():0);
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

    // Helper: set field from Excel if new student OR (existing student with null field)
    private void setIfBlank(boolean isNew, String dbValue, String excelValue, java.util.function.Consumer<String> setter) {
        if (excelValue != null && !excelValue.isBlank() && (isNew || dbValue == null || dbValue.isBlank()))
            setter.accept(excelValue);
    }
}
