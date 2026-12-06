package com.example.userservice.config;

import org.springframework.boot.context.properties.ConfigurationProperties;

import lombok.Getter;
import lombok.Setter;

/**
 * Configuration properties for connecting to the Keycloak server and Admin API.
 */
@Getter
@Setter
@ConfigurationProperties(prefix = "keycloak")
public class KeycloakProperties {

    private String serverUrl;
    private String realm;
    private Admin admin = new Admin();

    @Getter
    @Setter
    public static class Admin {
        private String clientId;
        private String clientSecret;
    }
}
