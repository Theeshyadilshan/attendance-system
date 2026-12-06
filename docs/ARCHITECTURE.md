# AttendFlow System Architecture

AttendFlow is a role-based campus attendance and identity platform built with a **React 19 + TypeScript** frontend, **Spring Cloud** microservices, **Keycloak** OIDC authentication, **SQLite** persistence, and **Prometheus + Grafana** observability.

![AttendFlow System Architecture](./architecture-diagram.png)

## Architecture Diagram (Mermaid)

```mermaid
flowchart LR
    User["Campus User (Admin / Teacher / Student)"] --> ReactApp["React + Vite SPA (:5173)\nkeycloak-js PKCE S256"]
    ReactApp -- "OIDC Auth Code + PKCE" --> Keycloak["Keycloak IdP (:8080)\nRealm: react"]
    ReactApp -- "REST + Bearer JWT" --> Gateway["Spring Cloud Gateway (:8000)\nWebFlux + JWT Resource Server"]

    Gateway -- "lb://USER-SERVICE" --> UserSvc["User Service (:8081)\nUsers & Modules"]
    Gateway -- "lb://ATTENDANCE-SERVICE" --> AttSvc["Attendance Service (:8082)\nSessions & Check-In"]

    AttSvc -- "OpenFeign + JWT Relay" --> UserSvc
    UserSvc -- "Keycloak Admin API" --> Keycloak

    Gateway -. "Service Lookup" .-> Eureka["Eureka Discovery (:8761)"]
    UserSvc -. "Register" .-> Eureka
    AttSvc -. "Register" .-> Eureka

    UserSvc --> UserDB[("SQLite\nuser-service.db")]
    AttSvc --> AttDB[("SQLite\nattendance-service.db")]

    Prom["Prometheus (:9090)"] -. "Scrape /actuator/prometheus" .-> Gateway
    Prom -. "Scrape /actuator/prometheus" .-> UserSvc
    Prom -. "Scrape /actuator/prometheus" .-> AttSvc
    Grafana["Grafana (:3000)"] --> Prom
```

## Components & Ports

| Component | Directory | Port | Responsibility |
| --- | --- | --- | --- |
| **React + Vite SPA** | `react-keycloak` | `5173` | Role-based UI (`/admin`, `/teacher/*`, `/student/*`), PKCE SSO, Axios API clients |
| **Keycloak IdP** | External (`localhost:8080`) | `8080` | Realm `react`, clients `react-client` & `spring-client`, issues JWTs with realm roles |
| **Spring Cloud Gateway** | `gateway` | `8000` | WebFlux routing, CORS (`:3000`, `:5173`), JWT issuer validation |
| **Eureka Discovery Server** | `discovery-server` | `8761` | Service registry for `USER-SERVICE` and `ATTENDANCE-SERVICE` |
| **User Service** | `user-service` | `8081` | Module CRUD, teacher/student assignments, Keycloak user & role sync (`user-service.db`) |
| **Attendance Service** | `attendance-service` | `8082` | 4-digit attendance sessions, manual open/close status, check-ins, student history (`attendance-service.db`) |
| **Prometheus & Grafana** | `monitoring` | `9090` / `3000` | Scrapes `/actuator/prometheus` metrics every 5s and renders dashboards |

## Core API Routes (via Gateway `:8000`)

### User & Module Service (`/api/v1/user-service`)
- `GET /users` / `PUT /users/{userId}/role` / `POST /users/students/batch`
- `GET /modules` / `POST /modules` / `PUT /modules/{moduleId}` / `DELETE /modules/{moduleId}`
- `PUT /modules/{moduleId}/assignments`
- `GET /modules/assigned` (teacher) / `GET /modules/{moduleId}/students` (teacher) / `GET /modules/enrolled` (student)

### Attendance Service (`/api/v1/attendance-service`)
- `GET /sessions` / `POST /sessions` / `GET /sessions/{sessionId}/attendance`
- `PATCH /sessions/{sessionId}/status` / `POST /sessions/{sessionId}/open` / `POST /sessions/{sessionId}/close`
- `POST /sessions/mark` (student) / `GET /sessions/my-attendance` (student)
