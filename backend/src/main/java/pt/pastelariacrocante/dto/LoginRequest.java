package pt.pastelariacrocante.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

public record LoginRequest(
        @NotBlank(message = "O nome de utilizador é obrigatório.")
        @Size(max = 60, message = "O nome de utilizador é demasiado longo.")
        String username,
        @NotBlank(message = "A palavra-passe é obrigatória.")
        @Size(max = 100, message = "A palavra-passe é demasiado longa.")
        String password
) {
}
