package com.undec.acreditacion.infrastructure.config;

import com.undec.acreditacion.application.output.PasswordHasher;
import com.undec.acreditacion.application.output.RoleRepository;
import com.undec.acreditacion.application.output.UserRepository;
import com.undec.acreditacion.domain.entities.Role;
import com.undec.acreditacion.domain.entities.User;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.CommandLineRunner;
import org.springframework.context.annotation.Profile;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

import java.util.Optional;

@Component
@Profile("!test")
public class AdminBootstrapRunner implements CommandLineRunner {

    private static final Logger log = LoggerFactory.getLogger(AdminBootstrapRunner.class);
    private static final String ADMIN_ROLE_CODE = "AEA";
    private static final String SYSADMIN_ROLE_CODE = "ADMIN_SISTEMA";

    private final UserRepository userRepository;
    private final RoleRepository roleRepository;
    private final PasswordHasher passwordHasher;
    private final String adminEmail;
    private final String adminPassword;
    private final String sysAdminEmail;
    private final String sysAdminPassword;

    public AdminBootstrapRunner(
            UserRepository userRepository,
            RoleRepository roleRepository,
            PasswordHasher passwordHasher,
            String adminEmail,
            String adminPassword
    ) {
        this(userRepository, roleRepository, passwordHasher, adminEmail, adminPassword, null, null);
    }

    @org.springframework.beans.factory.annotation.Autowired
    public AdminBootstrapRunner(
            UserRepository userRepository,
            RoleRepository roleRepository,
            PasswordHasher passwordHasher,
            @Value("${security.admin.initial-email}") String adminEmail,
            @Value("${security.admin.initial-password}") String adminPassword,
            @Value("${security.sysadmin.initial-email:sysadmin@undec.edu.ar}") String sysAdminEmail,
            @Value("${security.sysadmin.initial-password:sysadmin123}") String sysAdminPassword
    ) {
        this.userRepository = userRepository;
        this.roleRepository = roleRepository;
        this.passwordHasher = passwordHasher;
        this.adminEmail = adminEmail;
        this.adminPassword = adminPassword;
        this.sysAdminEmail = sysAdminEmail;
        this.sysAdminPassword = sysAdminPassword;
    }

    @Override
    @Transactional
    public void run(String... args) {
        bootstrapUser("admin", adminEmail, adminPassword, ADMIN_ROLE_CODE);
        bootstrapUser("sysadmin", sysAdminEmail, sysAdminPassword, SYSADMIN_ROLE_CODE);
    }

    private void bootstrapUser(String username, String email, String rawPassword, String roleCode) {
        if (email == null || email.isBlank()) {
            return;
        }
        if (userRepository.findByEmail(email).isPresent()) {
            log.info("Bootstrap user '{}' ({}) already exists. Skipping.", email, roleCode);
            return;
        }

        Optional<Role> roleOpt = roleRepository.findByCode(roleCode);
        if (roleOpt.isEmpty()) {
            log.warn("Role '{}' not found in database. Ensure Flyway migrations have executed.", roleCode);
            return;
        }

        String passwordHash = passwordHasher.hash(rawPassword);
        User user = User.register(username, email, passwordHash);
        user.assignRole(roleOpt.get());

        userRepository.save(user);
        log.info("Initial user '{}' created successfully with role '{}'.", email, roleCode);
    }
}
