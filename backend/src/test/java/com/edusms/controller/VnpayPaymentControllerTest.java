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
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.Test;
import org.springframework.http.ResponseEntity;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.test.util.ReflectionTestUtils;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.List;
import java.util.Map;
import java.util.Optional;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.*;
import static org.mockito.Mockito.*;

class VnpayPaymentControllerTest {
    @AfterEach
    void clearAuthentication() {
        SecurityContextHolder.clearContext();
    }

    @Test
    void createsPendingWalletTopUpAndReturnsVnpayRedirectUrl() {
        VnpayPaymentService vnpay = mock(VnpayPaymentService.class);
        PaymentTransactionRepository transactionRepo = mock(PaymentTransactionRepository.class);
        TuitionRepository tuitionRepo = mock(TuitionRepository.class);
        StudentRepository studentRepo = mock(StudentRepository.class);
        UserRepository userRepo = mock(UserRepository.class);
        StudentWalletRepository walletRepo = mock(StudentWalletRepository.class);
        WalletTransactionRepository walletTransactionRepo = mock(WalletTransactionRepository.class);
        WalletService walletService = mock(WalletService.class);
        VnpayPaymentController controller = controller(vnpay, transactionRepo, tuitionRepo, studentRepo, userRepo,
                walletRepo, walletTransactionRepo, walletService);
        PaymentTransaction transaction = PaymentTransaction.builder()
                .orderId("EDU-order").requestId("request-1").maSV("SV-1").maHK("WALLET")
                .purpose("WALLET_TOPUP").amount(new BigDecimal("5000")).status("PENDING").build();
        authenticateStudent(userRepo);
        when(vnpay.isConfigured()).thenReturn(true);
        when(walletService.getOrCreateWallet("SV-1")).thenReturn(StudentWallet.builder().maSV("SV-1").build());
        when(transactionRepo.save(any(PaymentTransaction.class))).thenReturn(transaction);
        when(vnpay.createPayment(anyString(), anyLong(), anyString(), anyString()))
                .thenReturn("https://sandbox.vnpayment.vn/payment?test=1");

        HttpServletRequest request = mock(HttpServletRequest.class);
        when(request.getRemoteAddr()).thenReturn("127.0.0.1");
        ResponseEntity<?> response = controller.createPayment(
                Map.of("purpose", "WALLET_TOPUP", "soTien", 5000), request);

        assertEquals(200, response.getStatusCode().value());
        assertEquals("PENDING", transaction.getStatus());
        verify(vnpay).createPayment(anyString(), eq(5000L), contains("Nap vi sinh vien"), eq("127.0.0.1"));
    }

    @Test
    void demoModeCreditsWalletImmediatelyWithoutCallingVnpay() {
        VnpayPaymentService vnpay = mock(VnpayPaymentService.class);
        PaymentTransactionRepository transactionRepo = mock(PaymentTransactionRepository.class);
        StudentWalletRepository walletRepo = mock(StudentWalletRepository.class);
        WalletTransactionRepository walletTransactionRepo = mock(WalletTransactionRepository.class);
        UserRepository userRepo = mock(UserRepository.class);
        WalletService walletService = mock(WalletService.class);
        VnpayPaymentController controller = controller(vnpay, transactionRepo, mock(TuitionRepository.class),
                mock(StudentRepository.class), userRepo, walletRepo, walletTransactionRepo, walletService);
        ReflectionTestUtils.setField(controller, "paymentMode", "demo");
        StudentWallet wallet = StudentWallet.builder().maSV("SV-1").balance(new BigDecimal("200")).build();
        authenticateStudent(userRepo);
        when(walletService.getOrCreateWallet("SV-1")).thenReturn(wallet);
        when(transactionRepo.save(any(PaymentTransaction.class)))
                .thenAnswer(invocation -> invocation.getArgument(0));
        when(walletRepo.findByMaSVForUpdate("SV-1")).thenReturn(Optional.of(wallet));

        ResponseEntity<?> response = controller.createPayment(
                Map.of("purpose", "WALLET_TOPUP", "soTien", 5000), mock(HttpServletRequest.class));

        assertEquals(200, response.getStatusCode().value());
        ApiResponse<?> body = (ApiResponse<?>) response.getBody();
        Map<?, ?> data = (Map<?, ?>) body.getData();
        assertEquals("demo", data.get("mode"));
        assertEquals("PAID", data.get("status"));
        assertEquals(new BigDecimal("5200"), wallet.getBalance());
        verify(vnpay, never()).isConfigured();
        verify(vnpay, never()).createPayment(anyString(), anyLong(), anyString(), anyString());
        verify(walletTransactionRepo).save(argThat(t -> "DEMO_TOPUP".equals(t.getType())));
    }

