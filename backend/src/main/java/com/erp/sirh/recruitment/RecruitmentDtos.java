package com.erp.sirh.recruitment;

import com.erp.sirh.contract.ContractType;
import com.erp.sirh.recruitment.RecruitmentEnums.*;
import jakarta.validation.constraints.*;

import java.time.LocalDate;
import java.time.LocalDateTime;

public class RecruitmentDtos {

    public record JobOfferRequest(
        @NotBlank String title,
        Long departmentId,
        Long positionId,
        @NotBlank String description,
        String requirements,
        @NotNull ContractType contractType,
        String location,
        String salaryRange,
        JobOfferStatus status,
        LocalDate closingDate
    ) {}

    public record JobOfferResponse(
        Long id,
        String title,
        String departmentName,
        String positionTitle,
        String description,
        String requirements,
        ContractType contractType,
        String location,
        String salaryRange,
        JobOfferStatus status,
        LocalDateTime publishedAt,
        LocalDate closingDate
    ) {}

    public record ApplyRequest(
        @NotNull Long jobOfferId,
        @NotBlank String firstName,
        @NotBlank String lastName,
        @NotBlank @Email String email,
        String phone,
        String cvUrl,
        String linkedinUrl,
        String skills
    ) {}

    public record UpdateApplicationRequest(
        @NotNull ApplicationStatus status,
        LocalDateTime interviewDate,
        @Min(1) @Max(5) Integer rating,
        String recruiterNotes
    ) {}

    public record JobApplicationResponse(
        Long id,
        Long jobOfferId,
        String jobOfferTitle,
        Long candidateId,
        String candidateFullName,
        String candidateEmail,
        String candidatePhone,
        ApplicationStatus status,
        LocalDateTime interviewDate,
        Integer rating,
        String recruiterNotes,
        LocalDateTime appliedAt
    ) {}
}