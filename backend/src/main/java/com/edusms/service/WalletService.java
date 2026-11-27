package com.edusms.service;

import com.edusms.entity.StudentWallet;
import com.edusms.entity.Tuition;
import com.edusms.entity.WalletTransaction;
import com.edusms.repository.StudentWalletRepository;
import com.edusms.repository.TuitionRepository;
import com.edusms.repository.WalletTransactionRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.Comparator;
import java.util.List;
import java.util.UUID;
import java.util.regex.Pattern;

@Service
public class WalletService {
    private static final Pattern SEMESTER_REFUND = Pattern.compile("(SUB-\\d+-SEM-\\d+-DIR-)(\\d+)");
    private final StudentWalletRepository walletRepo;
    private final TuitionRepository tuitionRepo;
    private final WalletTransactionRepository transactionRepo;

    public WalletService(StudentWalletRepository walletRepo, TuitionRepository tuitionRepo,
                         WalletTransactionRepository transactionRepo) {
        this.walletRepo = walletRepo;
        this.tuitionRepo = tuitionRepo;
        this.transactionRepo = transactionRepo;
    }

    @Transactional
    public StudentWallet getOrCreateWallet(String maSV) {
        StudentWallet existingWallet = walletRepo.findById(maSV).orElse(null);
        if (existingWallet != null) return existingWallet;

        List<Tuition> tuitions = tuitionRepo.findByMaSV(maSV);
        BigDecimal legacyBalance = BigDecimal.ZERO;
        for (Tuition tuition : tuitions) {
            BigDecimal oldBalance = tuition.getSoDu() == null ? BigDecimal.ZERO : tuition.getSoDu();
            legacyBalance = legacyBalance.add(oldBalance);
            if (oldBalance.signum() > 0) tuition.setSoDu(BigDecimal.ZERO);
        }
        if (legacyBalance.signum() > 0) tuitionRepo.saveAll(tuitions);

        StudentWallet wallet = walletRepo.save(StudentWallet.builder()
                .maSV(maSV)
                .balance(legacyBalance)
                .build());
        if (legacyBalance.signum() > 0) {
            transactionRepo.save(WalletTransaction.builder()
                    .maSV(maSV)
                    .type("LEGACY_MIGRATION")
                    .amount(legacyBalance)
                    .referenceId("LEGACY-" + maSV)
                    .build());
        }
        return wallet;
    }

    @Transactional
    public boolean refundSubsidy(String maSV, BigDecimal amount, String maHK, String referenceId) {
        if (amount == null || amount.signum() <= 0) {
            throw new IllegalArgumentException("Số tiền hoàn phải lớn hơn 0");
        }

        getOrCreateWallet(maSV);
        StudentWallet wallet = walletRepo.findByMaSVForUpdate(maSV)
                .orElseThrow(() -> new IllegalStateException("Không thể khởi tạo ví sinh viên"));
        String transactionType = "SUBSIDY_REFUND";
        if (transactionRepo.existsByReferenceIdAndType(referenceId, transactionType)) {
            return false;
        }

        var semesterReference = SEMESTER_REFUND.matcher(referenceId);
        if (semesterReference.matches()) {
            String prefix = semesterReference.group(1);
            // Check the stable application/tuition identity even if the direct
            // allocation changes on a retry. The wallet is already locked.
            boolean alreadyRefunded = transactionRepo.findByMaSVAndType(maSV, transactionType).stream()
                    .anyMatch(t -> t.getReferenceId() != null && t.getReferenceId().startsWith(prefix));
            if (alreadyRefunded) return false;
        }

        BigDecimal balance = wallet.getBalance() == null ? BigDecimal.ZERO : wallet.getBalance();
        wallet.setBalance(balance.add(amount));
        walletRepo.save(wallet);
        transactionRepo.save(WalletTransaction.builder()
                .maSV(maSV)
                .type(transactionType)
                .amount(amount)
                .maHK(maHK)
                .referenceId(referenceId)
                .build());
        return true;
    }

    @Transactional
    public SettlementResult settleOutstandingTuition(String maSV) {
        getOrCreateWallet(maSV);
        StudentWallet wallet = walletRepo.findByMaSVForUpdate(maSV)
                .orElseThrow(() -> new IllegalStateException("Không thể khởi tạo ví sinh viên"));
        return settleOutstandingTuition(maSV, wallet);
    }

