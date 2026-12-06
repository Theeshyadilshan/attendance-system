package com.example.userservice.security;

import java.util.List;

import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.http.HttpMethod;
import org.springframework.security.config.Customizer;
import org.springframework.security.config.annotation.method.configuration.EnableMethodSecurity;
import org.springframework.security.config.annotation.web.builders.HttpSecurity;
import org.springframework.security.config.annotation.web.configuration.EnableWebSecurity;
import org.springframework.security.oauth2.server.resource.authentication.JwtAuthenticationConverter;
import org.springframework.security.web.SecurityFilterChain;

// import org.springframework.web.cors.CorsConfiguration;
// import org.springframework.web.cors.CorsConfigurationSource;
// import org.springframework.web.cors.UrlBasedCorsConfigurationSource;

@Configuration
@EnableMethodSecurity
@EnableWebSecurity
public class SecurityConfig {

        @Bean
        public SecurityFilterChain securityFilterChain(
                        HttpSecurity http) throws Exception {

                http
                                .cors(Customizer.withDefaults())
                                .csrf(csrf -> csrf.disable())

                                .authorizeHttpRequests(auth -> auth
                                                .requestMatchers("/actuator/**").permitAll()
                                                .requestMatchers("/api/v1/students/public/**").permitAll()

                                                // .requestMatchers("/api/v1/students/admin/**")
                                                // .hasRole("admin")

                                                // .requestMatchers(HttpMethod.GET, "/api/v1/modules/**")
                                                // .hasAnyRole("teacher", "admin")

                                                // .requestMatchers(HttpMethod.POST, "/api/v1/modules/**")
                                                // .hasRole("admin")

                                                .anyRequest().authenticated())

                                .oauth2ResourceServer(oauth2 -> oauth2
                                                .jwt(jwt -> jwt
                                                                .jwtAuthenticationConverter(
                                                                                jwtAuthenticationConverter())));

                return http.build();
        }

        // @Bean
        // public CorsConfigurationSource corsConfigurationSource() {

        // CorsConfiguration configuration = new CorsConfiguration();

        // configuration.setAllowedOrigins(
        // List.of("http://localhost:3000", "http://localhost:5173"));

        // configuration.setAllowedMethods(
        // List.of("GET", "POST", "PUT", "DELETE", "PATCH", "OPTIONS"));

        // configuration.setAllowedHeaders(
        // List.of("Authorization", "Content-Type"));

        // configuration.setAllowCredentials(true);

        // UrlBasedCorsConfigurationSource source = new
        // UrlBasedCorsConfigurationSource();

        // source.registerCorsConfiguration("/**", configuration);

        // return source;
        // }

        @Bean
        public JwtAuthenticationConverter jwtAuthenticationConverter() {

                JwtAuthenticationConverter converter = new JwtAuthenticationConverter();

                converter.setJwtGrantedAuthoritiesConverter(
                                new KeycloakRoleConverter());

                return converter;
        }
}