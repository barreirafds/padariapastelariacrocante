package pt.pastelariacrocante.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;

public record ChangePasswordRequest(
        @NotBlank(message = "A palavra-passe atual é obrigatória.")
        String currentPassword,
        @NotBlank(message = "A nova palavra-passe é obrigatória.")
        @Pattern(regexp = "^(?=.*[A-Za-z])(?=.*\\d).{8,100}$", message = "A palavra-passe deve ter pelo menos 8 caracteres, incluindo letras e números.")
        String newPassword
) {
}
