package com.example.userservice.services;

import java.util.Collection;
import java.util.LinkedHashSet;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.Optional;
import java.util.Set;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.core.ParameterizedTypeReference;
import org.springframework.http.HttpMethod;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.stereotype.Service;
import org.springframework.util.LinkedMultiValueMap;
import org.springframework.util.MultiValueMap;
import org.springframework.web.client.HttpClientErrorException;
import org.springframework.web.client.RestClient;
import org.springframework.web.server.ResponseStatusException;

import com.example.userservice.config.KeycloakProperties;
import com.example.userservice.dto.KeycloakUser;
import com.fasterxml.jackson.annotation.JsonIgnoreProperties;
import com.fasterxml.jackson.annotation.JsonProperty;

@Service
public class UserService {

    private static final ParameterizedTypeReference<List<KeycloakUser>> KEYCLOAK_USER_LIST_TYPE = new ParameterizedTypeReference<>() {
    };
    private static final ParameterizedTypeReference<List<KeycloakRole>> KEYCLOAK_ROLE_LIST_TYPE = new ParameterizedTypeReference<>() {
    };
    private static final Set<String> DEFAULT_KEYCLOAK_ROLES = Set.of("offline_access", "uma_authorization");
    private static final Set<String> MANAGED_APPLICATION_ROLES = Set.of("student", "teacher", "admin");

    private final KeycloakProperties keycloakProperties;
    private final RestClient restClient;

    @Autowired
    public UserService(KeycloakProperties keycloakProperties) {
        this(keycloakProperties, RestClient.builder()
                .baseUrl(requireConfigured(keycloakProperties.getServerUrl(), "keycloak.server-url"))
                .build());
    }

    UserService(KeycloakProperties keycloakProperties, RestClient restClient) {
        this.keycloakProperties = keycloakProperties;
        this.restClient = restClient;
    }

    /**
     * Returns the payload for the public endpoint.
     */
    public Map<String, String> getPublicMessage() {
        return successResponse("Public API");
    }

    /**
     * Returns the payload for the authenticated user endpoint.
     */
    public Map<String, String> getSecuredMessage() {
        return successResponse("Authenticated successfully!");
    }

    /**
     * Returns the payload for the admin greeting endpoint.
     */
    public Map<String, String> getAdminMessage() {
        return successResponse("Welcome Admin!");
    }

    public List<KeycloakUser> getKeycloakUsers() {
        return getKeycloakUsers(null, null);
    }

    /**
     * Fetches Keycloak users (optionally paginated via {@code first} and {@code max})
     * and enriches each user with their effective realm roles.
     */
    public List<KeycloakUser> getKeycloakUsers(Integer first, Integer max) {
        String realm = requireConfigured(keycloakProperties.getRealm(), "keycloak.realm");
        String accessToken = fetchAdminAccessToken(realm);

        List<KeycloakUser> users = restClient.get()
                .uri(uriBuilder -> {
                    var builder = uriBuilder.path("/admin/realms/{realm}/users");
                    if (first != null) {
                        builder.queryParam("first", first);
                    }
                    if (max != null) {
                        builder.queryParam("max", max);
                    }
                    return builder.build(realm);
                })
                .headers(headers -> headers.setBearerAuth(accessToken))
                .retrieve()
                .body(KEYCLOAK_USER_LIST_TYPE);

        if (users == null || users.isEmpty()) {
            return List.of();
        }

        return users.stream()
                .map(user -> user.withRoles(fetchUserRealmRoles(realm, accessToken, user.id())))
                .toList();
    }

