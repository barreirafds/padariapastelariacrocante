package pt.pastelariacrocante.dto;

import pt.pastelariacrocante.entity.OrderStatus;
import pt.pastelariacrocante.entity.PricingType;

import java.math.BigDecimal;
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
            List<OrderItemResponse> items
    ) {
    }

    public record ProductionItemResponse(
            Long productId,
            String productName,
            String category,
            PricingType pricingType,
            BigDecimal totalQuantity,
            BigDecimal totalWeightKg,
            int orderCount
    ) {
    }
}
