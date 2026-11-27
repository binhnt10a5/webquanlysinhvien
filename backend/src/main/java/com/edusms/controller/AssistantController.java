package com.edusms.controller;

import com.edusms.dto.ApiResponse;
import com.edusms.service.EduAssistantService;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/assistant")
public class AssistantController {
    private final EduAssistantService assistant;
    public AssistantController(EduAssistantService assistant){this.assistant=assistant;}
    public record Question(String question, String previousQuestion) {}
    @PostMapping("/ask")
    @PreAuthorize("hasAnyRole('STUDENT','TEACHER','HEAD','TRAINING','ADMIN')")
    public ResponseEntity<?> ask(@RequestBody Question body, Authentication auth){
        if(body==null||body.question()==null||body.question().isBlank()||body.question().length()>1500)
            return ResponseEntity.badRequest().body(ApiResponse.error("Câu hỏi phải từ 1 đến 1500 ký tự."));
        return ResponseEntity.ok(ApiResponse.ok(assistant.answer(auth.getName(),body.question(),body.previousQuestion())));
    }
}
