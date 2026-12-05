package com.erp.sirh.controller;

import com.erp.sirh.payroll.Payslip;
import com.erp.sirh.service.PayslipPdfService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/payslips")
@Tag(name = "Paie — Export PDF", description = "Téléchargement des bulletins de paie au format PDF")
public class PayslipPdfController {

    private final PayslipPdfService payslipPdfService;

    public PayslipPdfController(PayslipPdfService payslipPdfService) {
        this.payslipPdfService = payslipPdfService;
    }

    @GetMapping(value = "/{id}/pdf", produces = MediaType.APPLICATION_PDF_VALUE)
    @Operation(summary = "Télécharger un bulletin de paie en PDF")
    public ResponseEntity<byte[]> downloadPayslipPdf(@PathVariable Long id, Authentication authentication) {
        Payslip payslip = payslipPdfService.getAuthorizedPayslip(id, authentication);
        byte[] pdfBytes = payslipPdfService.generatePdf(payslip);

        String filename = String.format("bulletin-paie-%s-%02d-%d.pdf",
                payslip.getEmployee().getMatricule(),
                payslip.getPeriodMonth(),
                payslip.getPeriodYear());

        return ResponseEntity.ok()
                .header(HttpHeaders.CONTENT_DISPOSITION, "attachment; filename=\"" + filename + "\"")
                .contentType(MediaType.APPLICATION_PDF)
                .body(pdfBytes);
    }
}