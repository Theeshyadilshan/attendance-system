package com.example.userservice.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

/**
 * Request payload for creating a module.
 */
public record ModuleRequest(
        @NotBlank(message = "Module code is required")
        @Size(max = 50, message = "Module code must not exceed 50 characters")
        String moduleCode,

        @NotBlank(message = "Module name is required")
        @Size(max = 255, message = "Module name must not exceed 255 characters")
        String moduleName) {
}
