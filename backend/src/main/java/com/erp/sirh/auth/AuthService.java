package com.erp.sirh.auth;

import com.erp.sirh.common.ResourceNotFoundException;
import com.erp.sirh.employee.Employee;
import com.erp.sirh.employee.EmployeeRepository;
import com.erp.sirh.security.*;
import lombok.RequiredArgsConstructor;
import org.springframework.security.authentication.AuthenticationManager;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.Arrays;
import java.util.Comparator;
import java.util.HashSet;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.Set;
import java.util.stream.Collectors;
import java.util.stream.Stream;

@Service
@RequiredArgsConstructor
public class AuthService {

    private final UserRepository userRepository;
    private final RoleRepository roleRepository;
    private final PasswordEncoder passwordEncoder;
    private final JwtService jwtService;
    private final AuthenticationManager authenticationManager;
    private final CustomRoleRepository customRoleRepository;
    private final EmployeeRepository employeeRepository;

    public AuthResponse login(LoginRequest request) {
        authenticationManager.authenticate(
            new UsernamePasswordAuthenticationToken(request.email(), request.password())
        );

        User user = userRepository.findByEmail(request.email())
            .orElseThrow(() -> new ResourceNotFoundException("Utilisateur introuvable"));

        String token = jwtService.generateToken(user);
        // Rôles effectifs (y compris ceux hérités des rôles personnalisés) pour le filtrage côté UI
        List<String> roleNames = List.copyOf(user.effectiveRoleNames());

        return new AuthResponse(token, "Bearer", user.getId(), user.getEmail(), roleNames);
    }

    @Transactional
    public UserSummaryResponse createUser(CreateUserRequest request) {
        if (userRepository.existsByEmail(request.email())) {
            throw new IllegalArgumentException("Un compte existe déjà avec l'email : " + request.email());
        }

        Set<Role> systemRoles = new HashSet<>();
        Set<CustomRole> customRoles = new HashSet<>();
        for (String code : request.roles()) {
            String normalized = code == null ? "" : code.trim().toUpperCase();
            Optional<RoleName> systemName = Arrays.stream(RoleName.values())
                .filter(rn -> rn.name().equals(normalized))
                .findFirst();
            if (systemName.isPresent()) {
                systemRoles.add(roleRepository.findByName(systemName.get())
                    .orElseThrow(() -> new ResourceNotFoundException("Rôle introuvable : " + normalized)));
            } else {
                customRoles.add(customRoleRepository.findByCode(normalized)
                    .orElseThrow(() -> new ResourceNotFoundException("Rôle introuvable : " + code)));
            }
        }

        User user = User.builder()
            .email(request.email())
            .passwordHash(passwordEncoder.encode(request.password()))
            .enabled(true)
            .roles(systemRoles)
            .customRoles(customRoles)
            .build();

        User saved = userRepository.save(user);
        return toSummary(saved);
    }

    public UserSummaryResponse getCurrentUser(String email) {
        User user = userRepository.findByEmail(email)
            .orElseThrow(() -> new ResourceNotFoundException("Utilisateur introuvable"));
        return toSummary(user);
    }

    @Transactional(readOnly = true)
    public List<UserAccountResponse> getAllUsers() {
        Map<Long, Employee> employeesByUserId = employeeRepository.findByUserIsNotNull().stream()
            .collect(Collectors.toMap(e -> e.getUser().getId(), e -> e, (a, b) -> a));

        return userRepository.findAll().stream()
            .sorted(Comparator.comparing(User::getEmail, String.CASE_INSENSITIVE_ORDER))
            .map(user -> {
                Employee emp = employeesByUserId.get(user.getId());
                return new UserAccountResponse(
                    user.getId(),
                    user.getEmail(),
                    Boolean.TRUE.equals(user.getEnabled()),
                    Stream.concat(
                            user.getRoles().stream().map(r -> r.getName().name()),
                            user.getCustomRoles().stream().map(CustomRole::getCode))
                        .sorted().toList(),
                    user.getCreatedAt(),
                    emp != null ? emp.getId() : null,
                    emp != null ? emp.getMatricule() : null,
                    emp != null ? emp.getFirstName() + " " + emp.getLastName() : null
                );
            })
            .toList();
    }

    private UserSummaryResponse toSummary(User user) {
        // Rôles effectifs, comme au login, pour que le filtrage des menus tienne compte de l'héritage
        List<String> roleNames = List.copyOf(user.effectiveRoleNames());
        return new UserSummaryResponse(user.getId(), user.getEmail(), user.isEnabled(), roleNames);
    }

    public List<RoleResponse> getAllRoles() {
        List<RoleResponse> result = new java.util.ArrayList<>();
        for (RoleName rn : RoleName.values()) {
            String desc = switch (rn) {
                case ROLE_ADMIN -> "Accès total système et sécurité";
                case ROLE_HR_DIRECTOR -> "Supervision complète RH, paie et habilitations";
                case ROLE_HR_MANAGER -> "Gestion employés, contrats, recrutement et formations";
                case ROLE_PAYROLL_MANAGER -> "Génération et validation des bulletins de paie";
                case ROLE_MANAGER -> "Validation N+1 des congés et évaluations équipe";
                case ROLE_EMPLOYEE -> "Accès espace personnel, pointage, congés et bulletins";
            };
            result.add(new RoleResponse(rn.name(), rn.name().replace("ROLE_", "").replace("_", " "), desc, true, List.of(rn.name())));
        }
        customRoleRepository.findAll().stream()
            .sorted(java.util.Comparator.comparing(CustomRole::getCode))
            .forEach(cr -> result.add(toRoleResponse(cr)));
        return result;
    }

    @Transactional
    public RoleResponse createRole(CreateRoleRequest request) {
        String normalizedCode = request.code().trim().toUpperCase().replaceAll("[^A-Z0-9]+", "_").replaceAll("^_+|_+$", "");
        if (normalizedCode.isBlank()) {
            throw new IllegalArgumentException("Le code du rôle est invalide");
        }
        if (!normalizedCode.startsWith("ROLE_")) {
            normalizedCode = "ROLE_" + normalizedCode;
        }
        String finalCode = normalizedCode;

        boolean existsInEnum = java.util.Arrays.stream(RoleName.values()).anyMatch(rn -> rn.name().equals(finalCode));
        if (existsInEnum || customRoleRepository.existsByCode(finalCode)) {
            throw new IllegalArgumentException("Un rôle existe déjà avec le code : " + finalCode);
        }

        CustomRole saved = customRoleRepository.save(CustomRole.builder()
            .code(finalCode)
            .label(request.label().trim())
            .description(request.description() != null && !request.description().isBlank() ? request.description().trim() : null)
            .grantedRoles(new HashSet<>(request.grantedRoles()))
            .build());

        return toRoleResponse(saved);
    }

    private RoleResponse toRoleResponse(CustomRole role) {
        return new RoleResponse(
            role.getCode(),
            role.getLabel(),
            role.getDescription() != null ? role.getDescription() : "Rôle personnalisé créé par l'administrateur",
            false,
            role.getGrantedRoles().stream().map(Enum::name).sorted().toList()
        );
    }
}
