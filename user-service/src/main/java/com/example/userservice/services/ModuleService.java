package com.example.userservice.services;

import java.util.LinkedHashSet;
import java.util.List;
import java.util.Set;

import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import com.example.userservice.dto.KeycloakUser;
import com.example.userservice.dto.ModuleAssignmentRequest;
import com.example.userservice.dto.ModuleRequest;
import com.example.userservice.dto.ModuleResponse;
import com.example.userservice.entity.Module;
import com.example.userservice.repository.ModuleRepository;

@Service
public class ModuleService {

    private final ModuleRepository repository;
    private final UserService userService;

    public ModuleService(ModuleRepository repository, UserService userService) {
        this.repository = repository;
        this.userService = userService;
    }

    @Transactional(readOnly = true)
    public List<ModuleResponse> getModules() {
        return repository.findAll().stream()
                .map(ModuleResponse::from)
                .toList();
    }

    /**
     * Returns all modules assigned to the given teacher's Keycloak user ID.
     */
    @Transactional(readOnly = true)
    public List<ModuleResponse> getAssignedModulesForTeacher(String teacherId) {
        String normalizedTeacherId = requireTeacherId(teacherId);
        return repository.findAssignedToTeacher(normalizedTeacherId).stream()
                .map(ModuleResponse::from)
                .toList();
    }

    /**
     * Returns all modules in which the given student's Keycloak user ID is enrolled.
     */
    @Transactional(readOnly = true)
    public List<ModuleResponse> getEnrolledModulesForStudent(String studentId) {
        String normalizedStudentId = requireSubjectId(studentId);
        return repository.findEnrolledByStudent(normalizedStudentId).stream()
                .map(ModuleResponse::from)
                .toList();
    }

    /**
     * Returns the Keycloak user details for students assigned to {@code moduleId},
     * after verifying that {@code teacherId} is assigned to that module.
     */
    @Transactional(readOnly = true)
    public List<KeycloakUser> getStudentsForModule(Long moduleId, String teacherId) {
        String normalizedTeacherId = requireTeacherId(teacherId);
        Module module = findModuleById(moduleId);

        if (!module.getTeacherIds().contains(normalizedTeacherId)) {
            throw new ResponseStatusException(
                    HttpStatus.FORBIDDEN,
                    "Teacher is not assigned to module: " + moduleId);
        }

        return userService.getKeycloakUsersByIds(module.getStudentIds());
    }

    @Transactional
    public ModuleResponse createModule(ModuleRequest request) {
        Module module = new Module(
                request.moduleCode().trim(),
                request.moduleName().trim());
        Module savedModule = repository.save(module);
        return ModuleResponse.from(savedModule);
    }

    @Transactional
    public ModuleResponse updateModule(Long moduleId, ModuleRequest request) {
        Module module = findModuleById(moduleId);
        module.setModuleCode(request.moduleCode().trim());
        module.setModuleName(request.moduleName().trim());
        Module savedModule = repository.save(module);
        return ModuleResponse.from(savedModule);
    }

    @Transactional
    public void deleteModule(Long moduleId) {
        Module module = findModuleById(moduleId);
        repository.delete(module);
    }

    /**
     * Updates the assigned teacher and/or student Keycloak user IDs for an existing module.
     * Any omitted ({@code null}) list leaves that assignment set unchanged.
     */
    @Transactional
    public ModuleResponse assignUsers(Long moduleId, ModuleAssignmentRequest request) {
        if (request.teacherIds() == null && request.studentIds() == null) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "At least one of teacherIds or studentIds must be provided");
        }

        Module module = findModuleById(moduleId);

        if (request.teacherIds() != null) {
            replaceIds(module.getTeacherIds(), request.teacherIds());
        }
        if (request.studentIds() != null) {
            replaceIds(module.getStudentIds(), request.studentIds());
        }

        Module savedModule = repository.save(module);
        return ModuleResponse.from(savedModule);
    }

    private Module findModuleById(Long moduleId) {
        return repository.findById(moduleId)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND,
                        "Module not found: " + moduleId));
    }

    private static String requireTeacherId(String teacherId) {
        return requireSubjectId(teacherId);
    }

    private static String requireSubjectId(String subjectId) {
        if (subjectId == null || subjectId.isBlank()) {
            throw new ResponseStatusException(
                    HttpStatus.UNAUTHORIZED,
                    "Missing user subject in authentication token");
        }
        return subjectId.trim();
    }

    private static void replaceIds(Set<String> target, List<String> incoming) {
        Set<String> normalized = new LinkedHashSet<>();
        for (String id : incoming) {
            normalized.add(id.trim());
        }
        target.clear();
        target.addAll(normalized);
    }
}
