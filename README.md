# AttendFlow — Smart Campus Attendance & Identity Platform

AttendFlow is a full-stack, role-based campus attendance management system built with **React 19 + TypeScript**, **Spring Boot 4.2 / Spring Cloud 2026**, **Keycloak OIDC**, **SQLite**, and **Prometheus + Grafana** observability.

![AttendFlow System Architecture](./docs/architecture-diagram.png)

> See [docs/ARCHITECTURE.md](./docs/ARCHITECTURE.md) for the Mermaid diagram and service topology, and [demo/attendflow-demo.mp4](./demo/attendflow-demo.mp4) for a narrated walkthrough.

---

## Key Features by Role

### Admin Console (`/admin`)
- **Course Module Management**: Create, edit, and delete academic modules with duplicate-code validation.
- **Roster Assignments**: Assign teaching staff and enroll student cohorts per module with live filtering.
- **User & Role Management**: Browse users synchronized from Keycloak and update portal roles (`student`, `teacher`, `admin`).
- **Session Audit & Control**: Filter sessions across all modules, open or close any session, and inspect per-session student attendance in a detail modal.

### Teacher Workspace (`/teacher/*`)
Split into three dedicated sub-pages:
- **Live Sessions** (`/teacher`): Launch attendance sessions for assigned modules to generate a unique 4-digit PIN, copy the code, view real-time check-in progress, and manually **Open** or **Close** sessions.
- **Modules & Rosters** (`/teacher/modules`): View assigned modules, search enrolled student rosters, and jump directly to session creation.
- **Session History** (`/teacher/sessions`): Filter past and open sessions, reopen/close sessions, and inspect recorded student attendance.

### Student Portal (`/student/*`)
Split into two dedicated sub-pages:
- **Session Check-In** (`/student`): Auto-advancing, paste-ready 4-digit OTP input for marking attendance. Sessions stay open until closed manually by the instructor; closed sessions block new check-ins (`409 Conflict`).
- **My Attendance** (`/student/attendance`): View overall attendance rate (`%`), per-course progress breakdowns, and a searchable/filterable attendance history across enrolled courses.

---

## Architecture & Service Ports

| Component | Folder | Port | Description |
| --- | --- | --- | --- |
| **React + Vite SPA** | `react-keycloak/` | `5173` | Frontend application with `keycloak-js` SSO, `ProtectedRoute` guards, light/dark themes, and Axios clients |
| **Keycloak IdP** | External (`localhost:8080`) | `8080` | OIDC identity provider (realm `react`, clients `react-client` & `spring-client`) |
| **Spring Cloud Gateway** | `gateway/` | `8000` | WebFlux API gateway validating JWTs, enforcing CORS, and routing via Eureka |
| **Eureka Discovery Server** | `discovery-server/` | `8761` | Service registry (`USER-SERVICE`, `ATTENDANCE-SERVICE`) |
| **User Service** | `user-service/` | `8081` | Module CRUD, roster assignments, Keycloak Admin REST integration (`./data/user-service.db`) |
| **Attendance Service** | `attendance-service/` | `8082` | 4-digit session generation, manual open/close status, check-in validation, OpenFeign client (`./data/attendance-service.db`) |
| **Monitoring Stack** | `monitoring/` | `9090` / `3000` | Prometheus scraping `/actuator/prometheus` every 5s and Grafana dashboards |

---

## Repository Structure

```text
attendance-auth/
├── attendance-service/     # Spring Boot 4.2 service for sessions & student attendance
├── discovery-server/       # Netflix Eureka discovery server (:8761)
├── gateway/                # Spring Cloud Gateway WebFlux (:8000)
├── monitoring/             # Prometheus + Grafana Docker Compose setup
├── user-service/           # Spring Boot 4.2 service for modules, rosters & Keycloak users
├── react-keycloak/         # React 19 + TypeScript + Vite frontend (:5173)
├── docs/                   # Architecture diagram (SVG/PNG) and ARCHITECTURE.md
└── demo/                   # Narrated 1080p demo video (MP4) and captions (SRT)
```

---

## Security & Inter-Service Communication

1. **OIDC Authentication**: The React client authenticates users with Keycloak (`http://localhost:8080/realms/react`, client `react-client`) using OAuth 2.0 Authorization Code + **PKCE S256**.
2. **JWT Validation**: All API calls pass `Authorization: Bearer <token>` to the gateway (`http://localhost:8000`). Both the gateway and downstream services validate tokens against the Keycloak issuer URI.
3. **Role Mapping**: `KeycloakRoleConverter` extracts realm and resource roles (`admin`, `teacher`, `student`) into Spring Security `ROLE_*` authorities enforced via `@PreAuthorize`.
4. **OpenFeign JWT Relay**: `attendance-service` calls `user-service` via `UserServiceClient` (to resolve student profile details and enrolled modules) with `FeignAuthRequestInterceptor` forwarding the incoming Bearer token.

---

## API Reference (via Gateway `:8000`)

