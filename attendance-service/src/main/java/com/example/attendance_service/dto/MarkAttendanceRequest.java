package com.example.attendance_service.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;

/**
 * Request payload for marking student attendance using a 4-digit session code.
 */
public record MarkAttendanceRequest(
        @NotBlank(message = "Attendance code is required")
        @Pattern(regexp = "^\\d{4}$", message = "Attendance code must be a 4-digit number")
        String code) {
}
