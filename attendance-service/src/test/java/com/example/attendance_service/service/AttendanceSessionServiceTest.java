package com.example.attendance_service.service;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.times;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.verifyNoInteractions;
import static org.mockito.Mockito.when;

import java.time.Clock;
import java.time.Instant;
import java.time.ZoneOffset;
import java.util.List;
import java.util.Optional;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.ArgumentCaptor;
import org.mockito.ArgumentMatchers;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.data.domain.Sort;
import org.springframework.data.jpa.domain.Specification;
import org.springframework.http.HttpStatus;
import org.springframework.web.server.ResponseStatusException;

import com.example.attendance_service.client.UserServiceClient;
import com.example.attendance_service.dto.AttendanceSessionResponse;
import com.example.attendance_service.dto.BatchStudentDetailsRequest;
import com.example.attendance_service.dto.CreateAttendanceSessionRequest;
import com.example.attendance_service.dto.MarkAttendanceRequest;
import com.example.attendance_service.dto.MarkAttendanceResponse;
import com.example.attendance_service.dto.SessionAttendanceResponse.StudentAttendance;
import com.example.attendance_service.dto.StudentAttendanceRecordResponse;
import com.example.attendance_service.dto.UserServiceModuleDto;
import com.example.attendance_service.dto.UserServiceStudentDto;
import com.example.attendance_service.entity.AttendanceSession;
import com.example.attendance_service.repository.AttendanceSessionRepository;

import feign.FeignException;
import feign.Request;
import feign.Request.HttpMethod;

@ExtendWith(MockitoExtension.class)
class AttendanceSessionServiceTest {

        private static final Instant FIXED_NOW = Instant.parse("2026-12-06T03:30:00Z");

        @Mock
        private AttendanceSessionRepository repository;

        @Mock
        private UserServiceClient userServiceClient;

        private AttendanceSessionService attendanceSessionService;

        @BeforeEach
        void setUp() {
                Clock fixedClock = Clock.fixed(FIXED_NOW, ZoneOffset.UTC);
                attendanceSessionService = new AttendanceSessionService(
                                repository,
                                userServiceClient,
                                fixedClock);
        }

        @Test
        void createSessionPersistsActiveSessionWithoutAutoExpiration() {
                when(repository.existsByCodeAndActiveTrue(anyString()))
                                .thenReturn(false);
                when(repository.save(any(AttendanceSession.class))).thenAnswer(invocation -> {
                        AttendanceSession session = invocation.getArgument(0);
                        session.setId(10L);
                        return session;
                });

                AttendanceSessionResponse response = attendanceSessionService.createSession(
                                new CreateAttendanceSessionRequest(4L, "  Week 3 - Clinical Lab  "),
                                " teacher-uuid-1 ");

                ArgumentCaptor<AttendanceSession> captor = ArgumentCaptor.forClass(AttendanceSession.class);
                verify(repository).save(captor.capture());

                AttendanceSession persisted = captor.getValue();
                assertThat(persisted.getModuleId()).isEqualTo(4L);
                assertThat(persisted.getTeacherId()).isEqualTo("teacher-uuid-1");
                assertThat(persisted.getTitle()).isEqualTo("Week 3 - Clinical Lab");
                assertThat(persisted.getCode()).matches("^\\d{4}$");
                assertThat(persisted.isActive()).isTrue();
                assertThat(persisted.getCreatedAt()).isEqualTo(FIXED_NOW);
                assertThat(persisted.getCodeExpiresAt()).isNull();

                assertThat(response.id()).isEqualTo(10L);
                assertThat(response.moduleId()).isEqualTo(4L);
                assertThat(response.teacherId()).isEqualTo("teacher-uuid-1");
                assertThat(response.title()).isEqualTo("Week 3 - Clinical Lab");
                assertThat(response.code()).isEqualTo(persisted.getCode());
                assertThat(response.active()).isTrue();
                assertThat(response.createdAt()).isEqualTo(FIXED_NOW);
                assertThat(response.codeExpiresAt()).isNull();
                assertThat(response.presentStudentIds()).isEmpty();
        }

