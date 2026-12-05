package com.erp.sirh.payroll;

import com.erp.sirh.payroll.PayrollDtos.*;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/payslips")
@RequiredArgsConstructor
public class PayrollController {

    private final PayrollService payrollService;

    @GetMapping
    @PreAuthorize("hasAnyRole('ADMIN', 'HR_DIRECTOR', 'PAYROLL_MANAGER')")
    public List<PayslipResponse> getAllPayslips(
        @RequestParam(required = false) Integer year,
        @RequestParam(required = false) Integer month
    ) {
        return payrollService.getPayslips(year, month);
    }

    @GetMapping("/me")
    public List<PayslipResponse> getMyPayslips(Authentication auth) {
        return payrollService.getMyPayslips(auth.getName());
    }

    @PostMapping("/generate")
    @PreAuthorize("hasAnyRole('ADMIN', 'HR_DIRECTOR', 'PAYROLL_MANAGER')")
    public ResponseEntity<PayslipResponse> generatePayslip(
        @Valid @RequestBody GeneratePayslipRequest request,
        Authentication auth
    ) {
        return ResponseEntity.status(HttpStatus.CREATED)
            .body(payrollService.generatePayslip(request, auth.getName()));
    }

    @PatchMapping("/{id}/status")
    @PreAuthorize("hasAnyRole('ADMIN', 'HR_DIRECTOR', 'PAYROLL_MANAGER')")
    public ResponseEntity<PayslipResponse> updateStatus(
        @PathVariable Long id,
        @RequestParam PayslipStatus status
    ) {
        return ResponseEntity.ok(payrollService.updateStatus(id, status));
    }
}