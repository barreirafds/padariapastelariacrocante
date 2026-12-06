package pt.pastelariacrocante.dto;

import jakarta.validation.constraints.DecimalMax;
import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;
import pt.pastelariacrocante.validation.Nif;

import java.math.BigDecimal;

public record SettingsRequest(
        @NotBlank(message = "O nome do negócio é obrigatório.")
        @Size(max = 180, message = "O nome do negócio é demasiado longo.")
        String businessName,
        @Nif
        String nif,
        @Size(max = 40, message = "O telefone é demasiado longo.")
        String phone,
        @Size(max = 40, message = "O telemóvel é demasiado longo.")
        String mobile,
        @Size(max = 200, message = "O slogan é demasiado longo.")
        String slogan,
        @NotBlank(message = "O fuso horário é obrigatório.")
        @Size(max = 60, message = "O fuso horário é demasiado longo.")
        String timezone,
        @NotNull(message = "O limiar do sinal é obrigatório.")
        @DecimalMin(value = "0.00", message = "O limiar do sinal não pode ser negativo.")
        BigDecimal depositThreshold,
        @NotNull(message = "A percentagem do sinal é obrigatória.")
        @DecimalMin(value = "0.00", message = "A percentagem do sinal não pode ser negativa.")
        @DecimalMax(value = "100.00", message = "A percentagem do sinal não pode exceder 100.")
        BigDecimal depositPercentage,
        @NotNull(message = "Os minutos de atraso são obrigatórios.")
        @Min(value = 1, message = "Os minutos de atraso têm de ser pelo menos 1.")
        @Max(value = 1440, message = "Os minutos de atraso não podem exceder 1440.")
        Integer overdueMinutes,
        @Size(max = 300, message = "A morada é demasiado longa.")
        String address,
        @Pattern(regexp = "^$|^[^@\\s]+@[^@\\s]+\\.[^@\\s]+$", message = "Correio eletrónico inválido.")
        @Size(max = 180, message = "O correio eletrónico é demasiado longo.")
        String email,
        @Size(max = 500, message = "O endereço do logótipo é demasiado longo.")
        String logoUrl,
        @Size(max = 1000, message = "O rodapé do talão é demasiado longo.")
        String receiptFooter,
        @Pattern(regexp = "^$|^[A-Za-z0-9]{1,8}$", message = "O prefixo das encomendas só pode ter até 8 letras ou números.")
        String orderPrefix,
        @Pattern(regexp = "^$|^(?i)(A4|MM58|MM80)$", message = "O formato de impressão tem de ser A4, MM58 ou MM80.")
        String defaultPrintFormat,
        Boolean showLogoOnReceipt,
        Boolean seasonalOrdersEnabled,
        @Min(value = 1, message = "O mês inicial do período sazonal é inválido.")
        @Max(value = 12, message = "O mês inicial do período sazonal é inválido.")
        Integer seasonalStartMonth,
        @Min(value = 1, message = "O dia inicial do período sazonal é inválido.")
        @Max(value = 31, message = "O dia inicial do período sazonal é inválido.")
        Integer seasonalStartDay,
        @Min(value = 1, message = "O mês final do período sazonal é inválido.")
        @Max(value = 12, message = "O mês final do período sazonal é inválido.")
        Integer seasonalEndMonth,
        @Min(value = 1, message = "O dia final do período sazonal é inválido.")
        @Max(value = 31, message = "O dia final do período sazonal é inválido.")
        Integer seasonalEndDay
) {
}
