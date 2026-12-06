package com.example.userservice.controllers;

import java.util.List;
import java.util.Map;

import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.validation.annotation.Validated;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import com.example.userservice.dto.BatchStudentDetailsRequest;
import com.example.userservice.dto.KeycloakUser;
import com.example.userservice.dto.UpdateUserRoleRequest;
import com.example.userservice.services.UserService;

import jakarta.validation.Valid;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;

@Validated
@RestController
@RequestMapping("/api/v1/user-service/users")
public class UserController {

    private final UserService userServices;

    public UserController(UserService userServices) {
        this.userServices = userServices;
    }

    @GetMapping("/public/hello")
    public Map<String, String> publicEndpoint() {
        return userServices.getPublicMessage();
    }

    @GetMapping("/hello")
    public Map<String, String> securedEndpoint() {
        return userServices.getSecuredMessage();
    }

    @GetMapping("/admin/hello")
    public Map<String, String> adminEndpoint() {
        return userServices.getAdminMessage();
    }

    @GetMapping
    @PreAuthorize("hasRole('admin')")
    public List<KeycloakUser> adminGetUsersEndpoint(
            @RequestParam(required = false) @Min(0) Integer first,
            @RequestParam(required = false) @Min(1) Integer max) {
        return userServices.getKeycloakUsers(first, max);
    }

    @PutMapping("/{userId}/role")
    @PreAuthorize("hasRole('admin')")
    public ResponseEntity<KeycloakUser> changeUserRole(
            @PathVariable @NotBlank String userId,
            @Valid @RequestBody UpdateUserRoleRequest request) {
        return ResponseEntity.ok(userServices.changeUserRole(userId, request.role()));
    }

    @PostMapping("/students/batch")
    @PreAuthorize("hasAnyRole('teacher', 'admin')")
    public ResponseEntity<List<KeycloakUser>> getStudentsByIds(
            @Valid @RequestBody BatchStudentDetailsRequest request) {
        return ResponseEntity.ok(userServices.getKeycloakUsersByIds(request.studentIds()));
    }
}
