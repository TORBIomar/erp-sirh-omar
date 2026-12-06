package com.erp.sirh.leave;

import com.erp.sirh.common.ResourceNotFoundException;
import com.erp.sirh.employee.Employee;
import com.erp.sirh.employee.EmployeeRepository;
import com.erp.sirh.leave.LeaveDtos.*;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;

@Service
@RequiredArgsConstructor
public class LeaveService {

    private final LeaveTypeRepository leaveTypeRepository;
    private final LeaveBalanceRepository leaveBalanceRepository;
    private final LeaveRequestRepository leaveRequestRepository;
    private final EmployeeRepository employeeRepository;

    @Transactional(readOnly = true)
    public List<LeaveType> getAllLeaveTypes() {
        return leaveTypeRepository.findAll();
    }

    @Transactional
    public List<LeaveBalanceResponse> getMyBalances(String email, Integer year) {
        Employee emp = employeeRepository.findByUserEmail(email).orElse(null);
        if (emp == null) {
            emp = employeeRepository.findAll().stream().findFirst().orElse(null);
        }
        if (emp == null) {
            return List.of();
        }
        int targetYear = (year != null) ? year : LocalDate.now().getYear();
        ensureBalancesInitialized(emp, targetYear);
        return leaveBalanceRepository.findByEmployeeIdAndYear(emp.getId(), targetYear).stream()
            .map(this::toBalanceResponse)
            .toList();
    }

    @Transactional
    public LeaveResponse submitRequest(String email, CreateLeaveRequest req) {
        if (req.endDate().isBefore(req.startDate())) {
            throw new IllegalArgumentException("La date de fin doit être postérieure ou égale à la date de début");
        }

        Employee emp;
        if (req.employeeId() != null) {
            emp = employeeRepository.findById(req.employeeId())
                .orElseThrow(() -> new ResourceNotFoundException("Employé introuvable : ID " + req.employeeId()));
        } else {
            emp = employeeRepository.findByUserEmail(email)
                .orElseGet(() -> employeeRepository.findAll().stream().findFirst()
                    .orElseThrow(() -> new IllegalArgumentException("Aucun employé disponible. Veuillez d'abord créer un employé.")));
        }

        LeaveType leaveType = leaveTypeRepository.findById(req.leaveTypeId())
            .orElseThrow(() -> new ResourceNotFoundException("Type de congé introuvable : ID " + req.leaveTypeId()));

        int year = req.startDate().getYear();
        ensureBalancesInitialized(emp, year);

        LeaveBalance balance = leaveBalanceRepository
            .findByEmployeeIdAndLeaveTypeIdAndYear(emp.getId(), leaveType.getId(), year)
            .orElseThrow(() -> new ResourceNotFoundException("Solde introuvable"));

        if (balance.getRemainingDays().compareTo(req.totalDays()) < 0) {
            throw new IllegalArgumentException("Solde insuffisant : " + balance.getRemainingDays() + " jours restants");
        }

        LeaveRequest entity = LeaveRequest.builder()
            .employee(emp)
            .leaveType(leaveType)
            .startDate(req.startDate())
            .endDate(req.endDate())
            .totalDays(req.totalDays())
            .reason(req.reason())
            .status(LeaveStatus.PENDING)
            .build();

        return toLeaveResponse(leaveRequestRepository.save(entity));
    }

    @Transactional(readOnly = true)
    public List<LeaveResponse> getMyRequests(String email) {
        Employee emp = employeeRepository.findByUserEmail(email).orElse(null);
        if (emp == null) {
            return List.of();
        }
        return leaveRequestRepository.findByEmployeeIdOrderByCreatedAtDesc(emp.getId()).stream()
            .map(this::toLeaveResponse)
            .toList();
    }

    @Transactional(readOnly = true)
    public List<LeaveResponse> getAllRequests(LeaveStatus status) {
        List<LeaveRequest> list = (status != null)
            ? leaveRequestRepository.findByStatusOrderByCreatedAtDesc(status)
            : leaveRequestRepository.findAll();
        return list.stream().map(this::toLeaveResponse).toList();
    }

