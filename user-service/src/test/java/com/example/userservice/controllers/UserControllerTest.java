package com.example.userservice.controllers;

import static org.mockito.Mockito.verifyNoInteractions;
import static org.mockito.Mockito.when;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.jwt;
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
import com.example.userservice.security.SecurityConfig;
import com.example.userservice.services.UserService;

@WebMvcTest(UserController.class)
@Import(SecurityConfig.class)
class UserControllerTest {

    @Autowired
    private MockMvc mockMvc;

    @MockitoBean
    private UserService userService;

    @MockitoBean
    private JwtDecoder jwtDecoder;

    @Test
    void adminGetUsersAllowsAdminWithRolesAndPagination() throws Exception {
        when(userService.getKeycloakUsers(0, 20)).thenReturn(List.of(
                new KeycloakUser(
                        "u-1",
                        "alice",
                        "Alice",
                        "Smith",
                        "alice@example.com",
                        true,
                        true,
                        1700000000000L,
                        List.of("teacher"))));

        mockMvc.perform(get("/api/v1/user-service/users")
                        .param("first", "0")
                        .param("max", "20")
                        .with(jwt().authorities(new SimpleGrantedAuthority("ROLE_admin"))))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$[0].id").value("u-1"))
                .andExpect(jsonPath("$[0].roles[0]").value("teacher"));
    }

    @Test
    void adminGetUsersForbidsTeacher() throws Exception {
        mockMvc.perform(get("/api/v1/user-service/users")
                        .with(jwt().authorities(new SimpleGrantedAuthority("ROLE_teacher"))))
                .andExpect(status().isForbidden());

        verifyNoInteractions(userService);
    }

    @Test
    void changeUserRoleAllowsAdminAndReturnsUpdatedUser() throws Exception {
        when(userService.changeUserRole("u-1", "teacher")).thenReturn(
                new KeycloakUser(
                        "u-1",
                        "alice",
                        "Alice",
                        "Smith",
                        "alice@example.com",
                        true,
                        true,
                        1700000000000L,
                        List.of("teacher")));

        mockMvc.perform(put("/api/v1/user-service/users/u-1/role")
                        .with(jwt().authorities(new SimpleGrantedAuthority("ROLE_admin")))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "role": "teacher"
                                }
                                """))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.id").value("u-1"))
                .andExpect(jsonPath("$.roles[0]").value("teacher"));
    }

    @Test
    void changeUserRoleForbidsTeacher() throws Exception {
        mockMvc.perform(put("/api/v1/user-service/users/u-1/role")
                        .with(jwt().authorities(new SimpleGrantedAuthority("ROLE_teacher")))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "role": "teacher"
                                }
                                """))
                .andExpect(status().isForbidden());

        verifyNoInteractions(userService);
    }

    @Test
    void changeUserRoleRejectsInvalidRole() throws Exception {
        mockMvc.perform(put("/api/v1/user-service/users/u-1/role")
                        .with(jwt().authorities(new SimpleGrantedAuthority("ROLE_admin")))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "role": "superadmin"
                                }
                                """))
                .andExpect(status().isBadRequest());

        verifyNoInteractions(userService);
    }

    @Test
    void getStudentsByIdsAllowsTeacherAndAdmin() throws Exception {
        when(userService.getKeycloakUsersByIds(List.of("s-1", "s-2"))).thenReturn(List.of(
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

        mockMvc.perform(post("/api/v1/user-service/users/students/batch")
                        .with(jwt().authorities(new SimpleGrantedAuthority("ROLE_teacher")))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "studentIds": ["s-1", "s-2"]
                                }
                                """))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$[0].id").value("s-1"))
                .andExpect(jsonPath("$[0].username").value("student1"))
                .andExpect(jsonPath("$[0].roles[0]").value("student"));

        mockMvc.perform(post("/api/v1/user-service/users/students/batch")
                        .with(jwt().authorities(new SimpleGrantedAuthority("ROLE_admin")))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "studentIds": ["s-1", "s-2"]
                                }
                                """))
                .andExpect(status().isOk());
    }

    @Test
    void getStudentsByIdsForbidsStudentRole() throws Exception {
        mockMvc.perform(post("/api/v1/user-service/users/students/batch")
                        .with(jwt().authorities(new SimpleGrantedAuthority("ROLE_student")))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "studentIds": ["s-1"]
                                }
                                """))
                .andExpect(status().isForbidden());

        verifyNoInteractions(userService);
    }

    @Test
    void getStudentsByIdsRejectsNullOrBlankStudentIds() throws Exception {
        mockMvc.perform(post("/api/v1/user-service/users/students/batch")
                        .with(jwt().authorities(new SimpleGrantedAuthority("ROLE_teacher")))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{}"))
                .andExpect(status().isBadRequest());

        mockMvc.perform(post("/api/v1/user-service/users/students/batch")
                        .with(jwt().authorities(new SimpleGrantedAuthority("ROLE_teacher")))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "studentIds": [" "]
                                }
                                """))
                .andExpect(status().isBadRequest());

        verifyNoInteractions(userService);
    }
}
