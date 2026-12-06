package pt.pastelariacrocante.config;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.boot.ApplicationArguments;
import org.springframework.boot.ApplicationRunner;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Component;
import org.springframework.util.StringUtils;
import pt.pastelariacrocante.entity.AppUser;
import pt.pastelariacrocante.entity.Role;
import pt.pastelariacrocante.repository.UserRepository;

@Component
public class AdminBootstrap implements ApplicationRunner {

    private static final Logger log = LoggerFactory.getLogger(AdminBootstrap.class);

    private final UserRepository userRepository;
    private final PasswordEncoder passwordEncoder;
    private final AppProperties properties;

    public AdminBootstrap(UserRepository userRepository, PasswordEncoder passwordEncoder, AppProperties properties) {
        this.userRepository = userRepository;
        this.passwordEncoder = passwordEncoder;
        this.properties = properties;
    }

    @Override
    public void run(ApplicationArguments args) {
        AppProperties.Admin admin = properties.getAdmin();
        if (!StringUtils.hasText(admin.getUsername())
                || !StringUtils.hasText(admin.getPassword())
                || !StringUtils.hasText(admin.getName())
                || !StringUtils.hasText(admin.getEmail())) {
            log.info("Admin bootstrap skipped because ADMIN_USERNAME, ADMIN_PASSWORD, ADMIN_NAME and ADMIN_EMAIL are not all set");
            return;
        }
        String username = admin.getUsername().trim();
        if (userRepository.existsByUsername(username)) {
            log.info("Admin bootstrap skipped because user '{}' already exists", username);
            return;
        }
        AppUser user = new AppUser();
        user.setUsername(username);
        user.setPasswordHash(passwordEncoder.encode(admin.getPassword()));
        user.setName(admin.getName().trim());
        user.setEmail(admin.getEmail().trim().toLowerCase());
        user.setRole(Role.ADMINISTRATOR);
        user.setActive(true);
        userRepository.save(user);
        log.info("Bootstrapped administrator '{}'", username);
    }
}
