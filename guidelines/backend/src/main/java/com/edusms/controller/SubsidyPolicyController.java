package com.edusms.controller;

import com.edusms.dto.ApiResponse;
import com.edusms.entity.SubsidyPolicy;
import com.edusms.repository.*;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import java.util.*;

@RestController @RequestMapping("/api/subsidy-policies")
public class SubsidyPolicyController {
    private final SubsidyPolicyRepository policyRepo;

    public SubsidyPolicyController(SubsidyPolicyRepository policyRepo) {
        this.policyRepo = policyRepo;
    }

    @GetMapping
    public ResponseEntity<?> getAll() {
        return ResponseEntity.ok(ApiResponse.ok(policyRepo.findAll()));
    }

    @PostMapping
    public ResponseEntity<?> create(@RequestBody SubsidyPolicy policy) {
        if (policyRepo.findByDienChinhSach(policy.getDienChinhSach()).isPresent())
            return ResponseEntity.status(409)
                .body(ApiResponse.error("Diện chính sách " + policy.getDienChinhSach() + " đã tồn tại"));
        SubsidyPolicy saved = policyRepo.save(policy);
        return ResponseEntity.ok(ApiResponse.ok(saved));
    }

    @PutMapping("/{id}")
    public ResponseEntity<?> update(@PathVariable Long id, @RequestBody SubsidyPolicy data) {
        return policyRepo.findById(id).map(existing -> {
            existing.setTenChinhSach(data.getTenChinhSach());
            existing.setMucGiam(data.getMucGiam());
            existing.setMoTa(data.getMoTa());
            existing.setActive(data.getActive());
            SubsidyPolicy saved = policyRepo.save(existing);
            return ResponseEntity.ok(ApiResponse.ok(saved));
        }).orElse(ResponseEntity.status(404).body(ApiResponse.error("Không tìm thấy chính sách")));
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<?> delete(@PathVariable Long id) {
        if (!policyRepo.existsById(id))
            return ResponseEntity.status(404).body(ApiResponse.error("Không tìm thấy chính sách"));
        policyRepo.deleteById(id);
        return ResponseEntity.ok(ApiResponse.ok("Đã xóa"));
    }
}
