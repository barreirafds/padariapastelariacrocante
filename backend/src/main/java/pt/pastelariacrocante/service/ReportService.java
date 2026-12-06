package pt.pastelariacrocante.service;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import pt.pastelariacrocante.dto.PaymentReportResponse;
import pt.pastelariacrocante.dto.PaymentReportResponse.MethodTotal;
import pt.pastelariacrocante.dto.ProductReportResponse;
import pt.pastelariacrocante.dto.ProductReportResponse.Line;
import pt.pastelariacrocante.dto.SalesReportResponse;
import pt.pastelariacrocante.dto.SalesReportResponse.SalesDayResponse;
import pt.pastelariacrocante.entity.Order;
import pt.pastelariacrocante.entity.OrderItem;
import pt.pastelariacrocante.entity.OrderStatus;
import pt.pastelariacrocante.entity.Payment;
import pt.pastelariacrocante.entity.PaymentMethod;
import pt.pastelariacrocante.entity.TransactionType;
import pt.pastelariacrocante.exception.BusinessException;
import pt.pastelariacrocante.repository.OrderRepository;
import pt.pastelariacrocante.repository.PaymentRepository;
import pt.pastelariacrocante.util.MoneyUtils;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.temporal.ChronoUnit;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.EnumMap;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

@Service
public class ReportService {

    private final OrderRepository orderRepository;
    private final PaymentRepository paymentRepository;

    public ReportService(OrderRepository orderRepository, PaymentRepository paymentRepository) {
        this.orderRepository = orderRepository;
        this.paymentRepository = paymentRepository;
    }

    @Transactional(readOnly = true)
    public SalesReportResponse sales(LocalDate from, LocalDate to) {
        Range range = range(from, to);
        List<Order> orders = orderRepository.findCreatedBetween(range.start(), range.end());
        List<Payment> payments = paymentRepository.findCreatedBetween(range.start(), range.end());
        // Only days with real activity — do not pre-fill empty calendar dates.
        Map<LocalDate, DayBucket> days = new LinkedHashMap<>();
        long cancelled = 0;
        BigDecimal revenue = MoneyUtils.ZERO;
        BigDecimal outstanding = MoneyUtils.ZERO;
        long orderCount = 0;
        for (Order order : orders) {
            if (order.getStatus() == OrderStatus.CANCELLED) {
                cancelled++;
                continue;
            }
            LocalDate day = order.getCreatedAt().toLocalDate();
            DayBucket bucket = days.computeIfAbsent(day, ignored -> new DayBucket());
            orderCount++;
            bucket.orderCount++;
            bucket.revenue = bucket.revenue.add(order.getTotal());
            revenue = revenue.add(order.getTotal());
            if (order.getAmountPaid().compareTo(order.getTotal()) < 0) {
                outstanding = outstanding.add(order.getTotal().subtract(order.getAmountPaid()));
            }
        }
        BigDecimal collected = MoneyUtils.ZERO;
        for (Payment payment : payments) {
            LocalDate day = payment.getCreatedAt().toLocalDate();
            DayBucket bucket = days.computeIfAbsent(day, ignored -> new DayBucket());
            if (payment.getTransactionType() == TransactionType.PAYMENT) {
                bucket.collected = bucket.collected.add(payment.getAmount());
                collected = collected.add(payment.getAmount());
            } else {
                bucket.collected = bucket.collected.subtract(payment.getAmount());
                collected = collected.subtract(payment.getAmount());
            }
        }
        List<SalesDayResponse> byDay = new ArrayList<>();
        days.entrySet().stream()
                .sorted(Map.Entry.comparingByKey())
                .forEach(entry -> {
                    DayBucket bucket = entry.getValue();
                    if (bucket.orderCount == 0 && bucket.collected.compareTo(BigDecimal.ZERO) == 0) {
                        return;
                    }
                    byDay.add(new SalesDayResponse(
                            entry.getKey(),
                            bucket.orderCount,
                            MoneyUtils.money(bucket.revenue),
                            MoneyUtils.money(bucket.collected)));
                });
        return new SalesReportResponse(
                from,
                to,
                orderCount,
                cancelled,
                MoneyUtils.money(revenue),
                MoneyUtils.money(collected),
                MoneyUtils.money(outstanding),
                byDay
        );
    }

