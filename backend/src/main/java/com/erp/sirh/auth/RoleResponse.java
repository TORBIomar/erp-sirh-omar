package com.erp.sirh.auth;

import java.util.List;

public record RoleResponse(
    String code,
    String label,
    String description,
    boolean systemRole,
    /** Pour un rôle personnalisé : rôles système hérités. Pour un rôle système : lui-même. */
    List<String> grantedRoles
) {}
