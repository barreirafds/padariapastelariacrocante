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
import java.util.Locale;
import java.util.Set;

@Entity
@Table(name = "business_settings")
public class BusinessSettings {

    public static final long SINGLETON_ID = 1L;
    public static final String DEFAULT_RECEIPT_FOOTER = "Obrigado pela sua preferência!";
    public static final String DEFAULT_ORDER_PREFIX = "ENC";
    public static final String DEFAULT_PRINT_FORMAT = "MM80";
    public static final int DEFAULT_SEASONAL_START_MONTH = 12;
    public static final int DEFAULT_SEASONAL_START_DAY = 2;
    public static final int DEFAULT_SEASONAL_END_MONTH = 12;
    /** Through Boxing Day so Christmas Eve pickups stay in the seasonal window. */
    public static final int DEFAULT_SEASONAL_END_DAY = 26;

    private static final Set<String> PRINT_FORMATS = Set.of("A4", "MM58", "MM80");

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

    @Column(length = 180)
    private String email;

    @Column(name = "logo_url", length = 500)
    private String logoUrl;

    @Column(name = "receipt_footer", length = 1000)
    private String receiptFooter = DEFAULT_RECEIPT_FOOTER;

    @Column(name = "order_prefix", length = 20)
    private String orderPrefix = DEFAULT_ORDER_PREFIX;

    @Column(name = "default_print_format", length = 20)
    private String defaultPrintFormat = DEFAULT_PRINT_FORMAT;

    @Column(name = "show_logo_on_receipt")
    private Boolean showLogoOnReceipt = Boolean.TRUE;

    @Column(name = "seasonal_orders_enabled")
    private Boolean seasonalOrdersEnabled = Boolean.TRUE;

    @Column(name = "seasonal_start_month")
    private Integer seasonalStartMonth = DEFAULT_SEASONAL_START_MONTH;

    @Column(name = "seasonal_start_day")
    private Integer seasonalStartDay = DEFAULT_SEASONAL_START_DAY;

    @Column(name = "seasonal_end_month")
    private Integer seasonalEndMonth = DEFAULT_SEASONAL_END_MONTH;

    @Column(name = "seasonal_end_day")
    private Integer seasonalEndDay = DEFAULT_SEASONAL_END_DAY;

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

    public String getEmail() {
        return email;
    }

    public void setEmail(String email) {
        this.email = email;
    }

    public String getLogoUrl() {
        return logoUrl;
    }

    public void setLogoUrl(String logoUrl) {
        this.logoUrl = logoUrl;
    }

    public String getReceiptFooter() {
        return receiptFooter;
    }

    public void setReceiptFooter(String receiptFooter) {
        this.receiptFooter = receiptFooter;
    }

    public String getOrderPrefix() {
        return orderPrefix;
    }

    public void setOrderPrefix(String orderPrefix) {
        this.orderPrefix = orderPrefix;
    }

    public String getDefaultPrintFormat() {
        return defaultPrintFormat;
    }

    public void setDefaultPrintFormat(String defaultPrintFormat) {
        this.defaultPrintFormat = defaultPrintFormat;
    }

    public Boolean getShowLogoOnReceipt() {
        return showLogoOnReceipt;
    }

    public void setShowLogoOnReceipt(Boolean showLogoOnReceipt) {
        this.showLogoOnReceipt = showLogoOnReceipt;
    }

    public Boolean getSeasonalOrdersEnabled() {
        return seasonalOrdersEnabled;
    }

    public void setSeasonalOrdersEnabled(Boolean seasonalOrdersEnabled) {
        this.seasonalOrdersEnabled = seasonalOrdersEnabled;
    }

    public Integer getSeasonalStartMonth() {
        return seasonalStartMonth;
    }

    public void setSeasonalStartMonth(Integer seasonalStartMonth) {
        this.seasonalStartMonth = seasonalStartMonth;
    }

    public Integer getSeasonalStartDay() {
        return seasonalStartDay;
    }

    public void setSeasonalStartDay(Integer seasonalStartDay) {
        this.seasonalStartDay = seasonalStartDay;
    }

    public Integer getSeasonalEndMonth() {
        return seasonalEndMonth;
    }

    public void setSeasonalEndMonth(Integer seasonalEndMonth) {
        this.seasonalEndMonth = seasonalEndMonth;
    }

    public Integer getSeasonalEndDay() {
        return seasonalEndDay;
    }

    public void setSeasonalEndDay(Integer seasonalEndDay) {
        this.seasonalEndDay = seasonalEndDay;
    }

    public String effectiveReceiptFooter() {
        if (receiptFooter == null || receiptFooter.isBlank()) {
            return DEFAULT_RECEIPT_FOOTER;
        }
        return receiptFooter.trim();
    }

    public String effectiveOrderPrefix() {
        if (orderPrefix == null || orderPrefix.isBlank()) {
            return DEFAULT_ORDER_PREFIX;
        }
        String normalized = orderPrefix.trim().toUpperCase(Locale.ROOT);
        if (!normalized.matches("[A-Z0-9]{1,8}")) {
            return DEFAULT_ORDER_PREFIX;
        }
        return normalized;
    }

    public String effectivePrintFormat() {
        if (defaultPrintFormat == null || defaultPrintFormat.isBlank()) {
            return DEFAULT_PRINT_FORMAT;
        }
        String normalized = defaultPrintFormat.trim().toUpperCase(Locale.ROOT);
        return PRINT_FORMATS.contains(normalized) ? normalized : DEFAULT_PRINT_FORMAT;
    }

    public boolean effectiveShowLogoOnReceipt() {
        return showLogoOnReceipt == null || showLogoOnReceipt;
    }

    public boolean effectiveSeasonalOrdersEnabled() {
        return seasonalOrdersEnabled == null || seasonalOrdersEnabled;
    }

    public int effectiveSeasonalStartMonth() {
        return seasonalStartMonth == null ? DEFAULT_SEASONAL_START_MONTH : seasonalStartMonth;
    }

    public int effectiveSeasonalStartDay() {
        return seasonalStartDay == null ? DEFAULT_SEASONAL_START_DAY : seasonalStartDay;
    }

    public int effectiveSeasonalEndMonth() {
        return seasonalEndMonth == null ? DEFAULT_SEASONAL_END_MONTH : seasonalEndMonth;
    }

    public int effectiveSeasonalEndDay() {
        return seasonalEndDay == null ? DEFAULT_SEASONAL_END_DAY : seasonalEndDay;
    }

    public LocalDateTime getUpdatedAt() {
        return updatedAt;
    }
}
