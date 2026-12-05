package com.erp.sirh.training;

import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;

public interface TrainingEnrollmentRepository extends JpaRepository<TrainingEnrollment, Long> {
    List<TrainingEnrollment> findByTrainingId(Long trainingId);
    List<TrainingEnrollment> findByEmployeeId(Long employeeId);
    boolean existsByTrainingIdAndEmployeeId(Long trainingId, Long employeeId);
    long countByTrainingId(Long trainingId);
}