    @Test
    void statusLookupExpiresStalePendingTransaction() {
        VnpayPaymentService vnpay = mock(VnpayPaymentService.class);
        PaymentTransactionRepository transactionRepo = mock(PaymentTransactionRepository.class);
        UserRepository userRepo = mock(UserRepository.class);
        VnpayPaymentController controller = controller(vnpay, transactionRepo, mock(TuitionRepository.class),
                mock(StudentRepository.class), userRepo, mock(StudentWalletRepository.class),
                mock(WalletTransactionRepository.class), mock(WalletService.class));
        PaymentTransaction transaction = transaction("EDU-old", "WALLET_TOPUP");
        transaction.setCreatedAt(LocalDateTime.now().minusMinutes(16));
        authenticateStudent(userRepo);
        when(transactionRepo.findByOrderId("EDU-old")).thenReturn(Optional.of(transaction));
        when(transactionRepo.save(any(PaymentTransaction.class))).thenAnswer(invocation -> invocation.getArgument(0));

        ResponseEntity<?> response = controller.getStatus("EDU-old");

        assertEquals(200, response.getStatusCode().value());
        assertEquals("EXPIRED", transaction.getStatus());
        assertNotNull(transaction.getUpdatedAt());
    }

    @Test
    void successfulTuitionIpnUpdatesTuitionAndIsIdempotent() {
        VnpayPaymentService vnpay = mock(VnpayPaymentService.class);
        PaymentTransactionRepository transactionRepo = mock(PaymentTransactionRepository.class);
        TuitionRepository tuitionRepo = mock(TuitionRepository.class);
        StudentRepository studentRepo = mock(StudentRepository.class);
        VnpayPaymentController controller = controller(vnpay, transactionRepo, tuitionRepo, studentRepo,
                mock(UserRepository.class), mock(StudentWalletRepository.class),
                mock(WalletTransactionRepository.class), mock(WalletService.class));
        PaymentTransaction transaction = transaction("EDU-tuition", "TUITION");
        transaction.setMaHK("HK-1");
        transaction.setAmount(new BigDecimal("300"));
        Tuition tuition = Tuition.builder().maSV("SV-1").maHK("HK-1")
                .soTienPhaiDong(new BigDecimal("1000")).soTienDaDong(BigDecimal.ZERO)
                .trangThai("unpaid").build();
        Map<String, String> ipn = successfulIpn("EDU-tuition", "30000");
        when(vnpay.verifySignature(ipn)).thenReturn(true);
        when(transactionRepo.findByOrderId("EDU-tuition")).thenReturn(Optional.of(transaction));
        when(tuitionRepo.findByMaSVAndMaHK("SV-1", "HK-1")).thenReturn(Optional.of(tuition));
        when(tuitionRepo.findByMaSV("SV-1")).thenReturn(List.of(tuition));
        when(studentRepo.findById("SV-1")).thenReturn(Optional.of(Student.builder().maSV("SV-1").build()));
        when(tuitionRepo.save(any(Tuition.class))).thenAnswer(invocation -> invocation.getArgument(0));
        when(transactionRepo.save(any(PaymentTransaction.class)))
                .thenAnswer(invocation -> invocation.getArgument(0));

        ResponseEntity<Map<String, String>> response = controller.handleIpn(ipn);
        controller.handleIpn(ipn);

        assertEquals("00", response.getBody().get("RspCode"));
        assertEquals("PAID", transaction.getStatus());
        assertEquals("99", transaction.getGatewayTransactionId());
        assertEquals(new BigDecimal("300"), tuition.getSoTienDaDong());
        assertEquals("partial", tuition.getTrangThai());
        verify(tuitionRepo, times(1)).save(tuition);
    }

