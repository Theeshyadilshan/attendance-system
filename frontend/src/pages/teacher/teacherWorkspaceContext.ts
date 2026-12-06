import { useOutletContext } from "react-router-dom";
import type {
  AttendanceSession,
  ModuleItem,
  PortalUser,
  SessionAttendanceRecord,
} from "../../types/portal";

export interface ModuleStudentsState {
  items: PortalUser[];
  loading: boolean;
  error: string | null;
}

export interface SessionAttendanceState {
  items: SessionAttendanceRecord[];
  loading: boolean;
  error: string | null;
}

export interface TeacherWorkspaceContextValue {
  assignedModules: ModuleItem[];
  assignedModulesLoading: boolean;
  assignedModulesError: string | null;
  teacherSessions: AttendanceSession[];
  sessionsLoading: boolean;
  sessionsError: string | null;
  selectedModuleId: string;
  setSelectedModuleId: (moduleId: string) => void;
  effectiveModuleId: string;
  latestSessionId: string | null;
  setLatestSessionId: (sessionId: string | null) => void;
  highlightedSession: AttendanceSession | null;
  studentsByModule: Record<string, ModuleStudentsState>;
  attendanceBySession: Record<string, SessionAttendanceState>;
  loadModuleStudents: (
    moduleId: string,
    signal?: AbortSignal
  ) => Promise<void>;
  refreshModuleStudents: (moduleId: string) => void;
  loadSessionAttendance: (
    sessionId: string,
    signal?: AbortSignal
  ) => Promise<void>;
  refreshSessionAttendance: (sessionId: string) => void;
  updatingStatusSessionId: string | null;
  statusError: string | null;
  clearStatusError: () => void;
  toggleSessionStatus: (session: AttendanceSession) => Promise<void>;
}

export function useTeacherWorkspace(): TeacherWorkspaceContextValue {
  return useOutletContext<TeacherWorkspaceContextValue>();
}
