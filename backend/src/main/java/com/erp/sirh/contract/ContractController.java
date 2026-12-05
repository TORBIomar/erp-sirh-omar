package com.erp.sirh.contract;

import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/contracts")
@RequiredArgsConstructor
public class ContractController {

    private final ContractService contractService;

    @GetMapping
    @PreAuthorize("hasAnyRole('ADMIN', 'HR_DIRECTOR', 'HR_MANAGER', 'PAYROLL_MANAGER')")
    public List<ContractResponse> getAllContracts(@RequestParam(required = false) Long employeeId) {
        return contractService.getAllContracts(employeeId);
    }

    @GetMapping("/me")
    public List<ContractResponse> getMyContracts(Authentication authentication) {
        return contractService.getMyContracts(authentication.getName());
    }

    @PostMapping
    @PreAuthorize("hasAnyRole('ADMIN', 'HR_DIRECTOR', 'HR_MANAGER')")
    public ResponseEntity<ContractResponse> createContract(@Valid @RequestBody ContractRequest request) {
        return ResponseEntity.status(HttpStatus.CREATED).body(contractService.createContract(request));
    }

    @PatchMapping("/{id}/status")
    @PreAuthorize("hasAnyRole('ADMIN', 'HR_DIRECTOR', 'HR_MANAGER')")
    public ResponseEntity<ContractResponse> updateStatus(
        @PathVariable Long id,
        @RequestParam ContractStatus status
    ) {
        return ResponseEntity.ok(contractService.updateStatus(id, status));
    }
}