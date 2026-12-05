package com.erp.sirh.recruitment;

import com.erp.sirh.common.ResourceNotFoundException;
import com.erp.sirh.department.DepartmentRepository;
import com.erp.sirh.department.PositionRepository;
import com.erp.sirh.recruitment.RecruitmentDtos.*;
import com.erp.sirh.recruitment.RecruitmentEnums.*;
import com.erp.sirh.security.UserRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.util.List;

@Service
@RequiredArgsConstructor
public class RecruitmentService {

    private final JobOfferRepository jobOfferRepository;
    private final CandidateRepository candidateRepository;
    private final JobApplicationRepository jobApplicationRepository;
    private final DepartmentRepository departmentRepository;
    private final PositionRepository positionRepository;
    private final UserRepository userRepository;

    @Transactional(readOnly = true)
    public List<JobOfferResponse> getAllOffers(JobOfferStatus status) {
        List<JobOffer> list = (status != null)
            ? jobOfferRepository.findByStatusOrderByPublishedAtDesc(status)
            : jobOfferRepository.findAll();
        return list.stream().map(this::toOfferResponse).toList();
    }

    @Transactional
    public JobOfferResponse createOffer(JobOfferRequest req, String creatorEmail) {
        JobOfferStatus status = req.status() != null ? req.status() : JobOfferStatus.DRAFT;
        JobOffer offer = JobOffer.builder()
            .title(req.title().trim())
            .department(req.departmentId() != null ? departmentRepository.findById(req.departmentId()).orElse(null) : null)
            .position(req.positionId() != null ? positionRepository.findById(req.positionId()).orElse(null) : null)
            .description(req.description())
            .requirements(req.requirements())
            .contractType(req.contractType())
            .location(req.location())
            .salaryRange(req.salaryRange())
            .status(status)
            .publishedAt(status == JobOfferStatus.PUBLISHED ? LocalDateTime.now() : null)
            .closingDate(req.closingDate())
            .createdBy(userRepository.findByEmail(creatorEmail).orElse(null))
            .build();
        return toOfferResponse(jobOfferRepository.save(offer));
    }

    @Transactional
    public JobOfferResponse publishOffer(Long id) {
        JobOffer offer = jobOfferRepository.findById(id)
            .orElseThrow(() -> new ResourceNotFoundException("Offre introuvable : ID " + id));
        offer.setStatus(JobOfferStatus.PUBLISHED);
        if (offer.getPublishedAt() == null) {
            offer.setPublishedAt(LocalDateTime.now());
        }
        return toOfferResponse(jobOfferRepository.save(offer));
    }

    @Transactional
    public JobApplicationResponse submitApplication(ApplyRequest req) {
        JobOffer offer = jobOfferRepository.findById(req.jobOfferId())
            .orElseThrow(() -> new ResourceNotFoundException("Offre introuvable : ID " + req.jobOfferId()));

        Candidate candidate = candidateRepository.findByEmail(req.email().trim().toLowerCase())
            .orElseGet(() -> candidateRepository.save(Candidate.builder()
                .firstName(req.firstName().trim())
                .lastName(req.lastName().trim())
                .email(req.email().trim().toLowerCase())
                .phone(req.phone())
                .cvUrl(req.cvUrl())
                .linkedinUrl(req.linkedinUrl())
                .skills(req.skills())
                .build()));

        if (jobApplicationRepository.existsByJobOfferIdAndCandidateId(offer.getId(), candidate.getId())) {
            throw new IllegalArgumentException("Ce candidat a déjà postulé à cette offre");
        }

        JobApplication app = JobApplication.builder()
            .jobOffer(offer)
            .candidate(candidate)
            .status(ApplicationStatus.NEW)
            .build();

        return toAppResponse(jobApplicationRepository.save(app));
    }

    @Transactional(readOnly = true)
    public List<JobApplicationResponse> getApplicationsForOffer(Long offerId) {
        return jobApplicationRepository.findByJobOfferIdOrderByAppliedAtDesc(offerId).stream()
            .map(this::toAppResponse)
            .toList();
    }

    @Transactional
    public JobApplicationResponse updateApplication(Long appId, UpdateApplicationRequest req) {
        JobApplication app = jobApplicationRepository.findById(appId)
            .orElseThrow(() -> new ResourceNotFoundException("Candidature introuvable : ID " + appId));
        app.setStatus(req.status());
        app.setInterviewDate(req.interviewDate());
        app.setRating(req.rating());
        app.setRecruiterNotes(req.recruiterNotes());
        return toAppResponse(jobApplicationRepository.save(app));
    }

    private JobOfferResponse toOfferResponse(JobOffer o) {
        return new JobOfferResponse(
            o.getId(),
            o.getTitle(),
            o.getDepartment() != null ? o.getDepartment().getName() : null,
            o.getPosition() != null ? o.getPosition().getTitle() : null,
            o.getDescription(),
            o.getRequirements(),
            o.getContractType(),
            o.getLocation(),
            o.getSalaryRange(),
            o.getStatus(),
            o.getPublishedAt(),
            o.getClosingDate()
        );
    }

    private JobApplicationResponse toAppResponse(JobApplication a) {
        return new JobApplicationResponse(
            a.getId(),
            a.getJobOffer().getId(),
            a.getJobOffer().getTitle(),
            a.getCandidate().getId(),
            a.getCandidate().getFirstName() + " " + a.getCandidate().getLastName(),
            a.getCandidate().getEmail(),
            a.getCandidate().getPhone(),
            a.getStatus(),
            a.getInterviewDate(),
            a.getRating(),
            a.getRecruiterNotes(),
            a.getAppliedAt()
        );
    }
}