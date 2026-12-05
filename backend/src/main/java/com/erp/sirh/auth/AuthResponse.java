package com.erp.sirh.auth;

import java.util.List;

public record AuthResponse(
    String token,
    String type,
    Long userId,
    String email,
    List<String> roles
) {}