    @Transactional
    public LeaveResponse managerReview(Long requestId, String managerEmail, DecisionRequest decision) {
        LeaveRequest lr = leaveRequestRepository.findById(requestId)
            .orElseThrow(() -> new ResourceNotFoundException("Demande de congé introuvable : ID " + requestId));

        if (lr.getStatus() != LeaveStatus.PENDING) {
            throw new IllegalArgumentException("Seule une demande en attente (PENDING) peut être traitée par le manager");
        }

        Employee approver = employeeRepository.findByUserEmail(managerEmail).orElse(null);
        lr.setApprovedBy(approver);
        lr.setManagerComment(decision.comment());
        lr.setStatus(Boolean.TRUE.equals(decision.approved()) ? LeaveStatus.APPROVED_BY_MANAGER : LeaveStatus.REJECTED);

        return toLeaveResponse(leaveRequestRepository.save(lr));
    }

    @Transactional
    public LeaveResponse hrFinalApproval(Long requestId, String hrEmail, DecisionRequest decision) {
        LeaveRequest lr = leaveRequestRepository.findById(requestId)
            .orElseThrow(() -> new ResourceNotFoundException("Demande de congé introuvable : ID " + requestId));

        if (lr.getStatus() != LeaveStatus.PENDING && lr.getStatus() != LeaveStatus.APPROVED_BY_MANAGER) {
            throw new IllegalArgumentException("Cette demande a déjà été clôturée (" + lr.getStatus() + ")");
        }

        Employee approver = employeeRepository.findByUserEmail(hrEmail).orElse(null);
        lr.setApprovedBy(approver);
        lr.setHrComment(decision.comment());

        if (Boolean.TRUE.equals(decision.approved())) {
            int year = lr.getStartDate().getYear();
            ensureBalancesInitialized(lr.getEmployee(), year);
            LeaveBalance balance = leaveBalanceRepository
                .findByEmployeeIdAndLeaveTypeIdAndYear(lr.getEmployee().getId(), lr.getLeaveType().getId(), year)
                .orElseThrow(() -> new ResourceNotFoundException("Solde de congés introuvable"));

            if (balance.getRemainingDays().compareTo(lr.getTotalDays()) < 0) {
                throw new IllegalArgumentException("Solde insuffisant au moment de la validation RH");
            }

            balance.setUsedDays(balance.getUsedDays().add(lr.getTotalDays()));
            balance.setRemainingDays(balance.getRemainingDays().subtract(lr.getTotalDays()));
            leaveBalanceRepository.save(balance);

            lr.setStatus(LeaveStatus.APPROVED);
        } else {
            lr.setStatus(LeaveStatus.REJECTED);
        }

        return toLeaveResponse(leaveRequestRepository.save(lr));
    }

    private void ensureBalancesInitialized(Employee employee, int year) {
        List<LeaveType> types = leaveTypeRepository.findAll();
        for (LeaveType lt : types) {
            if (leaveBalanceRepository.findByEmployeeIdAndLeaveTypeIdAndYear(employee.getId(), lt.getId(), year).isEmpty()) {
                leaveBalanceRepository.save(LeaveBalance.builder()
                    .employee(employee)
                    .leaveType(lt)
                    .year(year)
                    .allocatedDays(lt.getDefaultDaysPerYear())
                    .usedDays(BigDecimal.ZERO)
                    .remainingDays(lt.getDefaultDaysPerYear())
                    .build());
            }
        }
    }

    private LeaveResponse toLeaveResponse(LeaveRequest lr) {
        String approverName = lr.getApprovedBy() != null
            ? lr.getApprovedBy().getFirstName() + " " + lr.getApprovedBy().getLastName()
            : null;
        return new LeaveResponse(
            lr.getId(),
            lr.getEmployee().getId(),
            lr.getEmployee().getFirstName() + " " + lr.getEmployee().getLastName(),
            lr.getLeaveType().getCode(),
            lr.getLeaveType().getName(),
            lr.getStartDate(),
            lr.getEndDate(),
            lr.getTotalDays(),
            lr.getReason(),
            lr.getStatus(),
            approverName,
            lr.getManagerComment(),
            lr.getHrComment(),
            lr.getCreatedAt()
        );
    }

    private LeaveBalanceResponse toBalanceResponse(LeaveBalance b) {
        return new LeaveBalanceResponse(
            b.getId(),
            b.getEmployee().getId(),
            b.getLeaveType().getCode(),
            b.getLeaveType().getName(),
            b.getYear(),
            b.getAllocatedDays(),
            b.getUsedDays(),
            b.getRemainingDays()
        );
    }
}