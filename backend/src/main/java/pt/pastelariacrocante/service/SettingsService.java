package pt.pastelariacrocante.service;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import pt.pastelariacrocante.dto.SettingsRequest;
import pt.pastelariacrocante.dto.SettingsResponse;
import pt.pastelariacrocante.entity.AuditAction;
import pt.pastelariacrocante.entity.BusinessSettings;
import pt.pastelariacrocante.exception.BusinessException;
import pt.pastelariacrocante.repository.BusinessSettingsRepository;
import pt.pastelariacrocante.security.UserPrincipal;
import pt.pastelariacrocante.util.MoneyUtils;
import pt.pastelariacrocante.util.TextUtils;
import pt.pastelariacrocante.validation.NifValidator;

import java.time.DateTimeException;
import java.time.MonthDay;
import java.time.ZoneId;
import java.util.Locale;

@Service
public class SettingsService {

    private final BusinessSettingsRepository repository;
    private final AuditService auditService;
    private final NifValidator nifValidator = new NifValidator();

    public SettingsService(BusinessSettingsRepository repository, AuditService auditService) {
        this.repository = repository;
        this.auditService = auditService;
    }

    @Transactional(readOnly = true)
    public SettingsResponse get() {
        return SettingsResponse.from(getEntity());
    }

    @Transactional(readOnly = true)
    public BusinessSettings getEntity() {
        return repository.findById(BusinessSettings.SINGLETON_ID)
                .orElseThrow(() -> new BusinessException("As definições do negócio não estão configuradas."));
    }

    @Transactional
    public SettingsResponse update(SettingsRequest request, UserPrincipal actor, String ip) {
        BusinessSettings settings = getEntity();
        String timezone = request.timezone().trim();
        try {
            ZoneId.of(timezone);
        } catch (Exception ex) {
            throw new BusinessException("Fuso horário inválido.");
        }
        String nif = TextUtils.blankToNull(request.nif());
        if (nif != null && !nifValidator.isValid(nif, null)) {
            throw new BusinessException("NIF inválido.");
        }
        settings.setBusinessName(request.businessName().trim());
        settings.setNif(nif);
        settings.setPhone(TextUtils.blankToNull(request.phone()));
        settings.setMobile(TextUtils.blankToNull(request.mobile()));
        settings.setSlogan(TextUtils.blankToNull(request.slogan()));
        settings.setTimezone(timezone);
        settings.setDepositThreshold(MoneyUtils.money(request.depositThreshold()));
        settings.setDepositPercentage(MoneyUtils.money(request.depositPercentage()));
        settings.setOverdueMinutes(request.overdueMinutes());
        settings.setAddress(TextUtils.blankToNull(request.address()));
        applyExtensions(settings, request);
        auditService.record(AuditAction.SETTINGS_UPDATED, "BusinessSettings", "1",
                "Definições atualizadas. Sinal a partir de " + settings.getDepositThreshold()
                        + " (" + settings.getDepositPercentage() + "%), atraso " + settings.getOverdueMinutes()
                        + " min. Prefixo " + settings.effectiveOrderPrefix()
                        + ", impressão " + settings.effectivePrintFormat(),
                ip, actor);
        return SettingsResponse.from(settings);
    }

    /**
     * New settings are optional on update so existing clients can keep sending the original payload.
     * A missing value keeps the stored one. A blank text resets that field to its default.
     */
    private void applyExtensions(BusinessSettings settings, SettingsRequest request) {
        if (request.email() != null) {
            String email = TextUtils.blankToNull(request.email());
            settings.setEmail(email == null ? null : email.toLowerCase(Locale.ROOT));
        }
        if (request.logoUrl() != null) {
            settings.setLogoUrl(TextUtils.blankToNull(request.logoUrl()));
        }
        if (request.receiptFooter() != null) {
            String footer = TextUtils.blankToNull(request.receiptFooter());
            settings.setReceiptFooter(footer == null ? BusinessSettings.DEFAULT_RECEIPT_FOOTER : footer);
        }
        if (request.orderPrefix() != null) {
            String prefix = TextUtils.blankToNull(request.orderPrefix());
            settings.setOrderPrefix(prefix == null
                    ? BusinessSettings.DEFAULT_ORDER_PREFIX
                    : prefix.toUpperCase(Locale.ROOT));
        }
        if (request.defaultPrintFormat() != null) {
            String format = TextUtils.blankToNull(request.defaultPrintFormat());
            settings.setDefaultPrintFormat(format == null
                    ? BusinessSettings.DEFAULT_PRINT_FORMAT
                    : format.toUpperCase(Locale.ROOT));
        }
        if (request.showLogoOnReceipt() != null) {
            settings.setShowLogoOnReceipt(request.showLogoOnReceipt());
        }
        if (request.seasonalOrdersEnabled() != null) {
            settings.setSeasonalOrdersEnabled(request.seasonalOrdersEnabled());
        }
        if (request.seasonalStartMonth() != null
                || request.seasonalStartDay() != null
                || request.seasonalEndMonth() != null
                || request.seasonalEndDay() != null) {
            int startMonth = request.seasonalStartMonth() != null
                    ? request.seasonalStartMonth() : settings.effectiveSeasonalStartMonth();
            int startDay = request.seasonalStartDay() != null
                    ? request.seasonalStartDay() : settings.effectiveSeasonalStartDay();
            int endMonth = request.seasonalEndMonth() != null
                    ? request.seasonalEndMonth() : settings.effectiveSeasonalEndMonth();
            int endDay = request.seasonalEndDay() != null
                    ? request.seasonalEndDay() : settings.effectiveSeasonalEndDay();
            try {
                MonthDay.of(startMonth, startDay);
                MonthDay.of(endMonth, endDay);
            } catch (DateTimeException ex) {
                throw new BusinessException("O período sazonal tem datas inválidas.");
            }
            settings.setSeasonalStartMonth(startMonth);
            settings.setSeasonalStartDay(startDay);
            settings.setSeasonalEndMonth(endMonth);
            settings.setSeasonalEndDay(endDay);
        }
    }
}
