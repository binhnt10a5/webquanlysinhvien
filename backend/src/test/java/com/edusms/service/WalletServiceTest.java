package com.edusms.service;

import com.edusms.entity.StudentWallet;
import com.edusms.entity.Tuition;
import com.edusms.entity.WalletTransaction;
import com.edusms.repository.StudentWalletRepository;
import com.edusms.repository.TuitionRepository;
import com.edusms.repository.WalletTransactionRepository;
import org.junit.jupiter.api.Test;

import java.math.BigDecimal;
import java.util.List;
import java.util.Optional;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.*;

class WalletServiceTest {
    @Test
    void migratesExistingTuitionSurplusToWalletOnce() {
        StudentWalletRepository walletRepo = mock(StudentWalletRepository.class);
        TuitionRepository tuitionRepo = mock(TuitionRepository.class);
        WalletTransactionRepository transactionRepo = mock(WalletTransactionRepository.class);
        WalletService service = new WalletService(walletRepo, tuitionRepo, transactionRepo);
        Tuition tuition = Tuition.builder().maSV("SV-1").soDu(new BigDecimal("800")).build();
        StudentWallet wallet = StudentWallet.builder().maSV("SV-1").balance(new BigDecimal("800")).build();

        when(walletRepo.findById("SV-1")).thenReturn(Optional.empty(), Optional.of(wallet));
        when(tuitionRepo.findByMaSV("SV-1")).thenReturn(List.of(tuition));
        when(walletRepo.save(any(StudentWallet.class))).thenReturn(wallet);

        StudentWallet created = service.getOrCreateWallet("SV-1");
        StudentWallet found = service.getOrCreateWallet("SV-1");

        assertEquals(new BigDecimal("800"), created.getBalance());
        assertEquals(new BigDecimal("800"), found.getBalance());
        assertEquals(BigDecimal.ZERO, tuition.getSoDu());
        verify(tuitionRepo).saveAll(List.of(tuition));
        verify(transactionRepo).save(argThat(tx ->
                "LEGACY_MIGRATION".equals(tx.getType())
                        && new BigDecimal("800").equals(tx.getAmount())));
        verify(walletRepo, times(1)).save(any(StudentWallet.class));
    }

    @Test
    void creditsSubsidyRefundToWalletOnlyOnce() {
        StudentWalletRepository walletRepo = mock(StudentWalletRepository.class);
        TuitionRepository tuitionRepo = mock(TuitionRepository.class);
        WalletTransactionRepository transactionRepo = mock(WalletTransactionRepository.class);
        WalletService service = new WalletService(walletRepo, tuitionRepo, transactionRepo);
        StudentWallet wallet = StudentWallet.builder().maSV("SV-1").balance(new BigDecimal("200")).build();

        when(walletRepo.findById("SV-1")).thenReturn(Optional.of(wallet));
        when(walletRepo.findByMaSVForUpdate("SV-1")).thenReturn(Optional.of(wallet));
        when(transactionRepo.existsByReferenceIdAndType("SUB-7-REG-3", "SUBSIDY_REFUND"))
                .thenReturn(false, true);

        assertEquals(true, service.refundSubsidy("SV-1", new BigDecimal("500"), "HK-1", "SUB-7-REG-3"));
        assertEquals(false, service.refundSubsidy("SV-1", new BigDecimal("500"), "HK-1", "SUB-7-REG-3"));

        assertEquals(new BigDecimal("700"), wallet.getBalance());
        verify(walletRepo, times(1)).save(wallet);
        verify(transactionRepo).save(argThat(tx ->
                "SUBSIDY_REFUND".equals(tx.getType())
                        && new BigDecimal("500").equals(tx.getAmount())
                        && "HK-1".equals(tx.getMaHK())
                        && "SUB-7-REG-3".equals(tx.getReferenceId())));
    }

    @Test
    void demoTopUpCreditsWalletAndRecordsDemoTransaction() {
        StudentWalletRepository walletRepo = mock(StudentWalletRepository.class);
        TuitionRepository tuitionRepo = mock(TuitionRepository.class);
        WalletTransactionRepository transactionRepo = mock(WalletTransactionRepository.class);
        WalletService service = new WalletService(walletRepo, tuitionRepo, transactionRepo);
        StudentWallet wallet = StudentWallet.builder().maSV("SV-1").balance(new BigDecimal("1000")).build();

        when(walletRepo.findById("SV-1")).thenReturn(Optional.of(wallet));
        when(walletRepo.findByMaSVForUpdate("SV-1")).thenReturn(Optional.of(wallet));

        StudentWallet updated = service.topUpDemo("SV-1", new BigDecimal("500000"));

        assertEquals(new BigDecimal("501000"), updated.getBalance());
        verify(walletRepo).save(wallet);
        verify(transactionRepo).save(argThat(tx ->
                "DEMO_TOPUP".equals(tx.getType())
                        && new BigDecimal("500000").equals(tx.getAmount())
                        && tx.getReferenceId().startsWith("DEMO-")));
    }

