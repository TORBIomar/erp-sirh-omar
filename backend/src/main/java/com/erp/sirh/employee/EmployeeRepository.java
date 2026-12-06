package com.erp.sirh.employee;

import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;
import java.util.Optional;

public interface EmployeeRepository extends JpaRepository<Employee, Long> {
    Optional<Employee> findByMatricule(String matricule);
    Optional<Employee> findByUserEmail(String email);
    List<Employee> findByDepartmentId(Long departmentId);
    List<Employee> findByManagerId(Long managerId);
    boolean existsByMatricule(String matricule);
    boolean existsByCin(String cin);
    List<Employee> findByUserIsNotNull();
}