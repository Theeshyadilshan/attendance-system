package com.example.userservice.dto;

import java.util.List;

import jakarta.validation.constraints.NotBlank;

/**
 * Request payload for assigning teachers and/or students (by Keycloak user ID) to a module.
 */
public record ModuleAssignmentRequest(
        List<@NotBlank(message = "Teacher ID must not be blank") String> teacherIds,
        List<@NotBlank(message = "Student ID must not be blank") String> studentIds) {
}
