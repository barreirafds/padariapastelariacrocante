package pt.pastelariacrocante.dto;

import pt.pastelariacrocante.entity.PricingType;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;

public record ProductReportResponse(
        LocalDate from,
        LocalDate to,
        List<Line> lines
) {
    public record Line(
            Long productId,
            String productName,
            String category,
            PricingType pricingType,
            BigDecimal quantity,
            BigDecimal weightKg,
            BigDecimal revenue,
            long lineCount
    ) {
    }
}
