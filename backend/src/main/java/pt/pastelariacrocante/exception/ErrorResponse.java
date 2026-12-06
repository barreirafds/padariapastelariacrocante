package pt.pastelariacrocante.exception;

import org.springframework.http.HttpStatus;
import pt.pastelariacrocante.util.TimeUtils;

import java.time.LocalDateTime;
import java.util.List;

public record ErrorResponse(
        LocalDateTime timestamp,
        int status,
        String error,
        String message,
        String path,
        List<FieldErrorItem> fieldErrors
) {

    public static ErrorResponse of(HttpStatus status, String message, String path, List<FieldErrorItem> fieldErrors) {
        return new ErrorResponse(
                TimeUtils.now(),
                status.value(),
                title(status),
                message,
                path,
                fieldErrors == null ? List.of() : fieldErrors
        );
    }

    private static String title(HttpStatus status) {
        return switch (status) {
            case BAD_REQUEST -> "Pedido inválido";
            case UNAUTHORIZED -> "Não autenticado";
            case FORBIDDEN -> "Proibido";
            case NOT_FOUND -> "Não encontrado";
            case CONFLICT -> "Conflito";
            case TOO_MANY_REQUESTS -> "Demasiados pedidos";
            default -> "Erro";
        };
    }
}
