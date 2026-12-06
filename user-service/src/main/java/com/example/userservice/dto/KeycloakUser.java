package com.example.userservice.dto;

import java.util.List;

import com.fasterxml.jackson.annotation.JsonIgnoreProperties;

/**
 * Subset of Keycloak's user representation returned by the Admin REST API.
 */
@JsonIgnoreProperties(ignoreUnknown = true)
public record KeycloakUser(
        String id,
        String username,
        String firstName,
        String lastName,
        String email,
        boolean enabled,
        boolean emailVerified,
        Long createdTimestamp,
        List<String> roles) {

    public KeycloakUser {
        roles = roles != null ? List.copyOf(roles) : List.of();
    }

    /**
     * Returns a copy of this user with the given realm roles attached.
     */
    public KeycloakUser withRoles(List<String> roles) {
        return new KeycloakUser(
                id,
                username,
                firstName,
                lastName,
                email,
                enabled,
                emailVerified,
                createdTimestamp,
                roles);
    }
}
