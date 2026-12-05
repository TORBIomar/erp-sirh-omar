package com.erp.sirh.recruitment;

import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;

public interface JobApplicationRepository extends JpaRepository<JobApplication, Long> {
    List<JobApplication> findByJobOfferIdOrderByAppliedAtDesc(Long jobOfferId);
    boolean existsByJobOfferIdAndCandidateId(Long jobOfferId, Long candidateId);
}