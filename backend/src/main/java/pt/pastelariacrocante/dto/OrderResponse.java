package pt.pastelariacrocante.dto;

import pt.pastelariacrocante.entity.Order;
import pt.pastelariacrocante.entity.OrderStatus;
import pt.pastelariacrocante.entity.PaymentStatus;
import pt.pastelariacrocante.util.MoneyUtils;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.List;

public record OrderResponse(
        Long id,
        String orderNumber,
        Long customerId,
        String customerName,
        String customerPhone,
        OrderStatus status,
        PaymentStatus paymentStatus,
        LocalDateTime pickupAt,
        String notes,
        BigDecimal subtotal,
        BigDecimal total,
        boolean depositRequired,
        BigDecimal depositAmount,
        BigDecimal amountPaid,
        BigDecimal balance,
        boolean overdue,
        Integer version,
        List<OrderItemResponse> items,
        List<PaymentResponse> payments,
        LocalDateTime deliveredAt,
        LocalDateTime cancelledAt,
        LocalDateTime createdAt,
        LocalDateTime updatedAt
) {
    public static OrderResponse from(Order order, boolean overdue) {
        BigDecimal balance = MoneyUtils.money(order.getTotal().subtract(order.getAmountPaid()));
        if (balance.signum() < 0) {
            balance = MoneyUtils.ZERO;
        }
        Long customerId = order.getCustomer() == null ? null : order.getCustomer().getId();
        return new OrderResponse(
                order.getId(),
                order.getOrderNumber(),
                customerId,
                order.getCustomerName(),
                order.getCustomerPhone(),
                order.getStatus(),
                order.getPaymentStatus(),
                order.getPickupAt(),
                order.getNotes(),
                order.getSubtotal(),
                order.getTotal(),
                order.isDepositRequired(),
                order.getDepositAmount(),
                order.getAmountPaid(),
                balance,
                overdue,
                order.getVersion(),
                order.getItems().stream().map(OrderItemResponse::from).toList(),
                order.getPayments().stream().map(PaymentResponse::from).toList(),
                order.getDeliveredAt(),
                order.getCancelledAt(),
                order.getCreatedAt(),
                order.getUpdatedAt()
        );
    }
}
