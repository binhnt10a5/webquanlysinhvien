package com.edusms.controller;

import com.edusms.dto.ApiResponse;
import com.edusms.entity.*;
import com.edusms.repository.PaymentTransactionRepository;
import com.edusms.repository.StudentRepository;
import com.edusms.repository.StudentWalletRepository;
import com.edusms.repository.TuitionRepository;
import com.edusms.repository.UserRepository;
import com.edusms.repository.WalletTransactionRepository;
import com.edusms.service.VnpayPaymentService;
import com.edusms.service.WalletService;
import jakarta.servlet.http.HttpServletRequest;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.UUID;

@RestController
@RequestMapping("/api/tuition/vnpay")
public class VnpayPaymentController {
    private static final BigDecimal MAX_PAYMENT_AMOUNT = BigDecimal.valueOf(9_999_999_999L);

    private final VnpayPaymentService vnpayPaymentService;
    private final PaymentTransactionRepository transactionRepo;
    private final TuitionRepository tuitionRepo;
    private final StudentRepository studentRepo;
    private final UserRepository userRepo;
    private final StudentWalletRepository walletRepo;
    private final WalletTransactionRepository walletTransactionRepo;
    private final WalletService walletService;
    @Value("${app.payment.mode:vnpay}")
    private String paymentMode = "vnpay";

    public VnpayPaymentController(VnpayPaymentService vnpayPaymentService,
                                  PaymentTransactionRepository transactionRepo,
                                  TuitionRepository tuitionRepo,
                                  StudentRepository studentRepo,
                                  UserRepository userRepo,
                                  StudentWalletRepository walletRepo,
                                  WalletTransactionRepository walletTransactionRepo,
                                  WalletService walletService) {
        this.vnpayPaymentService = vnpayPaymentService;
        this.transactionRepo = transactionRepo;
        this.tuitionRepo = tuitionRepo;
        this.studentRepo = studentRepo;
        this.userRepo = userRepo;
        this.walletRepo = walletRepo;
        this.walletTransactionRepo = walletTransactionRepo;
        this.walletService = walletService;
    }

    @PostMapping("/create")
    @PreAuthorize("hasRole('STUDENT')")
    @Transactional
    public ResponseEntity<?> createPayment(@RequestBody Map<String, Object> body, HttpServletRequest request) {
        if (!isDemoMode() && !vnpayPaymentService.isConfigured()) {
            return ResponseEntity.status(HttpStatus.SERVICE_UNAVAILABLE)
                    .body(ApiResponse.error("VNPay chưa được cấu hình"));
        }

        User user = currentUser();
        if (user == null || user.getRole() != User.Role.STUDENT
                || user.getRefId() == null || user.getRefId().isBlank()) {
            return ResponseEntity.status(HttpStatus.FORBIDDEN)
                    .body(ApiResponse.error("Tài khoản không liên kết với sinh viên"));
        }

        boolean walletTopUp = "WALLET_TOPUP".equals(value(body, "purpose"));
        String maHK = walletTopUp ? "WALLET" : value(body, "maHK");
        if (!walletTopUp && maHK.isBlank()) {
            return ResponseEntity.badRequest().body(ApiResponse.error("Thiếu mã học kỳ"));
        }

        BigDecimal amount;
        try {
            amount = new BigDecimal(value(body, "soTien"));
        } catch (NumberFormatException e) {
            return ResponseEntity.badRequest().body(ApiResponse.error("Số tiền không hợp lệ"));
        }
        if (amount.signum() <= 0 || amount.stripTrailingZeros().scale() > 0) {
            return ResponseEntity.badRequest().body(ApiResponse.error("Số tiền phải là số nguyên đồng lớn hơn 0"));
        }
        if (amount.compareTo(MAX_PAYMENT_AMOUNT) > 0) {
            return ResponseEntity.badRequest().body(ApiResponse.error("Số tiền vượt giới hạn hỗ trợ"));
        }

        if (!walletTopUp) {
            var tuitionOpt = tuitionRepo.findByMaSVAndMaHK(user.getRefId(), maHK);
            if (tuitionOpt.isEmpty()) {
                return ResponseEntity.status(HttpStatus.NOT_FOUND)
                        .body(ApiResponse.error("Không tìm thấy thông tin học phí học kỳ này"));
            }
            Tuition tuition = tuitionOpt.get();
            BigDecimal remaining = zeroIfNull(tuition.getSoTienPhaiDong())
                    .subtract(zeroIfNull(tuition.getSoTienDaDong()));
            if (remaining.signum() <= 0) {
                return ResponseEntity.badRequest().body(ApiResponse.error("Học phí học kỳ này đã được đóng đủ"));
            }
            if (amount.compareTo(remaining) > 0) {
                return ResponseEntity.badRequest().body(ApiResponse.error("Số tiền vượt quá học phí còn phải đóng"));
            }
        }

        LocalDateTime now = LocalDateTime.now();
        if (!walletTopUp) {
            List<PaymentTransaction> pendingTransactions =
                    transactionRepo.findByMaSVAndMaHKAndStatus(user.getRefId(), maHK, "PENDING");
            for (PaymentTransaction pending : pendingTransactions) {
                if (pending.getCreatedAt() != null && pending.getCreatedAt().isAfter(now.minusMinutes(15))) {
                    return ResponseEntity.status(HttpStatus.CONFLICT)
                        .body(ApiResponse.error("Đang có giao dịch thanh toán chờ xác nhận cho học kỳ này"));
                }
                pending.setStatus("EXPIRED");
                pending.setUpdatedAt(now);
                transactionRepo.save(pending);
            }
        }

        String orderId = "EDU" + UUID.randomUUID().toString().replace("-", "");
        String requestId = UUID.randomUUID().toString().replace("-", "");
        if (walletTopUp) walletService.getOrCreateWallet(user.getRefId());
        PaymentTransaction transaction = transactionRepo.save(PaymentTransaction.builder()
                .orderId(orderId)
                .requestId(requestId)
                .maSV(user.getRefId())
                .maHK(maHK)
                .purpose(walletTopUp ? "WALLET_TOPUP" : "TUITION")
                .amount(amount)
                .status("PENDING")
                .createdAt(now)
                .build());

        if (isDemoMode()) {
            if (!settleTransaction(transaction, "DEMO-" + orderId)) {
                transaction.setStatus("FAILED");
                transaction.setUpdatedAt(LocalDateTime.now());
                transactionRepo.save(transaction);
                return ResponseEntity.status(HttpStatus.NOT_FOUND)
                        .body(ApiResponse.error("Không tìm thấy thông tin học phí để thanh toán"));
            }
            return ResponseEntity.ok(ApiResponse.ok(Map.of(
                    "orderId", orderId, "mode", "demo", "status", "PAID")));
        }

        try {
            String paymentUrl = vnpayPaymentService.createPayment(
                    orderId, amount.longValueExact(),
                    (walletTopUp ? "Nap vi sinh vien" : "Hoc phi " + maHK) + " - " + user.getRefId(),
                    request.getRemoteAddr());
            return ResponseEntity.ok(ApiResponse.ok(Map.of(
                    "orderId", orderId, "mode", "vnpay", "payUrl", paymentUrl)));
        } catch (ResponseStatusException e) {
            transaction.setStatus("EXPIRED");
            transaction.setUpdatedAt(LocalDateTime.now());
            transactionRepo.save(transaction);
            return ResponseEntity.status(e.getStatusCode()).body(ApiResponse.error(e.getReason()));
        }
    }

