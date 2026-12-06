package pt.pastelariacrocante.dto;

import pt.pastelariacrocante.entity.Payment;
import pt.pastelariacrocante.entity.PaymentMethod;
import pt.pastelariacrocante.entity.TransactionType;

import java.math.BigDecimal;
import java.time.LocalDateTime;

public record PaymentResponse(
        Long id,
        BigDecimal amount,
        PaymentMethod method,
        TransactionType transactionType,
        String notes,
        Long createdById,
        String createdByName,
        LocalDateTime createdAt
) {
    public static PaymentResponse from(Payment payment) {
        Long createdById = payment.getCreatedBy() == null ? null : payment.getCreatedBy().getId();
        String createdByName = payment.getCreatedBy() == null ? null : payment.getCreatedBy().getName();
        return new PaymentResponse(
                payment.getId(),
                payment.getAmount(),
                payment.getMethod(),
                payment.getTransactionType(),
                payment.getNotes(),
                createdById,
                createdByName,
                payment.getCreatedAt()
        );
    }
}
