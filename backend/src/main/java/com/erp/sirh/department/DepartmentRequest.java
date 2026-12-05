package com.erp.sirh.department;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

public record DepartmentRequest(
    @NotBlank(message = "Le code du département est obligatoire")
    @Size(max = 20)
    String code,

    @NotBlank(message = "Le nom du département est obligatoire")
    @Size(max = 100)
    String name,

    String description,
    Long managerId
) {}