package pt.pastelariacrocante.dto;

import pt.pastelariacrocante.entity.OrderItem;
import pt.pastelariacrocante.entity.OrderStatus;
import pt.pastelariacrocante.entity.PricingType;
import pt.pastelariacrocante.entity.ProductionItem;
import pt.pastelariacrocante.entity.ProductionStatus;
import pt.pastelariacrocante.util.MoneyUtils;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.List;

public record ProductionResponse(
        LocalDate date,
        List<ProductionOrderResponse> orders,
        List<ProductionItemResponse> items
) {
    public record ProductionOrderResponse(
            Long id,
            String orderNumber,
            String customerName,
            LocalDateTime pickupAt,
            OrderStatus status,
            String notes,
            List<ProductionOrderLineResponse> items
    ) {
    }

    public record ProductionOrderLineResponse(
            Long id,
            Long productId,
            Integer position,
            String productName,
            String category,
            PricingType pricingType,
            BigDecimal quantity,
            BigDecimal weightKg,
            BigDecimal unitPrice,
            BigDecimal pricePerKg,
            BigDecimal lineTotal,
            String notes,
            BigDecimal estimatedWeightKg,
            BigDecimal finalWeightKg,
            BigDecimal estimatedSubtotal,
            BigDecimal finalSubtotal,
            Long productionItemId,
            BigDecimal preparedQuantity,
            BigDecimal preparedWeight,
            String productionStatus
    ) {
        public static ProductionOrderLineResponse from(OrderItem item, ProductionItem production) {
            Long productId = item.getProduct() == null ? null : item.getProduct().getId();
            BigDecimal preparedQuantity = production == null
                    ? BigDecimal.ZERO.setScale(MoneyUtils.QUANTITY_SCALE, RoundingMode.HALF_UP)
                    : production.getPreparedQuantity();
            return new ProductionOrderLineResponse(
                    item.getId(),
                    productId,
                    item.getPosition(),
                    item.getProductName(),
                    item.getCategory(),
                    item.getPricingType(),
                    item.getQuantity(),
                    item.getWeightKg(),
                    item.getUnitPrice(),
                    item.getPricePerKg(),
                    item.getLineTotal(),
                    item.getNotes(),
                    item.getEstimatedWeightKg(),
                    item.getFinalWeightKg(),
                    item.getEstimatedSubtotal(),
                    item.getFinalSubtotal(),
                    production == null ? null : production.getId(),
                    preparedQuantity,
                    production == null ? null : production.getPreparedWeight(),
                    production == null ? ProductionStatus.PENDING.name() : production.getStatus().name()
            );
        }
    }

    public record ProductionItemResponse(
            Long productId,
            String productName,
            String category,
            PricingType pricingType,
            BigDecimal totalQuantity,
            BigDecimal totalWeightKg,
            int orderCount,
            BigDecimal preparedQuantity,
            BigDecimal preparedWeightKg,
            BigDecimal remainingQuantity,
            BigDecimal remainingWeightKg
    ) {
    }
}
