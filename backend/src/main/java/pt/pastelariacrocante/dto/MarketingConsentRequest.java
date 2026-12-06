package pt.pastelariacrocante.dto;

import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import pt.pastelariacrocante.entity.MarketingChannel;

public record MarketingConsentRequest(
        @NotNull(message = "O canal é obrigatório.")
        MarketingChannel channel,
        @NotNull(message = "Indique se o consentimento foi dado.")
        Boolean consentGranted,
        @Size(max = 500, message = "As notas são demasiado longas.")
        String notes
) {
}
