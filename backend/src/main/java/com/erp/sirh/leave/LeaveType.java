package com.erp.sirh.leave;

import jakarta.persistence.*;
import lombok.*;

import java.math.BigDecimal;

@Entity
@Table(name = "leave_types")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class LeaveType {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false, unique = true, length = 30)
    private String code;

    @Column(nullable = false, length = 100)
    private String name;

    @Column(name = "default_days_per_year", nullable = false, precision = 5, scale = 1)
    private BigDecimal defaultDaysPerYear;

    @Column(nullable = false)
    private Boolean paid;

    @Column(name = "requires_approval", nullable = false)
    private Boolean requiresApproval;
}