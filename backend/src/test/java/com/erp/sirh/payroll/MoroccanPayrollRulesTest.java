package com.erp.sirh.payroll;

import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.CsvSource;

import java.math.BigDecimal;

import static org.assertj.core.api.Assertions.assertThat;

/** Barème IR mensuel et frais professionnels (LF 2025, inchangés en 2026). */
class MoroccanPayrollRulesTest {

    @ParameterizedTest(name = "imposable {0} -> IR {1}")
    @CsvSource({
        "0.00, 0.00",
        "3333.33, 0.00",
        "3333.34, 0.00",
        "4000.00, 66.67",
        "5000.00, 166.67",
        "5000.01, 166.67",
        "6666.67, 500.00",
        "8333.33, 1000.00",
        "15000.00, 3266.67",
        "15000.01, 3266.67",
        "26553.20, 7541.35"
    })
    @DisplayName("IR mensuel : continu aux bornes de chaque tranche")
    void monthlyIrBrackets(String taxable, String expectedIr) {
        assertThat(MoroccanPayrollRules.monthlyIr(new BigDecimal(taxable))).isEqualByComparingTo(expectedIr);
    }

    @ParameterizedTest(name = "brut {0} -> frais pro {1}")
    @CsvSource({
        "3000.00, 1050.00",
        "6500.00, 2275.00",
        "6501.00, 1625.25",
        "10000.00, 2500.00",
        "11666.68, 2916.67",
        "50000.00, 2916.67"
    })
    @DisplayName("Frais pro : 35 % (plafond 2 500) jusqu'à 6 500 de brut, puis 25 % (plafond 2 916.67)")
    void professionalExpenses(String gross, String expected) {
        assertThat(MoroccanPayrollRules.professionalExpenses(new BigDecimal(gross))).isEqualByComparingTo(expected);
    }

    @Test
    @DisplayName("Revenu imposable jamais négatif")
    void taxableIncomeNeverNegative() {
        assertThat(MoroccanPayrollRules.taxableIncome(BigDecimal.ZERO)).isEqualByComparingTo("0");
    }

    @ParameterizedTest(name = "{0} personne(s) à charge -> {1} MAD/mois")
    @CsvSource({
        "0, 0.00",
        "1, 41.67",
        "3, 125.00",
        "6, 250.00",
        "9, 250.00",
        "-1, 0.00"
    })
    @DisplayName("Charges de famille : 500 MAD/an par personne, 6 personnes au plus")
    void monthlyFamilyDeduction(int dependents, String expected) {
        assertThat(MoroccanPayrollRules.monthlyFamilyDeduction(dependents)).isEqualByComparingTo(expected);
    }

    @Test
    @DisplayName("La réduction pour charges de famille ne rend pas l'IR négatif")
    void familyDeductionNeverMakesIrNegative() {
        // imposable 3 495.60 -> IR 16.23 ; 6 personnes à charge -> 250 de réduction -> 0
        assertThat(MoroccanPayrollRules.monthlyIr(new BigDecimal("3495.60"), 6)).isEqualByComparingTo("0.00");
        assertThat(MoroccanPayrollRules.monthlyIr(new BigDecimal("8096.30"), 3)).isEqualByComparingTo("803.89");
    }
}
