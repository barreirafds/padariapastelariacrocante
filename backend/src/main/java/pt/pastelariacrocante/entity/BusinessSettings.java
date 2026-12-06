package pt.pastelariacrocante.entity;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.PrePersist;
import jakarta.persistence.PreUpdate;
import jakarta.persistence.Table;
import pt.pastelariacrocante.util.TimeUtils;

import java.math.BigDecimal;
import java.time.LocalDateTime;

@Entity
@Table(name = "business_settings")
public class BusinessSettings {

    public static final long SINGLETON_ID = 1L;

    @Id
    private Long id;

    @Column(name = "business_name", nullable = false, length = 180)
    private String businessName;

    @Column(length = 9)
    private String nif;

    @Column(length = 40)
    private String phone;

    @Column(length = 40)
    private String mobile;

    @Column(length = 200)
    private String slogan;

    @Column(nullable = false, length = 60)
    private String timezone;

    @Column(name = "deposit_threshold", nullable = false, precision = 12, scale = 2)
    private BigDecimal depositThreshold;

    @Column(name = "deposit_percentage", nullable = false, precision = 5, scale = 2)
    private BigDecimal depositPercentage;

    @Column(name = "overdue_minutes", nullable = false)
    private Integer overdueMinutes;

    @Column(length = 300)
    private String address;

    @Column(nullable = false)
    private LocalDateTime updatedAt;

    @PrePersist
    @PreUpdate
    void touch() {
        this.updatedAt = TimeUtils.now();
    }

    public Long getId() {
        return id;
    }

    public void setId(Long id) {
        this.id = id;
    }

    public String getBusinessName() {
        return businessName;
    }

    public void setBusinessName(String businessName) {
        this.businessName = businessName;
    }

    public String getNif() {
        return nif;
    }

    public void setNif(String nif) {
        this.nif = nif;
    }

    public String getPhone() {
        return phone;
    }

    public void setPhone(String phone) {
        this.phone = phone;
    }

    public String getMobile() {
        return mobile;
    }

    public void setMobile(String mobile) {
        this.mobile = mobile;
    }

    public String getSlogan() {
        return slogan;
    }

    public void setSlogan(String slogan) {
        this.slogan = slogan;
    }

    public String getTimezone() {
        return timezone;
    }

    public void setTimezone(String timezone) {
        this.timezone = timezone;
    }

    public BigDecimal getDepositThreshold() {
        return depositThreshold;
    }

    public void setDepositThreshold(BigDecimal depositThreshold) {
        this.depositThreshold = depositThreshold;
    }

    public BigDecimal getDepositPercentage() {
        return depositPercentage;
    }

    public void setDepositPercentage(BigDecimal depositPercentage) {
        this.depositPercentage = depositPercentage;
    }

    public Integer getOverdueMinutes() {
        return overdueMinutes;
    }

    public void setOverdueMinutes(Integer overdueMinutes) {
        this.overdueMinutes = overdueMinutes;
    }

    public String getAddress() {
        return address;
    }

    public void setAddress(String address) {
        this.address = address;
    }

    public LocalDateTime getUpdatedAt() {
        return updatedAt;
    }
}
