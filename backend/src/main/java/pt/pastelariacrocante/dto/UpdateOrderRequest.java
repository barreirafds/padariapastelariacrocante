package pt.pastelariacrocante.dto;

import jakarta.validation.Valid;
import jakarta.validation.constraints.NotEmpty;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

import java.time.LocalDateTime;
import java.util.List;

public record UpdateOrderRequest(
        Long customerId,
        @Size(max = 180, message = "O nome do cliente é demasiado longo.")
        String customerName,
        @Size(max = 40, message = "O telefone é demasiado longo.")
        String customerPhone,
        @NotNull(message = "A data de levantamento é obrigatória.")
        LocalDateTime pickupAt,
        @Size(max = 2000, message = "As notas são demasiado longas.")
        String notes,
        @NotEmpty(message = "A encomenda tem de ter pelo menos uma linha.")
        List<@Valid OrderItemRequest> items,
        @NotNull(message = "A versão da encomenda é obrigatória.")
        Long version
) {
}
