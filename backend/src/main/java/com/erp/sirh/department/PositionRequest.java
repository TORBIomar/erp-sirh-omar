package com.erp.sirh.department;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.PositiveOrZero;
import jakarta.validation.constraints.Size;

import java.math.BigDecimal;

public record PositionRequest(
    @NotBlank(message = "Le code du poste est obligatoire")
    @Size(max = 20)
    String code,

    @NotBlank(message = "L'intitulé du poste est obligatoire")
    @Size(max = 100)
    String title,

    @NotNull(message = "Le département est obligatoire")
    Long departmentId,

    @PositiveOrZero(message = "Le salaire minimum doit être positif")
    BigDecimal baseSalaryMin,

    @PositiveOrZero(message = "Le salaire maximum doit être positif")
    BigDecimal baseSalaryMax,

    String description
) {}