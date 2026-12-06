package com.erp.sirh.service;

import com.erp.sirh.employee.Employee;
import com.erp.sirh.payroll.Payslip;
import com.erp.sirh.payroll.PayslipRepository;
import com.erp.sirh.security.UserRepository;
import com.lowagie.text.*;
import com.lowagie.text.pdf.PdfPCell;
import com.lowagie.text.pdf.PdfPTable;
import com.lowagie.text.pdf.PdfWriter;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.security.core.Authentication;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.awt.Color;
import java.io.ByteArrayOutputStream;
import java.math.BigDecimal;
import java.text.DecimalFormat;
import java.text.DecimalFormatSymbols;
import java.util.Locale;

@Service
public class PayslipPdfService {

    private final PayslipRepository payslipRepository;
    private final UserRepository userRepository;

    public PayslipPdfService(PayslipRepository payslipRepository, UserRepository userRepository) {
        this.payslipRepository = payslipRepository;
        this.userRepository = userRepository;
    }

    /** Fichier PDF prêt à être renvoyé au client. */
    public record PayslipPdf(String filename, byte[] content) {}

    /**
     * Vérifie l'accès puis génère le PDF dans une seule transaction :
     * open-in-view étant désactivé, l'employé (et son département/poste) doit
     * être chargé tant que la session Hibernate est ouverte.
     */
    @Transactional(readOnly = true)
    public PayslipPdf buildPdf(Long id, Authentication authentication) {
        Payslip payslip = getAuthorizedPayslip(id, authentication);
        byte[] content = generatePdf(payslip);
        String filename = String.format("bulletin-paie-%s-%02d-%d.pdf",
                payslip.getEmployee().getMatricule(),
                payslip.getPeriodMonth(),
                payslip.getPeriodYear());
        return new PayslipPdf(filename, content);
    }

    @Transactional(readOnly = true)
    public Payslip getAuthorizedPayslip(Long id, Authentication authentication) {
        Payslip payslip = payslipRepository.findById(id)
                .orElseThrow(() -> new IllegalArgumentException("Bulletin de paie introuvable : " + id));

        boolean isPrivileged = authentication.getAuthorities().stream()
                .anyMatch(a -> a.getAuthority().equals("ROLE_ADMIN")
                        || a.getAuthority().equals("ROLE_HR_DIRECTOR")
                        || a.getAuthority().equals("ROLE_PAYROLL_MANAGER"));

        if (!isPrivileged) {
            Employee emp = payslip.getEmployee();
            String ownerEmail = (emp != null && emp.getUser() != null) ? emp.getUser().getEmail() : null;
            if (ownerEmail == null || !ownerEmail.equalsIgnoreCase(authentication.getName())) {
                throw new AccessDeniedException("Accès refusé à ce bulletin de paie.");
            }
        }
        return payslip;
    }

