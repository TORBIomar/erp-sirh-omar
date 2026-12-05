package com.erp.sirh.auth;

import org.springframework.data.jpa.repository.JpaRepository;
import java.util.Optional;

public interface CustomRoleRepository extends JpaRepository<CustomRole, Long> {
    boolean existsByCode(String code);
    Optional<CustomRole> findByCode(String code);
}