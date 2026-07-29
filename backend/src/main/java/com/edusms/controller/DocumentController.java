package com.edusms.controller;
import com.edusms.dto.ApiResponse;
import com.edusms.entity.Document;
import com.edusms.repository.DocumentRepository;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.web.bind.annotation.*;
import java.time.LocalDateTime;
import java.util.Map;

@RestController @RequestMapping("/api/documents")
public class DocumentController {
    private final DocumentRepository documentRepo;
    public DocumentController(DocumentRepository documentRepo) {
        this.documentRepo = documentRepo;
    }

    @GetMapping
    public ResponseEntity<?> listAll(@RequestParam(required=false) String maLHP,
                                      @RequestParam(required=false) String uploadedBy) {
        if (maLHP != null && !maLHP.isBlank())
            return ResponseEntity.ok(ApiResponse.ok(documentRepo.findByMaLHP(maLHP)));
        if (uploadedBy != null && !uploadedBy.isBlank())
            return ResponseEntity.ok(ApiResponse.ok(documentRepo.findByUploadedBy(uploadedBy)));
        return ResponseEntity.ok(ApiResponse.ok(documentRepo.findAll()));
    }

    @GetMapping("/section/{maLHP}")
    public ResponseEntity<?> bySection(@PathVariable String maLHP) {
        return ResponseEntity.ok(ApiResponse.ok(documentRepo.findByMaLHPAndVisibleTrue(maLHP)));
    }

    @PostMapping
    public ResponseEntity<?> create(@RequestBody Map<String, Object> body) {
        String uploadedBy = (String) SecurityContextHolder.getContext().getAuthentication().getDetails();
        Document doc = Document.builder()
            .maLHP((String) body.get("maLHP"))
            .tenFile((String) body.get("tenFile"))
            .duongDan((String) body.get("duongDan"))
            .loaiFile((String) body.get("loaiFile"))
            .kichThuoc(body.get("kichThuoc") != null ? Long.valueOf(body.get("kichThuoc").toString()) : null)
            .uploadedBy(uploadedBy)
            .uploaderName((String) body.get("uploaderName"))
            .moTa((String) body.get("moTa"))
            .uploadedAt(LocalDateTime.now())
            .build();
        return ResponseEntity.ok(ApiResponse.ok("Thêm tài liệu thành công", documentRepo.save(doc)));
    }

    @PutMapping("/{id}")
    public ResponseEntity<?> update(@PathVariable Long id, @RequestBody Map<String, Object> body) {
        return documentRepo.findById(id).map(d -> {
            if (body.get("tenFile") != null) d.setTenFile((String) body.get("tenFile"));
            if (body.get("duongDan") != null) d.setDuongDan((String) body.get("duongDan"));
            if (body.get("loaiFile") != null) d.setLoaiFile((String) body.get("loaiFile"));
            if (body.get("kichThuoc") != null) d.setKichThuoc(Long.valueOf(body.get("kichThuoc").toString()));
            if (body.get("moTa") != null) d.setMoTa((String) body.get("moTa"));
            return ResponseEntity.ok(ApiResponse.ok("Cập nhật thành công", documentRepo.save(d)));
        }).orElse(ResponseEntity.status(404).body(ApiResponse.error("Không tìm thấy tài liệu")));
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<?> delete(@PathVariable Long id) {
        if (!documentRepo.existsById(id))
            return ResponseEntity.status(404).body(ApiResponse.error("Không tìm thấy tài liệu"));
        documentRepo.deleteById(id);
        return ResponseEntity.ok(ApiResponse.ok("Xóa thành công", null));
    }

    @PutMapping("/{id}/toggle")
    public ResponseEntity<?> toggle(@PathVariable Long id) {
        return documentRepo.findById(id).map(d -> {
            d.setVisible(!Boolean.TRUE.equals(d.getVisible()));
            return ResponseEntity.ok(ApiResponse.ok("Cập nhật hiển thị thành công", documentRepo.save(d)));
        }).orElse(ResponseEntity.status(404).body(ApiResponse.error("Không tìm thấy tài liệu")));
    }
}
