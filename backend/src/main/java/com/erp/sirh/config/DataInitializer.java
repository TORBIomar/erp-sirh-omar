package com.erp.sirh.config;

import com.erp.sirh.security.*;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.boot.CommandLineRunner;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Component;

import java.util.Set;

@Component
@RequiredArgsConstructor
@Slf4j
public class DataInitializer implements CommandLineRunner {

    private final UserRepository userRepository;
    private final RoleRepository roleRepository;
    private final PasswordEncoder passwordEncoder;

    @Override
    public void run(String... args) {
        String adminEmail = "admin@erp-sirh.ma";
        if (!userRepository.existsByEmail(adminEmail)) {
            Role adminRole = roleRepository.findByName(RoleName.ROLE_ADMIN)
                .orElseThrow(() -> new IllegalStateException("ROLE_ADMIN absent de la base"));

            User admin = User.builder()
                .email(adminEmail)
                .passwordHash(passwordEncoder.encode("Admin@1234"))
                .enabled(true)
                .roles(Set.of(adminRole))
                .build();

            userRepository.save(admin);
            log.info("Compte administrateur initialisé : {} (mot de passe : Admin@1234)", adminEmail);
        }
    }
}