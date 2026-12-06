import {
  useCallback,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import axios from "axios";
import { formatApiError } from "../api/apiClient";
import {
  assignModuleUsersApi,
  createModuleApi,
  deleteModuleApi,
  fetchAssignedModulesApi,
  fetchEnrolledModulesApi,
  fetchModulesApi,
  updateModuleApi,
  type ModuleAssignmentInput,
} from "../api/modulesApi";
import {
  createSessionApi,
  fetchSessionsApi,
  fetchStudentAttendanceApi,
  markAttendanceApi,
  updateSessionStatusApi,
  type SessionFilterParams,
  type StudentAttendanceFilterParams,
} from "../api/sessionsApi";
import {
  fetchUsersApi,
  updateUserRoleApi,
  type FetchUsersParams,
} from "../api/usersApi";
import { useAuth } from "../auth/authContext";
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
import {
  PortalContext,
  type MarkAttendanceResult,
  type PortalContextValue,
} from "./portalContext";

function getCheckInStorageKey(userId?: string): string {
  return `attendflow_checkins_${userId || "anon"}`;
}

function loadStoredCheckIns(userId?: string): StudentCheckInRecord[] {
  if (!userId || typeof window === "undefined") {
    return [];
  }
  try {
    const raw = window.sessionStorage.getItem(getCheckInStorageKey(userId));
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as StudentCheckInRecord[]) : [];
  } catch {
    return [];
  }
}

