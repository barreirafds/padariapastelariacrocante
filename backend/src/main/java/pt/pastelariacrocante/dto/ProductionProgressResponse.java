package pt.pastelariacrocante.dto;

import pt.pastelariacrocante.entity.ProductionItem;
import pt.pastelariacrocante.entity.ProductionStatus;

import java.math.BigDecimal;
import java.time.LocalDateTime;

public record ProductionProgressResponse(
        Long id,
        Long orderItemId,
        Long orderId,
        BigDecimal preparedQuantity,
        BigDecimal preparedWeight,
        ProductionStatus status,
        LocalDateTime preparedAt,
        String preparedBy
) {
    public static ProductionProgressResponse from(ProductionItem item) {
        String preparedBy = null;
        if (item.getPreparedBy() != null) {
            preparedBy = item.getPreparedBy().getName() != null && !item.getPreparedBy().getName().isBlank()
                    ? item.getPreparedBy().getName()
                    : item.getPreparedBy().getUsername();
        }
        return new ProductionProgressResponse(
                item.getId(),
                item.getOrderItem().getId(),
                item.getOrderItem().getOrder().getId(),
                item.getPreparedQuantity(),
                item.getPreparedWeight(),
                item.getStatus(),
                item.getPreparedAt(),
                preparedBy
        );
    }
}
