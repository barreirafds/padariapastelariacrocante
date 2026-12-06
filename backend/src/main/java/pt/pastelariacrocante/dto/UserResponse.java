package pt.pastelariacrocante.dto;

import pt.pastelariacrocante.entity.AppUser;
import pt.pastelariacrocante.entity.Role;
import pt.pastelariacrocante.security.UserPrincipal;

import java.time.LocalDateTime;

public record UserResponse(
        Long id,
        String username,
        String name,
        String email,
        Role role,
        boolean active,
        LocalDateTime createdAt,
        LocalDateTime updatedAt
) {
    public static UserResponse from(AppUser user) {
        return new UserResponse(
                user.getId(),
                user.getUsername(),
                user.getName(),
                user.getEmail(),
                user.getRole(),
                user.isActive(),
                user.getCreatedAt(),
                user.getUpdatedAt()
        );
    }

    public static UserResponse from(UserPrincipal principal) {
        return new UserResponse(
                principal.getId(),
                principal.getUsername(),
                principal.getName(),
                principal.getEmail(),
                principal.getRole(),
                principal.isEnabled(),
                null,
                null
        );
    }
}
