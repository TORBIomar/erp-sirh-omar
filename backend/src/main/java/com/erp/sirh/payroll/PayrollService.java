package com.erp.sirh.payroll;

import com.erp.sirh.common.ResourceNotFoundException;
import com.erp.sirh.contract.Contract;
import com.erp.sirh.contract.ContractRepository;
import com.erp.sirh.contract.ContractStatus;
import com.erp.sirh.employee.Employee;
import com.erp.sirh.employee.EmployeeRepository;
import com.erp.sirh.payroll.PayrollDtos.*;
import com.erp.sirh.security.User;
import com.erp.sirh.security.UserRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.LocalDate;
import java.util.List;

@Service
@RequiredArgsConstructor
public class PayrollService {

    private final PayslipRepository payslipRepository;
    private final EmployeeRepository employeeRepository;
    private final ContractRepository contractRepository;
    private final UserRepository userRepository;

    @Transactional
    public PayslipResponse generatePayslip(GeneratePayslipRequest req, String generatorEmail) {
        if (payslipRepository.findByEmployeeIdAndPeriodMonthAndPeriodYear(
            req.employeeId(), req.periodMonth(), req.periodYear()).isPresent()) {
            throw new IllegalArgumentException("Un bulletin existe déjà pour cet employé sur cette période");
        }

        Employee emp = employeeRepository.findById(req.employeeId())
            .orElseThrow(() -> new ResourceNotFoundException("Employé introuvable : ID " + req.employeeId()));

        Contract activeContract = contractRepository.findFirstByEmployeeIdAndStatus(emp.getId(), ContractStatus.ACTIVE)
            .orElseThrow(() -> new IllegalArgumentException("Aucun contrat actif trouvé pour l'employé " + emp.getMatricule()));

        User generator = userRepository.findByEmail(generatorEmail).orElse(null);

        BigDecimal base = activeContract.getBaseSalary();
        BigDecimal bonuses = req.bonuses() != null ? req.bonuses() : BigDecimal.ZERO;
        BigDecimal overtime = req.overtimePay() != null ? req.overtimePay() : BigDecimal.ZERO;
        BigDecimal otherDed = req.otherDeductions() != null ? req.otherDeductions() : BigDecimal.ZERO;

        BigDecimal gross = base.add(bonuses).add(overtime);

        // Cotisations sociales Maroc : CNSS (4.48% plafonnée à 6000 MAD) & AMO (2.26%)
        BigDecimal cnssCeiling = new BigDecimal("6000.00");
        BigDecimal cnssBase = gross.min(cnssCeiling);
        BigDecimal cnss = cnssBase.multiply(new BigDecimal("0.0448")).setScale(2, RoundingMode.HALF_UP);
        BigDecimal amo = gross.multiply(new BigDecimal("0.0226")).setScale(2, RoundingMode.HALF_UP);

        // Calcul IR mensuel simplifié après abattement frais pro (20% plafonné à 2500 MAD)
        BigDecimal profExpenses = gross.multiply(new BigDecimal("0.20")).min(new BigDecimal("2500.00"));
        BigDecimal taxableIncome = gross.subtract(cnss).subtract(amo).subtract(profExpenses).max(BigDecimal.ZERO);
        BigDecimal ir = computeMonthlyIr(taxableIncome);

        BigDecimal net = gross.subtract(cnss).subtract(amo).subtract(ir).subtract(otherDed)
            .max(BigDecimal.ZERO)
            .setScale(2, RoundingMode.HALF_UP);

        Payslip payslip = Payslip.builder()
            .employee(emp)
            .periodMonth(req.periodMonth())
            .periodYear(req.periodYear())
            .baseSalary(base)
            .bonuses(bonuses)
            .overtimePay(overtime)
            .cnssDeduction(cnss)
            .amoDeduction(amo)
            .irTaxDeduction(ir)
            .otherDeductions(otherDed)
            .netSalary(net)
            .status(PayslipStatus.DRAFT)
            .generatedBy(generator)
            .build();

        return toResponse(payslipRepository.save(payslip));
    }

    @Transactional
    public PayslipResponse updateStatus(Long id, PayslipStatus status) {
        Payslip payslip = payslipRepository.findById(id)
            .orElseThrow(() -> new ResourceNotFoundException("Bulletin introuvable : ID " + id));
        payslip.setStatus(status);
        if (status == PayslipStatus.PAID && payslip.getPaymentDate() == null) {
            payslip.setPaymentDate(LocalDate.now());
        }
        return toResponse(payslipRepository.save(payslip));
    }

    @Transactional(readOnly = true)
    public List<PayslipResponse> getMyPayslips(String email) {
        Employee emp = employeeRepository.findByUserEmail(email)
            .orElseThrow(() -> new ResourceNotFoundException("Fiche employé introuvable pour : " + email));
        return payslipRepository.findByEmployeeIdOrderByPeriodYearDescPeriodMonthDesc(emp.getId()).stream()
            .map(this::toResponse)
            .toList();
    }

    @Transactional(readOnly = true)
    public List<PayslipResponse> getPayslips(Integer year, Integer month) {
        List<Payslip> list = (year != null && month != null)
            ? payslipRepository.findByPeriodYearAndPeriodMonthOrderByEmployeeIdAsc(year, month)
            : payslipRepository.findAll();
        return list.stream().map(this::toResponse).toList();
    }

    private BigDecimal computeMonthlyIr(BigDecimal taxable) {
        double t = taxable.doubleValue();
        double ir;
        if (t <= 2500.0) ir = 0.0;
        else if (t <= 4166.67) ir = t * 0.10 - 250.0;
        else if (t <= 5000.0) ir = t * 0.20 - 666.67;
        else if (t <= 6666.67) ir = t * 0.30 - 1166.67;
        else if (t <= 15000.0) ir = t * 0.34 - 1433.33;
        else ir = t * 0.38 - 2033.33;
        return BigDecimal.valueOf(Math.max(0.0, ir)).setScale(2, RoundingMode.HALF_UP);
    }

    private PayslipResponse toResponse(Payslip p) {
        BigDecimal gross = p.getBaseSalary().add(p.getBonuses()).add(p.getOvertimePay());
        return new PayslipResponse(
            p.getId(),
            p.getEmployee().getId(),
            p.getEmployee().getMatricule(),
            p.getEmployee().getFirstName() + " " + p.getEmployee().getLastName(),
            p.getPeriodMonth(),
            p.getPeriodYear(),
            p.getBaseSalary(),
            p.getBonuses(),
            p.getOvertimePay(),
            gross,
            p.getCnssDeduction(),
            p.getAmoDeduction(),
            p.getIrTaxDeduction(),
            p.getOtherDeductions(),
            p.getNetSalary(),
            p.getStatus(),
            p.getPaymentDate(),
            p.getCreatedAt()
        );
    }
}