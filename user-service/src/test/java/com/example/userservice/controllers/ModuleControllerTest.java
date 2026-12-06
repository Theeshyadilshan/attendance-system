package com.example.userservice.controllers;

import static org.mockito.Mockito.doNothing;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.verifyNoInteractions;
import static org.mockito.Mockito.when;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.jwt;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import java.util.List;

import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.webmvc.test.autoconfigure.WebMvcTest;
import org.springframework.context.annotation.Import;
import org.springframework.http.MediaType;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.security.oauth2.jwt.JwtDecoder;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.web.servlet.MockMvc;

import com.example.userservice.dto.KeycloakUser;
import com.example.userservice.dto.ModuleAssignmentRequest;
import com.example.userservice.dto.ModuleRequest;
import com.example.userservice.dto.ModuleResponse;
import com.example.userservice.security.SecurityConfig;
import com.example.userservice.services.ModuleService;

@WebMvcTest(ModuleController.class)
@Import(SecurityConfig.class)
class ModuleControllerTest {

    @Autowired
    private MockMvc mockMvc;

    @MockitoBean
    private ModuleService moduleService;

    @MockitoBean
    private JwtDecoder jwtDecoder;

    @Test
    void getModulesAllowsAdminAndReturnsResponseDtos() throws Exception {
        when(moduleService.getModules()).thenReturn(List.of(
                new ModuleResponse(1L, "CS101", "Intro to CS", List.of("t-1"), List.of("s-1"))));

        mockMvc.perform(get("/api/v1/user-service/modules")
                        .with(jwt().authorities(new SimpleGrantedAuthority("ROLE_admin"))))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$[0].id").value(1))
                .andExpect(jsonPath("$[0].moduleCode").value("CS101"))
                .andExpect(jsonPath("$[0].moduleName").value("Intro to CS"))
                .andExpect(jsonPath("$[0].teacherIds[0]").value("t-1"))
                .andExpect(jsonPath("$[0].studentIds[0]").value("s-1"));
    }

    @Test
    void getModulesForbidsNonAdminRoles() throws Exception {
        mockMvc.perform(get("/api/v1/user-service/modules")
                        .with(jwt().authorities(new SimpleGrantedAuthority("ROLE_student"))))
                .andExpect(status().isForbidden());

        verifyNoInteractions(moduleService);
    }

    @Test
    void getModulesRequiresAuthentication() throws Exception {
        mockMvc.perform(get("/api/v1/user-service/modules"))
                .andExpect(status().isUnauthorized());

        verifyNoInteractions(moduleService);
    }

