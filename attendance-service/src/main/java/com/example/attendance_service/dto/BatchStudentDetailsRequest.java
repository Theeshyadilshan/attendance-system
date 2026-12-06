package com.example.attendance_service.dto;

import java.util.List;

/**
 * Request payload sent to user-service to fetch student details in batch.
 */
public record BatchStudentDetailsRequest(List<String> studentIds) {
}
