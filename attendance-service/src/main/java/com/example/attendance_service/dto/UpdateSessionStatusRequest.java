package com.example.attendance_service.dto;

import jakarta.validation.constraints.NotNull;

/**
 * Request payload for opening or closing an attendance session.
 */
public record UpdateSessionStatusRequest(
        @NotNull(message = "Active status is required")
        Boolean active) {
}
