package pt.pastelariacrocante.service;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import pt.pastelariacrocante.dto.CreateUserRequest;
import pt.pastelariacrocante.dto.PageResponse;
import pt.pastelariacrocante.dto.ResetPasswordRequest;
import pt.pastelariacrocante.dto.UpdateUserRequest;
import pt.pastelariacrocante.dto.UserResponse;
import pt.pastelariacrocante.entity.AppUser;
import pt.pastelariacrocante.entity.AuditAction;
import pt.pastelariacrocante.entity.Role;
import pt.pastelariacrocante.exception.BusinessException;
import pt.pastelariacrocante.exception.NotFoundException;
import pt.pastelariacrocante.repository.UserRepository;
import pt.pastelariacrocante.security.UserPrincipal;
import pt.pastelariacrocante.util.PasswordPolicy;

@Service
public class UserService {

    private final UserRepository userRepository;
    private final PasswordEncoder passwordEncoder;
    private final AuditService auditService;

    public UserService(UserRepository userRepository, PasswordEncoder passwordEncoder, AuditService auditService) {
        this.userRepository = userRepository;
        this.passwordEncoder = passwordEncoder;
        this.auditService = auditService;
    }

    @Transactional(readOnly = true)
    public PageResponse<UserResponse> list(Pageable pageable) {
        Page<UserResponse> page = userRepository.findAllByOrderByUsernameAsc(pageable).map(UserResponse::from);
        return PageResponse.of(page);
    }

    @Transactional(readOnly = true)
    public UserResponse get(Long id) {
        return UserResponse.from(find(id));
    }

    @Transactional
    public UserResponse create(CreateUserRequest request, UserPrincipal actor, String ip) {
        String username = request.username().trim();
        String email = request.email().trim().toLowerCase();
        if (userRepository.existsByUsername(username)) {
            throw new BusinessException("Já existe um utilizador com esse nome.");
        }
        if (userRepository.existsByEmailIgnoreCase(email)) {
            throw new BusinessException("Já existe um utilizador com esse correio eletrónico.");
        }
        PasswordPolicy.requireValid(request.password());
        AppUser user = new AppUser();
        user.setUsername(username);
        user.setPasswordHash(passwordEncoder.encode(request.password()));
        user.setName(request.name().trim());
        user.setEmail(email);
        user.setRole(request.role());
        user.setActive(true);
        AppUser saved = userRepository.save(user);
        auditService.record(AuditAction.USER_CREATED, "User", String.valueOf(saved.getId()),
                "Criado " + saved.getUsername() + " (" + saved.getRole() + ")", ip, actor);
        return UserResponse.from(saved);
    }

    @Transactional
    public UserResponse update(Long id, UpdateUserRequest request, UserPrincipal actor, String ip) {
        AppUser user = find(id);
        if (user.getId().equals(actor.getId()) && request.role() != user.getRole()) {
            throw new BusinessException("Não pode alterar o seu próprio perfil.");
        }
        if (user.getRole() == Role.ADMINISTRATOR && request.role() != Role.ADMINISTRATOR) {
            ensureAnotherActiveAdmin(user);
        }
        String email = request.email().trim().toLowerCase();
        if (userRepository.existsByEmailIgnoreCaseAndIdNot(email, user.getId())) {
            throw new BusinessException("Já existe um utilizador com esse correio eletrónico.");
        }
        user.setName(request.name().trim());
        user.setEmail(email);
        user.setRole(request.role());
        auditService.record(AuditAction.USER_UPDATED, "User", String.valueOf(user.getId()),
                "Atualizado " + user.getUsername(), ip, actor);
        return UserResponse.from(user);
    }

    @Transactional
    public UserResponse activate(Long id, UserPrincipal actor, String ip) {
        AppUser user = find(id);
        user.setActive(true);
        auditService.record(AuditAction.USER_ACTIVATED, "User", String.valueOf(user.getId()),
                "Ativado " + user.getUsername(), ip, actor);
        return UserResponse.from(user);
    }

    @Transactional
    public UserResponse deactivate(Long id, UserPrincipal actor, String ip) {
        AppUser user = find(id);
        if (user.getId().equals(actor.getId())) {
            throw new BusinessException("Não pode desativar a sua própria conta.");
        }
        if (user.getRole() == Role.ADMINISTRATOR) {
            ensureAnotherActiveAdmin(user);
        }
        user.setActive(false);
        auditService.record(AuditAction.USER_DEACTIVATED, "User", String.valueOf(user.getId()),
                "Desativado " + user.getUsername(), ip, actor);
        return UserResponse.from(user);
    }

    @Transactional
    public void resetPassword(Long id, ResetPasswordRequest request, UserPrincipal actor, String ip) {
        AppUser user = find(id);
        if (user.getId().equals(actor.getId())) {
            throw new BusinessException("Utilize a alteração de palavra-passe para a sua conta.");
        }
        PasswordPolicy.requireValid(request.newPassword());
        user.setPasswordHash(passwordEncoder.encode(request.newPassword()));
        auditService.record(AuditAction.PASSWORD_RESET, "User", String.valueOf(user.getId()),
                "Palavra-passe reposta por administrador", ip, actor);
    }

    private void ensureAnotherActiveAdmin(AppUser user) {
        long activeAdmins = userRepository.countByRoleAndActiveTrue(Role.ADMINISTRATOR);
        if (user.isActive() && user.getRole() == Role.ADMINISTRATOR && activeAdmins <= 1) {
            throw new BusinessException("Tem de existir pelo menos um administrador ativo.");
        }
    }

    private AppUser find(Long id) {
        return userRepository.findById(id).orElseThrow(() -> new NotFoundException("Utilizador não encontrado."));
    }
}