        @Test
        void createSessionRetriesWhenGeneratedCodeCollidesWithActiveSession() {
                when(repository.existsByCodeAndActiveTrue(anyString()))
                                .thenReturn(true, false);
                when(repository.save(any(AttendanceSession.class))).thenAnswer(invocation -> {
                        AttendanceSession session = invocation.getArgument(0);
                        session.setId(11L);
                        return session;
                });

                AttendanceSessionResponse response = attendanceSessionService.createSession(
                                new CreateAttendanceSessionRequest(1L, "Lecture 1"),
                                "teacher-1");

                verify(repository, times(2))
                                .existsByCodeAndActiveTrue(anyString());
                assertThat(response.id()).isEqualTo(11L);
                assertThat(response.code()).matches("^\\d{4}$");
        }

        @Test
        void createSessionFailsWhenUniqueCodeCannotBeAllocated() {
                when(repository.existsByCodeAndActiveTrue(anyString()))
                                .thenReturn(true);

                assertThatThrownBy(() -> attendanceSessionService.createSession(
                                new CreateAttendanceSessionRequest(1L, "Lecture 1"),
                                "teacher-1"))
                                .isInstanceOf(ResponseStatusException.class)
                                .satisfies(ex -> assertThat(((ResponseStatusException) ex).getStatusCode())
                                                .isEqualTo(HttpStatus.SERVICE_UNAVAILABLE));

                verify(repository, times(25))
                                .existsByCodeAndActiveTrue(anyString());
        }

        @Test
        void createSessionRejectsMissingOrBlankTeacherSubject() {
                assertThatThrownBy(() -> attendanceSessionService.createSession(
                                new CreateAttendanceSessionRequest(1L, "Lecture 1"),
                                " "))
                                .isInstanceOf(ResponseStatusException.class)
                                .satisfies(ex -> assertThat(((ResponseStatusException) ex).getStatusCode())
                                                .isEqualTo(HttpStatus.UNAUTHORIZED));

                verifyNoInteractions(repository);
        }

        @Test
        void markAttendanceAddsStudentEvenAfterTwoMinutesWhileSessionIsOpen() {
                Instant createdAt = FIXED_NOW.minusSeconds(3600);
                AttendanceSession session = new AttendanceSession(
                                4L,
                                "teacher-1",
                                "Week 3 - Clinical Lab",
                                "4821",
                                createdAt,
                                null);
                session.setId(10L);

                when(repository.findFirstByCodeAndActiveTrueOrderByCreatedAtDesc("4821"))
                                .thenReturn(Optional.of(session));
                when(repository.save(any(AttendanceSession.class))).thenAnswer(invocation -> invocation.getArgument(0));

                MarkAttendanceResponse response = attendanceSessionService.markAttendance(
                                new MarkAttendanceRequest("4821"),
                                " student-uuid-1 ");

                verify(repository).save(session);
                assertThat(session.getPresentStudentIds()).containsExactly("student-uuid-1");
                assertThat(response).isEqualTo(new MarkAttendanceResponse(
                                10L,
                                4L,
                                "Week 3 - Clinical Lab",
                                "student-uuid-1",
                                false,
                                FIXED_NOW,
                                "Attendance marked successfully"));
        }

        @Test
        void markAttendanceIsIdempotentWhenStudentAlreadyMarked() {
                Instant createdAt = FIXED_NOW.minusSeconds(30);
                AttendanceSession session = new AttendanceSession(
                                4L,
                                "teacher-1",
                                "Week 3 - Clinical Lab",
                                "4821",
                                createdAt,
                                null);
                session.setId(10L);
                session.getPresentStudentIds().add("student-uuid-1");

                when(repository.findFirstByCodeAndActiveTrueOrderByCreatedAtDesc("4821"))
                                .thenReturn(Optional.of(session));

                MarkAttendanceResponse response = attendanceSessionService.markAttendance(
                                new MarkAttendanceRequest("4821"),
                                "student-uuid-1");

                verify(repository, never()).save(any());
                assertThat(response.alreadyMarked()).isTrue();
                assertThat(response.message()).isEqualTo("Attendance already marked for this session");
        }

