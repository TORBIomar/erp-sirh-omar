package com.erp.sirh.employee;

import java.time.LocalDate;
import java.time.LocalDateTime;

public record EmployeeResponse(
    Long id,
    String matricule,
    Long userId,
    String workEmail,
    String firstName,
    String lastName,
    String cin,
    LocalDate dateOfBirth,
    Gender gender,
    String phone,
    String personalEmail,
    String address,
    LocalDate hireDate,
    EmployeeStatus status,
    Long departmentId,
    String departmentName,
    Long positionId,
    String positionTitle,
    Long managerId,
    String managerFullName,
    String cnssNumber,
    String bankRib,
    int dependents,
    LocalDateTime createdAt
) {}