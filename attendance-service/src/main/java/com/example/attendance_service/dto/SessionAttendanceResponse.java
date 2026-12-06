package com.example.attendance_service.dto;

import java.time.Instant;
import java.util.List;
import java.util.Map;

import com.example.attendance_service.entity.AttendanceSession;

/**
 * Response payload representing student attendance recorded for a session.
 */
public record SessionAttendanceResponse(
        Long sessionId,
        Long moduleId,
        String teacherId,
        String title,
        boolean active,
        Instant createdAt,
        Instant codeExpiresAt,
        int presentCount,
        List<String> presentStudentIds,
        List<StudentAttendance> students) {

    public SessionAttendanceResponse {
        presentStudentIds = presentStudentIds != null ? List.copyOf(presentStudentIds) : List.of();
        students = students != null ? List.copyOf(students) : List.of();
    }

    /**
     * Maps an {@link AttendanceSession} entity to a {@link SessionAttendanceResponse} DTO
     * using student IDs as fallback names.
     */
    public static SessionAttendanceResponse from(AttendanceSession session) {
        return from(session, Map.of());
    }

    /**
     * Maps an {@link AttendanceSession} entity to a {@link SessionAttendanceResponse} DTO,
     * enriching student entries with details returned by user-service when available.
     */
    public static SessionAttendanceResponse from(
            AttendanceSession session,
            Map<String, UserServiceStudentDto> userDetailsById) {
        List<String> studentIds = session.getPresentStudentIds() != null
                ? List.copyOf(session.getPresentStudentIds())
                : List.of();
        Map<String, UserServiceStudentDto> detailsLookup = userDetailsById != null
                ? userDetailsById
                : Map.of();

        List<StudentAttendance> students = studentIds.stream()
                .map(id -> {
                    UserServiceStudentDto details = detailsLookup.get(id);
                    if (details != null) {
                        String displayName = details.resolveDisplayName();
                        String resolvedName = (displayName != null && !displayName.isBlank()) ? displayName : id;
                        return new StudentAttendance(id, resolvedName, details.username(), details.email());
                    }
                    return new StudentAttendance(id, id, null, null);
                })
                .toList();

        return new SessionAttendanceResponse(
                session.getId(),
                session.getModuleId(),
                session.getTeacherId(),
                session.getTitle(),
                session.isActive(),
                session.getCreatedAt(),
                session.getCodeExpiresAt(),
                studentIds.size(),
                studentIds,
                students);
    }

    /**
     * Present student entry containing student ID, display name, and optional user-service profile fields.
     */
    public record StudentAttendance(
            String studentId,
            String studentName,
            String username,
            String email) {

        public StudentAttendance(String studentId, String studentName) {
            this(studentId, studentName, null, null);
        }
    }
}
