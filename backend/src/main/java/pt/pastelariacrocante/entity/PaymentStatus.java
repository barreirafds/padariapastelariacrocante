package pt.pastelariacrocante.entity;

import java.math.BigDecimal;

public enum PaymentStatus {
    UNPAID,
    PARTIALLY_PAID,
    PAID;

    public static PaymentStatus fromAmounts(BigDecimal total, BigDecimal netPaid) {
        if (netPaid == null || netPaid.signum() <= 0) {
            return UNPAID;
        }
        if (netPaid.compareTo(total) < 0) {
            return PARTIALLY_PAID;
        }
        return PAID;
    }
}
