package pt.pastelariacrocante.dto;

import pt.pastelariacrocante.entity.PricingType;
import pt.pastelariacrocante.entity.Product;

import java.math.BigDecimal;
import java.time.LocalDateTime;

public record ProductResponse(
        Long id,
        String name,
        String category,
        PricingType pricingType,
        BigDecimal unitPrice,
        BigDecimal pricePerKg,
        Integer hybridThreshold,
        boolean active,
        LocalDateTime createdAt,
        LocalDateTime updatedAt
) {
    public static ProductResponse from(Product product) {
        return new ProductResponse(
                product.getId(),
                product.getName(),
                product.getCategory(),
                product.getPricingType(),
                product.getUnitPrice(),
                product.getPricePerKg(),
                product.getHybridThreshold(),
                product.isActive(),
                product.getCreatedAt(),
                product.getUpdatedAt()
        );
    }
}
