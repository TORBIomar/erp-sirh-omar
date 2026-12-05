package com.erp.sirh.department;

import java.time.LocalDateTime;

public record DepartmentResponse(
    Long id,
    String code,
    String name,
    String description,
    Long managerId,
    String managerFullName,
    LocalDateTime createdAt
) {}