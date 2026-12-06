package pt.pastelariacrocante.dto;

import pt.pastelariacrocante.entity.OrderStatus;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.Map;

public record DashboardResponse(
        LocalDateTime generatedAt,
        LocalDate date,
        long ordersCreatedToday,
        long pickupsToday,
        long deliveredToday,
        long cancelledToday,
        Map<OrderStatus, Long> openByStatus,
        long overdue,
        long depositPending,
        Financials financials
) {
    public record Financials(
            BigDecimal revenueToday,
            BigDecimal collectedToday,
            BigDecimal outstanding
    ) {
    }
}
