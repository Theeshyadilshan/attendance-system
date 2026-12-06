package com.example.attendance_service.dto;

import java.time.Instant;
import java.util.List;

import com.example.attendance_service.entity.AttendanceSession;

/**
 * Response payload representing an attendance session.
 */
public record AttendanceSessionResponse(
        Long id,
        Long moduleId,
        String teacherId,
        String title,
        String code,
        boolean active,
        Instant createdAt,
        Instant codeExpiresAt,
        List<String> presentStudentIds) {

    public AttendanceSessionResponse {
        presentStudentIds = presentStudentIds != null ? List.copyOf(presentStudentIds) : List.of();
    }

    /**
     * Maps an {@link AttendanceSession} entity to an {@link AttendanceSessionResponse} DTO.
     */
    public static AttendanceSessionResponse from(AttendanceSession session) {
        return new AttendanceSessionResponse(
                session.getId(),
                session.getModuleId(),
                session.getTeacherId(),
                session.getTitle(),
                session.getCode(),
                session.isActive(),
                session.getCreatedAt(),
                session.getCodeExpiresAt(),
                session.getPresentStudentIds() != null
                        ? List.copyOf(session.getPresentStudentIds())
                        : List.of());
    }
}
