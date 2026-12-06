package com.example.userservice.dto;

import java.util.List;

import com.example.userservice.entity.Module;

/**
 * Response payload representing a module and its assigned user IDs.
 */
public record ModuleResponse(
        Long id,
        String moduleCode,
        String moduleName,
        List<String> teacherIds,
        List<String> studentIds) {

    public ModuleResponse {
        teacherIds = teacherIds != null ? List.copyOf(teacherIds) : List.of();
        studentIds = studentIds != null ? List.copyOf(studentIds) : List.of();
    }

    /**
     * Maps a {@link Module} entity to a {@link ModuleResponse} DTO.
     */
    public static ModuleResponse from(Module module) {
        return new ModuleResponse(
                module.getId(),
                module.getModuleCode(),
                module.getModuleName(),
                module.getTeacherIds() != null ? List.copyOf(module.getTeacherIds()) : List.of(),
                module.getStudentIds() != null ? List.copyOf(module.getStudentIds()) : List.of());
    }
}