    public byte[] generatePdf(Payslip p) {
        try (ByteArrayOutputStream out = new ByteArrayOutputStream()) {
            Document doc = new Document(PageSize.A4, 40, 40, 40, 40);
            PdfWriter.getInstance(doc, out);
            doc.open();

            Color primary = new Color(67, 56, 202);
            Color dark = new Color(15, 23, 42);
            Color muted = new Color(100, 116, 139);
            Color lightBg = new Color(248, 250, 252);

            Font brandFont = FontFactory.getFont(FontFactory.HELVETICA_BOLD, 18, primary);
            Font titleFont = FontFactory.getFont(FontFactory.HELVETICA_BOLD, 14, dark);
            Font subFont = FontFactory.getFont(FontFactory.HELVETICA, 10, muted);
            Font labelFont = FontFactory.getFont(FontFactory.HELVETICA_BOLD, 10, dark);
            Font valueFont = FontFactory.getFont(FontFactory.HELVETICA, 10, dark);
            Font netFont = FontFactory.getFont(FontFactory.HELVETICA_BOLD, 12, new Color(4, 120, 87));

            doc.add(new Paragraph("ERP · SIRH", brandFont));
            Paragraph title = new Paragraph(
                    String.format("BULLETIN DE PAIE — PÉRIODE %02d/%d", p.getPeriodMonth(), p.getPeriodYear()),
                    titleFont
            );
            title.setSpacingBefore(4);
            doc.add(title);

            Paragraph statusLine = new Paragraph("Statut : " + p.getStatus()
                    + (p.getPaymentDate() != null ? "  |  Date de paiement : " + p.getPaymentDate() : ""), subFont);
            statusLine.setSpacingAfter(16);
            doc.add(statusLine);

            Employee emp = p.getEmployee();
            PdfPTable empTable = new PdfPTable(2);
            empTable.setWidthPercentage(100);
            empTable.setSpacingAfter(18);

            addInfoCell(empTable, "Collaborateur :", emp.getFirstName() + " " + emp.getLastName(), labelFont, valueFont, lightBg);
            addInfoCell(empTable, "Matricule :", emp.getMatricule(), labelFont, valueFont, lightBg);
            addInfoCell(empTable, "Département :", emp.getDepartment() != null ? emp.getDepartment().getName() : "—", labelFont, valueFont, lightBg);
            addInfoCell(empTable, "Poste :", emp.getPosition() != null ? emp.getPosition().getTitle() : "—", labelFont, valueFont, lightBg);
            addInfoCell(empTable, "N° CNSS :", emp.getCnssNumber() != null ? emp.getCnssNumber() : "—", labelFont, valueFont, lightBg);
            addInfoCell(empTable, "RIB Bancaire :", emp.getBankRib() != null ? emp.getBankRib() : "—", labelFont, valueFont, lightBg);
            doc.add(empTable);

            PdfPTable payTable = new PdfPTable(new float[]{3.2f, 1.8f});
            payTable.setWidthPercentage(100);

            PdfPCell h1 = new PdfPCell(new Phrase("Rubrique", FontFactory.getFont(FontFactory.HELVETICA_BOLD, 10, Color.WHITE)));
            h1.setBackgroundColor(primary);
            h1.setPadding(8);
            PdfPCell h2 = new PdfPCell(new Phrase("Montant (MAD)", FontFactory.getFont(FontFactory.HELVETICA_BOLD, 10, Color.WHITE)));
            h2.setBackgroundColor(primary);
            h2.setHorizontalAlignment(Element.ALIGN_RIGHT);
            h2.setPadding(8);
            payTable.addCell(h1);
            payTable.addCell(h2);

            addPayRow(payTable, "Salaire de base", fmt(p.getBaseSalary()), valueFont, Color.WHITE);
            addPayRow(payTable, "Primes et indemnités", fmt(p.getBonuses()), valueFont, Color.WHITE);
            addPayRow(payTable, "Heures supplémentaires", fmt(p.getOvertimePay()), valueFont, Color.WHITE);
                        BigDecimal base = p.getBaseSalary() != null ? p.getBaseSalary() : BigDecimal.ZERO;
            BigDecimal bonuses = p.getBonuses() != null ? p.getBonuses() : BigDecimal.ZERO;
            BigDecimal overtime = p.getOvertimePay() != null ? p.getOvertimePay() : BigDecimal.ZERO;
            BigDecimal grossSalary = base.add(bonuses).add(overtime);

            addPayRow(payTable, "SALAIRE BRUT GLOBAL", fmt(grossSalary), labelFont, lightBg);

            addPayRow(payTable, "Cotisation CNSS (Part salariale)", "- " + fmt(p.getCnssDeduction()), valueFont, Color.WHITE);
            addPayRow(payTable, "Cotisation AMO (Part salariale)", "- " + fmt(p.getAmoDeduction()), valueFont, Color.WHITE);
            addPayRow(payTable, "Impôt sur le Revenu (IR)", "- " + fmt(p.getIrTaxDeduction()), valueFont, Color.WHITE);
            addPayRow(payTable, "Autres retenues", "- " + fmt(p.getOtherDeductions()), valueFont, Color.WHITE);

            PdfPCell netLabel = new PdfPCell(new Phrase("NET À PAYER (MAD)", netFont));
            netLabel.setBackgroundColor(new Color(236, 253, 245));
            netLabel.setPadding(10);
            PdfPCell netVal = new PdfPCell(new Phrase(fmt(p.getNetSalary()) + " MAD", netFont));
            netVal.setBackgroundColor(new Color(236, 253, 245));
            netVal.setHorizontalAlignment(Element.ALIGN_RIGHT);
            netVal.setPadding(10);
            payTable.addCell(netLabel);
            payTable.addCell(netVal);

            doc.add(payTable);

            Paragraph footer = new Paragraph(
                    "Document généré automatiquement par ERP · SIRH — Conforme à la législation marocaine du travail.",
                    subFont
            );
            footer.setSpacingBefore(24);
            doc.add(footer);

            doc.close();
            return out.toByteArray();
        } catch (Exception e) {
            throw new RuntimeException("Erreur lors de la génération du bulletin PDF", e);
        }
    }

    private void addInfoCell(PdfPTable table, String label, String val, Font lf, Font vf, Color bg) {
        PdfPCell cell = new PdfPCell();
        cell.setBackgroundColor(bg);
        cell.setBorderColor(new Color(226, 232, 240));
        cell.setPadding(7);
        Phrase phrase = new Phrase();
        phrase.add(new Chunk(label + " ", lf));
        phrase.add(new Chunk(val, vf));
        cell.setPhrase(phrase);
        table.addCell(cell);
    }

    private void addPayRow(PdfPTable table, String label, String amount, Font font, Color bg) {
        PdfPCell c1 = new PdfPCell(new Phrase(label, font));
        c1.setBackgroundColor(bg);
        c1.setBorderColor(new Color(226, 232, 240));
        c1.setPadding(7);

        PdfPCell c2 = new PdfPCell(new Phrase(amount, font));
        c2.setBackgroundColor(bg);
        c2.setBorderColor(new Color(226, 232, 240));
        c2.setHorizontalAlignment(Element.ALIGN_RIGHT);
        c2.setPadding(7);

        table.addCell(c1);
        table.addCell(c2);
    }

    private String fmt(BigDecimal val) {
        BigDecimal safe = val != null ? val : BigDecimal.ZERO;
        DecimalFormatSymbols symbols = new DecimalFormatSymbols(Locale.FRANCE);
        DecimalFormat df = new DecimalFormat("#,##0.00", symbols);
        return df.format(safe);
    }
}