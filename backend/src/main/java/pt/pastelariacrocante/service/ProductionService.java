package pt.pastelariacrocante.service;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import pt.pastelariacrocante.dto.PrepareProductionRequest;
import pt.pastelariacrocante.dto.ProductionProgressResponse;
import pt.pastelariacrocante.dto.ProductionResponse;
import pt.pastelariacrocante.dto.ProductionResponse.ProductionItemResponse;
import pt.pastelariacrocante.dto.ProductionResponse.ProductionOrderLineResponse;
import pt.pastelariacrocante.dto.ProductionResponse.ProductionOrderResponse;
import pt.pastelariacrocante.entity.AuditAction;
import pt.pastelariacrocante.entity.Order;
import pt.pastelariacrocante.entity.OrderItem;
import pt.pastelariacrocante.entity.OrderStatus;
import pt.pastelariacrocante.entity.PricingType;
import pt.pastelariacrocante.entity.ProductionItem;
import pt.pastelariacrocante.entity.ProductionStatus;
import pt.pastelariacrocante.exception.BusinessException;
import pt.pastelariacrocante.exception.NotFoundException;
import pt.pastelariacrocante.repository.OrderItemRepository;
import pt.pastelariacrocante.repository.OrderRepository;
import pt.pastelariacrocante.repository.ProductionItemRepository;
import pt.pastelariacrocante.repository.UserRepository;
import pt.pastelariacrocante.security.UserPrincipal;
import pt.pastelariacrocante.util.MoneyUtils;
import pt.pastelariacrocante.util.TextUtils;
import pt.pastelariacrocante.util.TimeUtils;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.EnumSet;
import java.util.HashMap;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

@Service
public class ProductionService {

    private static final List<OrderStatus> OPEN = List.copyOf(EnumSet.of(
            OrderStatus.PENDING, OrderStatus.IN_PREPARATION, OrderStatus.READY));

    private final OrderRepository orderRepository;
    private final OrderItemRepository orderItemRepository;
    private final ProductionItemRepository productionItemRepository;
    private final UserRepository userRepository;
    private final AuditService auditService;

    public ProductionService(OrderRepository orderRepository,
                             OrderItemRepository orderItemRepository,
                             ProductionItemRepository productionItemRepository,
                             UserRepository userRepository,
                             AuditService auditService) {
        this.orderRepository = orderRepository;
        this.orderItemRepository = orderItemRepository;
        this.productionItemRepository = productionItemRepository;
        this.userRepository = userRepository;
        this.auditService = auditService;
    }

    @Transactional(readOnly = true)
    public ProductionResponse plan(LocalDate date) {
        LocalDate day = date == null ? TimeUtils.today() : date;
        LocalDateTime start = day.atStartOfDay();
        LocalDateTime end = day.plusDays(1).atStartOfDay();
        List<Order> orders = orderRepository.findProduction(start, end, OPEN);
        List<Long> itemIds = orders.stream()
                .flatMap(order -> order.getItems().stream())
                .map(OrderItem::getId)
                .toList();
        Map<Long, ProductionItem> progress = new HashMap<>();
        if (!itemIds.isEmpty()) {
            for (ProductionItem production : productionItemRepository.findByOrderItem_IdIn(itemIds)) {
                progress.put(production.getOrderItem().getId(), production);
            }
        }
        List<ProductionOrderResponse> orderResponses = new ArrayList<>();
        Map<String, Aggregate> aggregates = new LinkedHashMap<>();
        for (Order order : orders) {
            List<ProductionOrderLineResponse> lines = new ArrayList<>();
            for (OrderItem item : order.getItems()) {
                ProductionItem production = progress.get(item.getId());
                lines.add(ProductionOrderLineResponse.from(item, production));
                Long productId = item.getProduct() == null ? null : item.getProduct().getId();
                String key = (productId == null ? "name:" + item.getProductName() : "id:" + productId)
                        + "|" + item.getPricingType();
                Aggregate aggregate = aggregates.computeIfAbsent(key, ignored -> new Aggregate(
                        productId, item.getProductName(), item.getCategory(), item.getPricingType()));
                if (item.getQuantity() != null) {
                    aggregate.quantity = aggregate.quantity.add(item.getQuantity());
                }
                BigDecimal weight = item.getEstimatedWeightKg() != null ? item.getEstimatedWeightKg() : item.getWeightKg();
                if (weight != null) {
                    aggregate.weight = aggregate.weight.add(weight);
                }
                if (production != null) {
                    if (production.getPreparedQuantity() != null) {
                        aggregate.preparedQuantity = aggregate.preparedQuantity.add(production.getPreparedQuantity());
                    }
                    if (production.getPreparedWeight() != null) {
                        aggregate.preparedWeight = aggregate.preparedWeight.add(production.getPreparedWeight());
                        aggregate.hasPreparedWeight = true;
                    }
                }
                aggregate.orderIds.add(order.getId());
            }
            orderResponses.add(new ProductionOrderResponse(
                    order.getId(),
                    order.getOrderNumber(),
                    order.getCustomerName(),
                    order.getPickupAt(),
                    order.getStatus(),
                    order.getNotes(),
                    lines
            ));
        }
        List<ProductionItemResponse> items = aggregates.values().stream()
                .map(aggregate -> {
                    BigDecimal preparedQuantity = MoneyUtils.quantity(aggregate.preparedQuantity);
                    BigDecimal totalQuantity = MoneyUtils.quantity(aggregate.quantity);
                    BigDecimal totalWeight = MoneyUtils.quantity(aggregate.weight);
                    BigDecimal preparedWeight = aggregate.hasPreparedWeight ? MoneyUtils.quantity(aggregate.preparedWeight) : null;
                    return new ProductionItemResponse(
                            aggregate.productId,
                            aggregate.productName,
                            aggregate.category,
                            aggregate.pricingType,
                            totalQuantity,
                            totalWeight,
                            aggregate.orderIds.size(),
                            preparedQuantity,
                            preparedWeight,
                            remaining(totalQuantity, preparedQuantity),
                            remainingWeight(totalWeight, preparedWeight));
                })
                .toList();
        return new ProductionResponse(day, orderResponses, items);
    }

