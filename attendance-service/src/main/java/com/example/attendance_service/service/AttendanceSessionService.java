package com.example.attendance_service.service;

import java.security.SecureRandom;
import java.time.Clock;
import java.time.Instant;
import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.data.domain.Sort;
import org.springframework.data.jpa.domain.Specification;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import com.example.attendance_service.client.UserServiceClient;
import com.example.attendance_service.dto.AttendanceSessionResponse;
import com.example.attendance_service.dto.BatchStudentDetailsRequest;
import com.example.attendance_service.dto.CreateAttendanceSessionRequest;
import com.example.attendance_service.dto.MarkAttendanceRequest;
import com.example.attendance_service.dto.MarkAttendanceResponse;
import com.example.attendance_service.dto.SessionAttendanceResponse;
import com.example.attendance_service.dto.StudentAttendanceRecordResponse;
import com.example.attendance_service.dto.UserServiceModuleDto;
import com.example.attendance_service.dto.UserServiceStudentDto;
import com.example.attendance_service.entity.AttendanceSession;
import com.example.attendance_service.repository.AttendanceSessionRepository;

import feign.FeignException;

@Service
public class AttendanceSessionService {

    private static final Logger log = LoggerFactory.getLogger(AttendanceSessionService.class);
    private static final int MAX_CODE_ATTEMPTS = 25;
    private static final int USER_BATCH_SIZE = 200;

    private final AttendanceSessionRepository repository;
    private final UserServiceClient userServiceClient;
    private final Clock clock;
    private final SecureRandom random = new SecureRandom();

    @Autowired
    public AttendanceSessionService(
            AttendanceSessionRepository repository,
            UserServiceClient userServiceClient) {
        this(repository, userServiceClient, Clock.systemUTC());
    }

    AttendanceSessionService(
            AttendanceSessionRepository repository,
            UserServiceClient userServiceClient,
            Clock clock) {
        this.repository = repository;
        this.userServiceClient = userServiceClient;
        this.clock = clock;
    }

    /**
     * Creates a new open attendance session with a unique 4-digit code.
     * Sessions remain open until manually closed by a teacher or admin.
     */
    @Transactional
    public AttendanceSessionResponse createSession(
            CreateAttendanceSessionRequest request,
            String teacherId) {
        String normalizedTeacherId = requireSubjectId(teacherId);
        Instant now = Instant.now(clock);
        String code = generateUniqueActiveCode();

        AttendanceSession session = new AttendanceSession(
                request.moduleId(),
                normalizedTeacherId,
                request.title().trim(),
                code,
                now,
                null);

        AttendanceSession savedSession = repository.save(session);
        return AttendanceSessionResponse.from(savedSession);
    }

    /**
     * Marks a student present in an open session matching the 4-digit code.
     * Manually closed sessions reject new attendance submissions.
     */
    @Transactional
    public MarkAttendanceResponse markAttendance(
            MarkAttendanceRequest request,
            String studentId) {
        String normalizedStudentId = requireSubjectId(studentId);
        Instant now = Instant.now(clock);
        String normalizedCode = request.code().trim();

        AttendanceSession session = repository
                .findFirstByCodeAndActiveTrueOrderByCreatedAtDesc(normalizedCode)
                .orElseGet(() -> {
                    AttendanceSession latestMatching = repository
                            .findFirstByCodeOrderByCreatedAtDesc(normalizedCode)
                            .orElse(null);
                    if (latestMatching != null && !latestMatching.isActive()) {
                        throw new ResponseStatusException(
                                HttpStatus.CONFLICT,
                                "Attendance session is closed");
                    }
                    throw new ResponseStatusException(
                            HttpStatus.NOT_FOUND,
                            "No active attendance session matches that code");
                });

        boolean alreadyMarked = !session.getPresentStudentIds().add(normalizedStudentId);
        if (!alreadyMarked) {
            repository.save(session);
        }

        return new MarkAttendanceResponse(
                session.getId(),
                session.getModuleId(),
                session.getTitle(),
                normalizedStudentId,
                alreadyMarked,
                now,
                alreadyMarked
                        ? "Attendance already marked for this session"
                        : "Attendance marked successfully");
    }

