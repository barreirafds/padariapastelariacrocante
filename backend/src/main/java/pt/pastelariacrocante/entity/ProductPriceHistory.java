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
@Table(name = "product_price_history")
public class ProductPriceHistory {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "product_id", nullable = false)
    private Product product;

    @Column(name = "previous_unit_price", precision = 12, scale = 2)
    private BigDecimal previousUnitPrice;

    @Column(name = "new_unit_price", precision = 12, scale = 2)
    private BigDecimal newUnitPrice;

    @Column(name = "previous_price_per_kg", precision = 12, scale = 2)
    private BigDecimal previousPricePerKg;

    @Column(name = "new_price_per_kg", precision = 12, scale = 2)
    private BigDecimal newPricePerKg;

    @Enumerated(EnumType.STRING)
    @Column(name = "previous_pricing_type", length = 20)
    private PricingType previousPricingType;

    @Enumerated(EnumType.STRING)
    @Column(name = "new_pricing_type", length = 20)
    private PricingType newPricingType;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "changed_by_id")
    private AppUser changedBy;

    @Column(name = "changed_at", nullable = false)
    private LocalDateTime changedAt;

    public Long getId() {
        return id;
    }

    public Product getProduct() {
        return product;
    }

    public void setProduct(Product product) {
        this.product = product;
    }

    public BigDecimal getPreviousUnitPrice() {
        return previousUnitPrice;
    }

    public void setPreviousUnitPrice(BigDecimal previousUnitPrice) {
        this.previousUnitPrice = previousUnitPrice;
    }

    public BigDecimal getNewUnitPrice() {
        return newUnitPrice;
    }

    public void setNewUnitPrice(BigDecimal newUnitPrice) {
        this.newUnitPrice = newUnitPrice;
    }

    public BigDecimal getPreviousPricePerKg() {
        return previousPricePerKg;
    }

    public void setPreviousPricePerKg(BigDecimal previousPricePerKg) {
        this.previousPricePerKg = previousPricePerKg;
    }

    public BigDecimal getNewPricePerKg() {
        return newPricePerKg;
    }

    public void setNewPricePerKg(BigDecimal newPricePerKg) {
        this.newPricePerKg = newPricePerKg;
    }

    public PricingType getPreviousPricingType() {
        return previousPricingType;
    }

    public void setPreviousPricingType(PricingType previousPricingType) {
        this.previousPricingType = previousPricingType;
    }

    public PricingType getNewPricingType() {
        return newPricingType;
    }

    public void setNewPricingType(PricingType newPricingType) {
        this.newPricingType = newPricingType;
    }

    public AppUser getChangedBy() {
        return changedBy;
    }

    public void setChangedBy(AppUser changedBy) {
        this.changedBy = changedBy;
    }

    public LocalDateTime getChangedAt() {
        return changedAt;
    }

    public void setChangedAt(LocalDateTime changedAt) {
        this.changedAt = changedAt;
    }
}
