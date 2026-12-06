package pt.pastelariacrocante.dto;

import pt.pastelariacrocante.entity.OrderItem;
import pt.pastelariacrocante.entity.PricingType;

import java.math.BigDecimal;

public record OrderItemResponse(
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
        BigDecimal estimatedWeight,
        BigDecimal finalWeight
) {
    public static OrderItemResponse from(OrderItem item) {
        Long productId = item.getProduct() == null ? null : item.getProduct().getId();
        return new OrderItemResponse(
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
                item.getEstimatedWeightKg(),
                item.getFinalWeightKg()
        );
    }
}
