package com.example.attendance_service.controllers;

import static org.mockito.Mockito.verifyNoInteractions;
import static org.mockito.Mockito.when;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.jwt;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.patch;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import java.time.Instant;
import java.util.List;

import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.webmvc.test.autoconfigure.WebMvcTest;
import org.springframework.context.annotation.Import;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.security.oauth2.jwt.JwtDecoder;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.web.server.ResponseStatusException;

import com.example.attendance_service.dto.AttendanceSessionResponse;
import com.example.attendance_service.dto.CreateAttendanceSessionRequest;
import com.example.attendance_service.dto.MarkAttendanceRequest;
import com.example.attendance_service.dto.MarkAttendanceResponse;
import com.example.attendance_service.dto.SessionAttendanceResponse;
import com.example.attendance_service.dto.SessionAttendanceResponse.StudentAttendance;
import com.example.attendance_service.dto.StudentAttendanceRecordResponse;
import com.example.attendance_service.security.SecurityConfig;
import com.example.attendance_service.service.AttendanceSessionService;

@WebMvcTest(AttendanceSessionController.class)
@Import(SecurityConfig.class)
class AttendanceSessionControllerTest {

        @Autowired
        private MockMvc mockMvc;

        @MockitoBean
        private AttendanceSessionService attendanceSessionService;

        @MockitoBean
        private JwtDecoder jwtDecoder;

        @Test
        void getSessionsAllowsTeacherAndScopesToTeacherSubject() throws Exception {
                Instant createdAt = Instant.parse("2026-12-06T03:30:00Z");
                Instant expiresAt = Instant.parse("2026-12-06T03:32:00Z");
                when(attendanceSessionService.getSessionsForTeacher("teacher-uuid-1", 5L, true))
                                .thenReturn(List.of(new AttendanceSessionResponse(
                                                12L,
                                                5L,
                                                "teacher-uuid-1",
                                                "Week 3 - Clinical Lab",
                                                "4821",
                                                true,
                                                createdAt,
                                                expiresAt,
                                                List.of("student-1"))));

                mockMvc.perform(get("/api/v1/attendance-service/sessions")
                                .param("moduleId", "5")
                                .param("active", "true")
                                .with(jwt()
                                                .jwt(token -> token.subject("teacher-uuid-1"))
                                                .authorities(new SimpleGrantedAuthority("ROLE_teacher"))))
                                .andExpect(status().isOk())
                                .andExpect(jsonPath("$[0].id").value(12))
                                .andExpect(jsonPath("$[0].moduleId").value(5))
                                .andExpect(jsonPath("$[0].teacherId").value("teacher-uuid-1"))
                                .andExpect(jsonPath("$[0].code").value("4821"))
                                .andExpect(jsonPath("$[0].presentStudentIds[0]").value("student-1"));
        }

        @Test
        void getSessionsAllowsAdminAndReturnsAllSessions() throws Exception {
                Instant createdAt = Instant.parse("2026-12-06T03:30:00Z");
                Instant expiresAt = Instant.parse("2026-12-06T03:32:00Z");
                when(attendanceSessionService.getAllSessions(null, null))
                                .thenReturn(List.of(new AttendanceSessionResponse(
                                                12L,
                                                5L,
                                                "teacher-uuid-1",
                                                "Week 3 - Clinical Lab",
                                                "4821",
                                                true,
                                                createdAt,
                                                expiresAt,
                                                List.of())));

                mockMvc.perform(get("/api/v1/attendance-service/sessions")
                                .with(jwt()
                                                .jwt(token -> token.subject("admin-uuid-1"))
                                                .authorities(new SimpleGrantedAuthority("ROLE_admin"))))
                                .andExpect(status().isOk())
                                .andExpect(jsonPath("$[0].id").value(12))
                                .andExpect(jsonPath("$[0].teacherId").value("teacher-uuid-1"));
        }

        @Test
        void getSessionsForbidsStudentRole() throws Exception {
                mockMvc.perform(get("/api/v1/attendance-service/sessions")
                                .with(jwt()
                                                .jwt(token -> token.subject("student-uuid-1"))
                                                .authorities(new SimpleGrantedAuthority("ROLE_student"))))
                                .andExpect(status().isForbidden());

                verifyNoInteractions(attendanceSessionService);
        }

        @Test
        void getSessionsRequiresAuthentication() throws Exception {
                mockMvc.perform(get("/api/v1/attendance-service/sessions"))
                                .andExpect(status().isUnauthorized());

                verifyNoInteractions(attendanceSessionService);
        }