    /**
     * Opens or closes a session for an admin user.
     */
    @Transactional
    public AttendanceSessionResponse updateSessionStatusForAdmin(Long sessionId, boolean active) {
        return updateSessionStatus(findSessionById(sessionId), active);
    }

    /**
     * Opens or closes a session after verifying teacher ownership.
     */
    @Transactional
    public AttendanceSessionResponse updateSessionStatusForTeacher(
            Long sessionId,
            boolean active,
            String teacherId) {
        String normalizedTeacherId = requireSubjectId(teacherId);
        AttendanceSession session = findSessionById(sessionId);

        if (!normalizedTeacherId.equals(session.getTeacherId())) {
            throw new ResponseStatusException(
                    HttpStatus.FORBIDDEN,
                    "Teacher does not own session: " + sessionId);
        }

        return updateSessionStatus(session, active);
    }

    private AttendanceSessionResponse updateSessionStatus(AttendanceSession session, boolean active) {
        if (active && !session.isActive()
                && repository.existsByCodeAndActiveTrueAndIdNot(session.getCode(), session.getId())) {
            session.setCode(generateUniqueActiveCode());
        }
        session.setActive(active);
        session.setCodeExpiresAt(null);
        AttendanceSession savedSession = repository.save(session);
        return AttendanceSessionResponse.from(savedSession);
    }

    /**
     * Returns all attendance sessions matching optional module and active filters,
     * newest first.
     */
    @Transactional(readOnly = true)
    public List<AttendanceSessionResponse> getAllSessions(Long moduleId, Boolean active) {
        return findSessions(null, moduleId, active);
    }

    /**
     * Returns attendance sessions created by the given teacher matching optional
     * filters, newest first.
     */
    @Transactional(readOnly = true)
    public List<AttendanceSessionResponse> getSessionsForTeacher(
            String teacherId,
            Long moduleId,
            Boolean active) {
        return findSessions(requireSubjectId(teacherId), moduleId, active);
    }

    /**
     * Returns recorded student attendance for a session (admin access).
     */
    @Transactional(readOnly = true)
    public SessionAttendanceResponse getSessionAttendanceForAdmin(Long sessionId) {
        return buildSessionAttendanceResponse(findSessionById(sessionId));
    }

    /**
     * Returns recorded student attendance for a session after verifying teacher
     * ownership.
     */
    @Transactional(readOnly = true)
    public SessionAttendanceResponse getSessionAttendanceForTeacher(Long sessionId, String teacherId) {
        String normalizedTeacherId = requireSubjectId(teacherId);
        AttendanceSession session = findSessionById(sessionId);

        if (!normalizedTeacherId.equals(session.getTeacherId())) {
            throw new ResponseStatusException(
                    HttpStatus.FORBIDDEN,
                    "Teacher does not own session: " + sessionId);
        }

        return buildSessionAttendanceResponse(session);
    }

    /**
     * Returns attendance history across the student's enrolled modules and any sessions
     * where the student is marked present, newest first.
     */
    @Transactional(readOnly = true)
    public List<StudentAttendanceRecordResponse> getAttendanceHistoryForStudent(
            String studentId,
            Long moduleId,
            Boolean present) {
        String normalizedStudentId = requireSubjectId(studentId);

        Map<Long, UserServiceModuleDto> modulesById = fetchEnrolledModules();
        List<AttendanceSession> sessions = modulesById.isEmpty()
                ? repository.findAttendedByStudent(normalizedStudentId)
                : repository.findForStudentModulesOrAttended(modulesById.keySet(), normalizedStudentId);

        return sessions.stream()
                .filter(session -> moduleId == null || moduleId.equals(session.getModuleId()))
                .map(session -> {
                    boolean isPresent = session.getPresentStudentIds().contains(normalizedStudentId);
                    UserServiceModuleDto module = modulesById.get(session.getModuleId());
                    return new StudentAttendanceRecordResponse(
                            session.getId(),
                            session.getModuleId(),
                            module != null ? module.moduleCode() : null,
                            module != null ? module.moduleName() : null,
                            session.getTitle(),
                            session.isActive(),
                            isPresent,
                            session.getCreatedAt());
                })
                .filter(record -> present == null || record.present() == present)
                .toList();
    }

