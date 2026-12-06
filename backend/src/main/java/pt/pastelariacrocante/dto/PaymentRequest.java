package pt.pastelariacrocante.dto;

import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import pt.pastelariacrocante.entity.PaymentMethod;

import java.math.BigDecimal;

public record PaymentRequest(
        @NotNull(message = "O valor é obrigatório.")
        @DecimalMin(value = "0.01", message = "O valor tem de ser superior a zero.")
        BigDecimal amount,
        @NotNull(message = "O método de pagamento é obrigatório.")
        PaymentMethod method,
        @Size(max = 500, message = "As notas são demasiado longas.")
        String notes,
        @NotNull(message = "A versão da encomenda é obrigatória.")
        Long version
) {
}
