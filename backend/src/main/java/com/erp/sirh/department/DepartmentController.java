package com.erp.sirh.department;

import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api")
@RequiredArgsConstructor
public class DepartmentController {

    private final DepartmentService departmentService;

    @GetMapping("/departments")
    public List<DepartmentResponse> getAllDepartments() {
        return departmentService.getAllDepartments();
    }

    @GetMapping("/departments/{id:\\d+}")
    public ResponseEntity<DepartmentResponse> getDepartmentById(@PathVariable Long id) {
        return ResponseEntity.ok(departmentService.getDepartmentById(id));
    }

    @PostMapping("/departments")
    @PreAuthorize("hasAnyRole('ADMIN', 'HR_DIRECTOR', 'HR_MANAGER')")
    public ResponseEntity<DepartmentResponse> createDepartment(@Valid @RequestBody DepartmentRequest request) {
        return ResponseEntity.status(HttpStatus.CREATED).body(departmentService.createDepartment(request));
    }

    @PutMapping("/departments/{id:\\d+}")
    @PreAuthorize("hasAnyRole('ADMIN', 'HR_DIRECTOR', 'HR_MANAGER')")
    public ResponseEntity<DepartmentResponse> updateDepartment(
        @PathVariable Long id,
        @Valid @RequestBody DepartmentRequest request
    ) {
        return ResponseEntity.ok(departmentService.updateDepartment(id, request));
    }

    @DeleteMapping("/departments/{id:\\d+}")
    @PreAuthorize("hasAnyRole('ADMIN', 'HR_DIRECTOR')")
    public ResponseEntity<Void> deleteDepartment(@PathVariable Long id) {
        departmentService.deleteDepartment(id);
        return ResponseEntity.noContent().build();
    }

    @GetMapping({"/positions", "/departments/positions"})
    public List<PositionResponse> getAllPositions(@RequestParam(required = false) Long departmentId) {
        return departmentService.getAllPositions(departmentId);
    }

    @PostMapping({"/positions", "/departments/positions"})
    @PreAuthorize("hasAnyRole('ADMIN', 'HR_DIRECTOR', 'HR_MANAGER')")
    public ResponseEntity<PositionResponse> createPosition(@Valid @RequestBody PositionRequest request) {
        return ResponseEntity.status(HttpStatus.CREATED).body(departmentService.createPosition(request));
    }

    @PutMapping("/positions/{id}")
    @PreAuthorize("hasAnyRole('ADMIN', 'HR_DIRECTOR', 'HR_MANAGER')")
    public ResponseEntity<PositionResponse> updatePosition(
        @PathVariable Long id,
        @Valid @RequestBody PositionRequest request
    ) {
        return ResponseEntity.ok(departmentService.updatePosition(id, request));
    }

    @DeleteMapping("/positions/{id}")
    @PreAuthorize("hasAnyRole('ADMIN', 'HR_DIRECTOR')")
    public ResponseEntity<Void> deletePosition(@PathVariable Long id) {
        departmentService.deletePosition(id);
        return ResponseEntity.noContent().build();
    }
}