        @Test
        void getSessionsRejectsNonPositiveModuleId() throws Exception {
                mockMvc.perform(get("/api/v1/attendance-service/sessions")
                                .param("moduleId", "0")
                                .with(jwt()
                                                .jwt(token -> token.subject("teacher-uuid-1"))
                                                .authorities(new SimpleGrantedAuthority("ROLE_teacher"))))
                                .andExpect(status().isBadRequest());

                verifyNoInteractions(attendanceSessionService);
        }

        @Test
        void getSessionAttendanceAllowsTeacherAndReturnsAttendance() throws Exception {
                Instant createdAt = Instant.parse("2026-12-06T03:30:00Z");
                Instant expiresAt = Instant.parse("2026-12-06T03:32:00Z");
                when(attendanceSessionService.getSessionAttendanceForTeacher(12L, "teacher-uuid-1"))
                                .thenReturn(new SessionAttendanceResponse(
                                                12L,
                                                5L,
                                                "teacher-uuid-1",
                                                "Week 3 - Clinical Lab",
                                                true,
                                                createdAt,
                                                expiresAt,
                                                2,
                                                List.of("student-1", "student-2"),
                                                List.of(
                                                                new StudentAttendance("student-1", "Amina Perera", "amina.p", "amina@campus.edu"),
                                                                new StudentAttendance("student-2", "Kasun Silva", "kasun.s", "kasun@campus.edu"))));

                mockMvc.perform(get("/api/v1/attendance-service/sessions/12/attendance")
                                .with(jwt()
                                                .jwt(token -> token.subject("teacher-uuid-1"))
                                                .authorities(new SimpleGrantedAuthority("ROLE_teacher"))))
                                .andExpect(status().isOk())
                                .andExpect(jsonPath("$.sessionId").value(12))
                                .andExpect(jsonPath("$.moduleId").value(5))
                                .andExpect(jsonPath("$.teacherId").value("teacher-uuid-1"))
                                .andExpect(jsonPath("$.title").value("Week 3 - Clinical Lab"))
                                .andExpect(jsonPath("$.active").value(true))
                                .andExpect(jsonPath("$.presentCount").value(2))
                                .andExpect(jsonPath("$.presentStudentIds[0]").value("student-1"))
                                .andExpect(jsonPath("$.presentStudentIds[1]").value("student-2"))
                                .andExpect(jsonPath("$.students[0].studentId").value("student-1"))
                                .andExpect(jsonPath("$.students[0].studentName").value("Amina Perera"))
                                .andExpect(jsonPath("$.students[0].username").value("amina.p"))
                                .andExpect(jsonPath("$.students[0].email").value("amina@campus.edu"))
                                .andExpect(jsonPath("$.students[1].studentId").value("student-2"))
                                .andExpect(jsonPath("$.students[1].studentName").value("Kasun Silva"));
        }

        @Test
        void getSessionAttendanceAllowsAdminAndReturnsAttendance() throws Exception {
                Instant createdAt = Instant.parse("2026-12-06T03:30:00Z");
                Instant expiresAt = Instant.parse("2026-12-06T03:32:00Z");
                when(attendanceSessionService.getSessionAttendanceForAdmin(12L))
                                .thenReturn(new SessionAttendanceResponse(
                                                12L,
                                                5L,
                                                "teacher-uuid-1",
                                                "Week 3 - Clinical Lab",
                                                false,
                                                createdAt,
                                                expiresAt,
                                                1,
                                                List.of("student-1"),
                                                List.of(new StudentAttendance("student-1", "Amina Perera", "amina.p", "amina@campus.edu"))));

                mockMvc.perform(get("/api/v1/attendance-service/sessions/12/attendance")
                                .with(jwt()
                                                .jwt(token -> token.subject("admin-uuid-1"))
                                                .authorities(new SimpleGrantedAuthority("ROLE_admin"))))
                                .andExpect(status().isOk())
                                .andExpect(jsonPath("$.sessionId").value(12))
                                .andExpect(jsonPath("$.presentCount").value(1))
                                .andExpect(jsonPath("$.presentStudentIds[0]").value("student-1"))
                                .andExpect(jsonPath("$.students[0].studentName").value("Amina Perera"));
        }

        @Test
        void getSessionAttendanceForbidsStudentRole() throws Exception {
                mockMvc.perform(get("/api/v1/attendance-service/sessions/12/attendance")
                                .with(jwt()
                                                .jwt(token -> token.subject("student-uuid-1"))
                                                .authorities(new SimpleGrantedAuthority("ROLE_student"))))
                                .andExpect(status().isForbidden());

                verifyNoInteractions(attendanceSessionService);
        }

