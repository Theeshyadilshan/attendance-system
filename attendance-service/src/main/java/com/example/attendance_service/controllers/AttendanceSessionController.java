package com.example.attendance_service.controllers;

import java.util.List;

import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import com.example.attendance_service.dto.AttendanceSessionResponse;
import com.example.attendance_service.dto.CreateAttendanceSessionRequest;
import com.example.attendance_service.dto.MarkAttendanceRequest;
import com.example.attendance_service.dto.MarkAttendanceResponse;
import com.example.attendance_service.dto.SessionAttendanceResponse;
import com.example.attendance_service.dto.StudentAttendanceRecordResponse;
import com.example.attendance_service.dto.UpdateSessionStatusRequest;
import com.example.attendance_service.service.AttendanceSessionService;

import jakarta.validation.Valid;
import jakarta.validation.constraints.Positive;

@RestController
@RequestMapping("/api/v1/attendance-service/sessions")
public class AttendanceSessionController {

    private final AttendanceSessionService attendanceSessionService;

    public AttendanceSessionController(AttendanceSessionService attendanceSessionService) {
        this.attendanceSessionService = attendanceSessionService;
    }

    @GetMapping
    @PreAuthorize("hasAnyRole('teacher', 'admin')")
    public ResponseEntity<List<AttendanceSessionResponse>> getSessions(
            @RequestParam(required = false) @Positive(message = "Module ID must be positive") Long moduleId,
            @RequestParam(required = false) Boolean active,
            Authentication authentication,
            @AuthenticationPrincipal Jwt jwt) {
        if (hasRole(authentication, "ROLE_admin")) {
            return ResponseEntity.ok(attendanceSessionService.getAllSessions(moduleId, active));
        }
        return ResponseEntity.ok(
                attendanceSessionService.getSessionsForTeacher(extractSubject(jwt), moduleId, active));
    }

    @GetMapping("/{sessionId}/attendance")
    @PreAuthorize("hasAnyRole('teacher', 'admin')")
    public ResponseEntity<SessionAttendanceResponse> getSessionAttendance(
            @PathVariable @Positive(message = "Session ID must be positive") Long sessionId,
            Authentication authentication,
            @AuthenticationPrincipal Jwt jwt) {
        if (hasRole(authentication, "ROLE_admin")) {
            return ResponseEntity.ok(attendanceSessionService.getSessionAttendanceForAdmin(sessionId));
        }
        return ResponseEntity.ok(
                attendanceSessionService.getSessionAttendanceForTeacher(sessionId, extractSubject(jwt)));
    }

    @PostMapping
    @PreAuthorize("hasRole('teacher')")
    public ResponseEntity<AttendanceSessionResponse> createSession(
            @Valid @RequestBody CreateAttendanceSessionRequest request,
            @AuthenticationPrincipal Jwt jwt) {
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(attendanceSessionService.createSession(request, extractSubject(jwt)));
    }

    @PatchMapping("/{sessionId}/status")
    @PreAuthorize("hasAnyRole('teacher', 'admin')")
    public ResponseEntity<AttendanceSessionResponse> updateSessionStatus(
            @PathVariable @Positive(message = "Session ID must be positive") Long sessionId,
            @Valid @RequestBody UpdateSessionStatusRequest request,
            Authentication authentication,
            @AuthenticationPrincipal Jwt jwt) {
        return ResponseEntity.ok(
                applyStatusChange(sessionId, request.active(), authentication, jwt));
    }

    @PostMapping("/{sessionId}/open")
    @PreAuthorize("hasAnyRole('teacher', 'admin')")
    public ResponseEntity<AttendanceSessionResponse> openSession(
            @PathVariable @Positive(message = "Session ID must be positive") Long sessionId,
            Authentication authentication,
            @AuthenticationPrincipal Jwt jwt) {
        return ResponseEntity.ok(
                applyStatusChange(sessionId, true, authentication, jwt));
    }

    @PostMapping("/{sessionId}/close")
    @PreAuthorize("hasAnyRole('teacher', 'admin')")
    public ResponseEntity<AttendanceSessionResponse> closeSession(
            @PathVariable @Positive(message = "Session ID must be positive") Long sessionId,
            Authentication authentication,
            @AuthenticationPrincipal Jwt jwt) {
        return ResponseEntity.ok(
                applyStatusChange(sessionId, false, authentication, jwt));
    }

    @PostMapping("/mark")
    @PreAuthorize("hasRole('student')")
    public ResponseEntity<MarkAttendanceResponse> markAttendance(
            @Valid @RequestBody MarkAttendanceRequest request,
            @AuthenticationPrincipal Jwt jwt) {
        return ResponseEntity.ok(
                attendanceSessionService.markAttendance(request, extractSubject(jwt)));
    }

    @GetMapping("/my-attendance")
    @PreAuthorize("hasRole('student')")
    public ResponseEntity<List<StudentAttendanceRecordResponse>> getMyAttendance(
            @RequestParam(required = false) @Positive(message = "Module ID must be positive") Long moduleId,
            @RequestParam(required = false) Boolean present,
            @AuthenticationPrincipal Jwt jwt) {
        return ResponseEntity.ok(
                attendanceSessionService.getAttendanceHistoryForStudent(
                        extractSubject(jwt),
                        moduleId,
                        present));
    }

    private AttendanceSessionResponse applyStatusChange(
            Long sessionId,
            boolean active,
            Authentication authentication,
            Jwt jwt) {
        if (hasRole(authentication, "ROLE_admin")) {
            return attendanceSessionService.updateSessionStatusForAdmin(sessionId, active);
        }
        return attendanceSessionService.updateSessionStatusForTeacher(
                sessionId,
                active,
                extractSubject(jwt));
    }

    private static boolean hasRole(Authentication authentication, String role) {
        return authentication != null && authentication.getAuthorities().stream()
                .anyMatch(authority -> role.equals(authority.getAuthority()));
    }

    private static String extractSubject(Jwt jwt) {
        return jwt != null ? jwt.getSubject() : null;
    }
}
