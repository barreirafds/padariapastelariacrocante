package pt.pastelariacrocante.dto;

import jakarta.validation.constraints.DecimalMax;
import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import pt.pastelariacrocante.entity.ProductionStatus;

import java.math.BigDecimal;

public record PrepareProductionRequest(
        @NotNull(message = "A quantidade preparada é obrigatória.")
        @DecimalMin(value = "0.000", message = "A quantidade preparada não pode ser negativa.")
        @DecimalMax(value = "100000", message = "A quantidade preparada é demasiado elevada.")
        BigDecimal preparedQuantity,
        @DecimalMin(value = "0.000", message = "O peso preparado não pode ser negativo.")
        @DecimalMax(value = "100000", message = "O peso preparado é demasiado elevado.")
        BigDecimal preparedWeight,
        @NotNull(message = "O estado de produção é obrigatório.")
        ProductionStatus status,
        @Size(max = 500, message = "As notas são demasiado longas.")
        String notes
) {
}