    @Transactional(readOnly = true)
    public ProductReportResponse products(LocalDate from, LocalDate to) {
        Range range = range(from, to);
        Map<String, ProductBucket> buckets = new LinkedHashMap<>();
        for (Order order : orderRepository.findCreatedBetween(range.start(), range.end())) {
            if (order.getStatus() == OrderStatus.CANCELLED) {
                continue;
            }
            for (OrderItem item : order.getItems()) {
                Long productId = item.getProduct() == null ? null : item.getProduct().getId();
                String key = (productId == null ? item.getProductName() : productId.toString()) + "|" + item.getPricingType();
                ProductBucket bucket = buckets.computeIfAbsent(key, ignored -> new ProductBucket(
                        productId, item.getProductName(), item.getCategory(), item.getPricingType()));
                if (item.getQuantity() != null) {
                    bucket.quantity = bucket.quantity.add(item.getQuantity());
                }
                if (item.getWeightKg() != null) {
                    bucket.weight = bucket.weight.add(item.getWeightKg());
                }
                bucket.revenue = bucket.revenue.add(item.getLineTotal());
                bucket.lineCount++;
            }
        }
        List<Line> lines = buckets.values().stream()
                .sorted(Comparator.comparing((ProductBucket bucket) -> bucket.revenue).reversed())
                .map(bucket -> new Line(
                        bucket.productId,
                        bucket.productName,
                        bucket.category,
                        bucket.pricingType,
                        MoneyUtils.quantity(bucket.quantity),
                        MoneyUtils.quantity(bucket.weight),
                        MoneyUtils.money(bucket.revenue),
                        bucket.lineCount))
                .toList();
        return new ProductReportResponse(from, to, lines);
    }

    @Transactional(readOnly = true)
    public PaymentReportResponse payments(LocalDate from, LocalDate to) {
        Range range = range(from, to);
        Map<PaymentMethod, MethodBucket> buckets = new EnumMap<>(PaymentMethod.class);
        for (PaymentMethod method : PaymentMethod.values()) {
            buckets.put(method, new MethodBucket());
        }
        BigDecimal totalPayments = MoneyUtils.ZERO;
        BigDecimal totalRefunds = MoneyUtils.ZERO;
        for (Payment payment : paymentRepository.findCreatedBetween(range.start(), range.end())) {
            MethodBucket bucket = buckets.get(payment.getMethod());
            if (payment.getTransactionType() == TransactionType.PAYMENT) {
                bucket.payments = bucket.payments.add(payment.getAmount());
                totalPayments = totalPayments.add(payment.getAmount());
            } else {
                bucket.refunds = bucket.refunds.add(payment.getAmount());
                totalRefunds = totalRefunds.add(payment.getAmount());
            }
        }
        List<MethodTotal> byMethod = new ArrayList<>();
        for (PaymentMethod method : PaymentMethod.values()) {
            MethodBucket bucket = buckets.get(method);
            byMethod.add(new MethodTotal(
                    method,
                    MoneyUtils.money(bucket.payments),
                    MoneyUtils.money(bucket.refunds),
                    MoneyUtils.money(bucket.payments.subtract(bucket.refunds))
            ));
        }
        return new PaymentReportResponse(
                from,
                to,
                MoneyUtils.money(totalPayments),
                MoneyUtils.money(totalRefunds),
                MoneyUtils.money(totalPayments.subtract(totalRefunds)),
                byMethod
        );
    }

    private Range range(LocalDate from, LocalDate to) {
        if (from == null || to == null) {
            throw new BusinessException("Indique a data de início e a data de fim.");
        }
        if (from.isAfter(to)) {
            throw new BusinessException("A data de início não pode ser posterior à data de fim.");
        }
        if (ChronoUnit.DAYS.between(from, to) > 366) {
            throw new BusinessException("O intervalo não pode exceder 366 dias.");
        }
        return new Range(from.atStartOfDay(), to.plusDays(1).atStartOfDay());
    }

    private record Range(LocalDateTime start, LocalDateTime end) {
    }

    private static final class DayBucket {
        private long orderCount;
        private BigDecimal revenue = MoneyUtils.ZERO;
        private BigDecimal collected = MoneyUtils.ZERO;
    }

    private static final class ProductBucket {
        private final Long productId;
        private final String productName;
        private final String category;
        private final pt.pastelariacrocante.entity.PricingType pricingType;
        private BigDecimal quantity = BigDecimal.ZERO;
        private BigDecimal weight = BigDecimal.ZERO;
        private BigDecimal revenue = MoneyUtils.ZERO;
        private long lineCount;

        private ProductBucket(Long productId, String productName, String category, pt.pastelariacrocante.entity.PricingType pricingType) {
            this.productId = productId;
            this.productName = productName;
            this.category = category;
            this.pricingType = pricingType;
        }
    }

    private static final class MethodBucket {
        private BigDecimal payments = MoneyUtils.ZERO;
        private BigDecimal refunds = MoneyUtils.ZERO;
    }
}