    @Test
    void successfulWalletTopUpIpnCreditsWalletOnlyOnce() {
        VnpayPaymentService vnpay = mock(VnpayPaymentService.class);
        PaymentTransactionRepository transactionRepo = mock(PaymentTransactionRepository.class);
        StudentWalletRepository walletRepo = mock(StudentWalletRepository.class);
        WalletTransactionRepository walletTransactionRepo = mock(WalletTransactionRepository.class);
        VnpayPaymentController controller = controller(vnpay, transactionRepo, mock(TuitionRepository.class),
                mock(StudentRepository.class), mock(UserRepository.class), walletRepo, walletTransactionRepo,
                mock(WalletService.class));
        PaymentTransaction transaction = transaction("EDU-wallet", "WALLET_TOPUP");
        transaction.setAmount(new BigDecimal("5000"));
        StudentWallet wallet = StudentWallet.builder().maSV("SV-1").balance(new BigDecimal("200")).build();
        Map<String, String> ipn = successfulIpn("EDU-wallet", "500000");
        when(vnpay.verifySignature(ipn)).thenReturn(true);
        when(transactionRepo.findByOrderId("EDU-wallet")).thenReturn(Optional.of(transaction));
        when(walletRepo.findByMaSVForUpdate("SV-1")).thenReturn(Optional.of(wallet));
        when(walletRepo.save(any(StudentWallet.class))).thenAnswer(invocation -> invocation.getArgument(0));
        when(walletTransactionRepo.save(any(WalletTransaction.class)))
                .thenAnswer(invocation -> invocation.getArgument(0));
        when(transactionRepo.save(any(PaymentTransaction.class)))
                .thenAnswer(invocation -> invocation.getArgument(0));

        assertEquals("00", controller.handleIpn(ipn).getBody().get("RspCode"));
        assertEquals("00", controller.handleIpn(ipn).getBody().get("RspCode"));

        assertEquals(new BigDecimal("5200"), wallet.getBalance());
        assertEquals("PAID", transaction.getStatus());
        verify(walletTransactionRepo, times(1)).save(any(WalletTransaction.class));
    }

    @Test
    void ipnRejectsAmountMismatchWithoutCreditingWallet() {
        VnpayPaymentService vnpay = mock(VnpayPaymentService.class);
        PaymentTransactionRepository transactionRepo = mock(PaymentTransactionRepository.class);
        StudentWalletRepository walletRepo = mock(StudentWalletRepository.class);
        VnpayPaymentController controller = controller(vnpay, transactionRepo, mock(TuitionRepository.class),
                mock(StudentRepository.class), mock(UserRepository.class), walletRepo,
                mock(WalletTransactionRepository.class), mock(WalletService.class));
        PaymentTransaction transaction = transaction("EDU-wallet", "WALLET_TOPUP");
        Map<String, String> ipn = successfulIpn("EDU-wallet", "500100");
        when(vnpay.verifySignature(ipn)).thenReturn(true);
        when(transactionRepo.findByOrderId("EDU-wallet")).thenReturn(Optional.of(transaction));

        assertEquals("04", controller.handleIpn(ipn).getBody().get("RspCode"));
        assertEquals("PENDING", transaction.getStatus());
        verify(walletRepo, never()).save(any(StudentWallet.class));
    }

    private VnpayPaymentController controller(VnpayPaymentService vnpay,
                                               PaymentTransactionRepository transactionRepo,
                                               TuitionRepository tuitionRepo, StudentRepository studentRepo,
                                               UserRepository userRepo, StudentWalletRepository walletRepo,
                                               WalletTransactionRepository walletTransactionRepo,
                                               WalletService walletService) {
        return new VnpayPaymentController(vnpay, transactionRepo, tuitionRepo, studentRepo, userRepo,
                walletRepo, walletTransactionRepo, walletService);
    }

    private void authenticateStudent(UserRepository userRepo) {
        SecurityContextHolder.getContext().setAuthentication(
                new UsernamePasswordAuthenticationToken("student-1", "password"));
        when(userRepo.findByUsername("student-1")).thenReturn(Optional.of(
                User.builder().username("student-1").role(User.Role.STUDENT).refId("SV-1").build()));
    }

    private PaymentTransaction transaction(String orderId, String purpose) {
        return PaymentTransaction.builder().orderId(orderId).requestId("request-1")
                .maSV("SV-1").maHK("WALLET").purpose(purpose).amount(new BigDecimal("5000"))
                .status("PENDING").createdAt(LocalDateTime.now()).build();
    }

    private Map<String, String> successfulIpn(String orderId, String amount) {
        return Map.of(
                "vnp_TxnRef", orderId,
                "vnp_Amount", amount,
                "vnp_ResponseCode", "00",
                "vnp_TransactionStatus", "00",
                "vnp_TransactionNo", "99");
    }
}