    /**
     * Fetches Keycloak user details (with effective realm roles) for the given user IDs.
     * Any user ID that no longer exists in Keycloak is omitted from the result.
     */
    public List<KeycloakUser> getKeycloakUsersByIds(Collection<String> userIds) {
        if (userIds == null || userIds.isEmpty()) {
            return List.of();
        }

        Set<String> normalizedIds = new LinkedHashSet<>();
        for (String id : userIds) {
            if (id != null && !id.isBlank()) {
                normalizedIds.add(id.trim());
            }
        }
        if (normalizedIds.isEmpty()) {
            return List.of();
        }

        String realm = requireConfigured(keycloakProperties.getRealm(), "keycloak.realm");
        String accessToken = fetchAdminAccessToken(realm);

        return normalizedIds.stream()
                .map(id -> findKeycloakUserById(realm, accessToken, id))
                .flatMap(Optional::stream)
                .map(user -> user.withRoles(fetchUserRealmRoles(realm, accessToken, user.id())))
                .toList();
    }

    /**
     * Replaces a user's managed application realm role ({@code student}, {@code teacher}, or {@code admin})
     * in Keycloak and returns the updated user representation with effective roles.
     */
    public KeycloakUser changeUserRole(String userId, String roleName) {
        if (userId == null || userId.isBlank()) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "User id is required");
        }

        String normalizedRole = normalizeManagedRole(roleName);
        String realm = requireConfigured(keycloakProperties.getRealm(), "keycloak.realm");
        String accessToken = fetchAdminAccessToken(realm);

        KeycloakUser user = fetchKeycloakUserById(realm, accessToken, userId);
        KeycloakRole targetRole = fetchRealmRoleByName(realm, accessToken, normalizedRole);
        List<KeycloakRole> currentDirectRoles = fetchDirectRealmRoles(realm, accessToken, userId);

        List<KeycloakRole> rolesToRemove = currentDirectRoles.stream()
                .filter(role -> role.name() != null
                        && MANAGED_APPLICATION_ROLES.contains(role.name().toLowerCase(Locale.ROOT))
                        && !normalizedRole.equalsIgnoreCase(role.name()))
                .toList();

        if (!rolesToRemove.isEmpty()) {
            restClient.method(HttpMethod.DELETE)
                    .uri("/admin/realms/{realm}/users/{userId}/role-mappings/realm", realm, userId)
                    .headers(headers -> headers.setBearerAuth(accessToken))
                    .contentType(MediaType.APPLICATION_JSON)
                    .body(rolesToRemove)
                    .retrieve()
                    .toBodilessEntity();
        }

        boolean alreadyAssigned = currentDirectRoles.stream()
                .anyMatch(role -> normalizedRole.equalsIgnoreCase(role.name()));

        if (!alreadyAssigned) {
            restClient.post()
                    .uri("/admin/realms/{realm}/users/{userId}/role-mappings/realm", realm, userId)
                    .headers(headers -> headers.setBearerAuth(accessToken))
                    .contentType(MediaType.APPLICATION_JSON)
                    .body(List.of(targetRole))
                    .retrieve()
                    .toBodilessEntity();
        }

        return user.withRoles(fetchUserRealmRoles(realm, accessToken, userId));
    }

    private static String normalizeManagedRole(String roleName) {
        if (roleName == null || roleName.isBlank()) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Role is required");
        }
        String normalized = roleName.trim().toLowerCase(Locale.ROOT);
        if (!MANAGED_APPLICATION_ROLES.contains(normalized)) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Role must be one of: student, teacher, admin");
        }
        return normalized;
    }

    private KeycloakUser fetchKeycloakUserById(String realm, String accessToken, String userId) {
        return findKeycloakUserById(realm, accessToken, userId)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "User not found: " + userId));
    }

    private Optional<KeycloakUser> findKeycloakUserById(String realm, String accessToken, String userId) {
        try {
            KeycloakUser user = restClient.get()
                    .uri("/admin/realms/{realm}/users/{userId}", realm, userId)
                    .headers(headers -> headers.setBearerAuth(accessToken))
                    .retrieve()
                    .body(KeycloakUser.class);
            return Optional.ofNullable(user);
        } catch (HttpClientErrorException.NotFound ex) {
            return Optional.empty();
        }
    }

    private KeycloakRole fetchRealmRoleByName(String realm, String accessToken, String roleName) {
        try {
            KeycloakRole role = restClient.get()
                    .uri("/admin/realms/{realm}/roles/{roleName}", realm, roleName)
                    .headers(headers -> headers.setBearerAuth(accessToken))
                    .retrieve()
                    .body(KeycloakRole.class);
            if (role == null || role.id() == null || role.name() == null) {
                throw new ResponseStatusException(HttpStatus.NOT_FOUND, "Role not found in Keycloak: " + roleName);
            }
            return role;
        } catch (HttpClientErrorException.NotFound ex) {
            throw new ResponseStatusException(HttpStatus.NOT_FOUND, "Role not found in Keycloak: " + roleName, ex);
        }
    }

    private List<KeycloakRole> fetchDirectRealmRoles(String realm, String accessToken, String userId) {
        List<KeycloakRole> roles = restClient.get()
                .uri("/admin/realms/{realm}/users/{userId}/role-mappings/realm", realm, userId)
                .headers(headers -> headers.setBearerAuth(accessToken))
                .retrieve()
                .body(KEYCLOAK_ROLE_LIST_TYPE);
        return roles != null ? roles : List.of();
    }

    private List<String> fetchUserRealmRoles(String realm, String accessToken, String userId) {
        if (userId == null || userId.isBlank()) {
            return List.of();
        }

        List<KeycloakRole> roleMappings = restClient.get()
                .uri("/admin/realms/{realm}/users/{userId}/role-mappings/realm/composite", realm, userId)
                .headers(headers -> headers.setBearerAuth(accessToken))
                .retrieve()
                .body(KEYCLOAK_ROLE_LIST_TYPE);

        if (roleMappings == null) {
            return List.of();
        }

        return roleMappings.stream()
                .map(KeycloakRole::name)
                .filter(name -> name != null && !name.isBlank() && !isDefaultKeycloakRole(name))
                .toList();
    }

    private static boolean isDefaultKeycloakRole(String roleName) {
        return DEFAULT_KEYCLOAK_ROLES.contains(roleName)
                || roleName.startsWith("default-roles-");
    }

    private String fetchAdminAccessToken(String realm) {
        String clientId = requireConfigured(
                keycloakProperties.getAdmin().getClientId(),
                "keycloak.admin.client-id");
        String clientSecret = requireConfigured(
                keycloakProperties.getAdmin().getClientSecret(),
                "keycloak.admin.client-secret");

        MultiValueMap<String, String> formData = new LinkedMultiValueMap<>();
        formData.add("grant_type", "client_credentials");
        formData.add("client_id", clientId);
        formData.add("client_secret", clientSecret);

        TokenResponse tokenResponse = restClient.post()
                .uri("/realms/{realm}/protocol/openid-connect/token", realm)
                .contentType(MediaType.APPLICATION_FORM_URLENCODED)
                .body(formData)
                .retrieve()
                .body(TokenResponse.class);

        if (tokenResponse == null || tokenResponse.accessToken() == null || tokenResponse.accessToken().isBlank()) {
            throw new IllegalStateException("Keycloak token response did not contain an access_token");
        }
        return tokenResponse.accessToken();
    }

    private static String requireConfigured(String value, String propertyName) {
        if (value == null || value.isBlank()) {
            throw new IllegalStateException("Missing required configuration property: " + propertyName);
        }
        return value;
    }

    private Map<String, String> successResponse(String message) {
        return Map.of(
                "message", message,
                "status", "success");
    }

    @JsonIgnoreProperties(ignoreUnknown = true)
    private record TokenResponse(@JsonProperty("access_token") String accessToken) {
    }

    @JsonIgnoreProperties(ignoreUnknown = true)
    private record KeycloakRole(String id, String name) {
    }

}
