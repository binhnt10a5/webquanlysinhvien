package com.edusms.controller;

import com.edusms.dto.ApiResponse;
import com.edusms.entity.Curriculum;
import com.edusms.entity.Course;
import com.edusms.repository.CurriculumRepository;
import com.edusms.repository.CourseRepository;
import com.edusms.repository.MajorRepository;
import jakarta.servlet.ServletOutputStream;
import jakarta.servlet.http.HttpServletResponse;
import org.apache.poi.ss.usermodel.*;
import org.apache.poi.xssf.usermodel.XSSFWorkbook;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;

import java.util.*;
import java.util.stream.Collectors;

@RestController
@RequestMapping("/api/curriculum")
public class CurriculumController {
    private final CurriculumRepository currRepo;
    private final CourseRepository courseRepo;
    private final MajorRepository majorRepo;

    public CurriculumController(CurriculumRepository c, CourseRepository cr, MajorRepository mr) {
        currRepo = c; courseRepo = cr; majorRepo = mr;
    }

    // Lấy chương trình đào tạo theo ngành (bao gồm cả môn đại cương)
    @GetMapping("/major/{maNganh}")
    public ResponseEntity<?> getByMajor(@PathVariable String maNganh) {
        Set<Long> seenIds = new HashSet<>();
        List<Map<String,Object>> result = new ArrayList<>();
        // 1. Môn thuộc ngành này (tất cả loại môn)
        for (Curriculum c : currRepo.findByMaNganh(maNganh)) {
            if (seenIds.add(c.getId())) result.add(enrich(c));
        }
        // 2. Môn đại cương CHUNG (maNganh="*") — chỉ lấy môn đại cương dùng chung
        for (Curriculum c : currRepo.findByLoaiMon("DAI_CUONG")) {
            if ("*".equals(c.getMaNganh()) && seenIds.add(c.getId())) {
                result.add(enrich(c));
            }
        }
        return ResponseEntity.ok(ApiResponse.ok(result));
    }

    // Lấy toàn bộ chương trình đào tạo (tất cả ngành)
    @GetMapping
    public ResponseEntity<?> getAll() {
        Set<Long> seenIds = new HashSet<>();
        List<Map<String,Object>> result = new ArrayList<>();
        for (Curriculum c : currRepo.findAll()) {
            if (seenIds.add(c.getId())) result.add(enrich(c));
        }
        return ResponseEntity.ok(ApiResponse.ok(result));
    }

    // Lấy tất cả môn đại cương
    @GetMapping("/general")
    public ResponseEntity<?> getGeneral() {
        List<Map<String,Object>> result = currRepo.findByLoaiMon("DAI_CUONG").stream()
            .map(this::enrich).collect(Collectors.toList());
        return ResponseEntity.ok(ApiResponse.ok(result));
    }

    // Thêm môn vào chương trình
    @PostMapping
    public ResponseEntity<?> add(@RequestBody Curriculum body) {
        if (body.getMaNganh() == null && !"DAI_CUONG".equals(body.getLoaiMon()))
            return ResponseEntity.status(400).body(ApiResponse.error("Thiếu mã ngành"));
        if (currRepo.existsByMaMHAndMaNganh(
            body.getMaMH(),
            body.getMaNganh() != null ? body.getMaNganh() : "*")) {
            return ResponseEntity.status(409).body(ApiResponse.error("Môn này đã có trong chương trình"));
        }
        Curriculum saved = currRepo.save(body);
        return ResponseEntity.ok(ApiResponse.ok("Đã thêm vào chương trình", enrich(saved)));
    }

    // Xóa môn khỏi chương trình
    @DeleteMapping("/{id}")
    public ResponseEntity<?> delete(@PathVariable Long id) {
        if (!currRepo.existsById(id))
            return ResponseEntity.status(404).body(ApiResponse.error("Không tìm thấy"));
        currRepo.deleteById(id);
        return ResponseEntity.ok(ApiResponse.ok("Đã xóa khỏi chương trình", null));
    }

