import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { pingPublicServiceApi, pingSecuredServiceApi } from "../api/usersApi";
import { useAuth } from "../auth/authContext";
import {
  ActivityIcon,
  ArrowRightIcon,
  BookOpenIcon,
  CheckIcon,
  ClockIcon,
  GraduationCapIcon,
  LogInIcon,
  SlidersIcon,
  UsersIcon,
} from "../components/Icons";
import { StatCard } from "../components/ui";
import { usePortal } from "../state/portalContext";
import "./HomePage.css";

type PreviewRole = "teacher" | "student" | "admin";

export function HomePage() {
  const { authenticated, isAdmin, isTeacher, isStudent, user } = useAuth();
  const {
    students,
    teachers,
    modules,
    assignedModules,
    enrolledModules,
    sessions,
    studentAttendance,
  } = usePortal();

  const [previewRole, setPreviewRole] = useState<PreviewRole>("teacher");
  const [serviceStatus, setServiceStatus] = useState<
    "checking" | "online" | "offline"
  >("checking");

  useEffect(() => {
    const controller = new AbortController();
    const check = authenticated
      ? pingSecuredServiceApi(controller.signal)
      : pingPublicServiceApi(controller.signal);

    check
      .then(() => {
        if (!controller.signal.aborted) {
          setServiceStatus("online");
        }
      })
      .catch(() => {
        if (!controller.signal.aborted) {
          setServiceStatus("offline");
        }
      });

    return () => controller.abort();
  }, [authenticated]);

  const activeSessionsCount = sessions.filter((s) => s.active).length;
  const hasPortalRole = isAdmin || isTeacher || isStudent;

  if (!authenticated) {
    return (
      <div className="landing-wrapper">
        <section className="landing-hero-band">
          <div className="landing-container">
            <div className="landing-hero-grid">
              <div>
                <h1 className="landing-headline">
                  Campus attendance for{" "}
                  <span className="landing-headline-accent">
                    students, teachers, and admins.
                  </span>
                </h1>

                <p className="landing-lead">
                  Manage academic modules and enrollments, open timed 4-digit
                  attendance sessions, and record student check-ins with your
                  institutional account.
                </p>

                <div className="landing-cta-row">
                  <Link to="/login" className="btn btn-primary btn-lg">
                    <LogInIcon size={17} />
                    Sign in to Portal
                    <ArrowRightIcon size={16} />
                  </Link>
                  <a href="#how-it-works" className="btn btn-secondary btn-lg">
                    How It Works
                  </a>
                </div>

                <span className="landing-status-line">
                  <ActivityIcon
                    size={15}
                    style={{
                      color:
                        serviceStatus === "online"
                          ? "var(--success)"
                          : "var(--text-muted)",
                    }}
                  />
                  {serviceStatus === "online"
                    ? "Attendance API connected"
                    : serviceStatus === "checking"
                      ? "Checking API connectivity..."
                      : "Attendance API offline"}
                </span>
              </div>

              <div className="hero-preview-card" aria-label="Role workflows">
                <div className="hero-preview-topbar">
                  <span>Access by Role</span>
                  <span className="badge badge-neutral">Keycloak SSO</span>
                </div>

                <div className="hero-preview-body">
                  <div className="preview-tabs" role="tablist">
                    <button
                      type="button"
                      className={
                        previewRole === "teacher"
                          ? "preview-tab-btn active"
                          : "preview-tab-btn"
                      }
                      onClick={() => setPreviewRole("teacher")}
                    >
                      Teacher
                    </button>
                    <button
                      type="button"
                      className={
                        previewRole === "student"
                          ? "preview-tab-btn active"
                          : "preview-tab-btn"
                      }
                      onClick={() => setPreviewRole("student")}
                    >
                      Student
                    </button>
                    <button
                      type="button"
                      className={
                        previewRole === "admin"
                          ? "preview-tab-btn active"
                          : "preview-tab-btn"
                      }
                      onClick={() => setPreviewRole("admin")}
                    >
                      Admin
                    </button>
                  </div>

                  {previewRole === "teacher" && (
                    <div className="preview-pane">
                      <p className="card-subtitle">
                        Open a session for any assigned module to issue a
                        4-digit check-in PIN and track present students.
                      </p>
                      <div className="workflow-list">
                        <div className="workflow-row">
                          <span>Inspect assigned module rosters</span>
                          <CheckIcon size={15} style={{ color: "var(--accent-ink)" }} />
                        </div>
                        <div className="workflow-row">
                          <span>Generate 4-digit check-in codes</span>
                          <CheckIcon size={15} style={{ color: "var(--accent-ink)" }} />
                        </div>
                        <div className="workflow-row">
                          <span>Open, close, and audit sessions</span>
                          <CheckIcon size={15} style={{ color: "var(--accent-ink)" }} />
                        </div>
                      </div>
                    </div>
                  )}

                  {previewRole === "student" && (
                    <div className="preview-pane">
                      <p className="card-subtitle">
                        Enter your instructor&apos;s active 4-digit numeric code
                        to record attendance and inspect your course history.
                      </p>
                      <div className="workflow-list">
                        <div className="workflow-row">
                          <span>4-digit PIN entry with paste support</span>
                          <CheckIcon size={15} style={{ color: "var(--accent-ink)" }} />
                        </div>
                        <div className="workflow-row">
                          <span>Duplicate check-in protection</span>
                          <CheckIcon size={15} style={{ color: "var(--accent-ink)" }} />
                        </div>
                        <div className="workflow-row">
                          <span>Per-course attendance breakdown</span>
                          <CheckIcon size={15} style={{ color: "var(--accent-ink)" }} />
                        </div>
                      </div>
                    </div>
                  )}

                  {previewRole === "admin" && (
                    <div className="preview-pane">
                      <p className="card-subtitle">
                        Create academic modules, assign student or teacher
                        roles, map cohorts to courses, and review all sessions.
                      </p>
                      <div className="workflow-list">
                        <div className="workflow-row">
                          <span>Create, edit, and delete modules</span>
                          <CheckIcon size={15} style={{ color: "var(--accent-ink)" }} />
                        </div>
                        <div className="workflow-row">
                          <span>Assign teachers and enrolled students</span>
                          <CheckIcon size={15} style={{ color: "var(--accent-ink)" }} />
                        </div>
                        <div className="workflow-row">
                          <span>Manage roles and audit session logs</span>
                          <CheckIcon size={15} style={{ color: "var(--accent-ink)" }} />
                        </div>
                      </div>
                    </div>
                  )}
                </div>
              </div>
            </div>
          </div>
        </section>

        <section id="how-it-works" className="landing-section">
          <div className="section-header">
            <h2 className="section-title">How Attendance Works</h2>
            <p className="section-desc">
              Each institutional account lands directly in the workspace matching
              its assigned role.
            </p>
          </div>

          <div className="step-list">
            <div className="step-row">
              <span className="step-number">01</span>
              <div className="step-content">
                <h3>Configure Modules &amp; Roles</h3>
                <p className="card-subtitle">
                  Administrators create course modules, assign faculty and
                  student roles, and map cohorts to each module.
                </p>
              </div>
            </div>

            <div className="step-row">
              <span className="step-number">02</span>
              <div className="step-content">
                <h3>Create a 4-Digit Session</h3>
                <p className="card-subtitle">
                  Assigned teachers launch an attendance session to generate a
                  4-digit PIN and share it with the class.
                </p>
              </div>
            </div>

            <div className="step-row">
              <span className="step-number">03</span>
              <div className="step-content">
                <h3>Check In &amp; Close</h3>
                <p className="card-subtitle">
                  Students enter the 4-digit PIN while the session is open, and
                  teachers close the session when check-in concludes.
                </p>
              </div>
            </div>
          </div>
        </section>
      </div>
    );
  }

  return (
    <div className="page-container">
      <header className="workspace-header">
        <div className="workspace-header-main">
          <div className="workspace-title-row">
            <h1 className="workspace-title">
              Welcome back, {user?.name || user?.username || "User"}
            </h1>
          </div>
          <p className="workspace-subtitle">
            Select an authorized workspace below to manage modules, sessions, or
            attendance check-ins.
          </p>
        </div>

        {serviceStatus === "offline" && (
          <div className="workspace-actions">
            <span className="badge badge-warning">
              <ActivityIcon size={13} />
              API Offline
            </span>
          </div>
        )}
      </header>

      {isAdmin && (
        <section className="kpi-grid" aria-label="Admin overview">
          <StatCard
            label="Registered Students"
            value={students.length}
            meta="Active student accounts"
            icon={<GraduationCapIcon size={18} />}
          />
          <StatCard
            label="Faculty Teachers"
            value={teachers.length}
            meta="Active teaching staff"
            icon={<UsersIcon size={18} />}
          />
          <StatCard
            label="Modules"
            value={modules.length}
            meta="Configured courses"
            icon={<BookOpenIcon size={18} />}
          />
          <StatCard
            label="Open Sessions"
            value={activeSessionsCount}
            meta={`${sessions.length} total sessions`}
            icon={<ClockIcon size={18} />}
          />
        </section>
      )}

      {isTeacher && !isAdmin && (
        <section className="kpi-grid" aria-label="Teacher overview">
          <StatCard
            label="Assigned Modules"
            value={assignedModules.length}
            meta="Available for sessions"
            icon={<BookOpenIcon size={18} />}
          />
          <StatCard
            label="Open Sessions"
            value={activeSessionsCount}
            meta="Accepting 4-digit codes"
            icon={<ClockIcon size={18} />}
          />
          <StatCard
            label="Total Sessions"
            value={sessions.length}
            meta="Across your modules"
            icon={<ActivityIcon size={18} />}
          />
        </section>
      )}

      {isStudent && !isAdmin && !isTeacher && (
        <section className="kpi-grid" aria-label="Student overview">
          <StatCard
            label="Sessions Attended"
            value={studentAttendance.filter((s) => s.present).length}
            meta={`Out of ${studentAttendance.length} total sessions`}
            icon={<ActivityIcon size={18} />}
          />
          <StatCard
            label="Enrolled Modules"
            value={enrolledModules.length}
            meta={user?.email || user?.username || "Active student"}
            icon={<BookOpenIcon size={18} />}
          />
        </section>
      )}

      {hasPortalRole ? (
        <section className="workspace-directory" aria-label="Workspaces">
          {isAdmin && (
            <div className="workspace-row">
              <div className="workspace-row-info">
                <div className="workspace-row-title">
                  <SlidersIcon size={17} />
                  <span>Admin Console</span>
                </div>
                <p className="card-subtitle">
                  Create and edit modules, assign teachers and students, update
                  user roles, and audit sessions.
                </p>
              </div>
              <Link to="/admin" className="btn btn-primary">
                Open Admin Console
                <ArrowRightIcon size={15} />
              </Link>
            </div>
          )}

          {isTeacher && (
            <div className="workspace-row">
              <div className="workspace-row-info">
                <div className="workspace-row-title">
                  <BookOpenIcon size={17} />
                  <span>Teacher Workspace</span>
                </div>
                <p className="card-subtitle">
                  View assigned module rosters, generate 4-digit check-in codes,
                  and monitor session attendance.
                </p>
              </div>
              <Link to="/teacher" className="btn btn-primary">
                Open Teacher Workspace
                <ArrowRightIcon size={15} />
              </Link>
            </div>
          )}

          {isStudent && (
            <div className="workspace-row">
              <div className="workspace-row-info">
                <div className="workspace-row-title">
                  <GraduationCapIcon size={17} />
                  <span>Student Check-In</span>
                </div>
                <p className="card-subtitle">
                  Enter the active 4-digit session code from your teacher and
                  review your attendance history.
                </p>
              </div>
              <div className="inline-controls">
                <Link to="/student" className="btn btn-primary">
                  Open Check-In
                  <ArrowRightIcon size={15} />
                </Link>
                <Link to="/student/attendance" className="btn btn-secondary">
                  My Attendance
                </Link>
              </div>
            </div>
          )}
        </section>
      ) : (
        <section className="surface-card">
          <div className="card-header">
            <h2 className="card-title">No Workspace Role Assigned</h2>
            <span className="badge badge-warning">Pending Role</span>
          </div>
          <p className="card-subtitle">
            Your account does not currently have the <code>admin</code>,{" "}
            <code>teacher</code>, or <code>student</code> role assigned. Ask an
            administrator to assign your role in the Admin Console.
          </p>
        </section>
      )}
    </div>
  );
}