        @Test
        void markAttendanceRejectsManuallyClosedSession() {
                Instant createdAt = FIXED_NOW.minusSeconds(30);
                AttendanceSession session = new AttendanceSession(
                                4L,
                                "teacher-1",
                                "Week 3 - Clinical Lab",
                                "4821",
                                createdAt,
                                null);
                session.setId(10L);
                session.setActive(false);

                when(repository.findFirstByCodeAndActiveTrueOrderByCreatedAtDesc("4821"))
                                .thenReturn(Optional.empty());
                when(repository.findFirstByCodeOrderByCreatedAtDesc("4821"))
                                .thenReturn(Optional.of(session));

                assertThatThrownBy(() -> attendanceSessionService.markAttendance(
                                new MarkAttendanceRequest("4821"),
                                "student-uuid-1"))
                                .isInstanceOf(ResponseStatusException.class)
                                .satisfies(ex -> assertThat(((ResponseStatusException) ex).getStatusCode())
                                                .isEqualTo(HttpStatus.CONFLICT));

                verify(repository, never()).save(any());
                assertThat(session.getPresentStudentIds()).isEmpty();
        }

        @Test
        void updateSessionStatusForTeacherClosesAndReopensOwnedSession() {
                AttendanceSession session = new AttendanceSession(
                                4L,
                                "teacher-uuid-1",
                                "Week 3 - Clinical Lab",
                                "4821",
                                FIXED_NOW,
                                null);
                session.setId(10L);
                when(repository.findById(10L)).thenReturn(Optional.of(session));
                when(repository.save(any(AttendanceSession.class))).thenAnswer(invocation -> invocation.getArgument(0));

                AttendanceSessionResponse closed = attendanceSessionService.updateSessionStatusForTeacher(
                                10L,
                                false,
                                "teacher-uuid-1");
                assertThat(closed.active()).isFalse();

                when(repository.existsByCodeAndActiveTrueAndIdNot("4821", 10L)).thenReturn(false);
                AttendanceSessionResponse reopened = attendanceSessionService.updateSessionStatusForTeacher(
                                10L,
                                true,
                                "teacher-uuid-1");
                assertThat(reopened.active()).isTrue();
        }

        @Test
        void updateSessionStatusForTeacherForbidsNonOwner() {
                AttendanceSession session = new AttendanceSession(
                                4L,
                                "teacher-owner",
                                "Week 3 - Clinical Lab",
                                "4821",
                                FIXED_NOW,
                                null);
                session.setId(10L);
                when(repository.findById(10L)).thenReturn(Optional.of(session));

                assertThatThrownBy(() -> attendanceSessionService.updateSessionStatusForTeacher(
                                10L,
                                false,
                                "teacher-other"))
                                .isInstanceOf(ResponseStatusException.class)
                                .satisfies(ex -> assertThat(((ResponseStatusException) ex).getStatusCode())
                                                .isEqualTo(HttpStatus.FORBIDDEN));

                verify(repository, never()).save(any());
        }

        @Test
        void updateSessionStatusForAdminUpdatesAnySession() {
                AttendanceSession session = new AttendanceSession(
                                4L,
                                "teacher-owner",
                                "Week 3 - Clinical Lab",
                                "4821",
                                FIXED_NOW,
                                null);
                session.setId(10L);
                when(repository.findById(10L)).thenReturn(Optional.of(session));
                when(repository.save(any(AttendanceSession.class))).thenAnswer(invocation -> invocation.getArgument(0));

                AttendanceSessionResponse closed = attendanceSessionService.updateSessionStatusForAdmin(10L, false);
                assertThat(closed.active()).isFalse();
        }

        @Test
        void markAttendanceThrowsNotFoundWhenNoActiveSessionMatchesCode() {
                when(repository.findFirstByCodeAndActiveTrueOrderByCreatedAtDesc("9999"))
                                .thenReturn(Optional.empty());

                assertThatThrownBy(() -> attendanceSessionService.markAttendance(
                                new MarkAttendanceRequest("9999"),
                                "student-uuid-1"))
                                .isInstanceOf(ResponseStatusException.class)
                                .satisfies(ex -> assertThat(((ResponseStatusException) ex).getStatusCode())
                                                .isEqualTo(HttpStatus.NOT_FOUND));
        }

        @Test
        void markAttendanceRejectsMissingOrBlankStudentSubject() {
                assertThatThrownBy(() -> attendanceSessionService.markAttendance(
                                new MarkAttendanceRequest("4821"),
                                " "))
                                .isInstanceOf(ResponseStatusException.class)
                                .satisfies(ex -> assertThat(((ResponseStatusException) ex).getStatusCode())
                                                .isEqualTo(HttpStatus.UNAUTHORIZED));

                verifyNoInteractions(repository);
        }

