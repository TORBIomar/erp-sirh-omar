package com.erp.sirh.auth;

import com.erp.sirh.security.RoleName;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotEmpty;
import jakarta.validation.constraints.Size;

import java.util.Set;

public record CreateRoleRequest(
    @NotBlank(message = "Le code du rôle est obligatoire")
    @Size(min = 2, max = 50, message = "Le code doit contenir entre 2 et 50 caractères")
    String code,

    @NotBlank(message = "Le libellé du rôle est obligatoire")
    @Size(min = 2, max = 120, message = "Le libellé doit contenir entre 2 et 120 caractères")
    String label,

    @Size(max = 255, message = "La description ne doit pas dépasser 255 caractères")
    String description,

    @NotEmpty(message = "Sélectionnez au moins une permission (rôle système hérité)")
    Set<RoleName> grantedRoles
) {}
