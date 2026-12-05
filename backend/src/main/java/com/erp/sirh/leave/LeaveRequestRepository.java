package com.erp.sirh.leave;

import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;

public interface LeaveRequestRepository extends JpaRepository<LeaveRequest, Long> {
    List<LeaveRequest> findByEmployeeIdOrderByCreatedAtDesc(Long employeeId);
    List<LeaveRequest> findByEmployeeManagerIdAndStatusOrderByCreatedAtDesc(Long managerId, LeaveStatus status);
    List<LeaveRequest> findByStatusOrderByCreatedAtDesc(LeaveStatus status);
}