        @Test
        void getAllSessionsWithoutFiltersQueriesSortedSessionsAndMapsDtos() {
                AttendanceSession session = new AttendanceSession(
                                4L,
                                "teacher-1",
                                "Week 3 - Clinical Lab",
                                "4821",
                                FIXED_NOW,
                                null);
                session.setId(10L);
                session.getPresentStudentIds().add("student-1");

                Sort expectedSort = Sort.by(Sort.Order.desc("createdAt"), Sort.Order.desc("id"));
                when(repository.findAll(expectedSort)).thenReturn(List.of(session));

                List<AttendanceSessionResponse> result = attendanceSessionService.getAllSessions(null, null);

                assertThat(result).containsExactly(new AttendanceSessionResponse(
                                10L,
                                4L,
                                "teacher-1",
                                "Week 3 - Clinical Lab",
                                "4821",
                                true,
                                FIXED_NOW,
                                null,
                                List.of("student-1")));
        }

        @Test
        void getAllSessionsWithFiltersQueriesSpecificationAndMapsDtos() {
                AttendanceSession session = new AttendanceSession(
                                5L,
                                "teacher-2",
                                "Week 4 - Lab",
                                "1234",
                                FIXED_NOW,
                                null);
                session.setId(11L);

                when(repository.findAll(
                                ArgumentMatchers.<Specification<AttendanceSession>>any(),
                                any(Sort.class)))
                                .thenReturn(List.of(session));

                List<AttendanceSessionResponse> result = attendanceSessionService.getAllSessions(5L, true);

                assertThat(result).hasSize(1);
                assertThat(result.get(0).id()).isEqualTo(11L);
                assertThat(result.get(0).moduleId()).isEqualTo(5L);
        }

        @Test
        void getSessionsForTeacherQueriesSpecificationAndMapsDtos() {
                AttendanceSession session = new AttendanceSession(
                                4L,
                                "teacher-uuid-1",
                                "Week 3 - Clinical Lab",
                                "4821",
                                FIXED_NOW,
                                null);
                session.setId(10L);

                when(repository.findAll(
                                ArgumentMatchers.<Specification<AttendanceSession>>any(),
                                any(Sort.class)))
                                .thenReturn(List.of(session));

                List<AttendanceSessionResponse> result = attendanceSessionService.getSessionsForTeacher(
                                " teacher-uuid-1 ",
                                null,
                                null);

                assertThat(result).hasSize(1);
                assertThat(result.get(0).teacherId()).isEqualTo("teacher-uuid-1");
        }

        @Test
        void getSessionsForTeacherRejectsMissingOrBlankTeacherSubject() {
                assertThatThrownBy(() -> attendanceSessionService.getSessionsForTeacher(" ", null, null))
                                .isInstanceOf(ResponseStatusException.class)
                                .satisfies(ex -> assertThat(((ResponseStatusException) ex).getStatusCode())
                                                .isEqualTo(HttpStatus.UNAUTHORIZED));

                verifyNoInteractions(repository);
        }

        @Test
        void getSessionAttendanceForTeacherReturnsAttendanceWhenTeacherOwnsSession() {
                AttendanceSession session = new AttendanceSession(
                                4L,
                                "teacher-uuid-1",
                                "Week 3 - Clinical Lab",
                                "4821",
                                FIXED_NOW,
                                null);
                session.setId(10L);
                session.getPresentStudentIds().addAll(List.of("student-1", "student-2"));
                when(repository.findById(10L)).thenReturn(Optional.of(session));
                when(userServiceClient.getStudentsByIds(
                                new BatchStudentDetailsRequest(List.of("student-1", "student-2"))))
                                .thenReturn(List.of(new UserServiceStudentDto(
                                                "student-1",
                                                "amina.p",
                                                "Amina",
                                                "Perera",
                                                "amina@campus.edu",
                                                true,
                                                true,
                                                1700000000000L,
                                                List.of("student"))));

                var result = attendanceSessionService.getSessionAttendanceForTeacher(10L, " teacher-uuid-1 ");

                assertThat(result.sessionId()).isEqualTo(10L);
                assertThat(result.moduleId()).isEqualTo(4L);
                assertThat(result.teacherId()).isEqualTo("teacher-uuid-1");
                assertThat(result.title()).isEqualTo("Week 3 - Clinical Lab");
                assertThat(result.active()).isTrue();
                assertThat(result.presentCount()).isEqualTo(2);
                assertThat(result.presentStudentIds()).containsExactly("student-1", "student-2");
                assertThat(result.students()).containsExactly(
                                new StudentAttendance("student-1", "Amina Perera", "amina.p", "amina@campus.edu"),
                                new StudentAttendance("student-2", "student-2", null, null));
        }

