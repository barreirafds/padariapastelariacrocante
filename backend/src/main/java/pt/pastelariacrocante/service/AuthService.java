package pt.pastelariacrocante.service;

import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import jakarta.servlet.http.HttpSession;
import org.springframework.http.HttpStatus;
import org.springframework.security.authentication.AuthenticationManager;
import org.springframework.security.authentication.DisabledException;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.AuthenticationException;
import org.springframework.security.core.context.SecurityContext;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.security.web.context.SecurityContextRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import pt.pastelariacrocante.dto.ChangePasswordRequest;
import pt.pastelariacrocante.dto.LoginRequest;
import pt.pastelariacrocante.dto.UserResponse;
import pt.pastelariacrocante.entity.AppUser;
import pt.pastelariacrocante.entity.AuditAction;
import pt.pastelariacrocante.exception.BusinessException;
import pt.pastelariacrocante.exception.NotFoundException;
import pt.pastelariacrocante.repository.UserRepository;
import pt.pastelariacrocante.security.LoginRateLimiter;
import pt.pastelariacrocante.security.SecurityUtils;
import pt.pastelariacrocante.security.UserPrincipal;
import pt.pastelariacrocante.util.PasswordPolicy;

@Service
public class AuthService {

    private final AuthenticationManager authenticationManager;
    private final SecurityContextRepository securityContextRepository;
    private final LoginRateLimiter loginRateLimiter;
    private final AuditService auditService;
    private final UserRepository userRepository;
    private final PasswordEncoder passwordEncoder;

    public AuthService(AuthenticationManager authenticationManager,
                       SecurityContextRepository securityContextRepository,
                       LoginRateLimiter loginRateLimiter,
                       AuditService auditService,
                       UserRepository userRepository,
                       PasswordEncoder passwordEncoder) {
        this.authenticationManager = authenticationManager;
        this.securityContextRepository = securityContextRepository;
        this.loginRateLimiter = loginRateLimiter;
        this.auditService = auditService;
        this.userRepository = userRepository;
        this.passwordEncoder = passwordEncoder;
    }

    public UserResponse login(LoginRequest request, HttpServletRequest httpRequest, HttpServletResponse httpResponse) {
        String ip = SecurityUtils.clientIp(httpRequest);
        if (loginRateLimiter.isBlocked(ip)) {
            throw new BusinessException(HttpStatus.TOO_MANY_REQUESTS,
                    "Demasiadas tentativas de início de sessão. Tente novamente mais tarde.");
        }
        try {
            Authentication authentication = authenticationManager.authenticate(
                    UsernamePasswordAuthenticationToken.unauthenticated(request.username().trim(), request.password()));
            SecurityContext context = SecurityContextHolder.createEmptyContext();
            context.setAuthentication(authentication);
            SecurityContextHolder.setContext(context);
            securityContextRepository.saveContext(context, httpRequest, httpResponse);
            loginRateLimiter.reset(ip);
            UserPrincipal principal = (UserPrincipal) authentication.getPrincipal();
            auditService.record(AuditAction.LOGIN, "User", String.valueOf(principal.getId()), "Início de sessão", ip, principal);
            return UserResponse.from(principal);
        } catch (DisabledException ex) {
            loginRateLimiter.recordFailure(ip);
            auditService.record(AuditAction.LOGIN_FAILED, "User", null, "Conta desativada", ip, null);
            throw new BusinessException(HttpStatus.UNAUTHORIZED, "A conta está desativada.");
        } catch (AuthenticationException ex) {
            loginRateLimiter.recordFailure(ip);
            auditService.record(AuditAction.LOGIN_FAILED, "User", null, "Credenciais inválidas", ip, null);
            throw new BusinessException(HttpStatus.UNAUTHORIZED, "Credenciais inválidas.");
        }
    }

    public void logout(HttpServletRequest request) {
        UserPrincipal principal = SecurityUtils.requireUser();
        auditService.record(AuditAction.LOGOUT, "User", String.valueOf(principal.getId()), "Fim de sessão",
                SecurityUtils.clientIp(request), principal);
        SecurityContextHolder.clearContext();
        HttpSession session = request.getSession(false);
        if (session != null) {
            session.invalidate();
        }
    }

    @Transactional
    public void changePassword(ChangePasswordRequest request, HttpServletRequest httpRequest) {
        UserPrincipal principal = SecurityUtils.requireUser();
        AppUser user = userRepository.findById(principal.getId())
                .orElseThrow(() -> new NotFoundException("Utilizador não encontrado."));
        if (!passwordEncoder.matches(request.currentPassword(), user.getPasswordHash())) {
            throw new BusinessException("A palavra-passe atual está incorreta.");
        }
        if (passwordEncoder.matches(request.newPassword(), user.getPasswordHash())) {
            throw new BusinessException("A nova palavra-passe tem de ser diferente da atual.");
        }
        PasswordPolicy.requireValid(request.newPassword());
        user.setPasswordHash(passwordEncoder.encode(request.newPassword()));
        auditService.record(AuditAction.PASSWORD_CHANGED, "User", String.valueOf(user.getId()),
                "Palavra-passe alterada", SecurityUtils.clientIp(httpRequest), principal);
    }
}