### User & Module Service (`/api/v1/user-service`)

| Method | Endpoint | Access | Description |
| --- | --- | --- | --- |
| `GET` | `/users/public/hello` | Public | Public health/connectivity endpoint |
| `GET` | `/users/hello` | Authenticated | Secured JWT verification check |
| `GET` | `/users` | `admin` | List Keycloak users (`?first=&max=`) |
| `PUT` | `/users/{userId}/role` | `admin` | Update a user's role (`student`, `teacher`, `admin`) |
| `POST` | `/users/students/batch` | `teacher`, `admin` | Batch fetch Keycloak user details by IDs |
| `GET` | `/modules` | `admin` | List all modules and assigned user IDs |
| `POST` | `/modules` | `admin` | Create a new module |
| `PUT` | `/modules/{moduleId}` | `admin` | Update module code and name |
| `DELETE` | `/modules/{moduleId}` | `admin` | Delete a module |
| `PUT` | `/modules/{moduleId}/assignments` | `admin` | Assign `teacherIds` and/or `studentIds` |
| `GET` | `/modules/assigned` | `teacher` | List modules assigned to the authenticated teacher |
| `GET` | `/modules/{moduleId}/students` | `teacher` | List enrolled students for an assigned module |
| `GET` | `/modules/enrolled` | `student` | List modules in which the authenticated student is enrolled |

### Attendance Service (`/api/v1/attendance-service`)

| Method | Endpoint | Access | Description |
| --- | --- | --- | --- |
| `GET` | `/sessions` | `teacher`, `admin` | List sessions (`?moduleId=&active=`, teacher-scoped for teachers) |
| `POST` | `/sessions` | `teacher` | Create an open session with a unique 4-digit PIN |
| `GET` | `/sessions/{sessionId}/attendance` | `teacher`, `admin` | Get enriched student attendance details for a session |
| `PATCH` | `/sessions/{sessionId}/status` | `teacher` (owner), `admin` | Open or close a session (`{ "active": boolean }`) |
| `POST` | `/sessions/{sessionId}/open` | `teacher` (owner), `admin` | Reopen a closed session |
| `POST` | `/sessions/{sessionId}/close` | `teacher` (owner), `admin` | Close an open session |
| `POST` | `/sessions/mark` | `student` | Mark attendance using a 4-digit PIN (rejects closed sessions with `409 Conflict`) |
| `GET` | `/sessions/my-attendance` | `student` | Fetch student's attendance history (`?moduleId=&present=`) |

---

## Tech Stack

- **Backend**: Java 25, Spring Boot `4.2.0`, Spring Cloud `2026.0.0` (Gateway WebFlux, Netflix Eureka, OpenFeign), Spring Security OAuth2 Resource Server, Spring Data JPA, SQLite (`sqlite-jdbc` + `hibernate-community-dialects`), Micrometer Prometheus Registry.
- **Frontend**: React `19.3.1`, TypeScript `6.0`, Vite `8.4`, React Router `7.18`, Axios `1.22`, `keycloak-js` `26.2`.
- **Identity & Monitoring**: Keycloak, Prometheus, Grafana (via Docker Compose).

---

## Running Locally

### Prerequisites
- **Java 25** (JDK) & Maven Wrapper (`mvnw.cmd` / `./mvnw`)
- **Node.js** & `npm`
- **Keycloak** running on `http://localhost:8080` with realm `react`, public client `react-client` (redirect URI `http://localhost:5173/*`), and confidential admin client `spring-client`
- **Docker** (optional, for Prometheus & Grafana monitoring)

### 1. Start Backend Services

Open separate terminals for each service in order:

```powershell
# 1. Eureka Discovery Server (:8761)
cd discovery-server
.\mvnw.cmd spring-boot:run

# 2. User Service (:8081)
cd user-service
.\mvnw.cmd spring-boot:run

# 3. Attendance Service (:8082)
cd attendance-service
.\mvnw.cmd spring-boot:run

# 4. API Gateway (:8000)
cd gateway
.\mvnw.cmd spring-boot:run
```

> Note: Check `eureka.client` blocks in `user-service/src/main/resources/application.yaml` and `attendance-service/src/main/resources/application.yaml` depending on whether you run with Eureka registration enabled.

### 2. Start Frontend (`:5173`)

```powershell
cd react-keycloak
npm install
npm run dev
```

Open `http://localhost:5173` in your browser.

### 3. Start Monitoring (Optional)

```powershell
cd monitoring
docker compose up -d
```

- **Prometheus**: `http://localhost:9090`
- **Grafana**: `http://localhost:3000`

---

## Testing & Verification

```powershell
# User Service tests (JUnit 5 + MockMvc)
cd user-service
.\mvnw.cmd test

# Attendance Service tests (JUnit 5 + MockMvc)
cd attendance-service
.\mvnw.cmd test

# Frontend lint, type-check & production build
cd react-keycloak
npm run lint
npm run build
```
