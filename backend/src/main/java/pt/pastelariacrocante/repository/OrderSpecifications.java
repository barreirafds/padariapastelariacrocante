package pt.pastelariacrocante.repository;

import org.springframework.data.jpa.domain.Specification;
import pt.pastelariacrocante.entity.Order;
import pt.pastelariacrocante.entity.OrderStatus;
import pt.pastelariacrocante.entity.PaymentStatus;

import java.time.LocalDateTime;

public final class OrderSpecifications {

    private OrderSpecifications() {
    }

    public static Specification<Order> filter(OrderStatus status,
                                              PaymentStatus paymentStatus,
                                              Long customerId,
                                              LocalDateTime from,
                                              LocalDateTime to,
                                              String queryText,
                                              Boolean overdue,
                                              LocalDateTime overdueCutoff) {
        return (root, query, cb) -> {
            var predicates = new java.util.ArrayList<jakarta.persistence.criteria.Predicate>();
            if (status != null) {
                predicates.add(cb.equal(root.get("status"), status));
            }
            if (paymentStatus != null) {
                predicates.add(cb.equal(root.get("paymentStatus"), paymentStatus));
            }
            if (customerId != null) {
                predicates.add(cb.equal(root.get("customer").get("id"), customerId));
            }
            if (from != null) {
                predicates.add(cb.greaterThanOrEqualTo(root.get("pickupAt"), from));
            }
            if (to != null) {
                predicates.add(cb.lessThan(root.get("pickupAt"), to));
            }
            if (queryText != null && !queryText.isBlank()) {
                String like = "%" + queryText.trim().toLowerCase() + "%";
                predicates.add(cb.or(
                        cb.like(cb.lower(root.get("orderNumber")), like),
                        cb.like(cb.lower(root.get("customerName")), like),
                        cb.like(cb.lower(root.get("notes")), like),
                        cb.like(cb.lower(root.get("customerPhone")), like)
                ));
            }
            if (Boolean.TRUE.equals(overdue)) {
                predicates.add(cb.not(root.get("status").in(OrderStatus.DELIVERED, OrderStatus.CANCELLED)));
                predicates.add(cb.lessThanOrEqualTo(root.get("pickupAt"), overdueCutoff));
            }
            if (query != null && !Long.class.equals(query.getResultType()) && !long.class.equals(query.getResultType())) {
                query.distinct(true);
            }
            return cb.and(predicates.toArray(jakarta.persistence.criteria.Predicate[]::new));
        };
    }
}
