package com.erp.sirh.employee;

import com.erp.sirh.security.RoleName;
import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

import java.time.LocalDate;
import java.util.Set;

public record EmployeeRequest(
    @NotBlank(message = "Le matricule est obligatoire")
    @Size(max = 30)
    String matricule,

    @NotBlank(message = "Le prénom est obligatoire")
    @Size(max = 80)
    String firstName,

    @NotBlank(message = "Le nom est obligatoire")
    @Size(max = 80)
    String lastName,

    @Size(max = 20)
    String cin,

    LocalDate dateOfBirth,
    Gender gender,
    String phone,

    @Email(message = "Email personnel invalide")
    String personalEmail,

    String address,

    @NotNull(message = "La date d'embauche est obligatoire")
    LocalDate hireDate,

    EmployeeStatus status,
    Long departmentId,
    Long positionId,
    Long managerId,
    String cnssNumber,
    String bankRib,

    @Min(value = 0, message = "Le nombre de personnes à charge ne peut pas être négatif")
    @Max(value = 20, message = "Nombre de personnes à charge invalide")
    Integer dependents,

    // Optionnel : création automatique du compte utilisateur lié
    @Email(message = "Email professionnel invalide")
    String workEmail,
    String initialPassword,
    Set<RoleName> roles
) {}