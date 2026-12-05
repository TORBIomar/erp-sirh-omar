package com.erp.sirh.department;

import com.erp.sirh.common.ResourceNotFoundException;
import com.erp.sirh.employee.Employee;
import com.erp.sirh.employee.EmployeeRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

@Service
@RequiredArgsConstructor
public class DepartmentService {

    private final DepartmentRepository departmentRepository;
    private final PositionRepository positionRepository;
    private final EmployeeRepository employeeRepository;

    @Transactional(readOnly = true)
    public List<DepartmentResponse> getAllDepartments() {
        return departmentRepository.findAll().stream()
            .map(this::toDepartmentResponse)
            .toList();
    }

    @Transactional(readOnly = true)
    public DepartmentResponse getDepartmentById(Long id) {
        Department dept = departmentRepository.findById(id)
            .orElseThrow(() -> new ResourceNotFoundException("Département introuvable : ID " + id));
        return toDepartmentResponse(dept);
    }

    @Transactional
    public DepartmentResponse createDepartment(DepartmentRequest request) {
        String code = request.code().trim().toUpperCase();
        if (departmentRepository.existsByCode(code)) {
            throw new IllegalArgumentException("Un département existe déjà avec le code : " + code);
        }
        if (departmentRepository.existsByName(request.name().trim())) {
            throw new IllegalArgumentException("Un département existe déjà avec le nom : " + request.name());
        }

        Employee manager = resolveManager(request.managerId());
        Department dept = Department.builder()
            .code(code)
            .name(request.name().trim())
            .description(request.description())
            .manager(manager)
            .build();

        return toDepartmentResponse(departmentRepository.save(dept));
    }

    @Transactional
    public DepartmentResponse updateDepartment(Long id, DepartmentRequest request) {
        Department dept = departmentRepository.findById(id)
            .orElseThrow(() -> new ResourceNotFoundException("Département introuvable : ID " + id));

        dept.setCode(request.code().trim().toUpperCase());
        dept.setName(request.name().trim());
        dept.setDescription(request.description());
        dept.setManager(resolveManager(request.managerId()));

        return toDepartmentResponse(departmentRepository.save(dept));
    }

    @Transactional
    public void deleteDepartment(Long id) {
        if (!departmentRepository.existsById(id)) {
            throw new ResourceNotFoundException("Département introuvable : ID " + id);
        }
        departmentRepository.deleteById(id);
    }

    @Transactional(readOnly = true)
    public List<PositionResponse> getAllPositions(Long departmentId) {
        List<Position> positions = (departmentId != null)
            ? positionRepository.findByDepartmentId(departmentId)
            : positionRepository.findAll();
        return positions.stream().map(this::toPositionResponse).toList();
    }

    @Transactional
    public PositionResponse createPosition(PositionRequest request) {
        String code = request.code().trim().toUpperCase();
        if (positionRepository.existsByCode(code)) {
            throw new IllegalArgumentException("Un poste existe déjà avec le code : " + code);
        }
        if (request.baseSalaryMin() != null && request.baseSalaryMax() != null
            && request.baseSalaryMax().compareTo(request.baseSalaryMin()) < 0) {
            throw new IllegalArgumentException("Le salaire maximum doit être supérieur ou égal au salaire minimum");
        }

        Department dept = departmentRepository.findById(request.departmentId())
            .orElseThrow(() -> new ResourceNotFoundException("Département introuvable : ID " + request.departmentId()));

        Position position = Position.builder()
            .code(code)
            .title(request.title().trim())
            .department(dept)
            .baseSalaryMin(request.baseSalaryMin())
            .baseSalaryMax(request.baseSalaryMax())
            .description(request.description())
            .build();

        return toPositionResponse(positionRepository.save(position));
    }

    @Transactional
    public PositionResponse updatePosition(Long id, PositionRequest request) {
        Position position = positionRepository.findById(id)
            .orElseThrow(() -> new ResourceNotFoundException("Poste introuvable : ID " + id));

        Department dept = departmentRepository.findById(request.departmentId())
            .orElseThrow(() -> new ResourceNotFoundException("Département introuvable : ID " + request.departmentId()));

        position.setCode(request.code().trim().toUpperCase());
        position.setTitle(request.title().trim());
        position.setDepartment(dept);
        position.setBaseSalaryMin(request.baseSalaryMin());
        position.setBaseSalaryMax(request.baseSalaryMax());
        position.setDescription(request.description());

        return toPositionResponse(positionRepository.save(position));
    }

    @Transactional
    public void deletePosition(Long id) {
        if (!positionRepository.existsById(id)) {
            throw new ResourceNotFoundException("Poste introuvable : ID " + id);
        }
        positionRepository.deleteById(id);
    }

    private Employee resolveManager(Long managerId) {
        if (managerId == null) return null;
        return employeeRepository.findById(managerId)
            .orElseThrow(() -> new ResourceNotFoundException("Manager introuvable : ID " + managerId));
    }

    private DepartmentResponse toDepartmentResponse(Department dept) {
        Long mgrId = dept.getManager() != null ? dept.getManager().getId() : null;
        String mgrName = dept.getManager() != null
            ? dept.getManager().getFirstName() + " " + dept.getManager().getLastName()
            : null;
        return new DepartmentResponse(
            dept.getId(), dept.getCode(), dept.getName(), dept.getDescription(),
            mgrId, mgrName, dept.getCreatedAt()
        );
    }

    private PositionResponse toPositionResponse(Position pos) {
        return new PositionResponse(
            pos.getId(), pos.getCode(), pos.getTitle(),
            pos.getDepartment().getId(), pos.getDepartment().getName(),
            pos.getBaseSalaryMin(), pos.getBaseSalaryMax(), pos.getDescription()
        );
    }
}