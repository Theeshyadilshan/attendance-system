package com.example.attendance_service.dto;

import java.time.Instant;

/**
 * Attendance record returned to an authenticated student for their own sessions.
 */
public record StudentAttendanceRecordResponse(
        Long sessionId,
        Long moduleId,
        String moduleCode,
        String moduleName,
        String title,
        boolean active,
        boolean present,
        Instant createdAt) {
}
