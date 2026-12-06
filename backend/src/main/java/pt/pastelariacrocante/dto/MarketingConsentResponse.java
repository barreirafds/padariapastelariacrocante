package pt.pastelariacrocante.dto;

import pt.pastelariacrocante.entity.MarketingChannel;
import pt.pastelariacrocante.entity.MarketingConsent;

import java.time.LocalDateTime;

public record MarketingConsentResponse(
        Long id,
        Long customerId,
        MarketingChannel channel,
        boolean consentGranted,
        LocalDateTime consentDate,
        LocalDateTime revokedAt,
        String notes
) {
    public static MarketingConsentResponse from(MarketingConsent consent) {
        return new MarketingConsentResponse(
                consent.getId(),
                consent.getCustomer().getId(),
                consent.getChannel(),
                consent.isConsentGranted(),
                consent.getConsentDate(),
                consent.getRevokedAt(),
                consent.getNotes()
        );
    }
}
