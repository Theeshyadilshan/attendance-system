package com.example.userservice.services;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.springframework.test.web.client.match.MockRestRequestMatchers.content;
import static org.springframework.test.web.client.match.MockRestRequestMatchers.header;
import static org.springframework.test.web.client.match.MockRestRequestMatchers.method;
import static org.springframework.test.web.client.match.MockRestRequestMatchers.requestTo;
import static org.springframework.test.web.client.response.MockRestResponseCreators.withNoContent;
import static org.springframework.test.web.client.response.MockRestResponseCreators.withResourceNotFound;
import static org.springframework.test.web.client.response.MockRestResponseCreators.withSuccess;

import java.util.List;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpMethod;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.test.web.client.MockRestServiceServer;
import org.springframework.web.client.RestClient;
import org.springframework.web.server.ResponseStatusException;

import com.example.userservice.config.KeycloakProperties;
import com.example.userservice.dto.KeycloakUser;

class UserServicesTest {

        private KeycloakProperties properties;
        private MockRestServiceServer mockServer;
        private UserService userServices;

        @BeforeEach
        void setUp() {
                properties = new KeycloakProperties();
                properties.setServerUrl("http://localhost:8080");
                properties.setRealm("react");
                properties.getAdmin().setClientId("student-service-admin");
                properties.getAdmin().setClientSecret("test-secret");

                RestClient.Builder builder = RestClient.builder()
                                .baseUrl(properties.getServerUrl());
                mockServer = MockRestServiceServer.bindTo(builder).build();
                userServices = new UserService(properties, builder.build());
        }

