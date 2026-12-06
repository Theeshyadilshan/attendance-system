package com.example.attendance_service.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Positive;
import jakarta.validation.constraints.Size;

/**
 * Request payload for creating an attendance session.
 */
public record CreateAttendanceSessionRequest(
        @NotNull(message = "Module ID is required")
        @Positive(message = "Module ID must be positive")
        Long moduleId,

        @NotBlank(message = "Session title is required")
        @Size(max = 255, message = "Session title must not exceed 255 characters")
        String title) {
}
