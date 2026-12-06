package pt.pastelariacrocante.dto;

import jakarta.validation.constraints.NotNull;

public record ActiveRequest(
        @NotNull(message = "Indique se o registo fica ativo.")
        Boolean active
) {
}