    @Test
    void demoTopUpRejectsFractionalAmountWithoutChangingWallet() {
        StudentWalletRepository walletRepo = mock(StudentWalletRepository.class);
        WalletService service = new WalletService(walletRepo, mock(TuitionRepository.class),
                mock(WalletTransactionRepository.class));

        org.junit.jupiter.api.Assertions.assertThrows(IllegalArgumentException.class,
                () -> service.topUpDemo("SV-1", new BigDecimal("500000.5")));

        verifyNoInteractions(walletRepo);
    }

    @Test
    void settlesOutstandingTuitionFromWalletAndRecordsThePayment() {
        StudentWalletRepository walletRepo = mock(StudentWalletRepository.class);
        TuitionRepository tuitionRepo = mock(TuitionRepository.class);
        WalletTransactionRepository transactionRepo = mock(WalletTransactionRepository.class);
        WalletService service = new WalletService(walletRepo, tuitionRepo, transactionRepo);
        StudentWallet wallet = StudentWallet.builder().maSV("SV-1")
                .balance(new BigDecimal("6478000")).build();
        Tuition tuition = Tuition.builder().id(1L).maSV("SV-1").maHK("HK-1")
                .soTienPhaiDong(new BigDecimal("4044000"))
                .soTienDaDong(new BigDecimal("3522000"))
                .soTienDaDongTrongVi(new BigDecimal("3522000"))
                .trangThai("partial").build();
        when(walletRepo.findById("SV-1")).thenReturn(Optional.of(wallet));
        when(walletRepo.findByMaSVForUpdate("SV-1")).thenReturn(Optional.of(wallet));
        when(tuitionRepo.findByMaSV("SV-1")).thenReturn(List.of(tuition));

        WalletService.SettlementResult result = service.settleOutstandingTuition("SV-1");

        assertEquals(new BigDecimal("522000"), result.amountApplied());
        assertEquals(new BigDecimal("5956000"), result.walletBalance());
        assertEquals(BigDecimal.ZERO, result.remainingDebt());
        assertEquals(new BigDecimal("4044000"), tuition.getSoTienDaDong());
        assertEquals(new BigDecimal("4044000"), tuition.getSoTienDaDongTrongVi());
        assertEquals("paid", tuition.getTrangThai());
        verify(walletRepo).save(wallet);
        verify(tuitionRepo).save(tuition);
        WalletService.SettlementResult repeatedResult = service.settleOutstandingTuition("SV-1");
        assertEquals(BigDecimal.ZERO, repeatedResult.amountApplied());
        assertEquals(BigDecimal.ZERO, repeatedResult.remainingDebt());
        verify(transactionRepo).save(argThat(tx ->
                "TUITION_PAYMENT".equals(tx.getType())
                        && new BigDecimal("522000").equals(tx.getAmount())
                        && "HK-1".equals(tx.getMaHK())));
        verify(transactionRepo, times(1)).save(any(WalletTransaction.class));
    }

    @Test
    void appliesInsufficientWalletBalanceAndReportsRemainingTuitionDebt() {
        StudentWalletRepository walletRepo = mock(StudentWalletRepository.class);
        TuitionRepository tuitionRepo = mock(TuitionRepository.class);
        WalletTransactionRepository transactionRepo = mock(WalletTransactionRepository.class);
        WalletService service = new WalletService(walletRepo, tuitionRepo, transactionRepo);
        StudentWallet wallet = StudentWallet.builder().maSV("SV-1")
                .balance(new BigDecimal("200000")).build();
        Tuition tuition = Tuition.builder().maSV("SV-1").maHK("HK-1")
                .soTienPhaiDong(new BigDecimal("500000"))
                .soTienDaDong(new BigDecimal("100000")).build();
        when(walletRepo.findById("SV-1")).thenReturn(Optional.of(wallet));
        when(walletRepo.findByMaSVForUpdate("SV-1")).thenReturn(Optional.of(wallet));
        when(tuitionRepo.findByMaSV("SV-1")).thenReturn(List.of(tuition));

        WalletService.SettlementResult result = service.settleOutstandingTuition("SV-1");

        assertEquals(new BigDecimal("200000"), result.amountApplied());
        assertEquals(BigDecimal.ZERO, result.walletBalance());
        assertEquals(new BigDecimal("200000"), result.remainingDebt());
        assertEquals(new BigDecimal("300000"), tuition.getSoTienDaDong());
        assertEquals("partial", tuition.getTrangThai());
    }
}
