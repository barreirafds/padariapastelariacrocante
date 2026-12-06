package pt.pastelariacrocante.dto;

import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;
import pt.pastelariacrocante.entity.Role;

public record CreateUserRequest(
        @NotBlank(message = "O nome de utilizador é obrigatório.")
        @Pattern(regexp = "^[A-Za-z0-9._-]{3,60}$", message = "O nome de utilizador deve ter entre 3 e 60 caracteres (letras, números, ponto, _ ou -).")
        String username,
        @NotBlank(message = "A palavra-passe é obrigatória.")
        @Pattern(regexp = "^(?=.*[A-Za-z])(?=.*\\d).{8,100}$", message = "A palavra-passe deve ter pelo menos 8 caracteres, incluindo letras e números.")
        String password,
        @NotBlank(message = "O nome é obrigatório.")
        @Size(max = 150, message = "O nome é demasiado longo.")
        String name,
        @NotBlank(message = "O correio eletrónico é obrigatório.")
        @Email(message = "Correio eletrónico inválido.")
        @Size(max = 180, message = "O correio eletrónico é demasiado longo.")
        String email,
        @NotNull(message = "O perfil é obrigatório.")
        Role role
) {
}