    @Transactional
    public StudentWallet topUpDemo(String maSV, BigDecimal amount) {
        if (amount == null || amount.signum() <= 0 || amount.stripTrailingZeros().scale() > 0) {
            throw new IllegalArgumentException("Số tiền nạp phải là số nguyên đồng lớn hơn 0");
        }
        if (amount.compareTo(BigDecimal.valueOf(9_999_999_999L)) > 0) {
            throw new IllegalArgumentException("Số tiền vượt giới hạn hỗ trợ");
        }

        getOrCreateWallet(maSV);
        StudentWallet wallet = walletRepo.findByMaSVForUpdate(maSV)
                .orElseThrow(() -> new IllegalStateException("Không thể khởi tạo ví sinh viên"));
        BigDecimal balance = wallet.getBalance() == null ? BigDecimal.ZERO : wallet.getBalance();
        wallet.setBalance(balance.add(amount));
        walletRepo.save(wallet);
        transactionRepo.save(WalletTransaction.builder()
                .maSV(maSV)
                .type("DEMO_TOPUP")
                .amount(amount)
                .referenceId("DEMO-" + UUID.randomUUID().toString().replace("-", ""))
                .build());
        settleOutstandingTuition(maSV, wallet);
        return wallet;
    }

    public BigDecimal getTuitionPayments(String maSV, String maHK) {
        BigDecimal paid = transactionRepo.findByMaSVAndType(maSV, "TUITION_PAYMENT").stream()
                .filter(transaction -> maHK.equals(transaction.getMaHK()))
                .map(WalletTransaction::getAmount)
                .filter(amount -> amount != null)
                .reduce(BigDecimal.ZERO, BigDecimal::add);
        BigDecimal refunded = transactionRepo.findByMaSVAndType(maSV, "SUBSIDY_REFUND").stream()
                .filter(transaction -> maHK.equals(transaction.getMaHK()))
                .map(WalletService::directSubsidyRefund)
                .reduce(BigDecimal.ZERO, BigDecimal::add);
        return paid.subtract(refunded).max(BigDecimal.ZERO);
    }

    private static BigDecimal directSubsidyRefund(WalletTransaction transaction) {
        String reference = transaction.getReferenceId();
        BigDecimal total = transaction.getAmount();
        if (reference == null || total == null || total.signum() <= 0) return BigDecimal.ZERO;
        // Preserve reconciliation of refund records created by the older version.
        if (reference.matches("SUB-\\d+-DIRECT-\\d+")) return total;
        var semesterReference = SEMESTER_REFUND.matcher(reference);
        if (semesterReference.matches()) {
            return new BigDecimal(semesterReference.group(2)).min(total);
        }
        return BigDecimal.ZERO;
    }

    private SettlementResult settleOutstandingTuition(String maSV, StudentWallet wallet) {
        BigDecimal balance = amountOrZero(wallet.getBalance());
        BigDecimal appliedTotal = BigDecimal.ZERO;
        List<Tuition> tuitions = tuitionRepo.findByMaSV(maSV).stream()
                .sorted(Comparator.comparing(Tuition::getHanDong,
                        Comparator.nullsLast(Comparator.naturalOrder()))
                        .thenComparing(Tuition::getMaHK, Comparator.nullsLast(Comparator.naturalOrder())))
                .toList();

        for (Tuition tuition : tuitions) {
            BigDecimal due = amountOrZero(tuition.getSoTienPhaiDong());
            BigDecimal paid = amountOrZero(tuition.getSoTienDaDong());
            BigDecimal remaining = due.subtract(paid).max(BigDecimal.ZERO);
            BigDecimal payment = balance.min(remaining);
            if (payment.signum() <= 0) continue;

            BigDecimal updatedPaid = paid.add(payment);
            BigDecimal walletPaid = amountOrZero(tuition.getSoTienDaDongTrongVi()).add(payment);
            tuition.setSoTienDaDong(updatedPaid);
            tuition.setSoTienDaDongTrongVi(walletPaid.min(updatedPaid));
            tuition.setTrangThai(updatedPaid.compareTo(due) >= 0 ? "paid"
                    : updatedPaid.signum() > 0 ? "partial" : "unpaid");
            tuition.setThoiGianCapNhat(LocalDateTime.now());
            tuitionRepo.save(tuition);

            transactionRepo.save(WalletTransaction.builder()
                    .maSV(maSV)
                    .type("TUITION_PAYMENT")
                    .amount(payment)
                    .maHK(tuition.getMaHK())
                    .referenceId("WALLET-TUITION-" + UUID.randomUUID().toString().replace("-", ""))
                    .build());
            balance = balance.subtract(payment);
            appliedTotal = appliedTotal.add(payment);
        }

        if (appliedTotal.signum() > 0) {
            wallet.setBalance(balance);
            walletRepo.save(wallet);
        }

        BigDecimal remainingDebt = tuitions.stream()
                .map(tuition -> amountOrZero(tuition.getSoTienPhaiDong())
                        .subtract(amountOrZero(tuition.getSoTienDaDong())).max(BigDecimal.ZERO))
                .reduce(BigDecimal.ZERO, BigDecimal::add);
        return new SettlementResult(appliedTotal, balance, remainingDebt);
    }

    private BigDecimal amountOrZero(BigDecimal amount) {
        return amount == null ? BigDecimal.ZERO : amount;
    }

    public record SettlementResult(BigDecimal amountApplied, BigDecimal walletBalance,
                                   BigDecimal remainingDebt) {}
}