    // Cập nhật
    @PutMapping("/{id}")
    public ResponseEntity<?> update(@PathVariable Long id, @RequestBody Curriculum body) {
        return currRepo.findById(id).map(c -> {
            if (body.getLoaiMon() != null) c.setLoaiMon(body.getLoaiMon());
            if (body.getHocKy() != null) c.setHocKy(body.getHocKy());
            if (body.getBatBuoc() != null) c.setBatBuoc(body.getBatBuoc());
            return ResponseEntity.ok(ApiResponse.ok("Đã cập nhật", enrich(currRepo.save(c))));
        }).orElse(ResponseEntity.status(404).body(ApiResponse.error("Không tìm thấy")));
    }

    // Thêm nhiều môn đại cương cùng lúc
    @PostMapping("/general/batch")
    public ResponseEntity<?> addGeneralBatch(@RequestBody List<String> maMHList) {
        int added = 0;
        for (String maMH : maMHList) {
            if (!currRepo.existsByMaMHAndMaNganh(maMH, "*")) {
                currRepo.save(Curriculum.builder().maMH(maMH).maNganh("*").loaiMon("DAI_CUONG").batBuoc(true).build());
                // Cập nhật loaiMon của Course
                courseRepo.findById(maMH).ifPresent(co -> { co.setLoaiMon("DAI_CUONG"); courseRepo.save(co); });
                added++;
            }
        }
        return ResponseEntity.ok(ApiResponse.ok("Đã thêm " + added + " môn đại cương", null));
    }

    // ─── IMPORT EXCEL ─────────────────────────────────────────────────────────
    @PostMapping("/import")
    public ResponseEntity<?> importExcel(@RequestParam("file") MultipartFile file,
                                          @RequestParam String maNganh) {
        try (Workbook workbook = WorkbookFactory.create(file.getInputStream())) {
            Sheet sheet = workbook.getSheetAt(0);
            int imported = 0, updated = 0;
            List<String> errors = new ArrayList<>();
            for (int i = 1; i <= sheet.getLastRowNum(); i++) {
                Row row = sheet.getRow(i);
                if (row == null) continue;
                String maMH = getCellStr(row, 0);
                if (maMH == null || maMH.isBlank()) continue;
                try {
                    String loaiMon = getCellStr(row, 2);
                    if (loaiMon == null || loaiMon.isBlank()) loaiMon = "CHUYEN_NGANH";
                    // Môn đại cương: lưu với maNganh="*" để áp dụng tất cả ngành
                    String actualMaNganh = "DAI_CUONG".equals(loaiMon) ? "*" : maNganh;
                    int hocKy = 1;
                    try { hocKy = Integer.parseInt(getCellStr(row, 3)); } catch (Exception ignored) {}
                    boolean batBuoc = "true".equalsIgnoreCase(getCellStr(row, 4)) || "x".equalsIgnoreCase(getCellStr(row, 4)) || "✔".equals(getCellStr(row, 4));

                    // Kiểm tra đã tồn tại chưa
                    if (currRepo.existsByMaMHAndMaNganh(maMH, actualMaNganh)) {
                        updated++;
                        continue; // đã có, bỏ qua
                    }
                    currRepo.save(Curriculum.builder()
                        .maMH(maMH.trim()).maNganh(actualMaNganh)
                        .loaiMon(loaiMon).hocKy(hocKy).batBuoc(batBuoc).build());
                    // Cập nhật loaiMon của Course nếu là đại cương
                    if ("DAI_CUONG".equals(loaiMon)) {
                        courseRepo.findById(maMH.trim()).ifPresent(co -> { co.setLoaiMon("DAI_CUONG"); courseRepo.save(co); });
                    }
                    imported++;
                } catch (Exception e) {
                    errors.add("Dòng " + (i + 1) + ": " + e.getMessage());
                }
            }
            String msg = String.format("Import %d môn mới, %d đã tồn tại", imported, updated);
            if (!errors.isEmpty()) msg += ". Lỗi: " + String.join("; ", errors);
            Map<String, Object> data = new HashMap<>();
            data.put("imported", imported); data.put("updated", updated);
            return ResponseEntity.ok(ApiResponse.ok(msg, data));
        } catch (Exception e) {
            return ResponseEntity.badRequest().body(ApiResponse.error("Lỗi đọc file: " + e.getMessage()));
        }
    }