    @GetMapping("/status/{orderId}")
    @PreAuthorize("hasRole('STUDENT')")
    public ResponseEntity<?> getStatus(@PathVariable String orderId) {
        User user = currentUser();
        if (user == null || user.getRefId() == null) {
            return ResponseEntity.status(HttpStatus.NOT_FOUND).body(ApiResponse.error("Không tìm thấy tài khoản"));
        }
        var transactionOpt = transactionRepo.findByOrderId(orderId);
        if (transactionOpt.isEmpty() || !user.getRefId().equals(transactionOpt.get().getMaSV())) {
            return ResponseEntity.status(HttpStatus.NOT_FOUND).body(ApiResponse.error("Không tìm thấy giao dịch"));
        }

        PaymentTransaction transaction = transactionOpt.get();
        if ("PENDING".equals(transaction.getStatus()) && transaction.getCreatedAt() != null
                && transaction.getCreatedAt().isBefore(LocalDateTime.now().minusMinutes(15))) {
            transaction.setStatus("EXPIRED");
            transaction.setUpdatedAt(LocalDateTime.now());
            transactionRepo.save(transaction);
        }
        Map<String, Object> result = new LinkedHashMap<>();
        result.put("orderId", transaction.getOrderId());
        result.put("maHK", transaction.getMaHK());
        result.put("amount", transaction.getAmount());
        result.put("status", transaction.getStatus());
        result.put("purpose", transaction.getPurpose());
        return ResponseEntity.ok(ApiResponse.ok(result));
    }

    @GetMapping("/return")
    @Transactional
    public ResponseEntity<Void> handleReturn(@RequestParam Map<String, String> params) {
        String result = processPaymentResult(params);
        String orderId = "00".equals(result) || "24".equals(result)
                ? params.get("vnp_TxnRef") : null;
        return ResponseEntity.status(HttpStatus.FOUND)
                .location(java.net.URI.create(vnpayPaymentService.frontendReturnUrl(orderId, result)))
                .build();
    }

    @GetMapping("/ipn")
    @Transactional
    public ResponseEntity<Map<String, String>> handleIpn(@RequestParam Map<String, String> params) {
        String result = processPaymentResult(params);
        String message = switch (result) {
            case "00" -> "Confirm Success";
            case "01" -> "Order not found";
            case "04" -> "Invalid amount";
            case "97" -> "Invalid signature";
            case "99" -> "Unknown error";
            default -> "Invalid transaction";
        };
        return ResponseEntity.ok(Map.of("RspCode", result, "Message", message));
    }

