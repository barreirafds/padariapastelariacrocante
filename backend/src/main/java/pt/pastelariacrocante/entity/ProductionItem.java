package pt.pastelariacrocante.entity;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.FetchType;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.Table;

import java.math.BigDecimal;
import java.time.LocalDateTime;

@Entity
@Table(name = "production_items")
public class ProductionItem {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "order_item_id", nullable = false, unique = true)
    private OrderItem orderItem;

    @Column(name = "prepared_quantity", nullable = false, precision = 12, scale = 3)
    private BigDecimal preparedQuantity = BigDecimal.ZERO;

    @Column(name = "prepared_weight", precision = 12, scale = 3)
    private BigDecimal preparedWeight;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 30)
    private ProductionStatus status = ProductionStatus.PENDING;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "prepared_by_id")
    private AppUser preparedBy;

    @Column(name = "prepared_at")
    private LocalDateTime preparedAt;

    @Column(length = 500)
    private String notes;

    public Long getId() {
        return id;
    }

    public OrderItem getOrderItem() {
        return orderItem;
    }

    public void setOrderItem(OrderItem orderItem) {
        this.orderItem = orderItem;
    }

    public BigDecimal getPreparedQuantity() {
        return preparedQuantity;
    }

    public void setPreparedQuantity(BigDecimal preparedQuantity) {
        this.preparedQuantity = preparedQuantity;
    }

    public BigDecimal getPreparedWeight() {
        return preparedWeight;
    }

    public void setPreparedWeight(BigDecimal preparedWeight) {
        this.preparedWeight = preparedWeight;
    }

    public ProductionStatus getStatus() {
        return status;
    }

    public void setStatus(ProductionStatus status) {
        this.status = status;
    }

    public AppUser getPreparedBy() {
        return preparedBy;
    }

    public void setPreparedBy(AppUser preparedBy) {
        this.preparedBy = preparedBy;
    }

    public LocalDateTime getPreparedAt() {
        return preparedAt;
    }

    public void setPreparedAt(LocalDateTime preparedAt) {
        this.preparedAt = preparedAt;
    }

    public String getNotes() {
        return notes;
    }

    public void setNotes(String notes) {
        this.notes = notes;
    }
}
