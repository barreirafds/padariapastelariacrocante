package pt.pastelariacrocante.service;

import org.junit.jupiter.api.Test;
import org.springframework.boot.ApplicationArguments;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import pt.pastelariacrocante.config.AdminBootstrap;
import pt.pastelariacrocante.config.AppProperties;
import pt.pastelariacrocante.entity.AppUser;
import pt.pastelariacrocante.entity.Role;
import pt.pastelariacrocante.repository.UserRepository;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

class AdminBootstrapTest {

    @Test
    void skipsWhenEnvironmentIsIncomplete() {
        UserRepository repository = mock(UserRepository.class);
        AdminBootstrap bootstrap = new AdminBootstrap(repository, new BCryptPasswordEncoder(), new AppProperties());

        bootstrap.run(mock(ApplicationArguments.class));

        verify(repository, never()).save(any());
    }

    @Test
    void createsBcryptAdministratorWhenMissing() {
        UserRepository repository = mock(UserRepository.class);
        when(repository.existsByUsername("admin")).thenReturn(false);
        when(repository.save(any(AppUser.class))).thenAnswer(invocation -> invocation.getArgument(0));
        AppProperties properties = new AppProperties();
        properties.getAdmin().setUsername("admin");
        properties.getAdmin().setPassword("Admin1234");
        properties.getAdmin().setName("Administrador");
        properties.getAdmin().setEmail("Admin@PastelariaCrocante.pt");
        BCryptPasswordEncoder encoder = new BCryptPasswordEncoder();
        AdminBootstrap bootstrap = new AdminBootstrap(repository, encoder, properties);

        bootstrap.run(mock(ApplicationArguments.class));

        var captor = org.mockito.ArgumentCaptor.forClass(AppUser.class);
        verify(repository).save(captor.capture());
        AppUser saved = captor.getValue();
        assertEquals("admin", saved.getUsername());
        assertEquals(Role.ADMINISTRATOR, saved.getRole());
        assertEquals("admin@pastelariacrocante.pt", saved.getEmail());
        assertTrue(saved.isActive());
        assertTrue(encoder.matches("Admin1234", saved.getPasswordHash()));
    }

    @Test
    void doesNotReplaceAnExistingAdministrator() {
        UserRepository repository = mock(UserRepository.class);
        when(repository.existsByUsername("admin")).thenReturn(true);
        AppProperties properties = new AppProperties();
        properties.getAdmin().setUsername("admin");
        properties.getAdmin().setPassword("Admin1234");
        properties.getAdmin().setName("Administrador");
        properties.getAdmin().setEmail("admin@pastelariacrocante.pt");
        AdminBootstrap bootstrap = new AdminBootstrap(repository, new BCryptPasswordEncoder(), properties);

        bootstrap.run(mock(ApplicationArguments.class));

        verify(repository, never()).save(any());
    }
}
