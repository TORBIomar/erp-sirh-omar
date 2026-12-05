package com.erp.sirh.contract;

import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Positive;
import jakarta.validation.constraints.PositiveOrZero;

import java.math.BigDecimal;
import java.time.LocalDate;

public record ContractRequest(
    @NotNull(message = "L'employé est obligatoire")
    Long employeeId,

    @NotNull(message = "Le type de contrat est obligatoire")
    ContractType contractType,

    @NotNull(message = "La date de début est obligatoire")
    LocalDate startDate,

    LocalDate endDate,

    @NotNull(message = "Le salaire de base est obligatoire")
    @PositiveOrZero(message = "Le salaire de base doit être positif")
    BigDecimal baseSalary,

    @Positive(message = "Le volume horaire hebdomadaire doit être positif")
    BigDecimal workingHoursPerWeek,

    ContractStatus status,
    String documentUrl,
    String notes
) {}