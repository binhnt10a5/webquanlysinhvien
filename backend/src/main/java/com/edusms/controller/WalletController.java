package com.edusms.controller;

import com.edusms.dto.ApiResponse;
import com.edusms.entity.StudentWallet;
import com.edusms.entity.User;
import com.edusms.repository.UserRepository;
import com.edusms.repository.WalletTransactionRepository;
import com.edusms.service.WalletService;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.math.BigDecimal;
import java.util.LinkedHashMap;
import java.util.Map;

@RestController
@RequestMapping("/api/wallet")
public class WalletController {
    private final WalletTransactionRepository transactionRepo;
    private final UserRepository userRepo;
    private final WalletService walletService;

    public WalletController(WalletTransactionRepository transactionRepo, UserRepository userRepo,
                            WalletService walletService) {
        this.transactionRepo = transactionRepo;
        this.userRepo = userRepo;
        this.walletService = walletService;
    }

    @GetMapping("/my")
    @PreAuthorize("hasRole('STUDENT')")
    public ResponseEntity<?> getMyWallet() {
        String username = (String) SecurityContextHolder.getContext().getAuthentication().getPrincipal();
        User user = userRepo.findByUsername(username).orElse(null);
        if (user == null || user.getRefId() == null || user.getRefId().isBlank()) {
            return ResponseEntity.notFound().build();
        }

        StudentWallet wallet = walletService.getOrCreateWallet(user.getRefId());
        Map<String, Object> result = new LinkedHashMap<>();
        result.put("maSV", wallet.getMaSV());
        result.put("balance", wallet.getBalance());
        result.put("recentTransactions", transactionRepo.findTop50ByMaSVOrderByCreatedAtDesc(user.getRefId()));
        return ResponseEntity.ok(ApiResponse.ok(result));
    }

    @PostMapping("/settle-outstanding")
    @PreAuthorize("hasRole('STUDENT')")
    @Transactional
    public ResponseEntity<?> settleOutstandingTuition() {
        String username = (String) SecurityContextHolder.getContext().getAuthentication().getPrincipal();
        User user = userRepo.findByUsername(username).orElse(null);
        if (user == null || user.getRefId() == null || user.getRefId().isBlank()) {
            return ResponseEntity.notFound().build();
        }

        WalletService.SettlementResult settlement = walletService.settleOutstandingTuition(user.getRefId());
        Map<String, Object> result = new LinkedHashMap<>();
        result.put("amountApplied", settlement.amountApplied());
        result.put("balance", settlement.walletBalance());
        result.put("remainingDebt", settlement.remainingDebt());
        return ResponseEntity.ok(ApiResponse.ok(result));
    }

    @PostMapping("/top-up")
    @PreAuthorize("hasRole('STUDENT')")
    @Transactional
    public ResponseEntity<?> topUpDemo(@RequestBody Map<String, Object> body) {
        String username = (String) SecurityContextHolder.getContext().getAuthentication().getPrincipal();
        User user = userRepo.findByUsername(username).orElse(null);
        if (user == null || user.getRefId() == null || user.getRefId().isBlank()) {
            return ResponseEntity.notFound().build();
        }

        BigDecimal amount;
        try {
            Object rawAmount = body == null ? null : body.get("soTien");
            amount = new BigDecimal(rawAmount == null ? "" : rawAmount.toString());
        } catch (NumberFormatException e) {
            return ResponseEntity.badRequest().body(ApiResponse.error("Số tiền nạp không hợp lệ"));
        }
        if (amount.signum() <= 0 || amount.stripTrailingZeros().scale() > 0) {
            return ResponseEntity.badRequest()
                    .body(ApiResponse.error("Số tiền nạp phải là số nguyên đồng lớn hơn 0"));
        }
        if (amount.compareTo(BigDecimal.valueOf(9_999_999_999L)) > 0) {
            return ResponseEntity.badRequest().body(ApiResponse.error("Số tiền vượt giới hạn hỗ trợ"));
        }

        StudentWallet wallet = walletService.topUpDemo(user.getRefId(), amount);
        Map<String, Object> result = new LinkedHashMap<>();
        result.put("mode", "demo");
        result.put("amount", amount);
        result.put("balance", wallet.getBalance());
        return ResponseEntity.ok(ApiResponse.ok(result));
    }
}
