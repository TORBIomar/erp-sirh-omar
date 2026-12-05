package com.erp.sirh.auth;

import com.erp.sirh.common.ResourceNotFoundException;
import com.erp.sirh.security.*;
import lombok.RequiredArgsConstructor;
import org.springframework.security.authentication.AuthenticationManager;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;
import java.util.Set;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
public class AuthService {

    private final UserRepository userRepository;
    private final RoleRepository roleRepository;
    private final PasswordEncoder passwordEncoder;
    private final JwtService jwtService;
    private final AuthenticationManager authenticationManager;

    public AuthResponse login(LoginRequest request) {
        authenticationManager.authenticate(
            new UsernamePasswordAuthenticationToken(request.email(), request.password())
        );

        User user = userRepository.findByEmail(request.email())
            .orElseThrow(() -> new ResourceNotFoundException("Utilisateur introuvable"));

        String token = jwtService.generateToken(user);
        List<String> roleNames = user.getRoles().stream()
            .map(r -> r.getName().name())
            .sorted()
            .toList();

        return new AuthResponse(token, "Bearer", user.getId(), user.getEmail(), roleNames);
    }

    @Transactional
    public UserSummaryResponse createUser(CreateUserRequest request) {
        if (userRepository.existsByEmail(request.email())) {
            throw new IllegalArgumentException("Un compte existe déjà avec l'email : " + request.email());
        }

        Set<Role> assignedRoles = request.roles().stream()
            .map(roleName -> roleRepository.findByName(roleName)
                .orElseThrow(() -> new ResourceNotFoundException("Rôle introuvable : " + roleName)))
            .collect(Collectors.toSet());

        User user = User.builder()
            .email(request.email())
            .passwordHash(passwordEncoder.encode(request.password()))
            .enabled(true)
            .roles(assignedRoles)
            .build();

        User saved = userRepository.save(user);
        return toSummary(saved);
    }

    public UserSummaryResponse getCurrentUser(String email) {
        User user = userRepository.findByEmail(email)
            .orElseThrow(() -> new ResourceNotFoundException("Utilisateur introuvable"));
        return toSummary(user);
    }

    private UserSummaryResponse toSummary(User user) {
        List<String> roleNames = user.getRoles().stream()
            .map(r -> r.getName().name())
            .sorted()
            .toList();
        return new UserSummaryResponse(user.getId(), user.getEmail(), user.isEnabled(), roleNames);
    }
}