        @Test
        void getSessionAttendanceRequiresAuthentication() throws Exception {
                mockMvc.perform(get("/api/v1/attendance-service/sessions/12/attendance"))
                                .andExpect(status().isUnauthorized());

                verifyNoInteractions(attendanceSessionService);
        }

        @Test
        void getSessionAttendanceRejectsNonPositiveSessionId() throws Exception {
                mockMvc.perform(get("/api/v1/attendance-service/sessions/0/attendance")
                                .with(jwt()
                                                .jwt(token -> token.subject("teacher-uuid-1"))
                                                .authorities(new SimpleGrantedAuthority("ROLE_teacher"))))
                                .andExpect(status().isBadRequest());

                verifyNoInteractions(attendanceSessionService);
        }

        @Test
        void getSessionAttendanceReturnsForbiddenWhenTeacherDoesNotOwnSession() throws Exception {
                when(attendanceSessionService.getSessionAttendanceForTeacher(12L, "teacher-other"))
                                .thenThrow(new ResponseStatusException(HttpStatus.FORBIDDEN,
                                                "Teacher does not own session: 12"));

                mockMvc.perform(get("/api/v1/attendance-service/sessions/12/attendance")
                                .with(jwt()
                                                .jwt(token -> token.subject("teacher-other"))
                                                .authorities(new SimpleGrantedAuthority("ROLE_teacher"))))
                                .andExpect(status().isForbidden());
        }

        @Test
        void createSessionAllowsTeacherAndReturnsCreatedSession() throws Exception {
                Instant createdAt = Instant.parse("2026-12-06T03:30:00Z");
                Instant expiresAt = Instant.parse("2026-12-06T03:32:00Z");
                when(attendanceSessionService.createSession(
                                new CreateAttendanceSessionRequest(5L, "Week 3 - Clinical Lab"),
                                "teacher-uuid-1"))
                                .thenReturn(new AttendanceSessionResponse(
                                                12L,
                                                5L,
                                                "teacher-uuid-1",
                                                "Week 3 - Clinical Lab",
                                                "4821",
                                                true,
                                                createdAt,
                                                expiresAt,
                                                List.of()));

                mockMvc.perform(post("/api/v1/attendance-service/sessions")
                                .with(jwt()
                                                .jwt(token -> token.subject("teacher-uuid-1"))
                                                .authorities(new SimpleGrantedAuthority("ROLE_teacher")))
                                .contentType(MediaType.APPLICATION_JSON)
                                .content("""
                                                {
                                                  "moduleId": 5,
                                                  "title": "Week 3 - Clinical Lab"
                                                }
                                                """))
                                .andExpect(status().isCreated())
                                .andExpect(jsonPath("$.id").value(12))
                                .andExpect(jsonPath("$.moduleId").value(5))
                                .andExpect(jsonPath("$.teacherId").value("teacher-uuid-1"))
                                .andExpect(jsonPath("$.title").value("Week 3 - Clinical Lab"))
                                .andExpect(jsonPath("$.code").value("4821"))
                                .andExpect(jsonPath("$.active").value(true))
                                .andExpect(jsonPath("$.createdAt").value("2026-12-06T03:30:00Z"))
                                .andExpect(jsonPath("$.codeExpiresAt").value("2026-12-06T03:32:00Z"))
                                .andExpect(jsonPath("$.presentStudentIds").isArray())
                                .andExpect(jsonPath("$.presentStudentIds").isEmpty());
        }

        @Test
        void createSessionForbidsNonTeacherRoles() throws Exception {
                mockMvc.perform(post("/api/v1/attendance-service/sessions")
                                .with(jwt()
                                                .jwt(token -> token.subject("student-uuid-1"))
                                                .authorities(new SimpleGrantedAuthority("ROLE_student")))
                                .contentType(MediaType.APPLICATION_JSON)
                                .content("""
                                                {
                                                  "moduleId": 5,
                                                  "title": "Week 3 - Clinical Lab"
                                                }
                                                """))
                                .andExpect(status().isForbidden());

                verifyNoInteractions(attendanceSessionService);
        }

        @Test
        void createSessionRequiresAuthentication() throws Exception {
                mockMvc.perform(post("/api/v1/attendance-service/sessions")
                                .contentType(MediaType.APPLICATION_JSON)
                                .content("""
                                                {
                                                  "moduleId": 5,
                                                  "title": "Week 3 - Clinical Lab"
                                                }
                                                """))
                                .andExpect(status().isUnauthorized());

                verifyNoInteractions(attendanceSessionService);
        }

