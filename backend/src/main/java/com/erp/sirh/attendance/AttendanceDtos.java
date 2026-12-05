package com.erp.sirh.attendance;

import jakarta.validation.constraints.NotNull;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalTime;

public class AttendanceDtos {

    public record CheckInRequest(
        Long employeeId,
        AttendanceStatus status,
        String note
    ) {}

    public record CheckOutRequest(
        Long employeeId
    ) {}

    public record ManualAttendanceRequest(
        @NotNull(message = "L'employé est obligatoire")
        Long employeeId,

        @NotNull(message = "La date est obligatoire")
        LocalDate workDate,

        LocalTime checkIn,
        LocalTime checkOut,
        AttendanceStatus status,
        String note
    ) {}

    public record AttendanceResponse(
        Long id,
        Long employeeId,
        String employeeFullName,
        LocalDate workDate,
        LocalTime checkIn,
        LocalTime checkOut,
        BigDecimal workedHours,
        BigDecimal overtimeHours,
        AttendanceStatus status,
        String note
    ) {}
}