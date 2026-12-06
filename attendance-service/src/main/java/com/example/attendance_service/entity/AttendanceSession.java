package com.example.attendance_service.entity;

import java.time.Instant;
import java.util.LinkedHashSet;
import java.util.Set;

import jakarta.persistence.CollectionTable;
import jakarta.persistence.Column;
import jakarta.persistence.ElementCollection;
import jakarta.persistence.Entity;
import jakarta.persistence.FetchType;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.Table;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

@Getter
@Setter
@NoArgsConstructor
@Entity
@Table(name = "attendance_sessions")
public class AttendanceSession {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false)
    private Long moduleId;

    @Column(nullable = false)
    private String teacherId;

    @Column(nullable = false, length = 255)
    private String title;

    @Column(nullable = false, length = 4)
    private String code;

    @Column(nullable = false)
    private boolean active = true;

    @Column(nullable = false)
    private Instant createdAt;

    @Column
    private Instant codeExpiresAt;

    @ElementCollection(fetch = FetchType.EAGER)
    @CollectionTable(name = "attendance_session_present_students", joinColumns = @JoinColumn(name = "session_id"))
    @Column(name = "student_id", nullable = false)
    private Set<String> presentStudentIds = new LinkedHashSet<>();

    public AttendanceSession(
            Long moduleId,
            String teacherId,
            String title,
            String code,
            Instant createdAt,
            Instant codeExpiresAt) {
        this.moduleId = moduleId;
        this.teacherId = teacherId;
        this.title = title;
        this.code = code;
        this.active = true;
        this.createdAt = createdAt;
        this.codeExpiresAt = codeExpiresAt;
    }
}