    // ─── EXPORT EXCEL ─────────────────────────────────────────────────────────
    @GetMapping("/export")
    public void exportExcel(@RequestParam String maNganh, HttpServletResponse resp) {
        try {
            List<Map<String, Object>> data = new ArrayList<>();
            for (Curriculum c : currRepo.findByMaNganh(maNganh)) data.add(enrich(c));
            for (Curriculum c : currRepo.findByLoaiMon("DAI_CUONG")) {
                if ("*".equals(c.getMaNganh())) data.add(enrich(c));
            }

            Workbook wb = new XSSFWorkbook();
            Sheet sheet = wb.createSheet("ChuongTrinhDaoTao");
            Row header = sheet.createRow(0);
            String[] cols = {"Mã MH", "Tên môn học", "Loại môn", "Học kỳ", "Bắt buộc", "Tín chỉ"};
            for (int i = 0; i < cols.length; i++) {
                Cell cell = header.createCell(i);
                cell.setCellValue(cols[i]);
                cell.setCellStyle(headerStyle(wb));
            }
            int r = 1;
            for (Map<String, Object> d : data) {
                Row row = sheet.createRow(r++);
                row.createCell(0).setCellValue((String) d.getOrDefault("maMH", ""));
                row.createCell(1).setCellValue((String) d.getOrDefault("tenMH", ""));
                row.createCell(2).setCellValue((String) d.getOrDefault("loaiMon", ""));
                row.createCell(3).setCellValue(d.get("hocKy") != null ? ((Number) d.get("hocKy")).intValue() : 0);
                row.createCell(4).setCellValue(Boolean.TRUE.equals(d.get("batBuoc")) ? "✔" : "");
                row.createCell(5).setCellValue(d.get("soTinChi") != null ? ((Number) d.get("soTinChi")).intValue() : 0);
            }
            for (int i = 0; i < cols.length; i++) sheet.autoSizeColumn(i);

            resp.setContentType("application/vnd.openxmlformats-officedocument.spreadsheetml.sheet");
            resp.setHeader("Content-Disposition", "attachment; filename=chuong_trinh_" + maNganh + ".xlsx");
            ServletOutputStream out = resp.getOutputStream();
            wb.write(out); out.flush(); wb.close();
        } catch (Exception e) {
            resp.setStatus(500);
        }
    }

    private CellStyle headerStyle(Workbook wb) {
        CellStyle style = wb.createCellStyle();
        Font font = wb.createFont(); font.setBold(true);
        style.setFont(font);
        return style;
    }

    private String getCellStr(Row row, int colIdx) {
        Cell cell = row.getCell(colIdx);
        if (cell == null) return null;
        return switch (cell.getCellType()) {
            case STRING -> cell.getStringCellValue();
            case NUMERIC -> {
                if (DateUtil.isCellDateFormatted(cell))
                    yield cell.getLocalDateTimeCellValue().toLocalDate().toString();
                double v = cell.getNumericCellValue();
                yield v == Math.floor(v) ? String.valueOf((long) v) : String.valueOf(v);
            }
            case BOOLEAN -> String.valueOf(cell.getBooleanCellValue());
            default -> null;
        };
    }

    private Map<String,Object> enrich(Curriculum c) {
        Map<String,Object> m = new HashMap<>();
        m.put("id", c.getId()); m.put("maMH", c.getMaMH()); m.put("maNganh", c.getMaNganh());
        m.put("loaiMon", c.getLoaiMon()); m.put("hocKy", c.getHocKy()); m.put("batBuoc", c.getBatBuoc());
        courseRepo.findById(c.getMaMH()).ifPresent(co -> {
            m.put("tenMH", co.getTenMH()); m.put("soTinChi", co.getSoTinChi());
            m.put("facultyName", co.getFacultyName());
        });
        return m;
    }
}
