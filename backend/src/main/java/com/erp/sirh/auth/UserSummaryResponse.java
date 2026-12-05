package com.erp.sirh.auth;

import java.util.List;

public record UserSummaryResponse(
    Long id,
    String email,
    boolean enabled,
    List<String> roles
) {}