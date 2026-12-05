package com.erp.sirh.department;

import java.math.BigDecimal;

public record PositionResponse(
    Long id,
    String code,
    String title,
    Long departmentId,
    String departmentName,
    BigDecimal baseSalaryMin,
    BigDecimal baseSalaryMax,
    String description
) {}