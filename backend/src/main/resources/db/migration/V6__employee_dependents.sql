-- Personnes à charge (conjoint, enfants) pour la réduction IR « charges de famille ».
ALTER TABLE employees ADD COLUMN dependents INTEGER NOT NULL DEFAULT 0;
ALTER TABLE employees ADD CONSTRAINT chk_employees_dependents CHECK (dependents BETWEEN 0 AND 20);
