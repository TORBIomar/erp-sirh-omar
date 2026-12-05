package com.erp.sirh.department;

import jakarta.persistence.*;
import lombok.*;

import java.math.BigDecimal;

@Entity
@Table(name = "positions")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class Position {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false, unique = true, length = 20)
    private String code;

    @Column(nullable = false, length = 100)
    private String title;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "department_id", nullable = false)
    private Department department;

    @Column(name = "base_salary_min", precision = 12, scale = 2)
    private BigDecimal baseSalaryMin;

    @Column(name = "base_salary_max", precision = 12, scale = 2)
    private BigDecimal baseSalaryMax;

    @Column(columnDefinition = "TEXT")
    private String description;
}