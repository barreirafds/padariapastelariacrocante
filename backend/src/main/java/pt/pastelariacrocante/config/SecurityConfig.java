package pt.pastelariacrocante.config;

import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.http.HttpMethod;
import org.springframework.http.HttpStatus;
import org.springframework.security.authentication.AuthenticationManager;
import org.springframework.security.config.annotation.authentication.configuration.AuthenticationConfiguration;
import org.springframework.security.config.annotation.method.configuration.EnableMethodSecurity;
import org.springframework.security.config.annotation.web.builders.HttpSecurity;
import org.springframework.security.config.annotation.web.configurers.AbstractHttpConfigurer;
import org.springframework.security.config.http.SessionCreationPolicy;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.security.web.SecurityFilterChain;
import org.springframework.security.web.context.HttpSessionSecurityContextRepository;
import org.springframework.security.web.context.SecurityContextRepository;
import org.springframework.security.web.csrf.CookieCsrfTokenRepository;
import org.springframework.security.web.csrf.CsrfException;
import org.springframework.security.web.csrf.CsrfFilter;
import org.springframework.security.web.csrf.CsrfTokenRequestAttributeHandler;
import org.springframework.web.cors.CorsConfiguration;
import org.springframework.web.cors.CorsConfigurationSource;
import org.springframework.web.cors.UrlBasedCorsConfigurationSource;
import pt.pastelariacrocante.exception.ErrorWriter;
import pt.pastelariacrocante.security.CsrfCookieFilter;

import java.util.List;

@Configuration
@EnableMethodSecurity
public class SecurityConfig {

    private final AppProperties appProperties;

    public SecurityConfig(AppProperties appProperties) {
        this.appProperties = appProperties;
    }

    @Bean
    public PasswordEncoder passwordEncoder() {
        return new BCryptPasswordEncoder();
    }

    @Bean
    public AuthenticationManager authenticationManager(AuthenticationConfiguration configuration) throws Exception {
        return configuration.getAuthenticationManager();
    }

    @Bean
    public SecurityContextRepository securityContextRepository() {
        return new HttpSessionSecurityContextRepository();
    }

    @Bean
    public CorsConfigurationSource corsConfigurationSource() {
        CorsConfiguration configuration = new CorsConfiguration();
        configuration.setAllowedOrigins(appProperties.getCors().getAllowedOrigins());
        configuration.setAllowedMethods(List.of("GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"));
        configuration.setAllowedHeaders(List.of("*"));
        configuration.setAllowCredentials(true);
        configuration.setExposedHeaders(List.of("Content-Disposition"));
        configuration.setMaxAge(3600L);
        UrlBasedCorsConfigurationSource source = new UrlBasedCorsConfigurationSource();
        source.registerCorsConfiguration("/api/**", configuration);
        return source;
    }

    @Bean
    public SecurityFilterChain securityFilterChain(HttpSecurity http, SecurityContextRepository securityContextRepository)
            throws Exception {
        CookieCsrfTokenRepository csrfRepository = CookieCsrfTokenRepository.withHttpOnlyFalse();
        csrfRepository.setCookiePath("/");
        // Cross-origin SPA (e.g. Vercel → Render) needs SameSite=None; Secure.
        // Same-origin / proxied setups can keep Lax via env defaults.
        String csrfSameSite = System.getenv().getOrDefault("CSRF_COOKIE_SAME_SITE", "Lax");
        boolean csrfSecure = Boolean.parseBoolean(
                System.getenv().getOrDefault("CSRF_COOKIE_SECURE", "false"));
        csrfRepository.setCookieCustomizer(cookie ->
                cookie.sameSite(csrfSameSite).secure(csrfSecure).httpOnly(false).path("/"));

        CsrfTokenRequestAttributeHandler csrfHandler = new CsrfTokenRequestAttributeHandler();
        csrfHandler.setCsrfRequestAttributeName(null);

        http
                .cors(cors -> cors.configurationSource(corsConfigurationSource()))
                .csrf(csrf -> csrf
                        .csrfTokenRepository(csrfRepository)
                        .csrfTokenRequestHandler(csrfHandler))
                .securityContext(context -> context.securityContextRepository(securityContextRepository))
                .sessionManagement(session -> session.sessionCreationPolicy(SessionCreationPolicy.IF_REQUIRED))
                .exceptionHandling(handlers -> handlers
                        .authenticationEntryPoint((request, response, authException) ->
                                ErrorWriter.write(response, request, HttpStatus.UNAUTHORIZED, "Não autenticado."))
                        .accessDeniedHandler((request, response, accessDeniedException) -> {
                            String message = accessDeniedException instanceof CsrfException
                                    ? "Token CSRF em falta ou inválido."
                                    : "Não tem permissão para executar esta operação.";
                            ErrorWriter.write(response, request, HttpStatus.FORBIDDEN, message);
                        }))
                .authorizeHttpRequests(auth -> auth
                        .requestMatchers(HttpMethod.OPTIONS, "/**").permitAll()
                        .requestMatchers(HttpMethod.POST, "/api/auth/login").permitAll()
                        .requestMatchers(HttpMethod.GET, "/api/auth/csrf").permitAll()
                        .requestMatchers("/api/users", "/api/users/**").hasRole("ADMINISTRATOR")
                        .requestMatchers("/api/audit", "/api/audit/**").hasRole("ADMINISTRATOR")
                        .requestMatchers("/api/reports", "/api/reports/**").hasRole("ADMINISTRATOR")
                        .requestMatchers(HttpMethod.POST, "/api/products", "/api/products/**").hasRole("ADMINISTRATOR")
                        .requestMatchers(HttpMethod.PUT, "/api/products", "/api/products/**").hasRole("ADMINISTRATOR")
                        .requestMatchers(HttpMethod.PATCH, "/api/products", "/api/products/**").hasRole("ADMINISTRATOR")
                        .requestMatchers(HttpMethod.DELETE, "/api/products", "/api/products/**").hasRole("ADMINISTRATOR")
                        .requestMatchers(HttpMethod.GET, "/api/customers/export").hasRole("ADMINISTRATOR")
                        .requestMatchers(HttpMethod.GET, "/api/products/*/price-history").hasRole("ADMINISTRATOR")
                        .requestMatchers(HttpMethod.POST, "/api/customers/*/anonymize").hasRole("ADMINISTRATOR")
                        .requestMatchers(HttpMethod.PUT, "/api/settings", "/api/settings/**").hasRole("ADMINISTRATOR")
                        .requestMatchers(HttpMethod.PATCH, "/api/settings", "/api/settings/**").hasRole("ADMINISTRATOR")
                        .requestMatchers("/api/**").authenticated()
                        .anyRequest().denyAll())
                .formLogin(AbstractHttpConfigurer::disable)
                .httpBasic(AbstractHttpConfigurer::disable)
                .logout(AbstractHttpConfigurer::disable)
                .addFilterAfter(new CsrfCookieFilter(), CsrfFilter.class);
        return http.build();
    }
}
