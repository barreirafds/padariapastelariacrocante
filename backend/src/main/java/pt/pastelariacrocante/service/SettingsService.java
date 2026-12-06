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

import java.time.ZoneId;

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
        auditService.record(AuditAction.SETTINGS_UPDATED, "BusinessSettings", "1",
                "Definições atualizadas. Sinal a partir de " + settings.getDepositThreshold()
                        + " (" + settings.getDepositPercentage() + "%), atraso " + settings.getOverdueMinutes() + " min",
                ip, actor);
        return SettingsResponse.from(settings);
    }
}
