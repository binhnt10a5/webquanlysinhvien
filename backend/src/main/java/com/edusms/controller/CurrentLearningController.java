package com.edusms.controller;

import com.edusms.dto.ApiResponse;
import com.edusms.service.CurrentLearningService;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/student-learning")
public class CurrentLearningController {
    private final CurrentLearningService learning;
    public CurrentLearningController(CurrentLearningService learning) { this.learning = learning; }

    @GetMapping("/current")
    @PreAuthorize("hasRole('STUDENT')")
    public ResponseEntity<?> current() {
        String maSV = (String) SecurityContextHolder.getContext().getAuthentication().getDetails();
        if (maSV == null || maSV.isBlank()) return ResponseEntity.status(404).body(ApiResponse.error("Không tìm thấy sinh viên"));
        return ResponseEntity.ok(ApiResponse.ok(learning.currentFor(maSV)));
    }
}
