package com.erp.sirh.recruitment;

import com.erp.sirh.recruitment.RecruitmentEnums.JobOfferStatus;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;

public interface JobOfferRepository extends JpaRepository<JobOffer, Long> {
    List<JobOffer> findByStatusOrderByPublishedAtDesc(JobOfferStatus status);
    long countByStatus(JobOfferStatus status);
}