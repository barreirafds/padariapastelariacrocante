package pt.pastelariacrocante.repository;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.JpaSpecificationExecutor;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import pt.pastelariacrocante.entity.Order;
import pt.pastelariacrocante.entity.OrderStatus;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.Collection;
import java.util.List;

public interface OrderRepository extends JpaRepository<Order, Long>, JpaSpecificationExecutor<Order> {

    boolean existsByOrderNumber(String orderNumber);

    boolean existsByNotesContaining(String notes);

    java.util.Optional<Order> findByOrderNumber(String orderNumber);

    java.util.Optional<Order> findFirstByNotesContaining(String notes);

    @Query("""
            select distinct o from Order o
            left join fetch o.items
            where o.pickupAt >= :start and o.pickupAt < :end
              and o.status in :statuses
            order by o.pickupAt asc, o.id asc
            """)
    List<Order> findProduction(@Param("start") LocalDateTime start,
                               @Param("end") LocalDateTime end,
                               @Param("statuses") Collection<OrderStatus> statuses);

    boolean existsByCustomer_IdAndStatusIn(Long customerId, Collection<OrderStatus> statuses);

    List<Order> findByCustomer_Id(Long customerId);

    @Query("""
            select o.customer.id,
                   count(o),
                   coalesce(sum(case when o.status <> pt.pastelariacrocante.entity.OrderStatus.CANCELLED then o.total else 0 end), 0),
                   coalesce(sum(o.amountPaid), 0),
                   max(o.pickupAt)
            from Order o
            where o.customer.id in :customerIds
            group by o.customer.id
            """)
    List<Object[]> aggregateStatsByCustomerIds(@Param("customerIds") Collection<Long> customerIds);

    @Query("""
            select o from Order o
            where o.createdAt >= :start and o.createdAt < :end
            order by o.createdAt asc
            """)
    List<Order> findCreatedBetween(@Param("start") LocalDateTime start, @Param("end") LocalDateTime end);

    long countByCreatedAtGreaterThanEqualAndCreatedAtLessThan(LocalDateTime start, LocalDateTime end);

    @Query("""
            select count(o) from Order o
            where o.pickupAt >= :start and o.pickupAt < :end
              and o.status <> pt.pastelariacrocante.entity.OrderStatus.CANCELLED
            """)
    long countPickups(@Param("start") LocalDateTime start, @Param("end") LocalDateTime end);

    long countByDeliveredAtGreaterThanEqualAndDeliveredAtLessThan(LocalDateTime start, LocalDateTime end);

    long countByCancelledAtGreaterThanEqualAndCancelledAtLessThan(LocalDateTime start, LocalDateTime end);

    @Query("""
            select o.status, count(o) from Order o
            where o.status in (
                pt.pastelariacrocante.entity.OrderStatus.PENDING,
                pt.pastelariacrocante.entity.OrderStatus.IN_PREPARATION,
                pt.pastelariacrocante.entity.OrderStatus.READY
            )
            group by o.status
            """)
    List<Object[]> countOpenByStatus();

    @Query("""
            select count(o) from Order o
            where o.status <> pt.pastelariacrocante.entity.OrderStatus.DELIVERED
              and o.status <> pt.pastelariacrocante.entity.OrderStatus.CANCELLED
              and o.pickupAt <= :cutoff
            """)
    long countOverdue(@Param("cutoff") LocalDateTime cutoff);

    @Query("""
            select count(o) from Order o
            where o.depositRequired = true
              and o.amountPaid < o.depositAmount
              and o.status <> pt.pastelariacrocante.entity.OrderStatus.CANCELLED
              and o.status <> pt.pastelariacrocante.entity.OrderStatus.DELIVERED
            """)
    long countDepositPending();

    @Query("""
            select coalesce(sum(o.total), 0) from Order o
            where o.createdAt >= :start and o.createdAt < :end
              and o.status <> pt.pastelariacrocante.entity.OrderStatus.CANCELLED
            """)
    BigDecimal sumRevenue(@Param("start") LocalDateTime start, @Param("end") LocalDateTime end);

    @Query("""
            select coalesce(sum(o.total - o.amountPaid), 0) from Order o
            where o.status <> pt.pastelariacrocante.entity.OrderStatus.CANCELLED
              and o.amountPaid < o.total
            """)
    BigDecimal sumOutstanding();
}