    private String processPaymentResult(Map<String, String> params) {
        if (!vnpayPaymentService.verifySignature(params)) return "97";

        String orderId = params.get("vnp_TxnRef");
        var transactionOpt = transactionRepo.findByOrderId(orderId);
        if (transactionOpt.isEmpty()) return "01";

        PaymentTransaction transaction = transactionOpt.get();
        if (!amountMatches(transaction.getAmount(), params.get("vnp_Amount"))) return "04";
        if (!"PENDING".equals(transaction.getStatus()) && !"EXPIRED".equals(transaction.getStatus())) return "00";

        if (!"00".equals(params.get("vnp_ResponseCode"))
                || !"00".equals(params.get("vnp_TransactionStatus"))) {
            transaction.setStatus("FAILED");
            transaction.setUpdatedAt(LocalDateTime.now());
            transactionRepo.save(transaction);
            return "00";
        }

        if (!settleTransaction(transaction, params.get("vnp_TransactionNo"))) return "01";
        return "00";
    }

    private boolean settleTransaction(PaymentTransaction transaction, String gatewayTransactionId) {
        if ("WALLET_TOPUP".equals(transaction.getPurpose())) {
            walletService.getOrCreateWallet(transaction.getMaSV());
            StudentWallet wallet = walletRepo.findByMaSVForUpdate(transaction.getMaSV())
                    .orElseThrow(() -> new IllegalStateException("Không thể khởi tạo ví sinh viên"));
            wallet.setBalance(zeroIfNull(wallet.getBalance()).add(transaction.getAmount()));
            walletRepo.save(wallet);
            walletTransactionRepo.save(WalletTransaction.builder()
                    .maSV(transaction.getMaSV())
                    .type(isDemoMode() ? "DEMO_TOPUP" : "VNPAY_TOPUP")
                    .amount(transaction.getAmount())
                    .referenceId(transaction.getOrderId())
                    .build());
        } else {
            var tuitionOpt = tuitionRepo.findByMaSVAndMaHK(transaction.getMaSV(), transaction.getMaHK());
            if (tuitionOpt.isEmpty()) return false;
            Tuition tuition = tuitionOpt.get();
            BigDecimal amountDue = zeroIfNull(tuition.getSoTienPhaiDong());
            BigDecimal totalPaid = zeroIfNull(tuition.getSoTienDaDong())
                    .add(zeroIfNull(tuition.getSoDu())).add(transaction.getAmount());
            BigDecimal recognizedPayment = totalPaid.min(amountDue);
            tuition.setSoTienDaDong(recognizedPayment);
            tuition.setSoDu(totalPaid.subtract(recognizedPayment).max(BigDecimal.ZERO));
            tuition.setTrangThai(recognizedPayment.compareTo(amountDue) >= 0
                    ? "paid" : recognizedPayment.signum() > 0 ? "partial" : "unpaid");
            tuition.setThoiGianCapNhat(LocalDateTime.now());
            tuitionRepo.save(tuition);
            updateStudentTuitionStatus(transaction.getMaSV());
        }

        transaction.setStatus("PAID");
        transaction.setGatewayTransactionId(gatewayTransactionId);
        transaction.setUpdatedAt(LocalDateTime.now());
        transactionRepo.save(transaction);
        return true;
    }

    private void updateStudentTuitionStatus(String maSV) {
        studentRepo.findById(maSV).ifPresent(student -> {
            List<Tuition> tuitions = tuitionRepo.findByMaSV(maSV);
            boolean allPaid = tuitions.stream().allMatch(t -> "paid".equalsIgnoreCase(t.getTrangThai()));
            boolean anyPaid = tuitions.stream().anyMatch(t ->
                    "paid".equalsIgnoreCase(t.getTrangThai()) || "partial".equalsIgnoreCase(t.getTrangThai()));
            student.setTrangThaiHocPhi(allPaid ? "paid" : anyPaid ? "partial" : "unpaid");
            studentRepo.save(student);
        });
    }

    private User currentUser() {
        String username = (String) SecurityContextHolder.getContext().getAuthentication().getPrincipal();
        return userRepo.findByUsername(username).orElse(null);
    }

    private String value(Map<String, Object> body, String key) {
        Object value = body.get(key);
        return value == null ? "" : value.toString();
    }

    private BigDecimal zeroIfNull(BigDecimal value) {
        return value == null ? BigDecimal.ZERO : value;
    }

    private boolean amountMatches(BigDecimal expected, String received) {
        try {
            return expected.multiply(BigDecimal.valueOf(100)).compareTo(new BigDecimal(received)) == 0;
        } catch (NumberFormatException | NullPointerException e) {
            return false;
        }
    }

    private boolean isDemoMode() {
        return "demo".equalsIgnoreCase(paymentMode);
    }
}
