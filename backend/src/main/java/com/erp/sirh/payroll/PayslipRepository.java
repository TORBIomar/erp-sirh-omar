package com.erp.sirh.payroll;

import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;
import java.util.Optional;

public interface PayslipRepository extends JpaRepository<Payslip, Long> {
    Optional<Payslip> findByEmployeeIdAndPeriodMonthAndPeriodYear(Long employeeId, Integer periodMonth, Integer periodYear);
    List<Payslip> findByEmployeeIdOrderByPeriodYearDescPeriodMonthDesc(Long employeeId);
    List<Payslip> findByPeriodYearAndPeriodMonthOrderByEmployeeIdAsc(Integer periodYear, Integer periodMonth);
}