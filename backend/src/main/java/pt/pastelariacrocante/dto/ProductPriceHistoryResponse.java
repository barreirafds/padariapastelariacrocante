package pt.pastelariacrocante.dto;

import pt.pastelariacrocante.entity.AppUser;
import pt.pastelariacrocante.entity.PricingType;
import pt.pastelariacrocante.entity.ProductPriceHistory;

import java.math.BigDecimal;
import java.time.LocalDateTime;

public record ProductPriceHistoryResponse(
        Long id,
        Long productId,
        BigDecimal previousUnitPrice,
        BigDecimal newUnitPrice,
        BigDecimal previousPricePerKg,
        BigDecimal newPricePerKg,
        PricingType previousPricingType,
        PricingType newPricingType,
        BigDecimal previousPricePerUnit,
        BigDecimal newPricePerUnit,
        String changedBy,
        LocalDateTime changedAt
) {
    public static ProductPriceHistoryResponse from(ProductPriceHistory history) {
        return new ProductPriceHistoryResponse(
                history.getId(),
                history.getProduct().getId(),
                history.getPreviousUnitPrice(),
                history.getNewUnitPrice(),
                history.getPreviousPricePerKg(),
                history.getNewPricePerKg(),
                history.getPreviousPricingType(),
                history.getNewPricingType(),
                history.getPreviousUnitPrice(),
                history.getNewUnitPrice(),
                changedBy(history.getChangedBy()),
                history.getChangedAt()
        );
    }

    private static String changedBy(AppUser user) {
        if (user == null) {
            return null;
        }
        if (user.getName() != null && !user.getName().isBlank()) {
            return user.getName();
        }
        return user.getUsername();
    }
}