        @Test
        void createSessionRejectsInvalidPayload() throws Exception {
                mockMvc.perform(post("/api/v1/attendance-service/sessions")
                                .with(jwt()
                                                .jwt(token -> token.subject("teacher-uuid-1"))
                                                .authorities(new SimpleGrantedAuthority("ROLE_teacher")))
                                .contentType(MediaType.APPLICATION_JSON)
                                .content("""
                                                {
                                                  "moduleId": 0,
                                                  "title": "   "
                                                }
                                                """))
                                .andExpect(status().isBadRequest());

                verifyNoInteractions(attendanceSessionService);
        }

        @Test
        void markAttendanceAllowsStudentAndReturnsMarkedResponse() throws Exception {
                Instant markedAt = Instant.parse("2026-12-06T03:31:00Z");
                when(attendanceSessionService.markAttendance(
                                new MarkAttendanceRequest("4821"),
                                "student-uuid-1"))
                                .thenReturn(new MarkAttendanceResponse(
                                                12L,
                                                5L,
                                                "Week 3 - Clinical Lab",
                                                "student-uuid-1",
                                                false,
                                                markedAt,
                                                "Attendance marked successfully"));

                mockMvc.perform(post("/api/v1/attendance-service/sessions/mark")
                                .with(jwt()
                                                .jwt(token -> token.subject("student-uuid-1"))
                                                .authorities(new SimpleGrantedAuthority("ROLE_student")))
                                .contentType(MediaType.APPLICATION_JSON)
                                .content("""
                                                {
                                                  "code": "4821"
                                                }
                                                """))
                                .andExpect(status().isOk())
                                .andExpect(jsonPath("$.sessionId").value(12))
                                .andExpect(jsonPath("$.moduleId").value(5))
                                .andExpect(jsonPath("$.title").value("Week 3 - Clinical Lab"))
                                .andExpect(jsonPath("$.studentId").value("student-uuid-1"))
                                .andExpect(jsonPath("$.alreadyMarked").value(false))
                                .andExpect(jsonPath("$.markedAt").value("2026-12-06T03:31:00Z"))
                                .andExpect(jsonPath("$.message").value("Attendance marked successfully"));
        }

        @Test
        void markAttendanceForbidsNonStudentRoles() throws Exception {
                mockMvc.perform(post("/api/v1/attendance-service/sessions/mark")
                                .with(jwt()
                                                .jwt(token -> token.subject("teacher-uuid-1"))
                                                .authorities(new SimpleGrantedAuthority("ROLE_teacher")))
                                .contentType(MediaType.APPLICATION_JSON)
                                .content("""
                                                {
                                                  "code": "4821"
                                                }
                                                """))
                                .andExpect(status().isForbidden());

                verifyNoInteractions(attendanceSessionService);
        }

        @Test
        void markAttendanceRequiresAuthentication() throws Exception {
                mockMvc.perform(post("/api/v1/attendance-service/sessions/mark")
                                .contentType(MediaType.APPLICATION_JSON)
                                .content("""
                                                {
                                                  "code": "4821"
                                                }
                                                """))
                                .andExpect(status().isUnauthorized());

                verifyNoInteractions(attendanceSessionService);
        }

        @Test
        void markAttendanceRejectsInvalidCodeFormat() throws Exception {
                mockMvc.perform(post("/api/v1/attendance-service/sessions/mark")
                                .with(jwt()
                                                .jwt(token -> token.subject("student-uuid-1"))
                                                .authorities(new SimpleGrantedAuthority("ROLE_student")))
                                .contentType(MediaType.APPLICATION_JSON)
                                .content("""
                                                {
                                                  "code": "12ab"
                                                }
                                                """))
                                .andExpect(status().isBadRequest());

                verifyNoInteractions(attendanceSessionService);
        }

        @Test
        void markAttendanceReturnsConflictWhenSessionIsClosed() throws Exception {
                when(attendanceSessionService.markAttendance(
                                new MarkAttendanceRequest("4821"),
                                "student-uuid-1"))
                                .thenThrow(new ResponseStatusException(HttpStatus.CONFLICT, "Attendance session is closed"));

                mockMvc.perform(post("/api/v1/attendance-service/sessions/mark")
                                .with(jwt()
                                                .jwt(token -> token.subject("student-uuid-1"))
                                                .authorities(new SimpleGrantedAuthority("ROLE_student")))
                                .contentType(MediaType.APPLICATION_JSON)
                                .content("""
                                                {
                                                  "code": "4821"
                                                }
                                                """))
                                .andExpect(status().isConflict());
        }

