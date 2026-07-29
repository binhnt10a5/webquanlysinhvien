package com.edusms.config;

import com.edusms.dto.ApiResponse;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.http.converter.HttpMessageNotReadableException;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.RestControllerAdvice;
import org.springframework.web.servlet.resource.NoResourceFoundException;

import jakarta.persistence.EntityNotFoundException;
import java.util.NoSuchElementException;

@RestControllerAdvice
public class GlobalExceptionHandler {

    @ExceptionHandler(DataIntegrityViolationException.class)
    public ResponseEntity<ApiResponse<?>> handleDataIntegrity(DataIntegrityViolationException ex) {
        String msg = ex.getMostSpecificCause().getMessage();
        // Trích xuất thông báo thân thiện từ lỗi SQL
        if (msg != null && msg.contains("FK_") || msg != null && msg.contains("foreign key")) {
            return ResponseEntity.status(HttpStatus.CONFLICT)
                .body(ApiResponse.error("Không thể xóa vì có dữ liệu liên quan (sinh viên, giảng viên, hoặc ngành học đang tham chiếu). Vui lòng xóa hoặc chuyển dữ liệu liên quan trước."));
        }
        return ResponseEntity.status(HttpStatus.CONFLICT)
            .body(ApiResponse.error("Lỗi ràng buộc dữ liệu: " + (msg != null ? msg.substring(0, Math.min(200, msg.length())) : "unknown")));
    }

    @ExceptionHandler({EntityNotFoundException.class, NoSuchElementException.class})
    public ResponseEntity<ApiResponse<?>> handleNotFound(Exception ex) {
        return ResponseEntity.status(HttpStatus.NOT_FOUND)
            .body(ApiResponse.error("Không tìm thấy dữ liệu yêu cầu"));
    }

    @ExceptionHandler(IllegalArgumentException.class)
    public ResponseEntity<ApiResponse<?>> handleBadRequest(IllegalArgumentException ex) {
        return ResponseEntity.status(HttpStatus.BAD_REQUEST)
            .body(ApiResponse.error(ex.getMessage() != null ? ex.getMessage() : "Dữ liệu không hợp lệ"));
    }

    @ExceptionHandler(HttpMessageNotReadableException.class)
    public ResponseEntity<ApiResponse<?>> handleMalformedJson(HttpMessageNotReadableException ex) {
        return ResponseEntity.status(HttpStatus.BAD_REQUEST)
            .body(ApiResponse.error("Dữ liệu gửi lên không đúng định dạng JSON"));
    }

    @ExceptionHandler(NoResourceFoundException.class)
    public ResponseEntity<ApiResponse<?>> handleNoResource(NoResourceFoundException ex) {
        return ResponseEntity.status(HttpStatus.NOT_FOUND)
            .body(ApiResponse.error("API không tồn tại: " + ex.getMessage()));
    }

    @ExceptionHandler(Exception.class)
    public ResponseEntity<ApiResponse<?>> handleGeneric(Exception ex) {
        // Log lỗi để debug
        System.err.println("❌ Unhandled exception: " + ex.getClass().getName() + " - " + ex.getMessage());
        ex.printStackTrace();
        return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR)
            .body(ApiResponse.error("Lỗi máy chủ nội bộ: " + (ex.getMessage() != null ? ex.getMessage().substring(0, Math.min(200, ex.getMessage().length())) : "unknown")));
    }
}