        @Test
        void getSessionAttendanceFallsBackToStudentIdsWhenUserServiceFails() {
                AttendanceSession session = new AttendanceSession(
                                4L,
                                "teacher-uuid-1",
                                "Week 3 - Clinical Lab",
                                "4821",
                                FIXED_NOW,
                                null);
                session.setId(10L);
                session.getPresentStudentIds().add("student-1");
                when(repository.findById(10L)).thenReturn(Optional.of(session));

                Request dummyRequest = Request.create(
                                HttpMethod.POST,
                                "/api/v1/user-service/users/students/batch",
                                java.util.Map.of(),
                                null,
                                null,
                                null);
                when(userServiceClient.getStudentsByIds(any()))
                                .thenThrow(new FeignException.ServiceUnavailable(
                                                "user-service unavailable",
                                                dummyRequest,
                                                null,
                                                null));

                var result = attendanceSessionService.getSessionAttendanceForTeacher(10L, "teacher-uuid-1");

                assertThat(result.students()).containsExactly(
                                new StudentAttendance("student-1", "student-1", null, null));
        }

        @Test
        void getSessionAttendanceForTeacherForbidsOtherTeacher() {
                AttendanceSession session = new AttendanceSession(
                                4L,
                                "teacher-owner",
                                "Week 3 - Clinical Lab",
                                "4821",
                                FIXED_NOW,
                                null);
                session.setId(10L);
                when(repository.findById(10L)).thenReturn(Optional.of(session));

                assertThatThrownBy(() -> attendanceSessionService.getSessionAttendanceForTeacher(10L, "teacher-other"))
                                .isInstanceOf(ResponseStatusException.class)
                                .satisfies(ex -> assertThat(((ResponseStatusException) ex).getStatusCode())
                                                .isEqualTo(HttpStatus.FORBIDDEN));
        }

        @Test
        void getSessionAttendanceForTeacherThrowsNotFoundWhenSessionMissing() {
                when(repository.findById(99L)).thenReturn(Optional.empty());

                assertThatThrownBy(() -> attendanceSessionService.getSessionAttendanceForTeacher(99L, "teacher-1"))
                                .isInstanceOf(ResponseStatusException.class)
                                .satisfies(ex -> assertThat(((ResponseStatusException) ex).getStatusCode())
                                                .isEqualTo(HttpStatus.NOT_FOUND));
        }

        @Test
        void getSessionAttendanceForTeacherRejectsBlankTeacherSubject() {
                assertThatThrownBy(() -> attendanceSessionService.getSessionAttendanceForTeacher(10L, " "))
                                .isInstanceOf(ResponseStatusException.class)
                                .satisfies(ex -> assertThat(((ResponseStatusException) ex).getStatusCode())
                                                .isEqualTo(HttpStatus.UNAUTHORIZED));

                verifyNoInteractions(repository);
        }

        @Test
        void getSessionAttendanceForAdminReturnsAnySessionsAttendance() {
                AttendanceSession session = new AttendanceSession(
                                4L,
                                "teacher-owner",
                                "Week 3 - Clinical Lab",
                                "4821",
                                FIXED_NOW,
                                null);
                session.setId(10L);
                session.getPresentStudentIds().add("student-1");
                when(repository.findById(10L)).thenReturn(Optional.of(session));
                when(userServiceClient.getStudentsByIds(new BatchStudentDetailsRequest(List.of("student-1"))))
                                .thenReturn(List.of(new UserServiceStudentDto(
                                                "student-1",
                                                "amina.p",
                                                "Amina",
                                                "Perera",
                                                "amina@campus.edu",
                                                true,
                                                true,
                                                1700000000000L,
                                                List.of("student"))));

                var result = attendanceSessionService.getSessionAttendanceForAdmin(10L);

                assertThat(result.sessionId()).isEqualTo(10L);
                assertThat(result.presentCount()).isEqualTo(1);
                assertThat(result.presentStudentIds()).containsExactly("student-1");
                assertThat(result.students()).containsExactly(
                                new StudentAttendance("student-1", "Amina Perera", "amina.p", "amina@campus.edu"));
        }

