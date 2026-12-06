package com.example.attendance_service.client;

import java.util.List;

import org.springframework.cloud.openfeign.FeignClient;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;

import com.example.attendance_service.dto.BatchStudentDetailsRequest;
import com.example.attendance_service.dto.UserServiceModuleDto;
import com.example.attendance_service.dto.UserServiceStudentDto;

/**
 * Feign client for fetching student user details from user-service.
 */
@FeignClient(name = "user-service")
public interface UserServiceClient {

    @PostMapping("/api/v1/user-service/users/students/batch")
    List<UserServiceStudentDto> getStudentsByIds(@RequestBody BatchStudentDetailsRequest request);

    @GetMapping("/api/v1/user-service/modules/enrolled")
    List<UserServiceModuleDto> getEnrolledModules();
}
