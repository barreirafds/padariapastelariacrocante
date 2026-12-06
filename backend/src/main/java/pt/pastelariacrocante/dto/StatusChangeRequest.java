package pt.pastelariacrocante.dto;

import jakarta.validation.constraints.NotNull;
import pt.pastelariacrocante.entity.OrderStatus;

public record StatusChangeRequest(
        @NotNull(message = "O estado é obrigatório.")
        OrderStatus status,
        @NotNull(message = "A versão da encomenda é obrigatória.")
        Long version
) {
}
