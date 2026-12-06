package com.erp.sirh.attendance;

import com.erp.sirh.attendance.AttendanceDtos.*;
import com.erp.sirh.common.ResourceNotFoundException;
import com.erp.sirh.employee.Employee;
import com.erp.sirh.employee.EmployeeRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.Duration;
import java.time.LocalDate;
import java.time.LocalTime;
import java.util.List;

@Service
@RequiredArgsConstructor
public class AttendanceService {

    private final AttendanceRepository attendanceRepository;
    private final EmployeeRepository employeeRepository;

    @Transactional
    public AttendanceResponse checkIn(String email, CheckInRequest req) {
        Long targetEmployeeId = (req != null) ? req.employeeId() : null;
        Employee emp = resolveTargetEmployee(email, targetEmployeeId);
        LocalDate today = LocalDate.now();

        if (attendanceRepository.findByEmployeeIdAndWorkDate(emp.getId(), today).isPresent()) {
            throw new IllegalArgumentException("Pointage d'entrée déjà enregistré pour " + emp.getFirstName() + " " + emp.getLastName() + " aujourd'hui (" + today + ")");
        }

        LocalTime now = LocalTime.now().withNano(0);
        AttendanceStatus status = (req != null && req.status() != null)
            ? req.status()
            : (now.isAfter(LocalTime.of(9, 15)) ? AttendanceStatus.LATE : AttendanceStatus.PRESENT);

        Attendance attendance = Attendance.builder()
            .employee(emp)
            .workDate(today)
            .checkIn(now)
            .status(status)
            .note(req != null ? req.note() : null)
            .build();

        return toResponse(attendanceRepository.save(attendance));
    }

    @Transactional
    public AttendanceResponse checkOut(String email, CheckOutRequest req) {
        Long targetEmployeeId = (req != null) ? req.employeeId() : null;
        Employee emp = resolveTargetEmployee(email, targetEmployeeId);
        LocalDate today = LocalDate.now();

        Attendance attendance = attendanceRepository.findByEmployeeIdAndWorkDate(emp.getId(), today)
            .orElseThrow(() -> new IllegalArgumentException("Aucun pointage d'entrée trouvé aujourd'hui pour " + emp.getFirstName() + " " + emp.getLastName()));

        if (attendance.getCheckOut() != null) {
            throw new IllegalArgumentException("Pointage de sortie déjà enregistré à " + attendance.getCheckOut());
        }

        LocalTime now = LocalTime.now().withNano(0);
        attendance.setCheckOut(now);
        computeHours(attendance);

        return toResponse(attendanceRepository.save(attendance));
    }

    @Transactional
    public AttendanceResponse recordManual(ManualAttendanceRequest req) {
        Employee emp = employeeRepository.findById(req.employeeId())
            .orElseThrow(() -> new ResourceNotFoundException("Employé introuvable : ID " + req.employeeId()));

        Attendance attendance = attendanceRepository.findByEmployeeIdAndWorkDate(emp.getId(), req.workDate())
            .orElse(Attendance.builder().employee(emp).workDate(req.workDate()).build());

        attendance.setCheckIn(req.checkIn());
        attendance.setCheckOut(req.checkOut());
        attendance.setStatus(req.status() != null ? req.status() : AttendanceStatus.PRESENT);
        attendance.setNote(req.note());
        computeHours(attendance);

        return toResponse(attendanceRepository.save(attendance));
    }

    @Transactional(readOnly = true)
    public List<AttendanceResponse> getMyAttendances(String email) {
        Employee emp = employeeRepository.findByUserEmail(email).orElse(null);
        if (emp == null) {
            return List.of();
        }
        return attendanceRepository.findByEmployeeIdOrderByWorkDateDesc(emp.getId()).stream()
            .map(this::toResponse)
            .toList();
    }

    @Transactional(readOnly = true)
    public List<AttendanceResponse> getAttendancesByDate(LocalDate date) {
        LocalDate target = (date != null) ? date : LocalDate.now();
        return attendanceRepository.findByWorkDateOrderByEmployeeIdAsc(target).stream()
            .map(this::toResponse)
            .toList();
    }

    private void computeHours(Attendance att) {
        if (att.getCheckIn() != null && att.getCheckOut() != null && !att.getCheckOut().isBefore(att.getCheckIn())) {
            long minutes = Duration.between(att.getCheckIn(), att.getCheckOut()).toMinutes();
            BigDecimal hours = BigDecimal.valueOf(minutes)
                .divide(BigDecimal.valueOf(60), 2, RoundingMode.HALF_UP);
            att.setWorkedHours(hours);

            BigDecimal standardDay = new BigDecimal("8.00");
            att.setOvertimeHours(hours.compareTo(standardDay) > 0 ? hours.subtract(standardDay) : BigDecimal.ZERO);
        } else {
            att.setWorkedHours(BigDecimal.ZERO);
            att.setOvertimeHours(BigDecimal.ZERO);
        }
    }

    private Employee resolveTargetEmployee(String email, Long employeeId) {
        if (employeeId != null) {
            return employeeRepository.findById(employeeId)
                .orElseThrow(() -> new ResourceNotFoundException("Employé introuvable : ID " + employeeId));
        }
        return employeeRepository.findByUserEmail(email)
            .orElseGet(() -> employeeRepository.findAll().stream().findFirst()
                .orElseThrow(() -> new IllegalArgumentException("Aucun employé enregistré. Veuillez d'abord créer un employé.")));
    }

    private AttendanceResponse toResponse(Attendance a) {
        return new AttendanceResponse(
            a.getId(),
            a.getEmployee().getId(),
            a.getEmployee().getFirstName() + " " + a.getEmployee().getLastName(),
            a.getWorkDate(),
            a.getCheckIn(),
            a.getCheckOut(),
            a.getWorkedHours(),
            a.getOvertimeHours(),
            a.getStatus(),
            a.getNote()
        );
    }
}