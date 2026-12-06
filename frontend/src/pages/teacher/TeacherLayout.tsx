import { useCallback, useEffect, useMemo, useState } from "react";
import { NavLink, Outlet } from "react-router-dom";
import axios from "axios";
import { fetchModuleStudentsApi, formatApiError } from "../../api/modulesApi";
import { fetchSessionAttendanceDetailsApi } from "../../api/sessionsApi";
import { useAuth } from "../../auth/authContext";
import { RefreshIcon } from "../../components/Icons";
import { AlertBanner } from "../../components/ui";
import { usePortal } from "../../state/portalContext";
import type { AttendanceSession } from "../../types/portal";
import type {
  ModuleStudentsState,
  SessionAttendanceState,
  TeacherWorkspaceContextValue,
} from "./teacherWorkspaceContext";

export function TeacherLayout() {
  const { user } = useAuth();
  const {
    assignedModules,
    assignedModulesLoading,
    assignedModulesError,
    refreshAssignedModules,
    sessions,
    sessionsLoading,
    sessionsError,
    refreshSessions,
    setSessionActive,
  } = usePortal();

  const [selectedModuleId, setSelectedModuleId] = useState<string>(
    () => assignedModules[0]?.id ?? ""
  );
  const [latestSessionId, setLatestSessionId] = useState<string | null>(null);
  const [updatingStatusSessionId, setUpdatingStatusSessionId] = useState<
    string | null
  >(null);
  const [statusError, setStatusError] = useState<string | null>(null);
  const [studentsByModule, setStudentsByModule] = useState<
    Record<string, ModuleStudentsState>
  >({});
  const [attendanceBySession, setAttendanceBySession] = useState<
    Record<string, SessionAttendanceState>
  >({});

  const effectiveModuleId = assignedModules.some((m) => m.id === selectedModuleId)
    ? selectedModuleId
    : assignedModules[0]?.id ?? "";

  const loadModuleStudents = useCallback(
    async (moduleId: string, signal?: AbortSignal) => {
      try {
        const items = await fetchModuleStudentsApi(moduleId, signal);
        if (!signal?.aborted) {
          setStudentsByModule((prev) => ({
            ...prev,
            [moduleId]: { items, loading: false, error: null },
          }));
        }
      } catch (error: unknown) {
        if (!signal?.aborted && !axios.isCancel(error)) {
          setStudentsByModule((prev) => ({
            ...prev,
            [moduleId]: {
              items: prev[moduleId]?.items ?? [],
              loading: false,
              error: formatApiError(error),
            },
          }));
        }
      }
    },
    []
  );

  useEffect(() => {
    if (assignedModules.length === 0) {
      return;
    }

    const controller = new AbortController();
    for (const mod of assignedModules) {
      void loadModuleStudents(mod.id, controller.signal);
    }

    return () => {
      controller.abort();
    };
  }, [assignedModules, loadModuleStudents]);

  const refreshModuleStudents = useCallback(
    (moduleId: string) => {
      if (!moduleId) return;
      setStudentsByModule((prev) => ({
        ...prev,
        [moduleId]: {
          items: prev[moduleId]?.items ?? [],
          loading: true,
          error: null,
        },
      }));
      void loadModuleStudents(moduleId);
    },
    [loadModuleStudents]
  );

  const loadSessionAttendance = useCallback(
    async (sessionId: string, signal?: AbortSignal) => {
      try {
        const details = await fetchSessionAttendanceDetailsApi(
          sessionId,
          signal
        );
        if (!signal?.aborted) {
          setAttendanceBySession((prev) => ({
            ...prev,
            [sessionId]: {
              items: details.students,
              loading: false,
              error: null,
            },
          }));
        }
      } catch (error: unknown) {
        if (!signal?.aborted && !axios.isCancel(error)) {
          setAttendanceBySession((prev) => ({
            ...prev,
            [sessionId]: {
              items: prev[sessionId]?.items ?? [],
              loading: false,
              error: formatApiError(error),
            },
          }));
        }
      }
    },
    []
  );

  const refreshSessionAttendance = useCallback(
    (sessionId: string) => {
      if (!sessionId) return;
      setAttendanceBySession((prev) => ({
        ...prev,
        [sessionId]: {
          items: prev[sessionId]?.items ?? [],
          loading: true,
          error: null,
        },
      }));
      void loadSessionAttendance(sessionId);
    },
    [loadSessionAttendance]
  );

  const assignedModuleIds = useMemo(
    () => new Set(assignedModules.map((m) => m.id)),
    [assignedModules]
  );

  const teacherSessions = useMemo(() => {
    return assignedModules.length > 0
      ? sessions.filter((s) => assignedModuleIds.has(s.moduleId))
      : sessions;
  }, [assignedModules.length, assignedModuleIds, sessions]);

  const highlightedSession: AttendanceSession | null = useMemo(
    () =>
      teacherSessions.find((s) => s.id === latestSessionId) ??
      teacherSessions.find((s) => s.active) ??
      teacherSessions[0] ??
      null,
    [teacherSessions, latestSessionId]
  );

  const toggleSessionStatus = useCallback(
    async (session: AttendanceSession) => {
      if (updatingStatusSessionId) return;
      setStatusError(null);
      setUpdatingStatusSessionId(session.id);
      try {
        await setSessionActive(session.id, !session.active);
      } catch (error) {
        setStatusError(formatApiError(error));
      } finally {
        setUpdatingStatusSessionId(null);
      }
    },
    [setSessionActive, updatingStatusSessionId]
  );

  const clearStatusError = useCallback(() => setStatusError(null), []);

  const openSessionsCount = teacherSessions.filter((s) => s.active).length;

  const outletContext: TeacherWorkspaceContextValue = useMemo(
    () => ({
      assignedModules,
      assignedModulesLoading,
      assignedModulesError,
      teacherSessions,
      sessionsLoading,
      sessionsError,
      selectedModuleId,
      setSelectedModuleId,
      effectiveModuleId,
      latestSessionId,
      setLatestSessionId,
      highlightedSession,
      studentsByModule,
      attendanceBySession,
      loadModuleStudents,
      refreshModuleStudents,
      loadSessionAttendance,
      refreshSessionAttendance,
      updatingStatusSessionId,
      statusError,
      clearStatusError,
      toggleSessionStatus,
    }),
    [
      assignedModules,
      assignedModulesLoading,
      assignedModulesError,
      teacherSessions,
      sessionsLoading,
      sessionsError,
      selectedModuleId,
      effectiveModuleId,
      latestSessionId,
      highlightedSession,
      studentsByModule,
      attendanceBySession,
      loadModuleStudents,
      refreshModuleStudents,
      loadSessionAttendance,
      refreshSessionAttendance,
      updatingStatusSessionId,
      statusError,
      clearStatusError,
      toggleSessionStatus,
    ]
  );

  return (
    <div className="page-container">
      <header className="workspace-header">
        <div className="workspace-header-main">
          <div className="workspace-title-row">
            <h1 className="workspace-title">Teaching &amp; Attendance</h1>
            <span className="badge badge-teal">Teacher Role</span>
            {(user?.name || user?.username) && (
              <span className="badge badge-neutral">
                {user?.name || user?.username}
              </span>
            )}
          </div>
          <p className="workspace-subtitle">
            Manage live attendance sessions, inspect assigned module rosters,
            and review session history.
          </p>
        </div>

        <div className="workspace-actions">
          <button
            type="button"
            className="btn btn-secondary"
            onClick={() => {
              void refreshAssignedModules();
              void refreshSessions();
            }}
            disabled={assignedModulesLoading || sessionsLoading}
          >
            <RefreshIcon size={15} />
            {assignedModulesLoading || sessionsLoading
              ? "Syncing..."
              : "Sync Workspace"}
          </button>
        </div>
      </header>

      <nav className="segmented-tabs" aria-label="Teacher workspace pages">
        <NavLink
          to="/teacher"
          end
          className={({ isActive }) =>
            isActive ? "segmented-tab active" : "segmented-tab"
          }
          style={{ textDecoration: "none" }}
        >
          Live Sessions
          <span className="tab-count">{openSessionsCount} open</span>
        </NavLink>
        <NavLink
          to="/teacher/modules"
          className={({ isActive }) =>
            isActive ? "segmented-tab active" : "segmented-tab"
          }
          style={{ textDecoration: "none" }}
        >
          Modules &amp; Rosters
          <span className="tab-count">{assignedModules.length}</span>
        </NavLink>
        <NavLink
          to="/teacher/sessions"
          className={({ isActive }) =>
            isActive ? "segmented-tab active" : "segmented-tab"
          }
          style={{ textDecoration: "none" }}
        >
          Session History
          <span className="tab-count">{teacherSessions.length}</span>
        </NavLink>
      </nav>

      {assignedModulesError && (
        <AlertBanner tone="error">{assignedModulesError}</AlertBanner>
      )}
      {statusError && (
        <AlertBanner tone="error" onDismiss={clearStatusError}>
          {statusError}
        </AlertBanner>
      )}

      <Outlet context={outletContext} />
    </div>
  );
}
