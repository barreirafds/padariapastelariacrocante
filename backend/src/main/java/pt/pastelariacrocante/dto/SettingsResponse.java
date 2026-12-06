package pt.pastelariacrocante.dto;

import pt.pastelariacrocante.entity.BusinessSettings;

import java.math.BigDecimal;
import java.time.LocalDateTime;

public record SettingsResponse(
        String businessName,
        String nif,
        String phone,
        String mobile,
        String slogan,
        String timezone,
        BigDecimal depositThreshold,
        BigDecimal depositPercentage,
        Integer overdueMinutes,
        String address,
        String email,
        String logoUrl,
        String receiptFooter,
        String orderPrefix,
        String defaultPrintFormat,
        boolean showLogoOnReceipt,
        boolean seasonalOrdersEnabled,
        int seasonalStartMonth,
        int seasonalStartDay,
        int seasonalEndMonth,
        int seasonalEndDay,
        LocalDateTime updatedAt
) {
    public static SettingsResponse from(BusinessSettings settings) {
        return new SettingsResponse(
                settings.getBusinessName(),
                settings.getNif(),
                settings.getPhone(),
                settings.getMobile(),
                settings.getSlogan(),
                settings.getTimezone(),
                settings.getDepositThreshold(),
                settings.getDepositPercentage(),
                settings.getOverdueMinutes(),
                settings.getAddress(),
                settings.getEmail(),
                settings.getLogoUrl(),
                settings.effectiveReceiptFooter(),
                settings.effectiveOrderPrefix(),
                settings.effectivePrintFormat(),
                settings.effectiveShowLogoOnReceipt(),
                settings.effectiveSeasonalOrdersEnabled(),
                settings.effectiveSeasonalStartMonth(),
                settings.effectiveSeasonalStartDay(),
                settings.effectiveSeasonalEndMonth(),
                settings.effectiveSeasonalEndDay(),
                settings.getUpdatedAt()
        );
    }
}