export function PortalProvider({ children }: { children: ReactNode }) {
  const { authenticated, isAdmin, isTeacher, isStudent, user } = useAuth();
  const [users, setUsers] = useState<PortalUser[]>([]);
  const [hasLoadedUsers, setHasLoadedUsers] = useState(false);
  const [isRefreshingUsers, setIsRefreshingUsers] = useState(false);
  const [usersError, setUsersError] = useState<string | null>(null);

  const [modules, setModules] = useState<ModuleItem[]>([]);
  const [hasLoadedModules, setHasLoadedModules] = useState(false);
  const [isRefreshingModules, setIsRefreshingModules] = useState(false);
  const [modulesError, setModulesError] = useState<string | null>(null);

  const [assignedModules, setAssignedModules] = useState<ModuleItem[]>([]);
  const [hasLoadedAssignedModules, setHasLoadedAssignedModules] =
    useState(false);
  const [isRefreshingAssignedModules, setIsRefreshingAssignedModules] =
    useState(false);
  const [assignedModulesError, setAssignedModulesError] = useState<
    string | null
  >(null);

  const [enrolledModules, setEnrolledModules] = useState<ModuleItem[]>([]);
  const [hasLoadedEnrolledModules, setHasLoadedEnrolledModules] =
    useState(false);
  const [isRefreshingEnrolledModules, setIsRefreshingEnrolledModules] =
    useState(false);
  const [enrolledModulesError, setEnrolledModulesError] = useState<
    string | null
  >(null);

  const [sessions, setSessions] = useState<AttendanceSession[]>([]);
  const [hasLoadedSessions, setHasLoadedSessions] = useState(false);
  const [isRefreshingSessions, setIsRefreshingSessions] = useState(false);
  const [sessionsError, setSessionsError] = useState<string | null>(null);

  const [studentAttendance, setStudentAttendance] = useState<
    StudentAttendanceHistoryItem[]
  >([]);
  const [hasLoadedStudentAttendance, setHasLoadedStudentAttendance] =
    useState(false);
  const [isRefreshingStudentAttendance, setIsRefreshingStudentAttendance] =
    useState(false);
  const [studentAttendanceError, setStudentAttendanceError] = useState<
    string | null
  >(null);

  const [checkInsByUser, setCheckInsByUser] = useState<
    Record<string, StudentCheckInRecord[]>
  >({});

  const activeStudentKey =
    authenticated && isStudent ? user?.id || user?.username || "" : "";

  const studentCheckIns = useMemo<StudentCheckInRecord[]>(() => {
    if (!activeStudentKey) {
      return [];
    }
    return (
      checkInsByUser[activeStudentKey] ?? loadStoredCheckIns(activeStudentKey)
    );
  }, [activeStudentKey, checkInsByUser]);

  const modulesLoading =
    (authenticated && isAdmin && !hasLoadedModules && !modulesError) ||
    isRefreshingModules;
  const assignedModulesLoading =
    (authenticated &&
      isTeacher &&
      !hasLoadedAssignedModules &&
      !assignedModulesError) ||
    isRefreshingAssignedModules;
  const enrolledModulesLoading =
    (authenticated &&
      isStudent &&
      !hasLoadedEnrolledModules &&
      !enrolledModulesError) ||
    isRefreshingEnrolledModules;
  const usersLoading =
    (authenticated && isAdmin && !hasLoadedUsers && !usersError) ||
    isRefreshingUsers;
  const sessionsLoading =
    (authenticated &&
      (isAdmin || isTeacher) &&
      !hasLoadedSessions &&
      !sessionsError) ||
    isRefreshingSessions;
  const studentAttendanceLoading =
    (authenticated &&
      isStudent &&
      !hasLoadedStudentAttendance &&
      !studentAttendanceError) ||
    isRefreshingStudentAttendance;

  useEffect(() => {
    if (!authenticated || !isAdmin) {
      return;
    }

    const controller = new AbortController();

    fetchModulesApi(controller.signal)
      .then((list) => {
        if (!controller.signal.aborted) {
          setModules(list);
          setModulesError(null);
        }
      })
      .catch((error: unknown) => {
        if (!controller.signal.aborted && !axios.isCancel(error)) {
          setModulesError(formatApiError(error));
        }
      })
      .finally(() => {
        if (!controller.signal.aborted) {
          setHasLoadedModules(true);
        }
      });

    return () => {
      controller.abort();
    };
  }, [authenticated, isAdmin]);

  useEffect(() => {
    if (!authenticated || !isTeacher) {
      return;
    }

    const controller = new AbortController();

    fetchAssignedModulesApi(controller.signal)
      .then((list) => {
        if (!controller.signal.aborted) {
          setAssignedModules(list);
          setAssignedModulesError(null);
        }
      })
      .catch((error: unknown) => {
        if (!controller.signal.aborted && !axios.isCancel(error)) {
          setAssignedModulesError(formatApiError(error));
        }
      })
      .finally(() => {
        if (!controller.signal.aborted) {
          setHasLoadedAssignedModules(true);
        }
      });

    return () => {
      controller.abort();
    };
  }, [authenticated, isTeacher]);

  useEffect(() => {
    if (!authenticated || !isStudent) {
      return;
    }

    const controller = new AbortController();

    fetchEnrolledModulesApi(controller.signal)
      .then((list) => {
        if (!controller.signal.aborted) {
          setEnrolledModules(list);
          setEnrolledModulesError(null);
        }
      })
      .catch((error: unknown) => {
        if (!controller.signal.aborted && !axios.isCancel(error)) {
          setEnrolledModulesError(formatApiError(error));
        }
      })
      .finally(() => {
        if (!controller.signal.aborted) {
          setHasLoadedEnrolledModules(true);
        }
      });

    fetchStudentAttendanceApi(undefined, controller.signal)
      .then((list) => {
        if (!controller.signal.aborted) {
          setStudentAttendance(list);
          setStudentAttendanceError(null);
        }
      })
      .catch((error: unknown) => {
        if (!controller.signal.aborted && !axios.isCancel(error)) {
          setStudentAttendanceError(formatApiError(error));
        }
      })
      .finally(() => {
        if (!controller.signal.aborted) {
          setHasLoadedStudentAttendance(true);
        }
      });

    return () => {
      controller.abort();
    };
  }, [authenticated, isStudent]);

  useEffect(() => {
    if (!authenticated || (!isAdmin && !isTeacher)) {
      return;
    }

    const controller = new AbortController();

    fetchSessionsApi(undefined, controller.signal)
      .then((list) => {
        if (!controller.signal.aborted) {
          setSessions(list);
          setSessionsError(null);
        }
      })
      .catch((error: unknown) => {
        if (!controller.signal.aborted && !axios.isCancel(error)) {
          setSessionsError(formatApiError(error));
        }
      })
      .finally(() => {
        if (!controller.signal.aborted) {
          setHasLoadedSessions(true);
        }
      });

    return () => {
      controller.abort();
    };
  }, [authenticated, isAdmin, isTeacher]);

  useEffect(() => {
    if (!authenticated || !isAdmin) {
      return;
    }

    const controller = new AbortController();

    fetchUsersApi(controller.signal)
      .then((list) => {
        if (!controller.signal.aborted) {
          setUsers(list);
          setUsersError(null);
        }
      })
      .catch((error: unknown) => {
        if (!controller.signal.aborted && !axios.isCancel(error)) {
          setUsersError(formatApiError(error));
        }
      })
      .finally(() => {
        if (!controller.signal.aborted) {
          setHasLoadedUsers(true);
        }
      });

    return () => {
      controller.abort();
    };
  }, [authenticated, isAdmin]);

  const refreshUsers = useCallback(async (params?: FetchUsersParams) => {
    setIsRefreshingUsers(true);
    setUsersError(null);
    try {
      const list = await fetchUsersApi(undefined, params);
      setUsers(list);
      setHasLoadedUsers(true);
    } catch (error) {
      setUsersError(formatApiError(error));
    } finally {
      setIsRefreshingUsers(false);
    }
  }, []);

  const updateUserRole = useCallback(
    async (userId: string, role: PortalRole) => {
      const updatedUser = await updateUserRoleApi(userId, role);
      setUsers((prev) =>
        prev.map((u) => {
          if (u.id !== userId) {
            return u;
          }
          if (updatedUser) {
            return updatedUser;
          }
          const nonPortalRoles = u.roles.filter((r) => {
            const lower = r.toLowerCase();
            return (
              lower !== "admin" && lower !== "teacher" && lower !== "student"
            );
          });
          return {
            ...u,
            roles: [...nonPortalRoles, role],
          };
        })
      );
    },
    []
  );

  const refreshModules = useCallback(async () => {
    setIsRefreshingModules(true);
    setModulesError(null);
    try {
      const list = await fetchModulesApi();
      setModules(list);
      setHasLoadedModules(true);
    } catch (error) {
      setModulesError(formatApiError(error));
    } finally {
      setIsRefreshingModules(false);
    }
  }, []);

  const refreshAssignedModules = useCallback(async () => {
    setIsRefreshingAssignedModules(true);
    setAssignedModulesError(null);
    try {
      const list = await fetchAssignedModulesApi();
      setAssignedModules(list);
      setHasLoadedAssignedModules(true);
    } catch (error) {
      setAssignedModulesError(formatApiError(error));
    } finally {
      setIsRefreshingAssignedModules(false);
    }
  }, []);

  const refreshEnrolledModules = useCallback(async () => {
    setIsRefreshingEnrolledModules(true);
    setEnrolledModulesError(null);
    try {
      const list = await fetchEnrolledModulesApi();
      setEnrolledModules(list);
      setHasLoadedEnrolledModules(true);
    } catch (error) {
      setEnrolledModulesError(formatApiError(error));
    } finally {
      setIsRefreshingEnrolledModules(false);
    }
  }, []);

  const refreshSessions = useCallback(async (filters?: SessionFilterParams) => {
    setIsRefreshingSessions(true);
    setSessionsError(null);
    try {
      const list = await fetchSessionsApi(filters);
      setSessions(list);
      setHasLoadedSessions(true);
    } catch (error) {
      setSessionsError(formatApiError(error));
    } finally {
      setIsRefreshingSessions(false);
    }
  }, []);

  const refreshStudentAttendance = useCallback(
    async (filters?: StudentAttendanceFilterParams) => {
      setIsRefreshingStudentAttendance(true);
      setStudentAttendanceError(null);
      try {
        const list = await fetchStudentAttendanceApi(filters);
        setStudentAttendance(list);
        setHasLoadedStudentAttendance(true);
      } catch (error) {
        setStudentAttendanceError(formatApiError(error));
      } finally {
        setIsRefreshingStudentAttendance(false);
      }
    },
    []
  );

  const students = useMemo<Student[]>(() => {
    return users
      .filter((u) => u.roles.some((r) => r.toLowerCase() === "student"))
      .map((u) => ({
        id: u.id,
        username: u.username,
        name: u.name,
        email: u.email,
        studentNumber: u.studentNumber || u.username || u.id,
        enabled: u.enabled,
        emailVerified: u.emailVerified,
      }));
  }, [users]);

  const teachers = useMemo<Teacher[]>(() => {
    return users
      .filter((u) => u.roles.some((r) => r.toLowerCase() === "teacher"))
      .map((u) => ({
        id: u.id,
        username: u.username,
        name: u.name,
        email: u.email,
        department: u.department || "Faculty",
        enabled: u.enabled,
        emailVerified: u.emailVerified,
      }));
  }, [users]);

  const addModule = useCallback(
    async (
      input: Omit<ModuleItem, "id" | "teacherIds" | "studentIds">
    ): Promise<ModuleItem> => {
      const created = await createModuleApi({
        code: input.code,
        name: input.name,
      });
      setModules((prev) => {
        const exists = prev.some((m) => m.id === created.id);
        return exists
          ? prev.map((m) => (m.id === created.id ? created : m))
          : [created, ...prev];
      });
      setModulesError(null);
      return created;
    },
    []
  );

  const updateModule = useCallback(
    async (
      moduleId: string,
      input: Omit<ModuleItem, "id" | "teacherIds" | "studentIds">
    ): Promise<ModuleItem> => {
      const updated = await updateModuleApi(moduleId, {
        code: input.code,
        name: input.name,
      });
      setModules((prev) =>
        prev.map((m) => (m.id === moduleId ? updated : m))
      );
      setModulesError(null);
      return updated;
    },
    []
  );

  const deleteModule = useCallback(async (moduleId: string): Promise<void> => {
    await deleteModuleApi(moduleId);
    setModules((prev) => prev.filter((m) => m.id !== moduleId));
    setModulesError(null);
  }, []);

  const assignModuleUsers = useCallback(
    async (
      moduleId: string,
      assignment: ModuleAssignmentInput
    ): Promise<ModuleItem> => {
      const updated = await assignModuleUsersApi(moduleId, assignment);
      setModules((prev) =>
        prev.map((mod) => (mod.id === moduleId ? updated : mod))
      );
      return updated;
    },
    []
  );

  const setModuleTeachers = useCallback(
    (moduleId: string, teacherIds: string[]) =>
      assignModuleUsers(moduleId, { teacherIds }),
    [assignModuleUsers]
  );

  const setModuleStudents = useCallback(
    (moduleId: string, studentIds: string[]) =>
      assignModuleUsers(moduleId, { studentIds }),
    [assignModuleUsers]
  );

  const createSession = useCallback(
    async (
      moduleId: string,
      teacherId: string,
      title: string
    ): Promise<AttendanceSession> => {
      const created = await createSessionApi({
        moduleId,
        teacherId,
        title,
      });
      setSessions((prev) => {
        const exists = prev.some((s) => s.id === created.id);
        return exists
          ? prev.map((s) => (s.id === created.id ? created : s))
          : [created, ...prev];
      });
      setSessionsError(null);
      return created;
    },
    []
  );

  const setSessionActive = useCallback(
    async (sessionId: string, active: boolean): Promise<AttendanceSession> => {
      const updated = await updateSessionStatusApi(sessionId, active);
      setSessions((prev) =>
        prev.map((ses) => (ses.id === sessionId ? updated : ses))
      );
      return updated;
    },
    []
  );

  const markAttendanceByCode = useCallback(
    async (rawCode: string): Promise<MarkAttendanceResult> => {
      const code = rawCode.trim();
      if (!/^\d{4}$/.test(code)) {
        return {
          ok: false,
          message: "Attendance code must be a 4-digit number.",
        };
      }

      try {
        const result = await markAttendanceApi(code);
        const record: StudentCheckInRecord = {
          id: `${result.sessionId || code}-${result.markedAt}`,
          sessionId: result.sessionId,
          moduleId: result.moduleId,
          title: result.title || `Session ${code}`,
          code,
          alreadyMarked: result.alreadyMarked,
          markedAt: result.markedAt,
          message: result.message,
        };

        setCheckInsByUser((prevMap) => {
          const userKey = user?.id || user?.username || "anon";
          const current = prevMap[userKey] ?? loadStoredCheckIns(userKey);
          const filtered = current.filter(
            (item) =>
              !(result.sessionId && item.sessionId === result.sessionId)
          );
          const next = [record, ...filtered].slice(0, 25);
          if (typeof window !== "undefined") {
            try {
              window.sessionStorage.setItem(
                getCheckInStorageKey(userKey),
                JSON.stringify(next)
              );
            } catch {
              // ignore storage quota errors
            }
          }
          return { ...prevMap, [userKey]: next };
        });

        void refreshStudentAttendance();

        return {
          ok: true,
          message: result.message,
          record,
        };
      } catch (error) {
        return {
          ok: false,
          message: formatApiError(error),
        };
      }
    },
    [refreshStudentAttendance, user?.id, user?.username]
  );

  const value = useMemo<PortalContextValue>(
    () => ({
      users,
      usersLoading,
      usersError,
      students,
      teachers,
      modules,
      modulesLoading,
      modulesError,
      assignedModules,
      assignedModulesLoading,
      assignedModulesError,
      enrolledModules,
      enrolledModulesLoading,
      enrolledModulesError,
      sessions,
      sessionsLoading,
      sessionsError,
      studentCheckIns,
      studentAttendance,
      studentAttendanceLoading,
      studentAttendanceError,
      refreshUsers,
      updateUserRole,
      refreshModules,
      refreshAssignedModules,
      refreshEnrolledModules,
      refreshSessions,
      refreshStudentAttendance,
      addModule,
      updateModule,
      deleteModule,
      assignModuleUsers,
      setModuleTeachers,
      setModuleStudents,
      createSession,
      setSessionActive,
      markAttendanceByCode,
    }),
    [
      users,
      usersLoading,
      usersError,
      students,
      teachers,
      modules,
      modulesLoading,
      modulesError,
      assignedModules,
      assignedModulesLoading,
      assignedModulesError,
      enrolledModules,
      enrolledModulesLoading,
      enrolledModulesError,
      sessions,
      sessionsLoading,
      sessionsError,
      studentCheckIns,
      studentAttendance,
      studentAttendanceLoading,
      studentAttendanceError,
      refreshUsers,
      updateUserRole,
      refreshModules,
      refreshAssignedModules,
      refreshEnrolledModules,
      refreshSessions,
      refreshStudentAttendance,
      addModule,
      updateModule,
      deleteModule,
      assignModuleUsers,
      setModuleTeachers,
      setModuleStudents,
      createSession,
      setSessionActive,
      markAttendanceByCode,
    ]
  );

  return (
    <PortalContext.Provider value={value}>{children}</PortalContext.Provider>
  );
}
