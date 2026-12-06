package pt.pastelariacrocante.integration;

import com.fasterxml.jackson.databind.ObjectMapper;
import jakarta.servlet.Filter;
import org.junit.jupiter.api.BeforeEach;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.MediaType;
import org.springframework.mock.web.MockHttpSession;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.security.web.FilterChainProxy;
import org.springframework.security.web.csrf.CookieCsrfTokenRepository;
import org.springframework.security.web.csrf.CsrfFilter;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.util.ReflectionTestUtils;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.MvcResult;
import pt.pastelariacrocante.entity.AppUser;
import pt.pastelariacrocante.entity.Role;
import pt.pastelariacrocante.repository.ProductRepository;
import pt.pastelariacrocante.repository.UserRepository;
import pt.pastelariacrocante.security.LoginRateLimiter;

import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.csrf;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("test")
abstract class IntegrationTestSupport {

    static final String ADMIN_USERNAME = "admin";
    static final String ADMIN_PASSWORD = "Admin1234";
    static final String EMPLOYEE_USERNAME = "maria";
    static final String EMPLOYEE_PASSWORD = "Empregado1";

    @Autowired
    protected MockMvc mockMvc;

    @Autowired
    protected ObjectMapper objectMapper;

    @Autowired
    protected UserRepository userRepository;

    @Autowired
    protected ProductRepository productRepository;

    @Autowired
    protected PasswordEncoder passwordEncoder;

    @Autowired
    protected LoginRateLimiter loginRateLimiter;

    @Autowired
    private FilterChainProxy filterChainProxy;

    @BeforeEach
    void resetRateLimiterAndUsers() {
        restoreCookieCsrfRepository();
        loginRateLimiter.clear();
        ensureUser(ADMIN_USERNAME, ADMIN_PASSWORD, "Administrador", "admin@pastelariacrocante.pt", Role.ADMINISTRATOR);
        ensureUser(EMPLOYEE_USERNAME, EMPLOYEE_PASSWORD, "Maria Silva", "maria@pastelariacrocante.pt", Role.EMPLOYEE);
    }

    protected long productId(String name) {
        return productRepository.findByName(name).orElseThrow().getId();
    }

    protected MockHttpSession login(String username, String password) throws Exception {
        MvcResult result = mockMvc.perform(post("/api/auth/login")
                        .with(csrf())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"username":"%s","password":"%s"}
                                """.formatted(username, password)))
                .andExpect(status().isOk())
                .andReturn();
        return (MockHttpSession) result.getRequest().getSession(false);
    }

    /**
     * spring-security-test's {@code csrf()} post processor replaces the shared filter
     * repository with an in-memory session repository. Put the cookie repository back
     * so tests observe the same CSRF setup as the application.
     */
    private void restoreCookieCsrfRepository() {
        for (var chain : filterChainProxy.getFilterChains()) {
            for (Filter filter : chain.getFilters()) {
                if (filter instanceof CsrfFilter csrfFilter) {
                    Object current = ReflectionTestUtils.getField(csrfFilter, "tokenRepository");
                    if (!(current instanceof CookieCsrfTokenRepository)) {
                        CookieCsrfTokenRepository repository = CookieCsrfTokenRepository.withHttpOnlyFalse();
                        repository.setCookiePath("/");
                        repository.setCookieCustomizer(cookie -> cookie.sameSite("Lax").secure(false).httpOnly(false).path("/"));
                        ReflectionTestUtils.setField(csrfFilter, "tokenRepository", repository);
                    }
                }
            }
        }
    }

    private void ensureUser(String username, String password, String name, String email, Role role) {
        if (userRepository.existsByUsername(username)) {
            return;
        }
        AppUser user = new AppUser();
        user.setUsername(username);
        user.setPasswordHash(passwordEncoder.encode(password));
        user.setName(name);
        user.setEmail(email);
        user.setRole(role);
        user.setActive(true);
        userRepository.saveAndFlush(user);
    }
}
