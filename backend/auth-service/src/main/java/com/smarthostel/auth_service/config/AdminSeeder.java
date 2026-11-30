package com.smarthostel.auth_service.config;

import com.smarthostel.auth_service.entity.User;
import com.smarthostel.auth_service.repository.UserRepository;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.CommandLineRunner;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Component;

import java.util.Optional;

/**
 * Makes sure a usable ADMIN account exists.
 *
 *  - no ADMIN in the database      -> creates the configured admin
 *  - app.admin.force-reset=true    -> the configured admin is created
 *                                     or REPAIRED (password, role ADMIN,
 *                                     enabled) on every startup
 *
 * It also prints what it found, so a login problem can be diagnosed
 * from the auth-service console.
 */
@Component
public class AdminSeeder implements CommandLineRunner {

    private static final Logger log =
            LoggerFactory.getLogger(AdminSeeder.class);

    private final UserRepository userRepository;
    private final PasswordEncoder passwordEncoder;

    @Value("${app.admin.username:admin}")
    private String username;

    @Value("${app.admin.email:admin@smarthostel.local}")
    private String email;

    @Value("${app.admin.password:Admin@123}")
    private String password;

    @Value("${app.admin.force-reset:false}")
    private boolean forceReset;

    public AdminSeeder(UserRepository userRepository,
                       PasswordEncoder passwordEncoder) {
        this.userRepository = userRepository;
        this.passwordEncoder = passwordEncoder;
    }

    @Override
    public void run(String... args) {

        // --- diagnostics: list every account with its state ---
        for (User u : userRepository.findAll()) {
            String pw = u.getPassword() == null ? "" : u.getPassword();
            boolean bcrypt = pw.startsWith("$2");
            log.info("[AUTH CHECK] user='{}' email='{}' role={} enabled={} passwordIsBCrypt={}",
                    u.getUsername(), u.getEmail(), u.getRole(),
                    u.getEnabled(), bcrypt);
            if (!bcrypt) {
                log.warn("[AUTH CHECK] user '{}' has a NON-BCrypt password, "
                        + "login will always fail for it. Reset its password.",
                        u.getUsername());
            }
        }

        Optional<User> existing = userRepository.findByUsername(username);

        if (existing.isPresent()) {
            if (forceReset) {
                User u = existing.get();
                u.setPassword(passwordEncoder.encode(password));
                u.setRole("ADMIN");
                u.setEnabled(true);
                userRepository.save(u);
                log.warn("ADMIN '{}' was RESET -> password: {}  "
                        + "(set app.admin.force-reset=false now)",
                        username, password);
            }
            return;
        }

        boolean adminExists = userRepository.findAll().stream()
                .anyMatch(u -> "ADMIN".equalsIgnoreCase(u.getRole()));

        if (adminExists && !forceReset) {
            log.warn("An ADMIN already exists, so '{}' was not created. "
                    + "Use that admin, or set app.admin.force-reset=true.",
                    username);
            return;
        }

        if (userRepository.existsByEmail(email)) {
            log.warn("Cannot create admin: email '{}' is already used by "
                    + "another user. Change app.admin.email.", email);
            return;
        }

        userRepository.save(
                User.builder()
                        .username(username)
                        .email(email)
                        .password(passwordEncoder.encode(password))
                        .role("ADMIN")
                        .enabled(true)
                        .build()
        );

        log.warn("Default ADMIN created -> username: {}  password: {}",
                username, password);
    }
}
