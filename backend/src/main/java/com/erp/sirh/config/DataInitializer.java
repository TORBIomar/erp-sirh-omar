package com.erp.sirh.config;

import com.erp.sirh.security.*;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.CommandLineRunner;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Component;

import java.security.SecureRandom;
import java.util.Base64;
import java.util.Set;

@Component
@RequiredArgsConstructor
@Slf4j
public class DataInitializer implements CommandLineRunner {

    private static final int MIN_PASSWORD_LENGTH = 8;

    private final UserRepository userRepository;
    private final RoleRepository roleRepository;
    private final PasswordEncoder passwordEncoder;

    @Value("${app.admin.email:admin@erp-sirh.ma}")
    private String adminEmail;

    @Value("${app.admin.password:}")
    private String adminPassword;

    @Override
    public void run(String... args) {
        if (userRepository.existsByEmail(adminEmail)) {
            return;
        }

        Role adminRole = roleRepository.findByName(RoleName.ROLE_ADMIN)
            .orElseThrow(() -> new IllegalStateException("ROLE_ADMIN absent de la base"));

        boolean generated = adminPassword == null || adminPassword.isBlank();
        String password = generated ? generatePassword() : adminPassword;
        if (!generated && password.length() < MIN_PASSWORD_LENGTH) {
            throw new IllegalStateException(
                "ADMIN_PASSWORD doit contenir au moins " + MIN_PASSWORD_LENGTH + " caractères");
        }

        User admin = User.builder()
            .email(adminEmail)
            .passwordHash(passwordEncoder.encode(password))
            .enabled(true)
            .roles(Set.of(adminRole))
            .build();
        userRepository.save(admin);

        if (generated) {
            log.warn("Compte administrateur initialisé : {} — mot de passe généré : {} "
                + "(affiché une seule fois ; définissez ADMIN_PASSWORD pour le choisir)", adminEmail, password);
        } else {
            log.info("Compte administrateur initialisé : {} (mot de passe fourni par ADMIN_PASSWORD)", adminEmail);
        }
    }

    private static String generatePassword() {
        byte[] bytes = new byte[18];
        new SecureRandom().nextBytes(bytes);
        return Base64.getUrlEncoder().withoutPadding().encodeToString(bytes);
    }
}
