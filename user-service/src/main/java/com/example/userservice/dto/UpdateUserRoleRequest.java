package com.example.userservice.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;

/**
 * Request payload for changing a user's application role in Keycloak.
 */
public record UpdateUserRoleRequest(
        @NotBlank(message = "Role is required")
        @Pattern(
                regexp = "(?i)^(student|teacher|admin)$",
                message = "Role must be one of: student, teacher, admin")
        String role) {
}