    @Transactional
    public ProductionProgressResponse prepare(Long orderItemId, PrepareProductionRequest request, UserPrincipal actor, String ip) {
        OrderItem orderItem = orderItemRepository.findById(orderItemId)
                .orElseThrow(() -> new NotFoundException("Linha de encomenda não encontrada."));
        if (orderItem.getOrder().getStatus() == OrderStatus.CANCELLED) {
            throw new BusinessException("Não é possível preparar uma encomenda cancelada.");
        }
        ProductionItem production = productionItemRepository.findByOrderItem_Id(orderItemId).orElseGet(() -> {
            ProductionItem created = new ProductionItem();
            created.setOrderItem(orderItem);
            created.setPreparedQuantity(MoneyUtils.quantity(BigDecimal.ZERO));
            created.setStatus(ProductionStatus.PENDING);
            return created;
        });
        production.setPreparedQuantity(MoneyUtils.quantity(request.preparedQuantity()));
        production.setPreparedWeight(request.preparedWeight() == null ? null : MoneyUtils.quantity(request.preparedWeight()));
        production.setStatus(request.status());
        if (request.notes() != null) {
            production.setNotes(TextUtils.blankToNull(request.notes()));
        }
        production.setPreparedAt(TimeUtils.now());
        if (actor != null) {
            production.setPreparedBy(userRepository.getReferenceById(actor.getId()));
        }
        ProductionItem saved = productionItemRepository.save(production);
        auditService.record(AuditAction.PRODUCTION_PREPARED, "OrderItem", String.valueOf(orderItemId),
                "Preparação " + saved.getStatus() + " quantidade " + saved.getPreparedQuantity(), ip, actor);
        return ProductionProgressResponse.from(saved);
    }

    private BigDecimal remaining(BigDecimal total, BigDecimal prepared) {
        BigDecimal value = (total == null ? BigDecimal.ZERO : total).subtract(prepared == null ? BigDecimal.ZERO : prepared);
        if (value.signum() < 0) {
            value = BigDecimal.ZERO;
        }
        return MoneyUtils.quantity(value);
    }

    private BigDecimal remainingWeight(BigDecimal total, BigDecimal prepared) {
        if ((total == null || total.signum() == 0) && prepared == null) {
            return null;
        }
        return remaining(total, prepared);
    }

    private static final class Aggregate {
        private final Long productId;
        private final String productName;
        private final String category;
        private final PricingType pricingType;
        private BigDecimal quantity = BigDecimal.ZERO;
        private BigDecimal weight = BigDecimal.ZERO;
        private BigDecimal preparedQuantity = BigDecimal.ZERO;
        private BigDecimal preparedWeight = BigDecimal.ZERO;
        private boolean hasPreparedWeight;
        private final java.util.Set<Long> orderIds = new java.util.HashSet<>();

        private Aggregate(Long productId, String productName, String category, PricingType pricingType) {
            this.productId = productId;
            this.productName = productName;
            this.category = category;
            this.pricingType = pricingType;
        }
    }
}
