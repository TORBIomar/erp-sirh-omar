package com.erp.sirh.reporting;

import com.erp.sirh.attendance.AttendanceRepository;
import com.erp.sirh.contract.ContractRepository;
import com.erp.sirh.contract.ContractStatus;
import com.erp.sirh.department.DepartmentRepository;
import com.erp.sirh.employee.EmployeeRepository;
import com.erp.sirh.employee.EmployeeStatus;
import com.erp.sirh.leave.LeaveRequestRepository;
import com.erp.sirh.leave.LeaveStatus;
import com.erp.sirh.payroll.Payslip;
import com.erp.sirh.payroll.PayslipRepository;
import com.erp.sirh.recruitment.RecruitmentEnums.JobOfferStatus;
import com.erp.sirh.recruitment.JobOfferRepository;
import com.erp.sirh.training.TrainingRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;

@RestController
@RequestMapping("/api/reporting")
@RequiredArgsConstructor
public class ReportingController {

    private final EmployeeRepository employeeRepository;
    private final DepartmentRepository departmentRepository;
    private final ContractRepository contractRepository;
    private final LeaveRequestRepository leaveRequestRepository;
    private final AttendanceRepository attendanceRepository;
    private final PayslipRepository payslipRepository;
    private final JobOfferRepository jobOfferRepository;
    private final TrainingRepository trainingRepository;

    public record DepartmentHeadcount(
        String departmentCode,
        String departmentName,
        long employeeCount
    ) {}

    public record DashboardSummary(
        long totalEmployees,
        long activeEmployees,
        long totalDepartments,
        long pendingLeaveRequests,
        long todayAttendances,
        long openJobOffers,
        long totalTrainings,
        BigDecimal currentMonthNetPayroll,
        List<DepartmentHeadcount> headcountByDepartment
    ) {}

    @GetMapping("/dashboard")
    @PreAuthorize("hasAnyRole('ADMIN', 'HR_DIRECTOR', 'HR_MANAGER', 'PAYROLL_MANAGER', 'MANAGER')")
    @Transactional(readOnly = true)
    public DashboardSummary getDashboardSummary() {
        var allEmployees = employeeRepository.findAll();
        long activeCount = allEmployees.stream()
            .filter(e -> e.getStatus() == EmployeeStatus.ACTIVE)
            .count();

        LocalDate today = LocalDate.now();
        BigDecimal currentMonthPayroll = payslipRepository
            .findByPeriodYearAndPeriodMonthOrderByEmployeeIdAsc(today.getYear(), today.getMonthValue())
            .stream()
            .map(Payslip::getNetSalary)
            .reduce(BigDecimal.ZERO, BigDecimal::add);

        List<DepartmentHeadcount> byDept = departmentRepository.findAll().stream()
            .map(dept -> new DepartmentHeadcount(
                dept.getCode(),
                dept.getName(),
                employeeRepository.findByDepartmentId(dept.getId()).size()
            ))
            .toList();

        return new DashboardSummary(
            allEmployees.size(),
            activeCount,
            departmentRepository.count(),
            leaveRequestRepository.findByStatusOrderByCreatedAtDesc(LeaveStatus.PENDING).size(),
            attendanceRepository.findByWorkDateOrderByEmployeeIdAsc(today).size(),
            jobOfferRepository.countByStatus(JobOfferStatus.PUBLISHED),
            trainingRepository.count(),
            currentMonthPayroll,
            byDept
        );
    }
}