        @Test
        void getKeycloakUsersFetchesTokenAndReturnsUsers() {
                mockServer.expect(requestTo("http://localhost:8080/realms/react/protocol/openid-connect/token"))
                                .andExpect(method(HttpMethod.POST))
                                .andExpect(content().contentTypeCompatibleWith(MediaType.APPLICATION_FORM_URLENCODED))
                                .andExpect(content().string(org.hamcrest.Matchers.allOf(
                                                org.hamcrest.Matchers.containsString("grant_type=client_credentials"),
                                                org.hamcrest.Matchers.containsString("client_id=student-service-admin"),
                                                org.hamcrest.Matchers.containsString("client_secret=test-secret"))))
                                .andRespond(withSuccess(
                                                """
                                                                {
                                                                  "access_token": "mock-admin-token",
                                                                  "token_type": "Bearer",
                                                                  "expires_in": 300
                                                                }
                                                                """,
                                                MediaType.APPLICATION_JSON));

                mockServer.expect(requestTo("http://localhost:8080/admin/realms/react/users"))
                                .andExpect(method(HttpMethod.GET))
                                .andExpect(header(HttpHeaders.AUTHORIZATION, "Bearer mock-admin-token"))
                                .andRespond(withSuccess(
                                                """
                                                                [
                                                                  {
                                                                    "id": "u-1",
                                                                    "username": "alice",
                                                                    "firstName": "Alice",
                                                                    "lastName": "Smith",
                                                                    "email": "alice@example.com",
                                                                    "enabled": true,
                                                                    "emailVerified": true,
                                                                    "createdTimestamp": 1700000000000,
                                                                    "totp": false
                                                                  }
                                                                ]
                                                                """,
                                                MediaType.APPLICATION_JSON));

                mockServer.expect(requestTo("http://localhost:8080/admin/realms/react/users/u-1/role-mappings/realm/composite"))
                                .andExpect(method(HttpMethod.GET))
                                .andExpect(header(HttpHeaders.AUTHORIZATION, "Bearer mock-admin-token"))
                                .andRespond(withSuccess(
                                                """
                                                                [
                                                                  { "id": "r-1", "name": "default-roles-react" },
                                                                  { "id": "r-2", "name": "offline_access" },
                                                                  { "id": "r-3", "name": "uma_authorization" },
                                                                  { "id": "r-4", "name": "teacher" }
                                                                ]
                                                                """,
                                                MediaType.APPLICATION_JSON));

                List<KeycloakUser> users = userServices.getKeycloakUsers();

                mockServer.verify();
                assertThat(users).containsExactly(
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
        }

        @Test
        void getKeycloakUsersSupportsPaginationParameters() {
                mockServer.expect(requestTo("http://localhost:8080/realms/react/protocol/openid-connect/token"))
                                .andExpect(method(HttpMethod.POST))
                                .andRespond(withSuccess(
                                                """
                                                                {
                                                                  "access_token": "mock-admin-token"
                                                                }
                                                                """,
                                                MediaType.APPLICATION_JSON));

                mockServer.expect(requestTo("http://localhost:8080/admin/realms/react/users?first=20&max=10"))
                                .andExpect(method(HttpMethod.GET))
                                .andExpect(header(HttpHeaders.AUTHORIZATION, "Bearer mock-admin-token"))
                                .andRespond(withSuccess(
                                                """
                                                                [
                                                                  {
                                                                    "id": "u-2",
                                                                    "username": "bob",
                                                                    "firstName": "Bob",
                                                                    "lastName": "Jones",
                                                                    "email": "bob@example.com",
                                                                    "enabled": true,
                                                                    "emailVerified": false,
                                                                    "createdTimestamp": 1700000000500
                                                                  }
                                                                ]
                                                                """,
                                                MediaType.APPLICATION_JSON));

                mockServer.expect(requestTo("http://localhost:8080/admin/realms/react/users/u-2/role-mappings/realm/composite"))
                                .andExpect(method(HttpMethod.GET))
                                .andExpect(header(HttpHeaders.AUTHORIZATION, "Bearer mock-admin-token"))
                                .andRespond(withSuccess(
                                                """
                                                                [
                                                                  { "id": "r-5", "name": "student" }
                                                                ]
                                                                """,
                                                MediaType.APPLICATION_JSON));

                List<KeycloakUser> users = userServices.getKeycloakUsers(20, 10);

                mockServer.verify();
                assertThat(users).containsExactly(
                                new KeycloakUser(
                                                "u-2",
                                                "bob",
                                                "Bob",
                                                "Jones",
                                                "bob@example.com",
                                                true,
                                                false,
                                                1700000000500L,
                                                List.of("student")));
        }

        @Test
        void getKeycloakUsersFailsFastWhenClientSecretIsMissing() {
                properties.getAdmin().setClientSecret(" ");

                assertThatThrownBy(() -> userServices.getKeycloakUsers())
                                .isInstanceOf(IllegalStateException.class)
                                .hasMessageContaining("keycloak.admin.client-secret");
        }

        @Test
        void changeUserRoleReplacesManagedRoleAndReturnsUpdatedUser() {
                mockServer.expect(requestTo("http://localhost:8080/realms/react/protocol/openid-connect/token"))
                                .andExpect(method(HttpMethod.POST))
                                .andRespond(withSuccess(
                                                """
                                                                {
                                                                  "access_token": "mock-admin-token"
                                                                }
                                                                """,
                                                MediaType.APPLICATION_JSON));

                mockServer.expect(requestTo("http://localhost:8080/admin/realms/react/users/u-1"))
                                .andExpect(method(HttpMethod.GET))
                                .andExpect(header(HttpHeaders.AUTHORIZATION, "Bearer mock-admin-token"))
                                .andRespond(withSuccess(
                                                """
                                                                {
                                                                  "id": "u-1",
                                                                  "username": "alice",
                                                                  "firstName": "Alice",
                                                                  "lastName": "Smith",
                                                                  "email": "alice@example.com",
                                                                  "enabled": true,
                                                                  "emailVerified": true,
                                                                  "createdTimestamp": 1700000000000
                                                                }
                                                                """,
                                                MediaType.APPLICATION_JSON));

                mockServer.expect(requestTo("http://localhost:8080/admin/realms/react/roles/teacher"))
                                .andExpect(method(HttpMethod.GET))
                                .andExpect(header(HttpHeaders.AUTHORIZATION, "Bearer mock-admin-token"))
                                .andRespond(withSuccess(
                                                """
                                                                {
                                                                  "id": "r-teacher",
                                                                  "name": "teacher"
                                                                }
                                                                """,
                                                MediaType.APPLICATION_JSON));

                mockServer.expect(requestTo("http://localhost:8080/admin/realms/react/users/u-1/role-mappings/realm"))
                                .andExpect(method(HttpMethod.GET))
                                .andExpect(header(HttpHeaders.AUTHORIZATION, "Bearer mock-admin-token"))
                                .andRespond(withSuccess(
                                                """
                                                                [
                                                                  { "id": "r-default", "name": "default-roles-react" },
                                                                  { "id": "r-student", "name": "student" }
                                                                ]
                                                                """,
                                                MediaType.APPLICATION_JSON));

                mockServer.expect(requestTo("http://localhost:8080/admin/realms/react/users/u-1/role-mappings/realm"))
                                .andExpect(method(HttpMethod.DELETE))
                                .andExpect(header(HttpHeaders.AUTHORIZATION, "Bearer mock-admin-token"))
                                .andExpect(content().json("""
                                                [
                                                  { "id": "r-student", "name": "student" }
                                                ]
                                                """))
                                .andRespond(withNoContent());

                mockServer.expect(requestTo("http://localhost:8080/admin/realms/react/users/u-1/role-mappings/realm"))
                                .andExpect(method(HttpMethod.POST))
                                .andExpect(header(HttpHeaders.AUTHORIZATION, "Bearer mock-admin-token"))
                                .andExpect(content().json("""
                                                [
                                                  { "id": "r-teacher", "name": "teacher" }
                                                ]
                                                """))
                                .andRespond(withNoContent());

                mockServer.expect(requestTo("http://localhost:8080/admin/realms/react/users/u-1/role-mappings/realm/composite"))
                                .andExpect(method(HttpMethod.GET))
                                .andExpect(header(HttpHeaders.AUTHORIZATION, "Bearer mock-admin-token"))
                                .andRespond(withSuccess(
                                                """
                                                                [
                                                                  { "id": "r-default", "name": "default-roles-react" },
                                                                  { "id": "r-teacher", "name": "teacher" }
                                                                ]
                                                                """,
                                                MediaType.APPLICATION_JSON));

                KeycloakUser updated = userServices.changeUserRole("u-1", "Teacher");

                mockServer.verify();
                assertThat(updated.roles()).containsExactly("teacher");
        }

        @Test
        void changeUserRoleThrowsNotFoundWhenUserIsMissing() {
                mockServer.expect(requestTo("http://localhost:8080/realms/react/protocol/openid-connect/token"))
                                .andExpect(method(HttpMethod.POST))
                                .andRespond(withSuccess(
                                                """
                                                                {
                                                                  "access_token": "mock-admin-token"
                                                                }
                                                                """,
                                                MediaType.APPLICATION_JSON));

                mockServer.expect(requestTo("http://localhost:8080/admin/realms/react/users/missing"))
                                .andExpect(method(HttpMethod.GET))
                                .andRespond(withResourceNotFound());

                assertThatThrownBy(() -> userServices.changeUserRole("missing", "teacher"))
                                .isInstanceOf(ResponseStatusException.class)
                                .satisfies(ex -> assertThat(((ResponseStatusException) ex).getStatusCode())
                                                .isEqualTo(HttpStatus.NOT_FOUND));
        }

        @Test
        void changeUserRoleRejectsUnsupportedRole() {
                assertThatThrownBy(() -> userServices.changeUserRole("u-1", "superadmin"))
                                .isInstanceOf(ResponseStatusException.class)
                                .satisfies(ex -> assertThat(((ResponseStatusException) ex).getStatusCode())
                                                .isEqualTo(HttpStatus.BAD_REQUEST));
        }

        @Test
        void getKeycloakUsersByIdsFetchesUsersAndSkipsMissingIds() {
                mockServer.expect(requestTo("http://localhost:8080/realms/react/protocol/openid-connect/token"))
                                .andExpect(method(HttpMethod.POST))
                                .andRespond(withSuccess(
                                                """
                                                                {
                                                                  "access_token": "mock-admin-token"
                                                                }
                                                                """,
                                                MediaType.APPLICATION_JSON));

                mockServer.expect(requestTo("http://localhost:8080/admin/realms/react/users/s-1"))
                                .andExpect(method(HttpMethod.GET))
                                .andExpect(header(HttpHeaders.AUTHORIZATION, "Bearer mock-admin-token"))
                                .andRespond(withSuccess(
                                                """
                                                                {
                                                                  "id": "s-1",
                                                                  "username": "student1",
                                                                  "firstName": "Bob",
                                                                  "lastName": "Jones",
                                                                  "email": "bob@example.com",
                                                                  "enabled": true,
                                                                  "emailVerified": true,
                                                                  "createdTimestamp": 1700000000000
                                                                }
                                                                """,
                                                MediaType.APPLICATION_JSON));

                mockServer.expect(requestTo("http://localhost:8080/admin/realms/react/users/s-1/role-mappings/realm/composite"))
                                .andExpect(method(HttpMethod.GET))
                                .andExpect(header(HttpHeaders.AUTHORIZATION, "Bearer mock-admin-token"))
                                .andRespond(withSuccess(
                                                """
                                                                [
                                                                  { "id": "r-1", "name": "default-roles-react" },
                                                                  { "id": "r-2", "name": "student" }
                                                                ]
                                                                """,
                                                MediaType.APPLICATION_JSON));

                mockServer.expect(requestTo("http://localhost:8080/admin/realms/react/users/s-missing"))
                                .andExpect(method(HttpMethod.GET))
                                .andExpect(header(HttpHeaders.AUTHORIZATION, "Bearer mock-admin-token"))
                                .andRespond(withResourceNotFound());

                List<KeycloakUser> result = userServices.getKeycloakUsersByIds(List.of(" s-1 ", "s-missing", "s-1"));

                mockServer.verify();
                assertThat(result).containsExactly(
                                new KeycloakUser(
                                                "s-1",
                                                "student1",
                                                "Bob",
                                                "Jones",
                                                "bob@example.com",
                                                true,
                                                true,
                                                1700000000000L,
                                                List.of("student")));
        }

        @Test
        void getKeycloakUsersByIdsReturnsEmptyWithoutCallingKeycloakWhenInputIsEmpty() {
                assertThat(userServices.getKeycloakUsersByIds(List.of())).isEmpty();
                mockServer.verify();
        }
}
