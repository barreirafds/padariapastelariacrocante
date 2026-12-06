package pt.pastelariacrocante.dto;

import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import pt.pastelariacrocante.entity.PricingType;

import java.math.BigDecimal;

public record ProductRequest(
        @NotBlank(message = "O nome é obrigatório.")
        @Size(max = 180, message = "O nome é demasiado longo.")
        String name,
        @NotBlank(message = "A categoria é obrigatória.")
        @Size(max = 120, message = "A categoria é demasiado longa.")
        String category,
        @NotNull(message = "O tipo de preço é obrigatório.")
        PricingType pricingType,
        @DecimalMin(value = "0.01", message = "O preço unitário tem de ser superior a zero.")
        BigDecimal unitPrice,
        @DecimalMin(value = "0.01", message = "O preço por quilograma tem de ser superior a zero.")
        BigDecimal pricePerKg,
        @Min(value = 1, message = "O limiar híbrido tem de ser pelo menos 1.")
        @Max(value = 1000, message = "O limiar híbrido é demasiado elevado.")
        Integer hybridThreshold,
        Boolean active,
        @Size(max = 1000, message = "A descrição é demasiado longa.")
        String description,
        @Size(max = 500, message = "O endereço da imagem é demasiado longo.")
        String imageUrl
) {
}
