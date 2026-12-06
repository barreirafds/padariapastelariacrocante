package pt.pastelariacrocante.dto;

import pt.pastelariacrocante.entity.PaymentMethod;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;

public record PaymentReportResponse(
        LocalDate from,
        LocalDate to,
        BigDecimal totalPayments,
        BigDecimal totalRefunds,
        BigDecimal net,
        List<MethodTotal> byMethod
) {
    public record MethodTotal(
            PaymentMethod method,
            BigDecimal payments,
            BigDecimal refunds,
            BigDecimal net
    ) {
    }
}