    private Map<Long, UserServiceModuleDto> fetchEnrolledModules() {
        Map<Long, UserServiceModuleDto> modulesById = new LinkedHashMap<>();
        try {
            List<UserServiceModuleDto> enrolled = userServiceClient.getEnrolledModules();
            if (enrolled != null) {
                for (UserServiceModuleDto mod : enrolled) {
                    if (mod != null && mod.id() != null) {
                        modulesById.put(mod.id(), mod);
                    }
                }
            }
        } catch (FeignException ex) {
            log.warn("Failed to fetch enrolled modules from user-service; falling back to attended sessions only", ex);
        }
        return modulesById;
    }

    private SessionAttendanceResponse buildSessionAttendanceResponse(AttendanceSession session) {
        Map<String, UserServiceStudentDto> studentDetails = fetchStudentDetails(
                List.copyOf(session.getPresentStudentIds()));
        return SessionAttendanceResponse.from(session, studentDetails);
    }

    private Map<String, UserServiceStudentDto> fetchStudentDetails(List<String> studentIds) {
        if (studentIds.isEmpty()) {
            return Map.of();
        }

        Map<String, UserServiceStudentDto> detailsById = new LinkedHashMap<>();
        try {
            for (int start = 0; start < studentIds.size(); start += USER_BATCH_SIZE) {
                List<String> batch = studentIds.subList(
                        start,
                        Math.min(start + USER_BATCH_SIZE, studentIds.size()));
                List<UserServiceStudentDto> users = userServiceClient.getStudentsByIds(
                        new BatchStudentDetailsRequest(batch));
                if (users != null) {
                    for (UserServiceStudentDto user : users) {
                        if (user != null && user.id() != null) {
                            detailsById.put(user.id(), user);
                        }
                    }
                }
            }
        } catch (FeignException ex) {
            log.warn("Failed to fetch student details from user-service; falling back to stored names", ex);
        }
        return detailsById;
    }

    private AttendanceSession findSessionById(Long sessionId) {
        return repository.findById(sessionId)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND,
                        "Attendance session not found: " + sessionId));
    }

    private List<AttendanceSessionResponse> findSessions(
            String teacherId,
            Long moduleId,
            Boolean active) {
        List<Specification<AttendanceSession>> filters = new ArrayList<>();
        if (teacherId != null) {
            filters.add((root, query, cb) -> cb.equal(root.get("teacherId"), teacherId));
        }
        if (moduleId != null) {
            filters.add((root, query, cb) -> cb.equal(root.get("moduleId"), moduleId));
        }
        if (active != null) {
            filters.add((root, query, cb) -> cb.equal(root.get("active"), active));
        }

        Sort sort = Sort.by(Sort.Order.desc("createdAt"), Sort.Order.desc("id"));
        List<AttendanceSession> sessions = filters.isEmpty()
                ? repository.findAll(sort)
                : repository.findAll(Specification.allOf(filters), sort);

        return sessions.stream()
                .map(AttendanceSessionResponse::from)
                .toList();
    }

    private String generateUniqueActiveCode() {
        for (int attempt = 0; attempt < MAX_CODE_ATTEMPTS; attempt++) {
            String candidate = String.valueOf(1000 + random.nextInt(9000));
            if (!repository.existsByCodeAndActiveTrue(candidate)) {
                return candidate;
            }
        }
        throw new ResponseStatusException(
                HttpStatus.SERVICE_UNAVAILABLE,
                "Unable to allocate unique attendance session code");
    }

    private static String requireSubjectId(String subjectId) {
        if (subjectId == null || subjectId.isBlank()) {
            throw new ResponseStatusException(
                    HttpStatus.UNAUTHORIZED,
                    "Missing user subject in authentication token");
        }
        return subjectId.trim();
    }
}
