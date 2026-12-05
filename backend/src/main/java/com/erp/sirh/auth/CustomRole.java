package com.erp.sirh.auth;

import com.erp.sirh.security.RoleName;
import jakarta.persistence.*;
import lombok.*;

import java.util.HashSet;
import java.util.Set;

@Entity
@Table(name = "custom_roles")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class CustomRole {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false, unique = true, length = 60)
    private String code;

    @Column(nullable = false, length = 120)
    private String label;

    @Column(length = 255)
    private String description;

    /**
     * Rôles système dont ce rôle hérite les permissions. Un utilisateur portant ce rôle
     * obtient ces autorités en plus du code du rôle lui-même.
     */
    @ElementCollection(fetch = FetchType.EAGER)
    @CollectionTable(name = "custom_role_permissions", joinColumns = @JoinColumn(name = "custom_role_id"))
    @Enumerated(EnumType.STRING)
    @Column(name = "role_name", nullable = false, length = 50)
    @Builder.Default
    private Set<RoleName> grantedRoles = new HashSet<>();
}
