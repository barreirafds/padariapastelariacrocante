package pt.pastelariacrocante.integration;

import org.junit.jupiter.api.Test;
import org.springframework.http.MediaType;
import org.springframework.mock.web.MockHttpSession;
import org.springframework.test.web.servlet.MvcResult;

import jakarta.servlet.http.Cookie;

import static org.hamcrest.Matchers.nullValue;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertNotNull;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.csrf;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.cookie;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

class AuthIntegrationTest extends IntegrationTestSupport {

    @Test
    void csrfCookieIsReadableAndLoginCreatesASession() throws Exception {
        MvcResult csrfResult = mockMvc.perform(get("/api/auth/csrf"))
                .andExpect(status().isOk())
                .andExpect(cookie().exists("XSRF-TOKEN"))
                .andExpect(cookie().httpOnly("XSRF-TOKEN", false))
                .andExpect(jsonPath("$.headerName").value("X-XSRF-TOKEN"))
                .andReturn();
        Cookie csrfCookie = csrfResult.getResponse().getCookie("XSRF-TOKEN");
        assertNotNull(csrfCookie);
        assertFalse(csrfCookie.isHttpOnly());

        MvcResult login = mockMvc.perform(post("/api/auth/login")
                        .cookie(csrfCookie)
                        .header("X-XSRF-TOKEN", csrfCookie.getValue())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"username":"admin","password":"Admin1234"}
                                """))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.username").value("admin"))
                .andExpect(jsonPath("$.role").value("ADMINISTRATOR"))
                .andExpect(jsonPath("$.password").doesNotExist())
                .andReturn();
        assertNotNull(login.getRequest().getSession(false));
        assertNotNull(login.getRequest().getSession(false).getAttribute("SPRING_SECURITY_CONTEXT"));
    }

    @Test
    void loginWithoutCsrfIsRejected() throws Exception {
        mockMvc.perform(post("/api/auth/login")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"username":"admin","password":"Admin1234"}
                                """))
                .andExpect(status().isForbidden())
                .andExpect(jsonPath("$.message").value("Token CSRF em falta ou inválido."));
    }

    @Test
    void invalidCredentialsAndAnonymousAccessAreRejected() throws Exception {
        mockMvc.perform(post("/api/auth/login")
                        .with(csrf())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"username":"admin","password":"errada123"}
                                """))
                .andExpect(status().isUnauthorized())
                .andExpect(jsonPath("$.message").value("Credenciais inválidas."));

        mockMvc.perform(get("/api/auth/me"))
                .andExpect(status().isUnauthorized())
                .andExpect(jsonPath("$.message").value("Não autenticado."));
    }

    @Test
    void sessionCanReadProfileChangePasswordAndLogout() throws Exception {
        MockHttpSession admin = login(ADMIN_USERNAME, ADMIN_PASSWORD);
        String username = "rita" + System.nanoTime();
        mockMvc.perform(post("/api/users")
                        .session(admin)
                        .with(csrf())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"username":"%s","password":"Rita1234","name":"Rita Costa","email":"%s@pastelariacrocante.pt","role":"EMPLOYEE"}
                                """.formatted(username, username)))
                .andExpect(status().isCreated());

        MockHttpSession session = login(username, "Rita1234");
        mockMvc.perform(get("/api/auth/me").session(session))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.username").value(username));

        mockMvc.perform(post("/api/auth/password")
                        .session(session)
                        .with(csrf())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"currentPassword":"Rita1234","newPassword":"Rita5678"}
                                """))
                .andExpect(status().isNoContent());

        MockHttpSession renewed = login(username, "Rita5678");
        mockMvc.perform(post("/api/auth/logout").session(renewed).with(csrf()))
                .andExpect(status().isNoContent());
        mockMvc.perform(get("/api/auth/me").session(renewed))
                .andExpect(status().isUnauthorized());
    }

    @Test
    void employeeCannotManageUsersPricesReportsExportOrSettings() throws Exception {
        MockHttpSession employee = login(EMPLOYEE_USERNAME, EMPLOYEE_PASSWORD);
        long sonhos = productId("Sonhos");

        mockMvc.perform(get("/api/users").session(employee).with(csrf()))
                .andExpect(status().isForbidden());
        mockMvc.perform(get("/api/reports/sales").session(employee).param("from", "2026-12-01").param("to", "2026-12-06"))
                .andExpect(status().isForbidden());
        mockMvc.perform(get("/api/customers/export").session(employee))
                .andExpect(status().isForbidden());
        mockMvc.perform(put("/api/settings")
                        .session(employee)
                        .with(csrf())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"businessName":"Outra","timezone":"Europe/Lisbon","depositThreshold":50,"depositPercentage":50,"overdueMinutes":30}
                                """))
                .andExpect(status().isForbidden());
        mockMvc.perform(put("/api/products/" + sonhos)
                        .session(employee)
                        .with(csrf())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"name":"Sonhos","category":"Doces Tradicionais","pricingType":"HYBRID","unitPrice":2.00,"pricePerKg":30.00,"hybridThreshold":5,"active":true}
                                """))
                .andExpect(status().isForbidden());

        mockMvc.perform(get("/api/products").session(employee).param("q", "Sonhos"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.content[0].unitPrice").value(1.30));
        mockMvc.perform(get("/api/dashboard").session(employee))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.financials").value(nullValue()));
    }

    @Test
    void adminCanCreateActivateAndDeactivateUsers() throws Exception {
        MockHttpSession admin = login(ADMIN_USERNAME, ADMIN_PASSWORD);

        mockMvc.perform(post("/api/users")
                        .session(admin)
                        .with(csrf())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"username":"joao","password":"Joao1234","name":"João Pereira","email":"joao@pastelariacrocante.pt","role":"EMPLOYEE"}
                                """))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.role").value("EMPLOYEE"))
                .andExpect(jsonPath("$.active").value(true));

        long joaoId = userRepository.findByUsername("joao").orElseThrow().getId();
        mockMvc.perform(post("/api/users/" + joaoId + "/deactivate").session(admin).with(csrf()))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.active").value(false));

        mockMvc.perform(post("/api/auth/login")
                        .with(csrf())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"username":"joao","password":"Joao1234"}
                                """))
                .andExpect(status().isUnauthorized())
                .andExpect(jsonPath("$.message").value("A conta está desativada."));

        mockMvc.perform(post("/api/users/" + joaoId + "/activate").session(admin).with(csrf()))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.active").value(true));
    }

    @Test
    void loginIsRateLimitedPerIp() throws Exception {
        String body = """
                {"username":"admin","password":"errada123"}
                """;
        for (int attempt = 0; attempt < 5; attempt++) {
            mockMvc.perform(post("/api/auth/login")
                            .with(csrf())
                            .contentType(MediaType.APPLICATION_JSON)
                            .content(body))
                    .andExpect(status().isUnauthorized());
        }
        mockMvc.perform(post("/api/auth/login")
                        .with(csrf())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"username":"admin","password":"Admin1234"}
                                """))
                .andExpect(status().isTooManyRequests())
                .andExpect(jsonPath("$.message").value("Demasiadas tentativas de início de sessão. Tente novamente mais tarde."));
    }
}
