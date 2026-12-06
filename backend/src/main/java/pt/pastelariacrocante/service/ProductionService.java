package pt.pastelariacrocante.service;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import pt.pastelariacrocante.dto.OrderItemResponse;
import pt.pastelariacrocante.dto.ProductionResponse;
import pt.pastelariacrocante.dto.ProductionResponse.ProductionItemResponse;
import pt.pastelariacrocante.dto.ProductionResponse.ProductionOrderResponse;
import pt.pastelariacrocante.entity.Order;
import pt.pastelariacrocante.entity.OrderItem;
import pt.pastelariacrocante.entity.OrderStatus;
import pt.pastelariacrocante.entity.PricingType;
import pt.pastelariacrocante.repository.OrderRepository;
import pt.pastelariacrocante.util.MoneyUtils;
import pt.pastelariacrocante.util.TimeUtils;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.EnumSet;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

@Service
public class ProductionService {

    private static final List<OrderStatus> OPEN = List.copyOf(EnumSet.of(
            OrderStatus.PENDING, OrderStatus.IN_PREPARATION, OrderStatus.READY));

    private final OrderRepository orderRepository;

    public ProductionService(OrderRepository orderRepository) {
        this.orderRepository = orderRepository;
    }

    @Transactional(readOnly = true)
    public ProductionResponse plan(LocalDate date) {
        LocalDate day = date == null ? TimeUtils.today() : date;
        LocalDateTime start = day.atStartOfDay();
        LocalDateTime end = day.plusDays(1).atStartOfDay();
        List<Order> orders = orderRepository.findProduction(start, end, OPEN);
        List<ProductionOrderResponse> orderResponses = new ArrayList<>();
        Map<String, Aggregate> aggregates = new LinkedHashMap<>();
        for (Order order : orders) {
            orderResponses.add(new ProductionOrderResponse(
                    order.getId(),
                    order.getOrderNumber(),
                    order.getCustomerName(),
                    order.getPickupAt(),
                    order.getStatus(),
                    order.getNotes(),
                    order.getItems().stream().map(OrderItemResponse::from).toList()
            ));
            for (OrderItem item : order.getItems()) {
                Long productId = item.getProduct() == null ? null : item.getProduct().getId();
                String key = (productId == null ? "name:" + item.getProductName() : "id:" + productId)
                        + "|" + item.getPricingType();
                Aggregate aggregate = aggregates.computeIfAbsent(key, ignored -> new Aggregate(
                        productId, item.getProductName(), item.getCategory(), item.getPricingType()));
                if (item.getQuantity() != null) {
                    aggregate.quantity = aggregate.quantity.add(item.getQuantity());
                }
                if (item.getWeightKg() != null) {
                    aggregate.weight = aggregate.weight.add(item.getWeightKg());
                }
                aggregate.orderIds.add(order.getId());
            }
        }
        List<ProductionItemResponse> items = aggregates.values().stream()
                .map(aggregate -> new ProductionItemResponse(
                        aggregate.productId,
                        aggregate.productName,
                        aggregate.category,
                        aggregate.pricingType,
                        MoneyUtils.quantity(aggregate.quantity),
                        MoneyUtils.quantity(aggregate.weight),
                        aggregate.orderIds.size()))
                .toList();
        return new ProductionResponse(day, orderResponses, items);
    }

    private static final class Aggregate {
        private final Long productId;
        private final String productName;
        private final String category;
        private final PricingType pricingType;
        private BigDecimal quantity = BigDecimal.ZERO;
        private BigDecimal weight = BigDecimal.ZERO;
        private final java.util.Set<Long> orderIds = new java.util.HashSet<>();

        private Aggregate(Long productId, String productName, String category, PricingType pricingType) {
            this.productId = productId;
            this.productName = productName;
            this.category = category;
            this.pricingType = pricingType;
        }
    }
}
