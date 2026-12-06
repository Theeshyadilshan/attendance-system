package com.example.attendance_service.repository;

import java.util.Collection;
import java.util.List;
import java.util.Optional;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.JpaSpecificationExecutor;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import com.example.attendance_service.entity.AttendanceSession;

public interface AttendanceSessionRepository
        extends JpaRepository<AttendanceSession, Long>, JpaSpecificationExecutor<AttendanceSession> {

    boolean existsByCodeAndActiveTrue(String code);

    boolean existsByCodeAndActiveTrueAndIdNot(String code, Long id);

    Optional<AttendanceSession> findFirstByCodeAndActiveTrueOrderByCreatedAtDesc(String code);

    Optional<AttendanceSession> findFirstByCodeOrderByCreatedAtDesc(String code);

    @Query("""
            SELECT DISTINCT s
            FROM AttendanceSession s
            JOIN s.presentStudentIds p
            WHERE p = :studentId
            ORDER BY s.createdAt DESC, s.id DESC
            """)
    List<AttendanceSession> findAttendedByStudent(@Param("studentId") String studentId);

    @Query("""
            SELECT DISTINCT s
            FROM AttendanceSession s
            LEFT JOIN s.presentStudentIds p
            WHERE s.moduleId IN :moduleIds OR p = :studentId
            ORDER BY s.createdAt DESC, s.id DESC
            """)
    List<AttendanceSession> findForStudentModulesOrAttended(
            @Param("moduleIds") Collection<Long> moduleIds,
            @Param("studentId") String studentId);
}
