package com.erp.sirh.contract;

import com.erp.sirh.common.ResourceNotFoundException;
import com.erp.sirh.employee.Employee;
import com.erp.sirh.employee.EmployeeRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.util.List;

@Service
@RequiredArgsConstructor
public class ContractService {

    private final ContractRepository contractRepository;
    private final EmployeeRepository employeeRepository;

    @Transactional(readOnly = true)
    public List<ContractResponse> getAllContracts(Long employeeId) {
        List<Contract> list = (employeeId != null)
            ? contractRepository.findByEmployeeIdOrderByStartDateDesc(employeeId)
            : contractRepository.findAll();
        return list.stream().map(this::toResponse).toList();
    }

    @Transactional(readOnly = true)
    public List<ContractResponse> getMyContracts(String email) {
        Employee emp = employeeRepository.findByUserEmail(email)
            .orElseThrow(() -> new ResourceNotFoundException("Fiche employé introuvable pour : " + email));
        return contractRepository.findByEmployeeIdOrderByStartDateDesc(emp.getId()).stream()
            .map(this::toResponse)
            .toList();
    }

    @Transactional
    public ContractResponse createContract(ContractRequest request) {
        if (request.endDate() != null && request.endDate().isBefore(request.startDate())) {
            throw new IllegalArgumentException("La date de fin doit être postérieure ou égale à la date de début");
        }
        if (request.contractType() != ContractType.CDI && request.endDate() == null) {
            throw new IllegalArgumentException("Une date de fin est requise pour un contrat de type " + request.contractType());
        }

        Employee employee = employeeRepository.findById(request.employeeId())
            .orElseThrow(() -> new ResourceNotFoundException("Employé introuvable : ID " + request.employeeId()));

        ContractStatus targetStatus = request.status() != null ? request.status() : ContractStatus.ACTIVE;
        if (targetStatus == ContractStatus.ACTIVE) {
            contractRepository.findFirstByEmployeeIdAndStatus(employee.getId(), ContractStatus.ACTIVE)
                .ifPresent(existing -> {
                    existing.setStatus(ContractStatus.EXPIRED);
                    contractRepository.save(existing);
                });
        }

        Contract contract = Contract.builder()
            .employee(employee)
            .contractType(request.contractType())
            .startDate(request.startDate())
            .endDate(request.endDate())
            .baseSalary(request.baseSalary())
            .workingHoursPerWeek(request.workingHoursPerWeek() != null ? request.workingHoursPerWeek() : new BigDecimal("44.0"))
            .status(targetStatus)
            .documentUrl(request.documentUrl())
            .notes(request.notes())
            .build();

        return toResponse(contractRepository.save(contract));
    }

    @Transactional
    public ContractResponse updateStatus(Long id, ContractStatus status) {
        Contract contract = contractRepository.findById(id)
            .orElseThrow(() -> new ResourceNotFoundException("Contrat introuvable : ID " + id));
        contract.setStatus(status);
        return toResponse(contractRepository.save(contract));
    }

    private ContractResponse toResponse(Contract c) {
        return new ContractResponse(
            c.getId(),
            c.getEmployee().getId(),
            c.getEmployee().getMatricule(),
            c.getEmployee().getFirstName() + " " + c.getEmployee().getLastName(),
            c.getContractType(),
            c.getStartDate(),
            c.getEndDate(),
            c.getBaseSalary(),
            c.getWorkingHoursPerWeek(),
            c.getStatus(),
            c.getDocumentUrl(),
            c.getNotes(),
            c.getCreatedAt()
        );
    }
}