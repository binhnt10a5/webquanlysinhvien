package com.edusms.controller;

import com.edusms.dto.ApiResponse;
import com.edusms.service.*;
import org.springframework.http.*;
import org.springframework.security.core.Authentication;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;
import org.springframework.web.servlet.mvc.method.annotation.SseEmitter;

@RestController @RequestMapping("/api/support-chat")
@PreAuthorize("hasAnyRole('STUDENT','TEACHER','TRAINING')")
public class SupportChatController {
    private final SupportChatService service;private final SupportChatEvents events;
    public SupportChatController(SupportChatService service,SupportChatEvents events){this.service=service;this.events=events;}
    public record SendRequest(String content){} public record ReadRequest(Long through){}
    @GetMapping public ApiResponse<?> inbox(Authentication a){return ApiResponse.ok(service.snapshot(service.actor(a.getName())));}
    @GetMapping("/unread-count") public ApiResponse<?> unread(Authentication a){return ApiResponse.ok(service.unread(service.actor(a.getName())));}
    @GetMapping("/contacts") public ApiResponse<?> contacts(Authentication a){return ApiResponse.ok(service.contacts(service.actor(a.getName())));}
    @GetMapping("/messages/{peer}") public ApiResponse<?> history(Authentication a,@PathVariable Long peer,@RequestParam(required=false) Long before){return ApiResponse.ok(service.history(service.actor(a.getName()),peer,before));}
    @PostMapping("/messages/{peer}") public ApiResponse<?> send(Authentication a,@PathVariable Long peer,@RequestBody SendRequest body){return ApiResponse.ok(service.send(service.actor(a.getName()),peer,body.content()));}
    @PostMapping("/messages/{peer}/read") public ApiResponse<?> read(Authentication a,@PathVariable Long peer,@RequestBody ReadRequest body){service.read(service.actor(a.getName()),peer,body.through());return ApiResponse.ok(null);}
    @GetMapping(value="/events",produces=MediaType.TEXT_EVENT_STREAM_VALUE)
    public ResponseEntity<SseEmitter> stream(Authentication a){return ResponseEntity.ok().header("Cache-Control","no-cache, no-transform").header("X-Accel-Buffering","no").body(events.subscribe(service.actor(a.getName()).getId()));}
    @ExceptionHandler(ResponseStatusException.class) public ResponseEntity<?> error(ResponseStatusException e){return ResponseEntity.status(e.getStatusCode()).body(ApiResponse.error(e.getReason()==null?"Không thể thực hiện yêu cầu":e.getReason()));}
}
