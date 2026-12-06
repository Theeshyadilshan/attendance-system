package com.example.attendance_service.dto;

import java.util.List;

import com.fasterxml.jackson.annotation.JsonIgnoreProperties;

/**
 * Module representation returned by user-service for enrolled students.
 */
@JsonIgnoreProperties(ignoreUnknown = true)
public record UserServiceModuleDto(
        Long id,
        String moduleCode,
        String moduleName,
        List<String> teacherIds,
        List<String> studentIds) {
}
