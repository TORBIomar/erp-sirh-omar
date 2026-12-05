package com.erp.sirh.contract;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;

public record ContractResponse(
    Long id,
    Long employeeId,
    String employeeMatricule,
    String employeeFullName,
    ContractType contractType,
    LocalDate startDate,
    LocalDate endDate,
    BigDecimal baseSalary,
    BigDecimal workingHoursPerWeek,
    ContractStatus status,
    String documentUrl,
    String notes,
    LocalDateTime createdAt
) {}