package pt.pastelariacrocante.dto;

import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import pt.pastelariacrocante.entity.Role;

public record UpdateUserRequest(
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
