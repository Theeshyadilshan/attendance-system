package com.example.attendance_service.dto;

import java.time.Instant;

/**
 * Response payload returned after a student marks attendance by code.
 */
public record MarkAttendanceResponse(
                Long sessionId,
                Long moduleId,
                String title,
                String studentId,
                boolean alreadyMarked,
                Instant markedAt,
                String message) {
}
