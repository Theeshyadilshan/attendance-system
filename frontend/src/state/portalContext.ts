import { createContext, useContext } from "react";
import type { ModuleAssignmentInput } from "../api/modulesApi";
import type { SessionFilterParams } from "../api/sessionsApi";
import type { StudentAttendanceFilterParams } from "../api/sessionsApi";
import type { FetchUsersParams } from "../api/usersApi";
import type {
  AttendanceSession,
  ModuleItem,
  PortalRole,
  PortalUser,
  Student,
  StudentAttendanceHistoryItem,
  StudentCheckInRecord,
  Teacher,
} from "../types/portal";

export interface MarkAttendanceResult {
  ok: boolean;
  message: string;
  record?: StudentCheckInRecord;
}

export interface PortalContextValue {
  users: PortalUser[];
  usersLoading: boolean;
  usersError: string | null;
  students: Student[];
  teachers: Teacher[];
  modules: ModuleItem[];
  modulesLoading: boolean;
  modulesError: string | null;
  assignedModules: ModuleItem[];
  assignedModulesLoading: boolean;
  assignedModulesError: string | null;
  enrolledModules: ModuleItem[];
  enrolledModulesLoading: boolean;
  enrolledModulesError: string | null;
  sessions: AttendanceSession[];
  sessionsLoading: boolean;
  sessionsError: string | null;
  studentCheckIns: StudentCheckInRecord[];
  studentAttendance: StudentAttendanceHistoryItem[];
  studentAttendanceLoading: boolean;
  studentAttendanceError: string | null;
  refreshUsers: (params?: FetchUsersParams) => Promise<void>;
  updateUserRole: (userId: string, role: PortalRole) => Promise<void>;
  refreshModules: () => Promise<void>;
  refreshAssignedModules: () => Promise<void>;
  refreshEnrolledModules: () => Promise<void>;
  refreshSessions: (filters?: SessionFilterParams) => Promise<void>;
  refreshStudentAttendance: (
    filters?: StudentAttendanceFilterParams
  ) => Promise<void>;
  addModule: (
    input: Omit<ModuleItem, "id" | "teacherIds" | "studentIds">
  ) => Promise<ModuleItem>;
  updateModule: (
    moduleId: string,
    input: Omit<ModuleItem, "id" | "teacherIds" | "studentIds">
  ) => Promise<ModuleItem>;
  deleteModule: (moduleId: string) => Promise<void>;
  assignModuleUsers: (
    moduleId: string,
    assignment: ModuleAssignmentInput
  ) => Promise<ModuleItem>;
  setModuleTeachers: (
    moduleId: string,
    teacherIds: string[]
  ) => Promise<ModuleItem>;
  setModuleStudents: (
    moduleId: string,
    studentIds: string[]
  ) => Promise<ModuleItem>;
  createSession: (
    moduleId: string,
    teacherId: string,
    title: string
  ) => Promise<AttendanceSession>;
  setSessionActive: (
    sessionId: string,
    active: boolean
  ) => Promise<AttendanceSession>;
  markAttendanceByCode: (code: string) => Promise<MarkAttendanceResult>;
}

export const PortalContext = createContext<PortalContextValue | null>(null);

export function usePortal(): PortalContextValue {
  const context = useContext(PortalContext);
  if (!context) {
    throw new Error("usePortal must be used within a PortalProvider");
  }
  return context;
}