        @Test
        void getSessionAttendanceForAdminThrowsNotFoundWhenSessionMissing() {
                when(repository.findById(99L)).thenReturn(Optional.empty());

                assertThatThrownBy(() -> attendanceSessionService.getSessionAttendanceForAdmin(99L))
                                .isInstanceOf(ResponseStatusException.class)
                                .satisfies(ex -> assertThat(((ResponseStatusException) ex).getStatusCode())
                                                .isEqualTo(HttpStatus.NOT_FOUND));
        }

        @Test
        void getAttendanceHistoryForStudentEnrichesWithEnrolledModulesAndFilters() {
                AttendanceSession presentSession = new AttendanceSession(
                                4L,
                                "teacher-1",
                                "Week 1 - Lecture",
                                "1111",
                                FIXED_NOW,
                                null);
                presentSession.setId(10L);
                presentSession.getPresentStudentIds().add("student-uuid-1");

                AttendanceSession absentSession = new AttendanceSession(
                                4L,
                                "teacher-1",
                                "Week 2 - Lab",
                                "2222",
                                FIXED_NOW.plusSeconds(600),
                                null);
                absentSession.setId(11L);
                absentSession.setActive(false);

                when(userServiceClient.getEnrolledModules()).thenReturn(List.of(
                                new UserServiceModuleDto(4L, "CS101", "Intro to CS", List.of("teacher-1"), List.of("student-uuid-1"))));
                when(repository.findForStudentModulesOrAttended(any(), anyString()))
                                .thenReturn(List.of(absentSession, presentSession));

                List<StudentAttendanceRecordResponse> all = attendanceSessionService.getAttendanceHistoryForStudent(
                                " student-uuid-1 ",
                                null,
                                null);

                assertThat(all).containsExactly(
                                new StudentAttendanceRecordResponse(11L, 4L, "CS101", "Intro to CS", "Week 2 - Lab", false, false, FIXED_NOW.plusSeconds(600)),
                                new StudentAttendanceRecordResponse(10L, 4L, "CS101", "Intro to CS", "Week 1 - Lecture", true, true, FIXED_NOW));

                List<StudentAttendanceRecordResponse> onlyPresent = attendanceSessionService.getAttendanceHistoryForStudent(
                                "student-uuid-1",
                                4L,
                                true);

                assertThat(onlyPresent).containsExactly(
                                new StudentAttendanceRecordResponse(10L, 4L, "CS101", "Intro to CS", "Week 1 - Lecture", true, true, FIXED_NOW));
        }

        @Test
        void getAttendanceHistoryForStudentFallsBackToAttendedSessionsWhenUserServiceFails() {
                AttendanceSession presentSession = new AttendanceSession(
                                4L,
                                "teacher-1",
                                "Week 1 - Lecture",
                                "1111",
                                FIXED_NOW,
                                null);
                presentSession.setId(10L);
                presentSession.getPresentStudentIds().add("student-uuid-1");

                Request dummyRequest = Request.create(
                                HttpMethod.GET,
                                "/api/v1/user-service/modules/enrolled",
                                java.util.Map.of(),
                                null,
                                null,
                                null);
                when(userServiceClient.getEnrolledModules())
                                .thenThrow(new FeignException.ServiceUnavailable(
                                                "user-service unavailable",
                                                dummyRequest,
                                                null,
                                                null));
                when(repository.findAttendedByStudent("student-uuid-1"))
                                .thenReturn(List.of(presentSession));

                List<StudentAttendanceRecordResponse> result = attendanceSessionService.getAttendanceHistoryForStudent(
                                "student-uuid-1",
                                null,
                                null);

                assertThat(result).containsExactly(
                                new StudentAttendanceRecordResponse(10L, 4L, null, null, "Week 1 - Lecture", true, true, FIXED_NOW));
        }
}
