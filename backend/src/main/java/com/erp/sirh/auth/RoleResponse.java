package com.erp.sirh.auth;

public record RoleResponse(
    String code,
    String label,
    String description,
    boolean systemRole
) {}