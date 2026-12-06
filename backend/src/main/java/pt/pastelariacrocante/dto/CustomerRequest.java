package pt.pastelariacrocante.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;
import pt.pastelariacrocante.validation.Nif;

import java.time.LocalDate;

public record CustomerRequest(
        @NotBlank(message = "O nome é obrigatório.")
        @Size(max = 180, message = "O nome é demasiado longo.")
        String name,
        @Pattern(regexp = "^$|^[0-9+()\\s./-]{6,40}$", message = "Telefone inválido.")
        String phone,
        @Pattern(regexp = "^$|^[^@\\s]+@[^@\\s]+\\.[^@\\s]+$", message = "Correio eletrónico inválido.")
        @Size(max = 180, message = "O correio eletrónico é demasiado longo.")
        String email,
        @Nif
        String nif,
        @Size(max = 300, message = "A morada é demasiado longa.")
        String address,
        @Size(max = 1000, message = "As notas são demasiado longas.")
        String notes,
        Boolean active,
        LocalDate birthday
) {
}
