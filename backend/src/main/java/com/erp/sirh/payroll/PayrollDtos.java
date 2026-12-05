package com.erp.sirh.payroll;

import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.PositiveOrZero;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;

public class PayrollDtos {

    public record GeneratePayslipRequest(
        @NotNull(message = "L'employé est obligatoire")
        Long employeeId,

        @NotNull(message = "Le mois est obligatoire")
        @Min(1) @Max(12)
        Integer periodMonth,

        @NotNull(message = "L'année est obligatoire")
        @Min(2020)
        Integer periodYear,

        @PositiveOrZero
        BigDecimal bonuses,

        @PositiveOrZero
        BigDecimal overtimePay,

        @PositiveOrZero
        BigDecimal otherDeductions
    ) {}

    public record PayslipResponse(
        Long id,
        Long employeeId,
        String employeeMatricule,
        String employeeFullName,
        Integer periodMonth,
        Integer periodYear,
        BigDecimal baseSalary,
        BigDecimal bonuses,
        BigDecimal overtimePay,
        BigDecimal grossSalary,
        BigDecimal cnssDeduction,
        BigDecimal amoDeduction,
        BigDecimal irTaxDeduction,
        BigDecimal otherDeductions,
        BigDecimal netSalary,
        PayslipStatus status,
        LocalDate paymentDate,
        LocalDateTime createdAt
    ) {}
}