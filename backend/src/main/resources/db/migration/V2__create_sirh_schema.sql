-- ============================================================================
-- V2 : Schéma complet ERP-SIRH (6 acteurs & 10 modules métier)
-- ============================================================================

-- 1. SÉCURITÉ & ACTEURS (users, roles, user_roles)
CREATE TABLE roles (
    id BIGSERIAL PRIMARY KEY,
    name VARCHAR(50) NOT NULL UNIQUE,
    description VARCHAR(255)
);

CREATE TABLE users (
    id BIGSERIAL PRIMARY KEY,
    email VARCHAR(150) NOT NULL UNIQUE,
    password_hash VARCHAR(255) NOT NULL,
    enabled BOOLEAN NOT NULL DEFAULT TRUE,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE user_roles (
    user_id BIGINT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    role_id BIGINT NOT NULL REFERENCES roles(id) ON DELETE CASCADE,
    PRIMARY KEY (user_id, role_id)
);

-- 2. DÉPARTEMENTS & POSTES (Module 2)
CREATE TABLE departments (
    id BIGSERIAL PRIMARY KEY,
    code VARCHAR(20) NOT NULL UNIQUE,
    name VARCHAR(100) NOT NULL UNIQUE,
    description TEXT,
    manager_id BIGINT,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE positions (
    id BIGSERIAL PRIMARY KEY,
    code VARCHAR(20) NOT NULL UNIQUE,
    title VARCHAR(100) NOT NULL,
    department_id BIGINT NOT NULL REFERENCES departments(id) ON DELETE RESTRICT,
    base_salary_min NUMERIC(12, 2),
    base_salary_max NUMERIC(12, 2),
    description TEXT
);

-- 3. EMPLOYÉS (Module 1)
CREATE TABLE employees (
    id BIGSERIAL PRIMARY KEY,
    matricule VARCHAR(30) NOT NULL UNIQUE,
    user_id BIGINT UNIQUE REFERENCES users(id) ON DELETE SET NULL,
    first_name VARCHAR(80) NOT NULL,
    last_name VARCHAR(80) NOT NULL,
    cin VARCHAR(20) UNIQUE,
    date_of_birth DATE,
    gender VARCHAR(10) CHECK (gender IN ('M', 'F')),
    phone VARCHAR(30),
    personal_email VARCHAR(150),
    address TEXT,
    hire_date DATE NOT NULL,
    status VARCHAR(20) NOT NULL DEFAULT 'ACTIVE'
        CHECK (status IN ('ACTIVE', 'ON_LEAVE', 'SUSPENDED', 'TERMINATED')),
    department_id BIGINT REFERENCES departments(id) ON DELETE SET NULL,
    position_id BIGINT REFERENCES positions(id) ON DELETE SET NULL,
    manager_id BIGINT REFERENCES employees(id) ON DELETE SET NULL,
    cnss_number VARCHAR(30) UNIQUE,
    bank_rib VARCHAR(34),
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);

ALTER TABLE departments
    ADD CONSTRAINT fk_departments_manager
    FOREIGN KEY (manager_id) REFERENCES employees(id) ON DELETE SET NULL;

-- 4. CONTRATS (Module 3)
CREATE TABLE contracts (
    id BIGSERIAL PRIMARY KEY,
    employee_id BIGINT NOT NULL REFERENCES employees(id) ON DELETE CASCADE,
    contract_type VARCHAR(20) NOT NULL
        CHECK (contract_type IN ('CDI', 'CDD', 'ANAPEC', 'STAGE', 'FREELANCE')),
    start_date DATE NOT NULL,
    end_date DATE,
    base_salary NUMERIC(12, 2) NOT NULL CHECK (base_salary >= 0),
    working_hours_per_week NUMERIC(4, 1) NOT NULL DEFAULT 44.0,
    status VARCHAR(20) NOT NULL DEFAULT 'ACTIVE'
        CHECK (status IN ('PENDING', 'ACTIVE', 'EXPIRED', 'TERMINATED')),
    document_url VARCHAR(255),
    notes TEXT,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- 5. CONGÉS & ABSENCES (Module 4)
CREATE TABLE leave_types (
    id BIGSERIAL PRIMARY KEY,
    code VARCHAR(30) NOT NULL UNIQUE,
    name VARCHAR(100) NOT NULL,
    default_days_per_year NUMERIC(5, 1) NOT NULL DEFAULT 18.0,
    paid BOOLEAN NOT NULL DEFAULT TRUE,
    requires_approval BOOLEAN NOT NULL DEFAULT TRUE
);

CREATE TABLE leave_balances (
    id BIGSERIAL PRIMARY KEY,
    employee_id BIGINT NOT NULL REFERENCES employees(id) ON DELETE CASCADE,
    leave_type_id BIGINT NOT NULL REFERENCES leave_types(id) ON DELETE CASCADE,
    year INT NOT NULL,
    allocated_days NUMERIC(5, 1) NOT NULL DEFAULT 0,
    used_days NUMERIC(5, 1) NOT NULL DEFAULT 0,
    remaining_days NUMERIC(5, 1) NOT NULL DEFAULT 0,
    UNIQUE (employee_id, leave_type_id, year)
);

CREATE TABLE leave_requests (
    id BIGSERIAL PRIMARY KEY,
    employee_id BIGINT NOT NULL REFERENCES employees(id) ON DELETE CASCADE,
    leave_type_id BIGINT NOT NULL REFERENCES leave_types(id) ON DELETE RESTRICT,
    start_date DATE NOT NULL,
    end_date DATE NOT NULL,
    total_days NUMERIC(5, 1) NOT NULL CHECK (total_days > 0),
    reason TEXT,
    status VARCHAR(30) NOT NULL DEFAULT 'PENDING'
        CHECK (status IN ('PENDING', 'APPROVED_BY_MANAGER', 'APPROVED', 'REJECTED', 'CANCELLED')),
    approved_by BIGINT REFERENCES employees(id) ON DELETE SET NULL,
    manager_comment TEXT,
    hr_comment TEXT,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CHECK (end_date >= start_date)
);

-- 6. PRÉSENCES (Module 5)
CREATE TABLE attendances (
    id BIGSERIAL PRIMARY KEY,
    employee_id BIGINT NOT NULL REFERENCES employees(id) ON DELETE CASCADE,
    work_date DATE NOT NULL,
    check_in TIME,
    check_out TIME,
    worked_hours NUMERIC(4, 2) DEFAULT 0,
    overtime_hours NUMERIC(4, 2) DEFAULT 0,
    status VARCHAR(20) NOT NULL DEFAULT 'PRESENT'
        CHECK (status IN ('PRESENT', 'ABSENT', 'LATE', 'REMOTE', 'ON_LEAVE')),
    note VARCHAR(255),
    UNIQUE (employee_id, work_date)
);

-- 7. PAIE & BULLETINS (Module 6)
CREATE TABLE payslips (
    id BIGSERIAL PRIMARY KEY,
    employee_id BIGINT NOT NULL REFERENCES employees(id) ON DELETE CASCADE,
    period_month INT NOT NULL CHECK (period_month BETWEEN 1 AND 12),
    period_year INT NOT NULL CHECK (period_year >= 2020),
    base_salary NUMERIC(12, 2) NOT NULL,
    bonuses NUMERIC(12, 2) NOT NULL DEFAULT 0,
    overtime_pay NUMERIC(12, 2) NOT NULL DEFAULT 0,
    cnss_deduction NUMERIC(12, 2) NOT NULL DEFAULT 0,
    amo_deduction NUMERIC(12, 2) NOT NULL DEFAULT 0,
    ir_tax_deduction NUMERIC(12, 2) NOT NULL DEFAULT 0,
    other_deductions NUMERIC(12, 2) NOT NULL DEFAULT 0,
    net_salary NUMERIC(12, 2) NOT NULL,
    status VARCHAR(20) NOT NULL DEFAULT 'DRAFT'
        CHECK (status IN ('DRAFT', 'VALIDATED', 'PAID')),
    payment_date DATE,
    generated_by BIGINT REFERENCES users(id) ON DELETE SET NULL,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    UNIQUE (employee_id, period_month, period_year)
);

-- 8. RECRUTEMENT (Module 7)
CREATE TABLE job_offers (
    id BIGSERIAL PRIMARY KEY,
    title VARCHAR(150) NOT NULL,
    department_id BIGINT REFERENCES departments(id) ON DELETE SET NULL,
    position_id BIGINT REFERENCES positions(id) ON DELETE SET NULL,
    description TEXT NOT NULL,
    requirements TEXT,
    contract_type VARCHAR(20) NOT NULL
        CHECK (contract_type IN ('CDI', 'CDD', 'ANAPEC', 'STAGE', 'FREELANCE')),
    location VARCHAR(100),
    salary_range VARCHAR(80),
    status VARCHAR(20) NOT NULL DEFAULT 'DRAFT'
        CHECK (status IN ('DRAFT', 'PUBLISHED', 'CLOSED')),
    published_at TIMESTAMP,
    closing_date DATE,
    created_by BIGINT REFERENCES users(id) ON DELETE SET NULL
);

CREATE TABLE candidates (
    id BIGSERIAL PRIMARY KEY,
    first_name VARCHAR(80) NOT NULL,
    last_name VARCHAR(80) NOT NULL,
    email VARCHAR(150) NOT NULL UNIQUE,
    phone VARCHAR(30),
    cv_url VARCHAR(255),
    linkedin_url VARCHAR(255),
    skills TEXT,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE job_applications (
    id BIGSERIAL PRIMARY KEY,
    job_offer_id BIGINT NOT NULL REFERENCES job_offers(id) ON DELETE CASCADE,
    candidate_id BIGINT NOT NULL REFERENCES candidates(id) ON DELETE CASCADE,
    status VARCHAR(20) NOT NULL DEFAULT 'NEW'
        CHECK (status IN ('NEW', 'SCREENING', 'INTERVIEW', 'OFFER', 'HIRED', 'REJECTED')),
    interview_date TIMESTAMP,
    rating INT CHECK (rating BETWEEN 1 AND 5),
    recruiter_notes TEXT,
    applied_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    UNIQUE (job_offer_id, candidate_id)
);

-- 9. FORMATIONS (Module 8)
CREATE TABLE trainings (
    id BIGSERIAL PRIMARY KEY,
    title VARCHAR(150) NOT NULL,
    description TEXT,
    trainer VARCHAR(120),
    category VARCHAR(80),
    start_date DATE NOT NULL,
    end_date DATE NOT NULL,
    location VARCHAR(120),
    max_participants INT,
    status VARCHAR(20) NOT NULL DEFAULT 'PLANNED'
        CHECK (status IN ('PLANNED', 'ONGOING', 'COMPLETED', 'CANCELLED')),
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CHECK (end_date >= start_date)
);

CREATE TABLE training_enrollments (
    id BIGSERIAL PRIMARY KEY,
    training_id BIGINT NOT NULL REFERENCES trainings(id) ON DELETE CASCADE,
    employee_id BIGINT NOT NULL REFERENCES employees(id) ON DELETE CASCADE,
    status VARCHAR(20) NOT NULL DEFAULT 'ENROLLED'
        CHECK (status IN ('ENROLLED', 'COMPLETED', 'DROPPED')),
    score NUMERIC(5, 2),
    feedback TEXT,
    enrolled_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    UNIQUE (training_id, employee_id)
);

-- 10. ÉVALUATIONS ANNUELLES / PÉRIODIQUES (Module 9)
CREATE TABLE evaluations (
    id BIGSERIAL PRIMARY KEY,
    employee_id BIGINT NOT NULL REFERENCES employees(id) ON DELETE CASCADE,
    evaluator_id BIGINT NOT NULL REFERENCES employees(id) ON DELETE RESTRICT,
    review_period VARCHAR(50) NOT NULL,
    review_date DATE NOT NULL,
    overall_score NUMERIC(3, 2) CHECK (overall_score BETWEEN 0 AND 5),
    objectives_achieved TEXT,
    strengths TEXT,
    areas_for_improvement TEXT,
    status VARCHAR(20) NOT NULL DEFAULT 'DRAFT'
        CHECK (status IN ('DRAFT', 'SUBMITTED', 'ACKNOWLEDGED')),
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- ============================================================================
-- INDEX DE PERFORMANCE
-- ============================================================================
CREATE INDEX idx_employees_department ON employees(department_id);
CREATE INDEX idx_employees_manager ON employees(manager_id);
CREATE INDEX idx_contracts_employee ON contracts(employee_id);
CREATE INDEX idx_leave_requests_employee_status ON leave_requests(employee_id, status);
CREATE INDEX idx_attendances_date ON attendances(work_date);
CREATE INDEX idx_payslips_period ON payslips(period_year, period_month);
CREATE INDEX idx_job_applications_offer ON job_applications(job_offer_id);

-- ============================================================================
-- DONNÉES INITIALES (6 Acteurs & Types de congés de base)
-- ============================================================================
INSERT INTO roles (name, description) VALUES
    ('ROLE_ADMIN', 'Administrateur système - Configuration et gestion des utilisateurs'),
    ('ROLE_HR_DIRECTOR', 'Directeur RH - Supervision globale des ressources humaines'),
    ('ROLE_HR_MANAGER', 'Gestionnaire RH - Gestion des employés, contrats et congés'),
    ('ROLE_PAYROLL_MANAGER', 'Gestionnaire de paie - Salaires et bulletins de paie'),
    ('ROLE_MANAGER', 'Manager - Validation des demandes et évaluations de son équipe'),
    ('ROLE_EMPLOYEE', 'Employé - Consultation profil, bulletins et demandes personnelles')
ON CONFLICT (name) DO NOTHING;

INSERT INTO leave_types (code, name, default_days_per_year, paid, requires_approval) VALUES
    ('ANNUAL', 'Congé annuel payé', 18.0, TRUE, TRUE),
    ('SICK', 'Congé maladie', 10.0, TRUE, TRUE),
    ('UNPAID', 'Congé sans solde', 30.0, FALSE, TRUE),
    ('EXCEPTIONAL', 'Congé exceptionnel (mariage, naissance, décès)', 4.0, TRUE, TRUE)
ON CONFLICT (code) DO NOTHING;