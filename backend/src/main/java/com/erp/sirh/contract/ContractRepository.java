package com.erp.sirh.contract;

import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;
import java.util.Optional;

public interface ContractRepository extends JpaRepository<Contract, Long> {
    List<Contract> findByEmployeeIdOrderByStartDateDesc(Long employeeId);
    Optional<Contract> findFirstByEmployeeIdAndStatus(Long employeeId, ContractStatus status);
}