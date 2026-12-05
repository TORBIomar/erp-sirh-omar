package com.erp.sirh.evaluation;

import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;

public interface EvaluationRepository extends JpaRepository<Evaluation, Long> {
    List<Evaluation> findByEmployeeIdOrderByReviewDateDesc(Long employeeId);
    List<Evaluation> findByEvaluatorIdOrderByReviewDateDesc(Long evaluatorId);
}