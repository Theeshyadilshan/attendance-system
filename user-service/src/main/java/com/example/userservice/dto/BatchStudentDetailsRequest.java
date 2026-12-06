package com.example.userservice.dto;

import java.util.List;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

/**
 * Request payload containing a batch of student Keycloak user IDs to look up.
 */
public record BatchStudentDetailsRequest(
        @NotNull(message = "studentIds must not be null")
        @Size(max = 200, message = "At most 200 studentIds can be requested at once")
        List<@NotBlank(message = "Student ID must not be blank") String> studentIds) {
}
