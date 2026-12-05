package com.erp.sirh.recruitment;

import com.erp.sirh.recruitment.RecruitmentDtos.*;
import com.erp.sirh.recruitment.RecruitmentEnums.JobOfferStatus;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/recruitment")
@RequiredArgsConstructor
public class RecruitmentController {

    private final RecruitmentService recruitmentService;

    @GetMapping("/offers")
    public List<JobOfferResponse> getOffers(@RequestParam(required = false) JobOfferStatus status) {
        return recruitmentService.getAllOffers(status);
    }

    @PostMapping("/offers")
    @PreAuthorize("hasAnyRole('ADMIN', 'HR_DIRECTOR', 'HR_MANAGER')")
    public ResponseEntity<JobOfferResponse> createOffer(
        @Valid @RequestBody JobOfferRequest request,
        Authentication auth
    ) {
        return ResponseEntity.status(HttpStatus.CREATED).body(recruitmentService.createOffer(request, auth.getName()));
    }

    @PatchMapping("/offers/{id}/publish")
    @PreAuthorize("hasAnyRole('ADMIN', 'HR_DIRECTOR', 'HR_MANAGER')")
    public ResponseEntity<JobOfferResponse> publishOffer(@PathVariable Long id) {
        return ResponseEntity.ok(recruitmentService.publishOffer(id));
    }

    @PostMapping("/applications")
    public ResponseEntity<JobApplicationResponse> apply(@Valid @RequestBody ApplyRequest request) {
        return ResponseEntity.status(HttpStatus.CREATED).body(recruitmentService.submitApplication(request));
    }

    @GetMapping("/offers/{offerId}/applications")
    @PreAuthorize("hasAnyRole('ADMIN', 'HR_DIRECTOR', 'HR_MANAGER', 'MANAGER')")
    public List<JobApplicationResponse> getApplications(@PathVariable Long offerId) {
        return recruitmentService.getApplicationsForOffer(offerId);
    }

    @PatchMapping("/applications/{id}")
    @PreAuthorize("hasAnyRole('ADMIN', 'HR_DIRECTOR', 'HR_MANAGER', 'MANAGER')")
    public ResponseEntity<JobApplicationResponse> updateApplication(
        @PathVariable Long id,
        @Valid @RequestBody UpdateApplicationRequest request
    ) {
        return ResponseEntity.ok(recruitmentService.updateApplication(id, request));
    }
}