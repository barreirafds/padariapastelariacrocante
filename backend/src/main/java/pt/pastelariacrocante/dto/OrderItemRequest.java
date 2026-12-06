package pt.pastelariacrocante.dto;

import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

import java.math.BigDecimal;

public record OrderItemRequest(
        @NotNull(message = "O produto é obrigatório.")
        Long productId,
        @DecimalMin(value = "0.001", message = "A quantidade tem de ser superior a zero.")
        BigDecimal quantity,
        @DecimalMin(value = "0.001", message = "O peso tem de ser superior a zero.")
        BigDecimal weightKg,
        @DecimalMin(value = "0.001", message = "O peso final tem de ser superior a zero.")
        BigDecimal finalWeightKg,
        @Size(max = 500, message = "As notas da linha são demasiado longas.")
        String notes
) {
}