        @Test
        void updateSessionStatusAllowsTeacherToCloseAndReopenOwnedSession() throws Exception {
                Instant createdAt = Instant.parse("2026-12-06T03:30:00Z");
                when(attendanceSessionService.updateSessionStatusForTeacher(12L, false, "teacher-uuid-1"))
                                .thenReturn(new AttendanceSessionResponse(
                                                12L,
                                                5L,
                                                "teacher-uuid-1",
                                                "Week 3 - Clinical Lab",
                                                "4821",
                                                false,
                                                createdAt,
                                                null,
                                                List.of()));

                mockMvc.perform(patch("/api/v1/attendance-service/sessions/12/status")
                                .with(jwt()
                                                .jwt(token -> token.subject("teacher-uuid-1"))
                                                .authorities(new SimpleGrantedAuthority("ROLE_teacher")))
                                .contentType(MediaType.APPLICATION_JSON)
                                .content("""
                                                {
                                                  "active": false
                                                }
                                                """))
                                .andExpect(status().isOk())
                                .andExpect(jsonPath("$.id").value(12))
                                .andExpect(jsonPath("$.active").value(false));
        }

        @Test
        void openAndCloseEndpointsAllowTeacherAndAdminAndForbidStudent() throws Exception {
                Instant createdAt = Instant.parse("2026-12-06T03:30:00Z");
                when(attendanceSessionService.updateSessionStatusForAdmin(12L, true))
                                .thenReturn(new AttendanceSessionResponse(
                                                12L,
                                                5L,
                                                "teacher-uuid-1",
                                                "Week 3 - Clinical Lab",
                                                "4821",
                                                true,
                                                createdAt,
                                                null,
                                                List.of()));
                when(attendanceSessionService.updateSessionStatusForTeacher(12L, false, "teacher-uuid-1"))
                                .thenReturn(new AttendanceSessionResponse(
                                                12L,
                                                5L,
                                                "teacher-uuid-1",
                                                "Week 3 - Clinical Lab",
                                                "4821",
                                                false,
                                                createdAt,
                                                null,
                                                List.of()));

                mockMvc.perform(post("/api/v1/attendance-service/sessions/12/open")
                                .with(jwt()
                                                .jwt(token -> token.subject("admin-uuid-1"))
                                                .authorities(new SimpleGrantedAuthority("ROLE_admin"))))
                                .andExpect(status().isOk())
                                .andExpect(jsonPath("$.active").value(true));

                mockMvc.perform(post("/api/v1/attendance-service/sessions/12/close")
                                .with(jwt()
                                                .jwt(token -> token.subject("teacher-uuid-1"))
                                                .authorities(new SimpleGrantedAuthority("ROLE_teacher"))))
                                .andExpect(status().isOk())
                                .andExpect(jsonPath("$.active").value(false));

                mockMvc.perform(post("/api/v1/attendance-service/sessions/12/close")
                                .with(jwt()
                                                .jwt(token -> token.subject("student-uuid-1"))
                                                .authorities(new SimpleGrantedAuthority("ROLE_student"))))
                                .andExpect(status().isForbidden());
        }

        @Test
        void getMyAttendanceAllowsStudentAndForbidsTeacher() throws Exception {
                Instant createdAt = Instant.parse("2026-12-06T03:30:00Z");
                when(attendanceSessionService.getAttendanceHistoryForStudent("student-uuid-1", 4L, true))
                                .thenReturn(List.of(new StudentAttendanceRecordResponse(
                                                10L,
                                                4L,
                                                "CS101",
                                                "Intro to CS",
                                                "Week 1 - Lecture",
                                                true,
                                                true,
                                                createdAt)));

                mockMvc.perform(get("/api/v1/attendance-service/sessions/my-attendance")
                                .param("moduleId", "4")
                                .param("present", "true")
                                .with(jwt()
                                                .jwt(token -> token.subject("student-uuid-1"))
                                                .authorities(new SimpleGrantedAuthority("ROLE_student"))))
                                .andExpect(status().isOk())
                                .andExpect(jsonPath("$[0].sessionId").value(10))
                                .andExpect(jsonPath("$[0].moduleCode").value("CS101"))
                                .andExpect(jsonPath("$[0].present").value(true));

                mockMvc.perform(get("/api/v1/attendance-service/sessions/my-attendance")
                                .with(jwt()
                                                .jwt(token -> token.subject("teacher-uuid-1"))
                                                .authorities(new SimpleGrantedAuthority("ROLE_teacher"))))
                                .andExpect(status().isForbidden());
        }
}
