package com.edusms.config;

import com.edusms.service.TuitionService;
import org.springframework.boot.CommandLineRunner;
import org.springframework.core.Ordered;
import org.springframework.core.annotation.Order;
import org.springframework.stereotype.Component;

@Component
@Order(Ordered.LOWEST_PRECEDENCE)
public class TuitionReconciliationRunner implements CommandLineRunner {
    private final TuitionService tuitionService;

    public TuitionReconciliationRunner(TuitionService tuitionService) {
        this.tuitionService = tuitionService;
    }

    @Override
    public void run(String... args) {
        tuitionService.synchronizeExistingPaidRegistrations();
    }
}
