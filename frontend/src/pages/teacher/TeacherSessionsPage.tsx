import { useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  CheckIcon,
  ClockIcon,
  CopyIcon,
  RefreshIcon,
  SearchIcon,
  UsersIcon,
  XIcon,
} from "../../components/Icons";
import {
  AlertBanner,
  EmptyState,
  SessionStatusBadge,
  SkeletonTable,
} from "../../components/ui";
import { usePortal } from "../../state/portalContext";
import { useTeacherWorkspace } from "./teacherWorkspaceContext";

export function TeacherSessionsPage() {
  const navigate = useNavigate();
  const { refreshSessions } = usePortal();
  const {
    assignedModules,
    teacherSessions,
    sessionsLoading,
    sessionsError,
    setLatestSessionId,
    studentsByModule,
    attendanceBySession,
    refreshSessionAttendance,
    updatingStatusSessionId,
    toggleSessionStatus,
  } = useTeacherWorkspace();

  const [sessionSearch, setSessionSearch] = useState("");
  const [filterModuleId, setFilterModuleId] = useState("");
  const [filterStatus, setFilterStatus] = useState<"all" | "active" | "closed">(
    "all"
  );
  const [copiedCode, setCopiedCode] = useState<string | null>(null);
  const [inspectedSessionId, setInspectedSessionId] = useState<string | null>(
    null
  );

  const buildSessionFilters = (
    nextModuleId = filterModuleId,
    nextStatus = filterStatus
  ) => ({
    moduleId: nextModuleId || undefined,
    active:
      nextStatus === "active"
        ? true
        : nextStatus === "closed"
          ? false
          : undefined,
  });

  const filteredSessions = useMemo(() => {
    const query = sessionSearch.trim().toLowerCase();
    if (!query) return teacherSessions;
    return teacherSessions.filter(
      (s) =>
        s.title.toLowerCase().includes(query) ||
        s.code.toLowerCase().includes(query)
    );
  }, [teacherSessions, sessionSearch]);

  const handleCopyCode = async (code: string) => {
    try {
      await navigator.clipboard.writeText(code);
      setCopiedCode(code);
      window.setTimeout(() => setCopiedCode(null), 2000);
    } catch {
      setCopiedCode(null);
    }
  };

  const inspectedSession = inspectedSessionId
    ? teacherSessions.find((s) => s.id === inspectedSessionId) ?? null
    : null;
  const inspectedAttendance = inspectedSessionId
    ? attendanceBySession[inspectedSessionId]
    : undefined;

  return (
    <>
      <section className="surface-card">
        <div className="card-header">
          <div className="card-title-group">
            <h2 className="card-title">Session History &amp; Audit</h2>
            <span className="badge badge-neutral">
              {filteredSessions.length} sessions
            </span>
          </div>
          <div className="inline-controls">
            <div className="search-input-wrap">
              <span className="search-input-icon">
                <SearchIcon size={15} />
              </span>
              <input
                type="search"
                className="input input-compact search-input"
                placeholder="Search title or PIN..."
                value={sessionSearch}
                onChange={(e) => setSessionSearch(e.target.value)}
              />
            </div>

            <select
              aria-label="Filter sessions by module"
              className="select select-compact"
              value={filterModuleId}
              onChange={(e) => {
                const value = e.target.value;
                setFilterModuleId(value);
                void refreshSessions(buildSessionFilters(value, filterStatus));
              }}
            >
              <option value="">All modules</option>
              {assignedModules.map((mod) => (
                <option key={mod.id} value={mod.id}>
                  {mod.code}
                </option>
              ))}
            </select>

            <select
              aria-label="Filter sessions by status"
              className="select select-compact"
              value={filterStatus}
              onChange={(e) => {
                const value = e.target.value as "all" | "active" | "closed";
                setFilterStatus(value);
                void refreshSessions(buildSessionFilters(filterModuleId, value));
              }}
            >
              <option value="all">All statuses</option>
              <option value="active">Open</option>
              <option value="closed">Closed</option>
            </select>

            <button
              type="button"
              className="btn btn-secondary btn-sm"
              onClick={() => void refreshSessions(buildSessionFilters())}
              disabled={sessionsLoading}
            >
              <RefreshIcon size={14} />
              {sessionsLoading ? "Loading..." : "Refresh"}
            </button>
          </div>
        </div>

        {sessionsError && <AlertBanner tone="error">{sessionsError}</AlertBanner>}

        {sessionsLoading && filteredSessions.length === 0 ? (
          <SkeletonTable rows={5} cols={7} />
        ) : filteredSessions.length === 0 ? (
          <EmptyState
            icon={<ClockIcon size={22} />}
            title="No attendance sessions found"
            description="Launch a session from Live Sessions or adjust your filters."
          />
        ) : (
          <div className="table-wrap">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Module</th>
                  <th>Session</th>
                  <th>4-Digit PIN</th>
                  <th>Present</th>
                  <th>Status</th>
                  <th>Created</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {filteredSessions.map((ses) => {
                  const mod = assignedModules.find((m) => m.id === ses.moduleId);
                  const totalStudents =
                    studentsByModule[ses.moduleId]?.items.length ??
                    mod?.studentIds.length ??
                    0;
                  const loadedAttendance = attendanceBySession[ses.id]?.items;
                  const presentCount = loadedAttendance
                    ? loadedAttendance.filter((r) => r.present).length
                    : ses.presentStudentIds.length;
                  return (
                    <tr key={ses.id}>
                      <td className="mono" style={{ fontWeight: 700 }}>
                        {mod?.code ?? `#${ses.moduleId}`}
                      </td>
                      <td
                        style={{
                          fontWeight: 600,
                          color: "var(--text-primary)",
                        }}
                      >
                        {ses.title}
                      </td>
                      <td>
                        <div className="inline-controls" style={{ gap: 6 }}>
                          <span className="mono">{ses.code}</span>
                          <button
                            type="button"
                            className="btn btn-ghost btn-sm"
                            style={{ padding: "3px 6px" }}
                            title="Copy PIN"
                            onClick={() => void handleCopyCode(ses.code)}
                          >
                            {copiedCode === ses.code ? (
                              <CheckIcon size={13} />
                            ) : (
                              <CopyIcon size={13} />
                            )}
                          </button>
                        </div>
                      </td>
                      <td>
                        <span className="badge badge-neutral">
                          {presentCount} / {totalStudents}
                        </span>
                      </td>
                      <td>
                        <SessionStatusBadge active={ses.active} />
                      </td>
                      <td>{new Date(ses.createdAt).toLocaleString()}</td>
                      <td>
                        <div className="inline-controls">
                          <button
                            type="button"
                            className="btn btn-secondary btn-sm"
                            onClick={() => {
                              setInspectedSessionId(ses.id);
                              refreshSessionAttendance(ses.id);
                            }}
                          >
                            Inspect
                          </button>
                          <button
                            type="button"
                            className="btn btn-secondary btn-sm"
                            onClick={() => {
                              setLatestSessionId(ses.id);
                              navigate("/teacher");
                            }}
                          >
                            Live View
                          </button>
                          <button
                            type="button"
                            className={
                              ses.active
                                ? "btn btn-danger-soft btn-sm"
                                : "btn btn-secondary btn-sm"
                            }
                            onClick={() => void toggleSessionStatus(ses)}
                            disabled={updatingStatusSessionId === ses.id}
                          >
                            {updatingStatusSessionId === ses.id
                              ? "Saving..."
                              : ses.active
                                ? "Close"
                                : "Open"}
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {inspectedSession && (
        <div
          className="modal-backdrop"
          role="dialog"
          aria-modal="true"
          aria-label="Session attendance details"
        >
          <div className="modal-panel">
            <div className="card-header">
              <h2 className="card-title">{inspectedSession.title}</h2>
              <div className="inline-controls">
                <button
                  type="button"
                  className={
                    inspectedSession.active
                      ? "btn btn-danger-soft btn-sm"
                      : "btn btn-primary btn-sm"
                  }
                  onClick={() => void toggleSessionStatus(inspectedSession)}
                  disabled={updatingStatusSessionId === inspectedSession.id}
                >
                  {updatingStatusSessionId === inspectedSession.id
                    ? "Updating..."
                    : inspectedSession.active
                      ? "Close Session"
                      : "Reopen Session"}
                </button>
                <button
                  type="button"
                  className="btn btn-secondary btn-sm"
                  onClick={() => refreshSessionAttendance(inspectedSession.id)}
                  disabled={inspectedAttendance?.loading}
                >
                  <RefreshIcon size={14} />
                  Refresh
                </button>
                <button
                  type="button"
                  className="btn btn-ghost btn-sm"
                  onClick={() => setInspectedSessionId(null)}
                  aria-label="Close modal"
                >
                  <XIcon size={18} />
                </button>
              </div>
            </div>

            <div className="inline-controls">
              <span className="badge badge-accent mono">
                PIN: {inspectedSession.code}
              </span>
              <SessionStatusBadge active={inspectedSession.active} />
              <span className="badge badge-neutral">
                {inspectedAttendance?.items.filter((r) => r.present).length ??
                  inspectedSession.presentStudentIds.length}{" "}
                present
              </span>
            </div>

            {inspectedAttendance?.error && (
              <AlertBanner tone="error">{inspectedAttendance.error}</AlertBanner>
            )}

            {inspectedAttendance?.loading &&
            inspectedAttendance.items.length === 0 ? (
              <SkeletonTable rows={4} cols={4} />
            ) : !inspectedAttendance ||
              inspectedAttendance.items.length === 0 ? (
              <EmptyState
                icon={<UsersIcon size={20} />}
                title="No attendance records yet"
                description="No students have marked attendance for this session yet."
              />
            ) : (
              <div className="table-wrap">
                <table className="data-table">
                  <thead>
                    <tr>
                      <th>Student</th>
                      <th>Username</th>
                      <th>Email</th>
                      <th>Status</th>
                    </tr>
                  </thead>
                  <tbody>
                    {inspectedAttendance.items.map((record) => (
                      <tr key={record.studentId || record.username}>
                        <td
                          style={{
                            fontWeight: 600,
                            color: "var(--text-primary)",
                          }}
                        >
                          {record.name}
                        </td>
                        <td className="mono">
                          {record.username || record.studentId || "—"}
                        </td>
                        <td>{record.email || "—"}</td>
                        <td>
                          <span
                            className={
                              record.present
                                ? "badge badge-success"
                                : "badge badge-neutral"
                            }
                          >
                            {record.present ? "Present" : "Not Marked"}
                          </span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      )}
    </>
  );
}