    @Test
    void createModuleReturnsCreatedResponseDto() throws Exception {
        when(moduleService.createModule(new ModuleRequest("CS101", "Intro to CS")))
                .thenReturn(new ModuleResponse(1L, "CS101", "Intro to CS", List.of(), List.of()));

        mockMvc.perform(post("/api/v1/user-service/modules")
                        .with(jwt().authorities(new SimpleGrantedAuthority("ROLE_admin")))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "moduleCode": "CS101",
                                  "moduleName": "Intro to CS"
                                }
                                """))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.id").value(1))
                .andExpect(jsonPath("$.moduleCode").value("CS101"))
                .andExpect(jsonPath("$.moduleName").value("Intro to CS"));
    }

    @Test
    void createModuleRejectsBlankFields() throws Exception {
        mockMvc.perform(post("/api/v1/user-service/modules")
                        .with(jwt().authorities(new SimpleGrantedAuthority("ROLE_admin")))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "moduleCode": " ",
                                  "moduleName": ""
                                }
                                """))
                .andExpect(status().isBadRequest());

        verifyNoInteractions(moduleService);
    }

    @Test
    void assignUsersAllowsAdminAndReturnsUpdatedModule() throws Exception {
        when(moduleService.assignUsers(
                1L,
                new ModuleAssignmentRequest(List.of("t-1"), List.of("s-1", "s-2"))))
                .thenReturn(new ModuleResponse(
                        1L,
                        "CS101",
                        "Intro to CS",
                        List.of("t-1"),
                        List.of("s-1", "s-2")));

        mockMvc.perform(put("/api/v1/user-service/modules/1/assignments")
                        .with(jwt().authorities(new SimpleGrantedAuthority("ROLE_admin")))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "teacherIds": ["t-1"],
                                  "studentIds": ["s-1", "s-2"]
                                }
                                """))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.id").value(1))
                .andExpect(jsonPath("$.teacherIds[0]").value("t-1"))
                .andExpect(jsonPath("$.studentIds[0]").value("s-1"))
                .andExpect(jsonPath("$.studentIds[1]").value("s-2"));
    }

    @Test
    void assignUsersForbidsTeacher() throws Exception {
        mockMvc.perform(put("/api/v1/user-service/modules/1/assignments")
                        .with(jwt().authorities(new SimpleGrantedAuthority("ROLE_teacher")))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "teacherIds": ["t-1"]
                                }
                                """))
                .andExpect(status().isForbidden());

        verifyNoInteractions(moduleService);
    }

    @Test
    void assignUsersRejectsBlankUserId() throws Exception {
        mockMvc.perform(put("/api/v1/user-service/modules/1/assignments")
                        .with(jwt().authorities(new SimpleGrantedAuthority("ROLE_admin")))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "teacherIds": [" "]
                                }
                                """))
                .andExpect(status().isBadRequest());

        verifyNoInteractions(moduleService);
    }

    @Test
    void getAssignedModulesAllowsTeacherUsingJwtSubject() throws Exception {
        when(moduleService.getAssignedModulesForTeacher("teacher-uuid-1")).thenReturn(List.of(
                new ModuleResponse(1L, "CS101", "Intro to CS", List.of("teacher-uuid-1"), List.of())));

        mockMvc.perform(get("/api/v1/user-service/modules/assigned")
                        .with(jwt()
                                .jwt(token -> token.subject("teacher-uuid-1"))
                                .authorities(new SimpleGrantedAuthority("ROLE_teacher"))))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$[0].id").value(1))
                .andExpect(jsonPath("$[0].moduleCode").value("CS101"))
                .andExpect(jsonPath("$[0].teacherIds[0]").value("teacher-uuid-1"));
    }

    @Test
    void getAssignedModulesForbidsNonTeacherRoles() throws Exception {
        mockMvc.perform(get("/api/v1/user-service/modules/assigned")
                        .with(jwt().authorities(new SimpleGrantedAuthority("ROLE_student"))))
                .andExpect(status().isForbidden());

        verifyNoInteractions(moduleService);
    }

    @Test
    void getAssignedModulesRequiresAuthentication() throws Exception {
        mockMvc.perform(get("/api/v1/user-service/modules/assigned"))
                .andExpect(status().isUnauthorized());

        verifyNoInteractions(moduleService);
    }

    @Test
    void getModuleStudentsAllowsTeacherAndReturnsStudents() throws Exception {
        when(moduleService.getStudentsForModule(1L, "teacher-uuid-1")).thenReturn(List.of(
                new KeycloakUser(
                        "s-1",
                        "student1",
                        "Alice",
                        "Smith",
                        "alice@example.com",
                        true,
                        true,
                        1700000000000L,
                        List.of("student"))));

        mockMvc.perform(get("/api/v1/user-service/modules/1/students")
                        .with(jwt()
                                .jwt(token -> token.subject("teacher-uuid-1"))
                                .authorities(new SimpleGrantedAuthority("ROLE_teacher"))))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$[0].id").value("s-1"))
                .andExpect(jsonPath("$[0].username").value("student1"))
                .andExpect(jsonPath("$[0].roles[0]").value("student"));
    }

    @Test
    void getModuleStudentsForbidsNonTeacherRoles() throws Exception {
        mockMvc.perform(get("/api/v1/user-service/modules/1/students")
                        .with(jwt().authorities(new SimpleGrantedAuthority("ROLE_student"))))
                .andExpect(status().isForbidden());

        verifyNoInteractions(moduleService);
    }

    @Test
    void getModuleStudentsRequiresAuthentication() throws Exception {
        mockMvc.perform(get("/api/v1/user-service/modules/1/students"))
                .andExpect(status().isUnauthorized());

        verifyNoInteractions(moduleService);
    }

    @Test
    void updateModuleAllowsAdminAndReturnsUpdatedDto() throws Exception {
        when(moduleService.updateModule(1L, new ModuleRequest("CS101A", "Computer Science I")))
                .thenReturn(new ModuleResponse(1L, "CS101A", "Computer Science I", List.of("t-1"), List.of()));

        mockMvc.perform(put("/api/v1/user-service/modules/1")
                        .with(jwt().authorities(new SimpleGrantedAuthority("ROLE_admin")))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "moduleCode": "CS101A",
                                  "moduleName": "Computer Science I"
                                }
                                """))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.id").value(1))
                .andExpect(jsonPath("$.moduleCode").value("CS101A"))
                .andExpect(jsonPath("$.moduleName").value("Computer Science I"));
    }

    @Test
    void updateModuleForbidsNonAdminAndRejectsBlankFields() throws Exception {
        mockMvc.perform(put("/api/v1/user-service/modules/1")
                        .with(jwt().authorities(new SimpleGrantedAuthority("ROLE_teacher")))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "moduleCode": "CS101A",
                                  "moduleName": "Computer Science I"
                                }
                                """))
                .andExpect(status().isForbidden());

        mockMvc.perform(put("/api/v1/user-service/modules/1")
                        .with(jwt().authorities(new SimpleGrantedAuthority("ROLE_admin")))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "moduleCode": " ",
                                  "moduleName": ""
                                }
                                """))
                .andExpect(status().isBadRequest());

        verifyNoInteractions(moduleService);
    }

    @Test
    void deleteModuleAllowsAdminAndForbidsNonAdmin() throws Exception {
        doNothing().when(moduleService).deleteModule(1L);

        mockMvc.perform(delete("/api/v1/user-service/modules/1")
                        .with(jwt().authorities(new SimpleGrantedAuthority("ROLE_admin"))))
                .andExpect(status().isNoContent());

        verify(moduleService).deleteModule(1L);

        mockMvc.perform(delete("/api/v1/user-service/modules/1")
                        .with(jwt().authorities(new SimpleGrantedAuthority("ROLE_teacher"))))
                .andExpect(status().isForbidden());
    }

    @Test
    void getEnrolledModulesAllowsStudentAndForbidsNonStudent() throws Exception {
        when(moduleService.getEnrolledModulesForStudent("student-uuid-1")).thenReturn(List.of(
                new ModuleResponse(1L, "CS101", "Intro to CS", List.of("t-1"), List.of("student-uuid-1"))));

        mockMvc.perform(get("/api/v1/user-service/modules/enrolled")
                        .with(jwt()
                                .jwt(token -> token.subject("student-uuid-1"))
                                .authorities(new SimpleGrantedAuthority("ROLE_student"))))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$[0].id").value(1))
                .andExpect(jsonPath("$[0].moduleCode").value("CS101"))
                .andExpect(jsonPath("$[0].studentIds[0]").value("student-uuid-1"));

        mockMvc.perform(get("/api/v1/user-service/modules/enrolled")
                        .with(jwt().authorities(new SimpleGrantedAuthority("ROLE_teacher"))))
                .andExpect(status().isForbidden());
    }
}
