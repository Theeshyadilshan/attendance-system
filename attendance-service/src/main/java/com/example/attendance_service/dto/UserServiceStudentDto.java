package com.example.attendance_service.dto;

import java.util.List;
import java.util.stream.Collectors;
import java.util.stream.Stream;

import com.fasterxml.jackson.annotation.JsonIgnoreProperties;

/**
 * Student user details returned by user-service.
 */
@JsonIgnoreProperties(ignoreUnknown = true)
public record UserServiceStudentDto(
        String id,
        String username,
        String firstName,
        String lastName,
        String email,
        boolean enabled,
        boolean emailVerified,
        Long createdTimestamp,
        List<String> roles) {

    public UserServiceStudentDto {
        roles = roles != null ? List.copyOf(roles) : List.of();
    }

    /**
     * Resolves a human-readable display name from first/last name or username.
     */
    public String resolveDisplayName() {
        String fullName = Stream.of(firstName, lastName)
                .filter(part -> part != null && !part.isBlank())
                .map(String::trim)
                .collect(Collectors.joining(" "));
        if (!fullName.isBlank()) {
            return fullName;
        }
        if (username != null && !username.isBlank()) {
            return username.trim();
        }
        return id;
    }
}
