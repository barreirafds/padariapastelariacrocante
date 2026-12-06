package pt.pastelariacrocante.security;

import jakarta.servlet.http.HttpServletRequest;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import pt.pastelariacrocante.entity.Role;
import pt.pastelariacrocante.exception.BusinessException;

public final class SecurityUtils {

    private SecurityUtils() {
    }

    public static UserPrincipal requireUser() {
        Authentication authentication = SecurityContextHolder.getContext().getAuthentication();
        if (authentication == null || !(authentication.getPrincipal() instanceof UserPrincipal principal)) {
            throw new BusinessException(HttpStatus.UNAUTHORIZED, "Não autenticado.");
        }
        return principal;
    }

    public static boolean isAdmin() {
        return requireUser().getRole() == Role.ADMINISTRATOR;
    }

    public static String clientIp(HttpServletRequest request) {
        if (request == null || request.getRemoteAddr() == null || request.getRemoteAddr().isBlank()) {
            return "unknown";
        }
        return request.getRemoteAddr();
    }
}
