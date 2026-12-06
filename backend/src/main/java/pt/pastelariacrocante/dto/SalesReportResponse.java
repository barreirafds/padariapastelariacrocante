package pt.pastelariacrocante.dto;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;

public record SalesReportResponse(
        LocalDate from,
        LocalDate to,
        long orderCount,
        long cancelledCount,
        BigDecimal revenue,
        BigDecimal collected,
        BigDecimal outstanding,
        List<SalesDayResponse> byDay
) {
    public record SalesDayResponse(
            LocalDate date,
            long orderCount,
            BigDecimal revenue,
            BigDecimal collected
    ) {
    }
}
