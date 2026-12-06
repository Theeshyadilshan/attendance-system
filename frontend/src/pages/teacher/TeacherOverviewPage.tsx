import { useEffect, useMemo, useState, type FormEvent } from "react";
import { Link } from "react-router-dom";
import { formatApiError } from "../../api/modulesApi";
import { useAuth } from "../../auth/authContext";
import {
  ArrowRightIcon,
  BookOpenIcon,
  CheckIcon,
  ClockIcon,
  CopyIcon,
  KeyRoundIcon,
  RefreshIcon,
  UsersIcon,
} from "../../components/Icons";
import {
  AlertBanner,
  EmptyState,
  SessionStatusBadge,
  SkeletonTable,
  StatCard,
} from "../../components/ui";
import { usePortal } from "../../state/portalContext";
import type { SessionAttendanceRecord } from "../../types/portal";
import { useTeacherWorkspace } from "./teacherWorkspaceContext";

const TITLE_PRESETS = ["Lecture Check-In", "Lab Session", "Tutorial Review"];

export function TeacherOverviewPage() {
  const { user } = useAuth();
  const { createSession } = usePortal();
  const {
    assignedModules,
    assignedModulesLoading,
    teacherSessions,
    effectiveModuleId,
    setSelectedModuleId,
    setLatestSessionId,
    highlightedSession,
    studentsByModule,
    attendanceBySession,
    loadSessionAttendance,
    refreshSessionAttendance,
    updatingStatusSessionId,
    toggleSessionStatus,
  } = useTeacherWorkspace();

  const [sessionTitle, setSessionTitle] = useState("");
  const [isCreatingSession, setIsCreatingSession] = useState(false);
  const [sessionError, setSessionError] = useState<string | null>(null);
  const [copiedCode, setCopiedCode] = useState<string | null>(null);

  const highlightedSessionId = highlightedSession?.id ?? "";

  useEffect(() => {
    if (!highlightedSessionId) {
      return;
    }

    const controller = new AbortController();
    void loadSessionAttendance(highlightedSessionId, controller.signal);

    return () => {
      controller.abort();
    };
  }, [highlightedSessionId, loadSessionAttendance]);

  const teacherIdentifier =
    user?.id || user?.username || user?.name || "teacher";

  const handleCreateSession = async (e: FormEvent) => {
    e.preventDefault();
    if (!effectiveModuleId || isCreatingSession || !sessionTitle.trim()) {
      return;
    }

    setSessionError(null);
    setIsCreatingSession(true);
    try {
      const created = await createSession(
        effectiveModuleId,
        teacherIdentifier,
        sessionTitle.trim()
      );
      setSessionTitle("");
      setLatestSessionId(created.id);
      setCopiedCode(null);
    } catch (error) {
      setSessionError(formatApiError(error));
    } finally {
      setIsCreatingSession(false);
    }
  };

  const handleCopyCode = async (code: string) => {
    try {
      await navigator.clipboard.writeText(code);
      setCopiedCode(code);
      window.setTimeout(() => setCopiedCode(null), 2500);
    } catch {
      setCopiedCode(null);
    }
  };

  const openSessionCount = teacherSessions.filter((s) => s.active).length;
  const totalEnrolledAcrossModules = useMemo(() => {
    const ids = new Set<string>();
    for (const mod of assignedModules) {
      const loaded = studentsByModule[mod.id]?.items;
      if (loaded) {
        loaded.forEach((s) => ids.add(s.id));
      } else {
        mod.studentIds.forEach((id) => ids.add(id));
      }
    }
    return ids.size;
  }, [assignedModules, studentsByModule]);

  return (
    <>
      <section className="kpi-grid" aria-label="Teacher metrics">
        <StatCard
          label="Assigned Modules"
          value={assignedModules.length}
          meta="Modules you teach"
          icon={<BookOpenIcon size={20} />}
          tone="teal"
        />
        <StatCard
          label="Enrolled Students"
          value={totalEnrolledAcrossModules}
          meta="Unique students across modules"
          icon={<UsersIcon size={20} />}
          tone="accent"
        />
        <StatCard
          label="Open Sessions"
          value={openSessionCount}
          meta="Accepting 4-digit PIN check-ins"
          icon={<ClockIcon size={20} />}
          tone="success"
        />
        <StatCard
          label="Total Sessions"
          value={teacherSessions.length}
          meta="Across your assigned modules"
          icon={<KeyRoundIcon size={20} />}
          tone="warning"
        />
      </section>

      <div className="grid-2">
        <section className="surface-card">
          <div className="card-header">
            <h2 className="card-title">Launch Attendance Session</h2>
          </div>

          {assignedModulesLoading && assignedModules.length === 0 ? (
            <SkeletonTable rows={2} cols={2} />
          ) : assignedModules.length === 0 ? (
            <EmptyState
              icon={<BookOpenIcon size={20} />}
              title="No assigned modules"
              description="Ask an administrator to assign you to a module before launching a session."
            />
          ) : (
            <form className="form-stack" onSubmit={handleCreateSession}>
              <div className="field">
                <label htmlFor="session-module">Assigned Module</label>
                <select
                  id="session-module"
                  className="select"
                  value={effectiveModuleId}
                  onChange={(e) => setSelectedModuleId(e.target.value)}
                >
                  {assignedModules.map((mod) => {
                    const count =
                      studentsByModule[mod.id]?.items.length ??
                      mod.studentIds.length;
                    return (
                      <option key={mod.id} value={mod.id}>
                        {mod.code} — {mod.name} ({count} students)
                      </option>
                    );
                  })}
                </select>
              </div>

              <div className="field">
                <label htmlFor="session-title">Session Title</label>
                <input
                  id="session-title"
                  className="input"
                  placeholder="e.g. Week 4 — Distributed Consensus Lab"
                  value={sessionTitle}
                  onChange={(e) => setSessionTitle(e.target.value)}
                  required
                />
                <div className="inline-controls" style={{ marginTop: 4 }}>
                  {TITLE_PRESETS.map((preset) => (
                    <button
                      key={preset}
                      type="button"
                      className="btn btn-ghost btn-sm"
                      style={{
                        border: "1px solid var(--border)",
                        fontSize: 12,
                      }}
                      onClick={() => setSessionTitle(preset)}
                    >
                      + {preset}
                    </button>
                  ))}
                </div>
              </div>

              {sessionError && (
                <AlertBanner
                  tone="error"
                  onDismiss={() => setSessionError(null)}
                >
                  {sessionError}
                </AlertBanner>
              )}

              <button
                type="submit"
                className="btn btn-primary btn-lg"
                disabled={isCreatingSession || !sessionTitle.trim()}
              >
                <KeyRoundIcon size={16} />
                {isCreatingSession
                  ? "Generating 4-Digit Code..."
                  : "Create Session & Generate PIN"}
              </button>
            </form>
          )}
        </section>

        <section className="surface-card">
          <div className="card-header">
            <div className="card-title-group">
              <h2 className="card-title">Live Session PIN &amp; Check-Ins</h2>
              {highlightedSession && (
                <SessionStatusBadge active={highlightedSession.active} />
              )}
            </div>
            {teacherSessions.length > 1 && highlightedSession && (
              <select
                aria-label="Switch live session"
                className="select select-compact"
                value={highlightedSession.id}
                onChange={(e) => setLatestSessionId(e.target.value)}
              >
                {teacherSessions.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.title} ({s.code})
                  </option>
                ))}
              </select>
            )}
          </div>

          {highlightedSession ? (
            <>
              <div className="pin-panel">
                <span
                  style={{
                    fontSize: 13,
                    fontWeight: 600,
                    color: "var(--accent-ink)",
                  }}
                >
                  {
                    assignedModules.find(
                      (m) => m.id === highlightedSession.moduleId
                    )?.code
                  }{" "}
                  &bull; {highlightedSession.title}
                </span>

                <div
                  className="pin-digits"
                  aria-label={`4-digit code ${highlightedSession.code}`}
                >
                  {highlightedSession.code.split("").map((digit, index) => (
                    <span key={`${index}-${digit}`} className="pin-digit">
                      {digit}
                    </span>
                  ))}
                </div>

                <div className="inline-controls">
                  <button
                    type="button"
                    className="btn btn-secondary btn-sm"
                    onClick={() => void handleCopyCode(highlightedSession.code)}
                  >
                    {copiedCode === highlightedSession.code ? (
                      <>
                        <CheckIcon size={14} />
                        Copied PIN
                      </>
                    ) : (
                      <>
                        <CopyIcon size={14} />
                        Copy PIN
                      </>
                    )}
                  </button>
                  <button
                    type="button"
                    className={
                      highlightedSession.active
                        ? "btn btn-danger-soft btn-sm"
                        : "btn btn-secondary btn-sm"
                    }
                    onClick={() =>
                      void toggleSessionStatus(highlightedSession)
                    }
                    disabled={updatingStatusSessionId === highlightedSession.id}
                  >
                    {updatingStatusSessionId === highlightedSession.id
                      ? "Updating..."
                      : highlightedSession.active
                        ? "Close Session"
                        : "Reopen Session"}
                  </button>
                  <button
                    type="button"
                    className="btn btn-primary btn-sm"
                    onClick={() =>
                      refreshSessionAttendance(highlightedSession.id)
                    }
                    disabled={
                      attendanceBySession[highlightedSession.id]?.loading
                    }
                  >
                    <RefreshIcon size={14} />
                    {attendanceBySession[highlightedSession.id]?.loading
                      ? "Refreshing..."
                      : "Refresh"}
                  </button>
                </div>
              </div>

              {(() => {
                const attendanceState =
                  attendanceBySession[highlightedSession.id];
                const attendanceItems = attendanceState?.items ?? [];
                const enrolled =
                  studentsByModule[highlightedSession.moduleId]?.items ?? [];

                const attendanceLookup = new Map<
                  string,
                  SessionAttendanceRecord
                >();
                for (const record of attendanceItems) {
                  if (record.studentId) {
                    attendanceLookup.set(record.studentId, record);
                  }
                  if (record.username) {
                    attendanceLookup.set(record.username, record);
                  }
                }

                const rosterRows: Array<{
                  key: string;
                  username: string;
                  name: string;
                  present: boolean;
                }> = enrolled.map((student) => {
                  const matched =
                    attendanceLookup.get(student.id) ??
                    (student.username
                      ? attendanceLookup.get(student.username)
                      : undefined);
                  const present = matched
                    ? matched.present
                    : highlightedSession.presentStudentIds.includes(student.id);
                  return {
                    key: student.id,
                    username:
                      student.username || student.studentNumber || "—",
                    name: student.name,
                    present,
                  };
                });

                const enrolledKeys = new Set<string>();
                for (const st of enrolled) {
                  enrolledKeys.add(st.id);
                  if (st.username) enrolledKeys.add(st.username);
                }

                for (const record of attendanceItems) {
                  if (
                    !enrolledKeys.has(record.studentId) &&
                    (!record.username || !enrolledKeys.has(record.username))
                  ) {
                    rosterRows.push({
                      key: record.studentId || record.username || record.name,
                      username: record.username || record.studentId || "—",
                      name: record.name,
                      present: record.present,
                    });
                  }
                }

                const presentCount = rosterRows.filter((r) => r.present).length;
                const totalCount = rosterRows.length;
                const pct =
                  totalCount > 0
                    ? Math.round((presentCount / totalCount) * 100)
                    : 0;

                return (
                  <>
                    <div
                      style={{
                        display: "flex",
                        flexDirection: "column",
                        gap: 6,
                      }}
                    >
                      <div
                        style={{
                          display: "flex",
                          justifyContent: "space-between",
                          fontSize: 13,
                          fontWeight: 600,
                        }}
                      >
                        <span>Attendance Progress</span>
                        <span>
                          {presentCount} / {totalCount} ({pct}%)
                        </span>
                      </div>
                      <div className="progress-track">
                        <div
                          className="progress-fill teal"
                          style={{ width: `${pct}%` }}
                        />
                      </div>
                    </div>

                    {attendanceState?.error && (
                      <AlertBanner tone="error">
                        {attendanceState.error}
                      </AlertBanner>
                    )}

                    {attendanceState?.loading && rosterRows.length === 0 ? (
                      <SkeletonTable rows={3} cols={3} />
                    ) : rosterRows.length === 0 ? (
                      <EmptyState
                        icon={<UsersIcon size={20} />}
                        title="No attendance records yet"
                        description="Students who mark attendance using the 4-digit PIN will appear here."
                      />
                    ) : (
                      <div
                        className="table-wrap"
                        style={{ maxHeight: 260, overflowY: "auto" }}
                      >
                        <table className="data-table">
                          <thead>
                            <tr>
                              <th>Student</th>
                              <th>Username</th>
                              <th>Status</th>
                            </tr>
                          </thead>
                          <tbody>
                            {rosterRows.map((row) => (
                              <tr key={row.key}>
                                <td
                                  style={{
                                    fontWeight: 600,
                                    color: "var(--text-primary)",
                                  }}
                                >
                                  {row.name}
                                </td>
                                <td className="mono">{row.username}</td>
                                <td>
                                  <span
                                    className={
                                      row.present
                                        ? "badge badge-success"
                                        : "badge badge-neutral"
                                    }
                                  >
                                    {row.present ? "Present" : "Not Marked"}
                                  </span>
                                </td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    )}
                  </>
                );
              })()}
            </>
          ) : (
            <EmptyState
              icon={<KeyRoundIcon size={22} />}
              title="No active session selected"
              description="Create a new attendance session on the left to generate a 4-digit check-in PIN."
              action={
                teacherSessions.length > 0 ? (
                  <Link to="/teacher/sessions" className="btn btn-secondary btn-sm">
                    View Session History
                    <ArrowRightIcon size={14} />
                  </Link>
                ) : undefined
              }
            />
          )}
        </section>
      </div>
    </>
  );
}
