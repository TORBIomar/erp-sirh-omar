package com.erp.sirh.auth;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

public record CreateRoleRequest(
    @NotBlank(message = "Le code du rôle est obligatoire")
    @Size(min = 2, max = 50, message = "Le code doit contenir entre 2 et 50 caractères")
    String code,

    @NotBlank(message = "Le libellé du rôle est obligatoire")
    @Size(min = 2, max = 120, message = "Le libellé doit contenir entre 2 et 120 caractères")
    String label,

    @Size(max = 255, message = "La description ne doit pas dépasser 255 caractères")
    String description
) {}