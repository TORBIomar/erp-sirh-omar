package com.erp.sirh.auth;

import java.time.LocalDateTime;
import java.util.List;

/**
 * Compte utilisateur tel qu'affiché dans l'écran d'administration,
 * avec l'employé éventuellement rattaché.
 */
public record UserAccountResponse(
    Long id,
    String email,
    boolean enabled,
    List<String> roles,
    LocalDateTime createdAt,
    Long employeeId,
    String employeeMatricule,
    String employeeName
) {}
