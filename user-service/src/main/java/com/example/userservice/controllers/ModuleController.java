package com.example.userservice.controllers;

import java.util.List;

import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import com.example.userservice.dto.KeycloakUser;
import com.example.userservice.dto.ModuleAssignmentRequest;
import com.example.userservice.dto.ModuleRequest;
import com.example.userservice.dto.ModuleResponse;
import com.example.userservice.services.ModuleService;

import jakarta.validation.Valid;

@RestController
@RequestMapping("/api/v1/user-service/modules")
public class ModuleController {

    private final ModuleService moduleService;

    public ModuleController(ModuleService moduleService) {
        this.moduleService = moduleService;
    }

    @GetMapping
    @PreAuthorize("hasRole('admin')")
    public ResponseEntity<List<ModuleResponse>> getModules() {
        return ResponseEntity.ok(moduleService.getModules());
    }

    @GetMapping("/assigned")
    @PreAuthorize("hasRole('teacher')")
    public ResponseEntity<List<ModuleResponse>> getAssignedModules(@AuthenticationPrincipal Jwt jwt) {
        return ResponseEntity.ok(moduleService.getAssignedModulesForTeacher(extractSubject(jwt)));
    }

    @GetMapping("/enrolled")
    @PreAuthorize("hasRole('student')")
    public ResponseEntity<List<ModuleResponse>> getEnrolledModules(@AuthenticationPrincipal Jwt jwt) {
        return ResponseEntity.ok(moduleService.getEnrolledModulesForStudent(extractSubject(jwt)));
    }

    @GetMapping("/{moduleId}/students")
    @PreAuthorize("hasRole('teacher')")
    public ResponseEntity<List<KeycloakUser>> getModuleStudents(
            @PathVariable Long moduleId,
            @AuthenticationPrincipal Jwt jwt) {
        return ResponseEntity.ok(moduleService.getStudentsForModule(moduleId, extractSubject(jwt)));
    }

    private static String extractSubject(Jwt jwt) {
        return jwt != null ? jwt.getSubject() : null;
    }

    @PostMapping
    @PreAuthorize("hasRole('admin')")
    public ResponseEntity<ModuleResponse> createModule(@Valid @RequestBody ModuleRequest request) {
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(moduleService.createModule(request));
    }

    @PutMapping("/{moduleId}")
    @PreAuthorize("hasRole('admin')")
    public ResponseEntity<ModuleResponse> updateModule(
            @PathVariable Long moduleId,
            @Valid @RequestBody ModuleRequest request) {
        return ResponseEntity.ok(moduleService.updateModule(moduleId, request));
    }

    @DeleteMapping("/{moduleId}")
    @PreAuthorize("hasRole('admin')")
    public ResponseEntity<Void> deleteModule(@PathVariable Long moduleId) {
        moduleService.deleteModule(moduleId);
        return ResponseEntity.noContent().build();
    }

    @PutMapping("/{moduleId}/assignments")
    @PreAuthorize("hasRole('admin')")
    public ResponseEntity<ModuleResponse> assignUsers(
            @PathVariable Long moduleId,
            @Valid @RequestBody ModuleAssignmentRequest request) {
        return ResponseEntity.ok(moduleService.assignUsers(moduleId, request));
    }

}
