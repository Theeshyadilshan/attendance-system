import { useMemo, useState, type FormEvent } from "react";
import { formatApiError } from "../api/modulesApi";
import { fetchSessionAttendanceDetailsApi } from "../api/sessionsApi";
import {
  BookOpenIcon,
  ClockIcon,
  GraduationCapIcon,
  RefreshIcon,
  SearchIcon,
  ShieldCheckIcon,
  UsersIcon,
  XIcon,
} from "../components/Icons";
import {
  AlertBanner,
  EmptyState,
  RoleBadge,
  SessionStatusBadge,
  SkeletonTable,
  StatCard,
  UserAvatar,
} from "../components/ui";
import { usePortal } from "../state/portalContext";
import type {
  ModuleItem,
  PortalRole,
  SessionAttendanceDetails,
} from "../types/portal";

type AdminTab =
  | "modules"
  | "assignments"
  | "sessions"
  | "users"
  | "students"
  | "teachers";

const ROLE_OPTIONS: PortalRole[] = ["student", "teacher", "admin"];

function getCurrentPortalRole(roles: string[]): PortalRole | "" {
  for (const role of roles) {
    const normalized = role.toLowerCase();
    if (
      normalized === "admin" ||
      normalized === "teacher" ||
      normalized === "student"
    ) {
      return normalized;
    }
  }
  return "";
}

export function AdminPage() {
  const {
    users,
    usersLoading,
    usersError,
    refreshUsers,
    updateUserRole,
    students,
    teachers,
    modules,
    modulesLoading,
    modulesError,
    refreshModules,
    sessions,
    sessionsLoading,
    sessionsError,
    refreshSessions,
    setSessionActive,
    addModule,
    updateModule,
    deleteModule,
    setModuleTeachers,
    setModuleStudents,
  } = usePortal();

  const [activeTab, setActiveTab] = useState<AdminTab>("modules");
  const [feedback, setFeedback] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [isAddingModule, setIsAddingModule] = useState(false);
  const [isSavingAssignment, setIsSavingAssignment] = useState(false);
  const [updatingRoleUserId, setUpdatingRoleUserId] = useState<string | null>(
    null
  );
  const [updatingStatusSessionId, setUpdatingStatusSessionId] = useState<
    string | null
  >(null);

  // Filters & search state
  const [moduleSearch, setModuleSearch] = useState("");
  const [teacherAssignSearch, setTeacherAssignSearch] = useState("");
  const [studentAssignSearch, setStudentAssignSearch] = useState("");
  const [userSearch, setUserSearch] = useState("");
  const [userRoleFilter, setUserRoleFilter] = useState<string>("all");
  const [directorySearch, setDirectorySearch] = useState("");

  // Session audit state
  const [sessionFilterModuleId, setSessionFilterModuleId] = useState("");
  const [sessionFilterStatus, setSessionFilterStatus] = useState<
    "all" | "active" | "closed"
  >("all");
  const [sessionSearch, setSessionSearch] = useState("");
  const [selectedSessionDetails, setSelectedSessionDetails] =
    useState<SessionAttendanceDetails | null>(null);
  const [selectedSessionId, setSelectedSessionId] = useState<string | null>(
    null
  );
  const [attendanceLoading, setAttendanceLoading] = useState(false);
  const [attendanceError, setAttendanceError] = useState<string | null>(null);

  // Add Module form state
  const [moduleCode, setModuleCode] = useState("");
  const [moduleName, setModuleName] = useState("");

  // Edit & Delete Module modal state
  const [editingModule, setEditingModule] = useState<ModuleItem | null>(null);
  const [editModuleCode, setEditModuleCode] = useState("");
  const [editModuleName, setEditModuleName] = useState("");
  const [editModuleError, setEditModuleError] = useState<string | null>(null);
  const [isUpdatingModule, setIsUpdatingModule] = useState(false);

  const [deletingModule, setDeletingModule] = useState<ModuleItem | null>(null);
  const [isDeletingModule, setIsDeletingModule] = useState(false);

  // Module assignment selection
  const [selectedModuleId, setSelectedModuleId] = useState<string>(
    () => modules[0]?.id ?? ""
  );

  const activeModule =
    modules.find((m) => m.id === selectedModuleId) ?? modules[0] ?? null;

  const filteredModules = useMemo(() => {
    const q = moduleSearch.trim().toLowerCase();
    if (!q) return modules;
    return modules.filter(
      (m) =>
        m.code.toLowerCase().includes(q) || m.name.toLowerCase().includes(q)
    );
  }, [modules, moduleSearch]);

  const filteredTeachersForAssign = useMemo(() => {
    const q = teacherAssignSearch.trim().toLowerCase();
    if (!q) return teachers;
    return teachers.filter(
      (t) =>
        t.name.toLowerCase().includes(q) ||
        t.email.toLowerCase().includes(q) ||
        t.username.toLowerCase().includes(q)
    );
  }, [teachers, teacherAssignSearch]);

  const filteredStudentsForAssign = useMemo(() => {
    const q = studentAssignSearch.trim().toLowerCase();
    if (!q) return students;
    return students.filter(
      (s) =>
        s.name.toLowerCase().includes(q) ||
        s.email.toLowerCase().includes(q) ||
        s.studentNumber.toLowerCase().includes(q)
    );
  }, [students, studentAssignSearch]);

  const filteredUsers = useMemo(() => {
    const q = userSearch.trim().toLowerCase();
    return users.filter((u) => {
      const currentRole = getCurrentPortalRole(u.roles);
      if (userRoleFilter === "unassigned" && currentRole !== "") {
        return false;
      }
      if (
        userRoleFilter !== "all" &&
        userRoleFilter !== "unassigned" &&
        currentRole !== userRoleFilter
      ) {
        return false;
      }
      if (!q) return true;
      return (
        u.name.toLowerCase().includes(q) ||
        u.username.toLowerCase().includes(q) ||
        u.email.toLowerCase().includes(q)
      );
    });
  }, [users, userSearch, userRoleFilter]);

  const filteredDirectoryStudents = useMemo(() => {
    const q = directorySearch.trim().toLowerCase();
    if (!q) return students;
    return students.filter(
      (s) =>
        s.name.toLowerCase().includes(q) ||
        s.email.toLowerCase().includes(q) ||
        s.studentNumber.toLowerCase().includes(q)
    );
  }, [students, directorySearch]);

  const filteredDirectoryTeachers = useMemo(() => {
    const q = directorySearch.trim().toLowerCase();
    if (!q) return teachers;
    return teachers.filter(
      (t) =>
        t.name.toLowerCase().includes(q) ||
        t.email.toLowerCase().includes(q) ||
        t.username.toLowerCase().includes(q)
    );
  }, [teachers, directorySearch]);

  const filteredSessions = useMemo(() => {
    const q = sessionSearch.trim().toLowerCase();
    if (!q) return sessions;
    return sessions.filter(
      (s) =>
        s.title.toLowerCase().includes(q) ||
        s.code.toLowerCase().includes(q) ||
        s.teacherId.toLowerCase().includes(q)
    );
  }, [sessions, sessionSearch]);

  const activeSessionCount = sessions.filter((s) => s.active).length;

  const handleAddModule = async (e: FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setFeedback(null);

    const normalizedCode = moduleCode.trim().toUpperCase();
    const trimmedName = moduleName.trim();
    if (!normalizedCode || !trimmedName) {
      return;
    }

    if (modules.some((m) => m.code.toUpperCase() === normalizedCode)) {
      setErrorMsg(`Module code "${normalizedCode}" already exists.`);
      return;
    }

    setIsAddingModule(true);
    try {
      const created = await addModule({
        code: normalizedCode,
        name: trimmedName,
      });
      setModuleCode("");
      setModuleName("");
      setSelectedModuleId(created.id);
      setFeedback(`Created module "${created.code} — ${created.name}".`);
    } catch (error) {
      setErrorMsg(formatApiError(error));
    } finally {
      setIsAddingModule(false);
    }
  };

  const openEditModuleModal = (mod: ModuleItem) => {
    setEditingModule(mod);
    setEditModuleCode(mod.code);
    setEditModuleName(mod.name);
    setEditModuleError(null);
  };

  const handleUpdateModule = async (e: FormEvent) => {
    e.preventDefault();
    if (!editingModule || isUpdatingModule) return;

    const normalizedCode = editModuleCode.trim().toUpperCase();
    const trimmedName = editModuleName.trim();
    if (!normalizedCode || !trimmedName) {
      return;
    }

    if (
      modules.some(
        (m) =>
          m.id !== editingModule.id && m.code.toUpperCase() === normalizedCode
      )
    ) {
      setEditModuleError(`Module code "${normalizedCode}" already exists.`);
      return;
    }

    setEditModuleError(null);
    setIsUpdatingModule(true);
    try {
      const updated = await updateModule(editingModule.id, {
        code: normalizedCode,
        name: trimmedName,
      });
      setEditingModule(null);
      setFeedback(`Updated module "${updated.code} — ${updated.name}".`);
    } catch (error) {
      setEditModuleError(formatApiError(error));
    } finally {
      setIsUpdatingModule(false);
    }
  };

  const handleConfirmDeleteModule = async () => {
    if (!deletingModule || isDeletingModule) return;
    setErrorMsg(null);
    setFeedback(null);
    setIsDeletingModule(true);
    try {
      await deleteModule(deletingModule.id);
      if (selectedModuleId === deletingModule.id) {
        setSelectedModuleId("");
      }
      setFeedback(
        `Deleted module "${deletingModule.code} — ${deletingModule.name}".`
      );
      setDeletingModule(null);
    } catch (error) {
      setErrorMsg(formatApiError(error));
      setDeletingModule(null);
    } finally {
      setIsDeletingModule(false);
    }
  };

  const toggleTeacherOnModule = async (teacherId: string) => {
    if (!activeModule || isSavingAssignment) return;
    const exists = activeModule.teacherIds.includes(teacherId);
    const updated = exists
      ? activeModule.teacherIds.filter((id) => id !== teacherId)
      : [...activeModule.teacherIds, teacherId];

    setErrorMsg(null);
    setFeedback(null);
    setIsSavingAssignment(true);
    try {
      await setModuleTeachers(activeModule.id, updated);
      setFeedback(`Updated teacher assignments for ${activeModule.code}.`);
    } catch (error) {
      setErrorMsg(formatApiError(error));
    } finally {
      setIsSavingAssignment(false);
    }
  };

  const toggleStudentOnModule = async (studentId: string) => {
    if (!activeModule || isSavingAssignment) return;
    const exists = activeModule.studentIds.includes(studentId);
    const updated = exists
      ? activeModule.studentIds.filter((id) => id !== studentId)
      : [...activeModule.studentIds, studentId];

    setErrorMsg(null);
    setFeedback(null);
    setIsSavingAssignment(true);
    try {
      await setModuleStudents(activeModule.id, updated);
      setFeedback(`Updated student enrollments for ${activeModule.code}.`);
    } catch (error) {
      setErrorMsg(formatApiError(error));
    } finally {
      setIsSavingAssignment(false);
    }
  };

  const buildSessionFilters = (
    nextModuleId = sessionFilterModuleId,
    nextStatus = sessionFilterStatus
  ) => ({
    moduleId: nextModuleId || undefined,
    active:
      nextStatus === "active"
        ? true
        : nextStatus === "closed"
          ? false
          : undefined,
  });

  const handleLoadSessionAttendance = async (sessionId: string) => {
    setSelectedSessionId(sessionId);
    setAttendanceLoading(true);
    setAttendanceError(null);
    try {
      const details = await fetchSessionAttendanceDetailsApi(sessionId);
      setSelectedSessionDetails(details);
    } catch (error) {
      setSelectedSessionDetails(null);
      setAttendanceError(formatApiError(error));
    } finally {
      setAttendanceLoading(false);
    }
  };

  const handleToggleSessionStatus = async (
    sessionId: string,
    nextActive: boolean
  ) => {
    if (updatingStatusSessionId) return;
    setErrorMsg(null);
    setFeedback(null);
    setUpdatingStatusSessionId(sessionId);
    try {
      const updated = await setSessionActive(sessionId, nextActive);
      setSelectedSessionDetails((prev) =>
        prev && prev.sessionId === sessionId
          ? { ...prev, active: updated.active }
          : prev
      );
      setFeedback(
        `Session "${updated.title}" is now ${updated.active ? "Open" : "Closed"}.`
      );
    } catch (error) {
      setErrorMsg(formatApiError(error));
    } finally {
      setUpdatingStatusSessionId(null);
    }
  };

  const handleUserRoleChange = async (
    userId: string,
    username: string,
    nextRole: string
  ) => {
    if (
      nextRole !== "student" &&
      nextRole !== "teacher" &&
      nextRole !== "admin"
    ) {
      return;
    }

    setErrorMsg(null);
    setFeedback(null);
    setUpdatingRoleUserId(userId);
    try {
      await updateUserRole(userId, nextRole);
      setFeedback(`Updated role for "${username}" to "${nextRole}".`);
    } catch (error) {
      setErrorMsg(formatApiError(error));
    } finally {
      setUpdatingRoleUserId(null);
    }
  };

  return (
    <div className="page-container">
      <header className="workspace-header">
        <div className="workspace-header-main">
          <div className="workspace-title-row">
            <h1 className="workspace-title">Platform Governance Console</h1>
            <span className="badge badge-accent">Admin Role</span>
          </div>
          <p className="workspace-subtitle">
            Manage academic modules, assign teachers &amp; student cohorts,
            update user roles, and audit attendance sessions.
          </p>
        </div>

        <div className="workspace-actions">
          <button
            type="button"
            className="btn btn-secondary"
            onClick={() => {
              void refreshModules();
              void refreshUsers();
              void refreshSessions(buildSessionFilters());
            }}
            disabled={modulesLoading || usersLoading || sessionsLoading}
          >
            <RefreshIcon size={15} />
            Sync All Services
          </button>
        </div>
      </header>

      <section className="kpi-grid" aria-label="Platform statistics">
        <StatCard
          label="Total Users"
          value={users.length}
          meta="Registered campus accounts"
          icon={<ShieldCheckIcon size={20} />}
          tone="accent"
        />
        <StatCard
          label="Students"
          value={students.length}
          meta="Assigned student role"
          icon={<GraduationCapIcon size={20} />}
          tone="success"
        />
        <StatCard
          label="Teachers"
          value={teachers.length}
          meta="Assigned teacher role"
          icon={<UsersIcon size={20} />}
          tone="teal"
        />
        <StatCard
          label="Modules"
          value={modules.length}
          meta={`${activeSessionCount} active / ${sessions.length} sessions`}
          icon={<BookOpenIcon size={20} />}
          tone="warning"
        />
      </section>

      <div className="segmented-tabs" role="tablist" aria-label="Admin sections">
        <button
          type="button"
          role="tab"
          aria-selected={activeTab === "modules"}
          className={
            activeTab === "modules" ? "segmented-tab active" : "segmented-tab"
          }
          onClick={() => setActiveTab("modules")}
        >
          Modules
          <span className="tab-count">{modules.length}</span>
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={activeTab === "assignments"}
          className={
            activeTab === "assignments"
              ? "segmented-tab active"
              : "segmented-tab"
          }
          onClick={() => setActiveTab("assignments")}
        >
          Module Assignments
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={activeTab === "sessions"}
          className={
            activeTab === "sessions" ? "segmented-tab active" : "segmented-tab"
          }
          onClick={() => setActiveTab("sessions")}
        >
          Sessions Audit
          <span className="tab-count">{sessions.length}</span>
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={activeTab === "users"}
          className={
            activeTab === "users" ? "segmented-tab active" : "segmented-tab"
          }
          onClick={() => setActiveTab("users")}
        >
          Users &amp; Roles
          <span className="tab-count">{users.length}</span>
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={activeTab === "students"}
          className={
            activeTab === "students" ? "segmented-tab active" : "segmented-tab"
          }
          onClick={() => setActiveTab("students")}
        >
          Students
          <span className="tab-count">{students.length}</span>
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={activeTab === "teachers"}
          className={
            activeTab === "teachers" ? "segmented-tab active" : "segmented-tab"
          }
          onClick={() => setActiveTab("teachers")}
        >
          Teachers
          <span className="tab-count">{teachers.length}</span>
        </button>
      </div>

      {feedback && (
        <AlertBanner tone="success" onDismiss={() => setFeedback(null)}>
          {feedback}
        </AlertBanner>
      )}

      {errorMsg && (
        <AlertBanner tone="error" onDismiss={() => setErrorMsg(null)}>
          {errorMsg}
        </AlertBanner>
      )}

      {activeTab === "modules" && (
        <div className="grid-sidebar">
          <section className="surface-card">
            <div className="card-header">
              <h2 className="card-title">Create Module</h2>
            </div>
            <p className="card-subtitle">
              Add a new academic course module before assigning teachers and
              students.
            </p>
            <form className="form-stack" onSubmit={handleAddModule}>
              <div className="field">
                <label htmlFor="module-code">Module Code</label>
                <input
                  id="module-code"
                  className="input mono"
                  placeholder="e.g. CS302"
                  value={moduleCode}
                  onChange={(e) => setModuleCode(e.target.value)}
                  required
                />
              </div>
              <div className="field">
                <label htmlFor="module-name">Module Name</label>
                <input
                  id="module-name"
                  className="input"
                  placeholder="e.g. Distributed Cloud Systems"
                  value={moduleName}
                  onChange={(e) => setModuleName(e.target.value)}
                  required
                />
              </div>
              <button
                type="submit"
                className="btn btn-primary"
                disabled={isAddingModule}
              >
                {isAddingModule ? "Creating Module..." : "Create Module"}
              </button>
            </form>
          </section>

          <section className="surface-card">
            <div className="card-header">
              <div className="card-title-group">
                <h2 className="card-title">Module Catalog</h2>
                <span className="badge badge-neutral">
                  {filteredModules.length} shown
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
                    placeholder="Search code or name..."
                    value={moduleSearch}
                    onChange={(e) => setModuleSearch(e.target.value)}
                  />
                </div>
                <button
                  type="button"
                  className="btn btn-secondary btn-sm"
                  onClick={() => void refreshModules()}
                  disabled={modulesLoading}
                >
                  <RefreshIcon size={14} />
                  {modulesLoading ? "Loading..." : "Refresh"}
                </button>
              </div>
            </div>

            {modulesError && <AlertBanner tone="error">{modulesError}</AlertBanner>}

            {modulesLoading && modules.length === 0 ? (
              <SkeletonTable rows={4} cols={5} />
            ) : filteredModules.length === 0 ? (
              <EmptyState
                icon={<BookOpenIcon size={22} />}
                title="No modules found"
                description="Create your first module on the left or adjust your search filter."
              />
            ) : (
              <div className="table-wrap">
                <table className="data-table">
                  <thead>
                    <tr>
                      <th>Code</th>
                      <th>Module Name</th>
                      <th>Teachers</th>
                      <th>Students</th>
                      <th>Action</th>
                    </tr>
                  </thead>
                  <tbody>
                    {filteredModules.map((mod) => (
                      <tr key={mod.id}>
                        <td className="mono" style={{ fontWeight: 700 }}>
                          {mod.code}
                        </td>
                        <td
                          style={{
                            fontWeight: 600,
                            color: "var(--text-primary)",
                          }}
                        >
                          {mod.name}
                        </td>
                        <td>
                          <span className="badge badge-teal">
                            {mod.teacherIds.length} teachers
                          </span>
                        </td>
                        <td>
                          <span className="badge badge-success">
                            {mod.studentIds.length} students
                          </span>
                        </td>
                        <td>
                          <div className="inline-controls">
                            <button
                              type="button"
                              className="btn btn-secondary btn-sm"
                              onClick={() => {
                                setSelectedModuleId(mod.id);
                                setActiveTab("assignments");
                              }}
                            >
                              Manage Roster
                            </button>
                            <button
                              type="button"
                              className="btn btn-secondary btn-sm"
                              onClick={() => openEditModuleModal(mod)}
                            >
                              Edit
                            </button>
                            <button
                              type="button"
                              className="btn btn-danger-soft btn-sm"
                              onClick={() => setDeletingModule(mod)}
                            >
                              Delete
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </section>
        </div>
      )}

      {activeTab === "assignments" && (
        <>
          <section className="surface-card surface-card-compact">
            <div className="card-header">
              <div>
                <h2 className="card-title">Module Roster Assignment</h2>
                <p className="card-subtitle">
                  Select a module to assign teaching staff and enroll students.
                </p>
              </div>
              <select
                aria-label="Select module"
                className="select"
                style={{ width: "auto", minWidth: 280 }}
                value={activeModule?.id ?? ""}
                onChange={(e) => setSelectedModuleId(e.target.value)}
              >
                {modules.map((mod) => (
                  <option key={mod.id} value={mod.id}>
                    {mod.code} — {mod.name}
                  </option>
                ))}
              </select>
            </div>
          </section>

          {activeModule ? (
            <div className="grid-2">
              <section className="surface-card">
                <div className="card-header">
                  <div className="card-title-group">
                    <h2 className="card-title">Assign Teachers</h2>
                    <span className="badge badge-teal">
                      {activeModule.teacherIds.length} assigned
                    </span>
                  </div>
                  <div className="search-input-wrap">
                    <span className="search-input-icon">
                      <SearchIcon size={15} />
                    </span>
                    <input
                      type="search"
                      className="input input-compact search-input"
                      placeholder="Filter teachers..."
                      value={teacherAssignSearch}
                      onChange={(e) => setTeacherAssignSearch(e.target.value)}
                    />
                  </div>
                </div>

                <div className="checklist">
                  {filteredTeachersForAssign.length === 0 ? (
                    <EmptyState
                      icon={<UsersIcon size={20} />}
                      title="No matching teachers"
                      description="Assign the teacher role to users in the Users & Roles tab."
                    />
                  ) : (
                    filteredTeachersForAssign.map((teacher) => {
                      const checked = activeModule.teacherIds.includes(
                        teacher.id
                      );
                      return (
                        <label
                          key={teacher.id}
                          className={
                            checked ? "check-item selected" : "check-item"
                          }
                        >
                          <div className="check-item-left">
                            <input
                              type="checkbox"
                              checked={checked}
                              disabled={isSavingAssignment}
                              onChange={() =>
                                void toggleTeacherOnModule(teacher.id)
                              }
                            />
                            <UserAvatar
                              name={teacher.name}
                              fallback={teacher.username}
                            />
                            <div className="check-item-meta">
                              <span className="check-item-name">
                                {teacher.name}
                              </span>
                              <span className="check-item-sub">
                                {teacher.username} &bull;{" "}
                                {teacher.email || "No email"}
                              </span>
                            </div>
                          </div>
                          {checked && (
                            <span className="badge badge-teal">Assigned</span>
                          )}
                        </label>
                      );
                    })
                  )}
                </div>
              </section>

              <section className="surface-card">
                <div className="card-header">
                  <div className="card-title-group">
                    <h2 className="card-title">Enroll Students</h2>
                    <span className="badge badge-success">
                      {activeModule.studentIds.length} enrolled
                    </span>
                  </div>
                  <div className="search-input-wrap">
                    <span className="search-input-icon">
                      <SearchIcon size={15} />
                    </span>
                    <input
                      type="search"
                      className="input input-compact search-input"
                      placeholder="Filter students..."
                      value={studentAssignSearch}
                      onChange={(e) => setStudentAssignSearch(e.target.value)}
                    />
                  </div>
                </div>

                <div className="checklist">
                  {filteredStudentsForAssign.length === 0 ? (
                    <EmptyState
                      icon={<GraduationCapIcon size={20} />}
                      title="No matching students"
                      description="Assign the student role to users in the Users & Roles tab."
                    />
                  ) : (
                    filteredStudentsForAssign.map((student) => {
                      const checked = activeModule.studentIds.includes(
                        student.id
                      );
                      return (
                        <label
                          key={student.id}
                          className={
                            checked ? "check-item selected" : "check-item"
                          }
                        >
                          <div className="check-item-left">
                            <input
                              type="checkbox"
                              checked={checked}
                              disabled={isSavingAssignment}
                              onChange={() =>
                                void toggleStudentOnModule(student.id)
                              }
                            />
                            <UserAvatar
                              name={student.name}
                              fallback={student.username}
                            />
                            <div className="check-item-meta">
                              <span className="check-item-name">
                                {student.name}
                              </span>
                              <span className="check-item-sub">
                                {student.studentNumber} &bull;{" "}
                                {student.email || "No email"}
                              </span>
                            </div>
                          </div>
                          {checked && (
                            <span className="badge badge-success">Enrolled</span>
                          )}
                        </label>
                      );
                    })
                  )}
                </div>
              </section>
            </div>
          ) : (
            <EmptyState
              icon={<BookOpenIcon size={22} />}
              title="No modules created yet"
              description="Create a module in the Modules tab first to assign teachers and students."
            />
          )}
        </>
      )}

      {activeTab === "sessions" && (
        <section className="surface-card" aria-label="Attendance sessions">
          <div className="card-header">
            <div className="card-title-group">
              <h2 className="card-title">Attendance Sessions Audit</h2>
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
                value={sessionFilterModuleId}
                onChange={(e) => {
                  const value = e.target.value;
                  setSessionFilterModuleId(value);
                  void refreshSessions(
                    buildSessionFilters(value, sessionFilterStatus)
                  );
                }}
              >
                <option value="">All modules</option>
                {modules.map((mod) => (
                  <option key={mod.id} value={mod.id}>
                    {mod.code}
                  </option>
                ))}
              </select>

              <select
                aria-label="Filter sessions by status"
                className="select select-compact"
                value={sessionFilterStatus}
                onChange={(e) => {
                  const value = e.target.value as "all" | "active" | "closed";
                  setSessionFilterStatus(value);
                  void refreshSessions(
                    buildSessionFilters(sessionFilterModuleId, value)
                  );
                }}
              >
                <option value="all">All statuses</option>
                <option value="active">Active</option>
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
              description="Try clearing your filters or wait for teachers to start a session."
            />
          ) : (
            <div className="table-wrap">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Module</th>
                    <th>Session</th>
                    <th>Teacher ID</th>
                    <th>PIN</th>
                    <th>Present</th>
                    <th>Status</th>
                    <th>Created</th>
                    <th>Inspect</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredSessions.map((ses) => {
                    const mod = modules.find((m) => m.id === ses.moduleId);
                    const teacher = teachers.find((t) => t.id === ses.teacherId);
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
                        <td className="mono">
                          {teacher?.name || ses.teacherId || "—"}
                        </td>
                        <td className="mono">{ses.code}</td>
                        <td>
                          <span className="badge badge-neutral">
                            {ses.presentStudentIds.length}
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
                              onClick={() =>
                                void handleLoadSessionAttendance(ses.id)
                              }
                              disabled={
                                attendanceLoading && selectedSessionId === ses.id
                              }
                            >
                              {selectedSessionId === ses.id && attendanceLoading
                                ? "Loading..."
                                : "View Attendance"}
                            </button>
                            <button
                              type="button"
                              className={
                                ses.active
                                  ? "btn btn-danger-soft btn-sm"
                                  : "btn btn-secondary btn-sm"
                              }
                              onClick={() =>
                                void handleToggleSessionStatus(
                                  ses.id,
                                  !ses.active
                                )
                              }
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
      )}

      {activeTab === "users" && (
        <section className="surface-card" aria-label="All users">
          <div className="card-header">
            <div className="card-title-group">
              <h2 className="card-title">Users &amp; Roles</h2>
              <span className="badge badge-accent">
                {filteredUsers.length} users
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
                  placeholder="Search name, username, email..."
                  value={userSearch}
                  onChange={(e) => setUserSearch(e.target.value)}
                />
              </div>

              <select
                aria-label="Filter by role"
                className="select select-compact"
                value={userRoleFilter}
                onChange={(e) => setUserRoleFilter(e.target.value)}
              >
                <option value="all">All roles</option>
                <option value="admin">Admin</option>
                <option value="teacher">Teacher</option>
                <option value="student">Student</option>
                <option value="unassigned">Unassigned</option>
              </select>

              <button
                type="button"
                className="btn btn-secondary btn-sm"
                onClick={() => void refreshUsers()}
                disabled={usersLoading}
              >
                <RefreshIcon size={14} />
                {usersLoading ? "Loading..." : "Refresh"}
              </button>
            </div>
          </div>

          {usersError && <AlertBanner tone="error">{usersError}</AlertBanner>}

          {usersLoading && users.length === 0 ? (
            <SkeletonTable rows={5} cols={6} />
          ) : filteredUsers.length === 0 ? (
            <EmptyState
              icon={<UsersIcon size={22} />}
              title="No matching users"
              description="No user accounts match your current search or role filter."
            />
          ) : (
            <div className="table-wrap">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>User</th>
                    <th>Username</th>
                    <th>Email</th>
                    <th>Portal Role</th>
                    <th>Account</th>
                    <th>Verified</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredUsers.map((record) => {
                    const currentRole = getCurrentPortalRole(record.roles);
                    const isUpdating = updatingRoleUserId === record.id;
                    return (
                      <tr key={record.id}>
                        <td>
                          <div className="inline-controls" style={{ gap: 10 }}>
                            <UserAvatar
                              name={record.name}
                              fallback={record.username}
                            />
                            <span
                              style={{
                                fontWeight: 600,
                                color: "var(--text-primary)",
                              }}
                            >
                              {record.name}
                            </span>
                          </div>
                        </td>
                        <td className="mono">{record.username || "—"}</td>
                        <td>{record.email || "—"}</td>
                        <td>
                          <select
                            aria-label={`Role for ${record.username || record.name}`}
                            className="select select-compact"
                            value={currentRole}
                            disabled={isUpdating}
                            onChange={(e) =>
                              void handleUserRoleChange(
                                record.id,
                                record.username || record.name,
                                e.target.value
                              )
                            }
                          >
                            <option value="" disabled>
                              Select role
                            </option>
                            {ROLE_OPTIONS.map((roleOption) => (
                              <option key={roleOption} value={roleOption}>
                                {roleOption}
                              </option>
                            ))}
                          </select>
                        </td>
                        <td>
                          {record.enabled === undefined ? (
                            "—"
                          ) : (
                            <span
                              className={
                                record.enabled
                                  ? "badge badge-success"
                                  : "badge badge-danger"
                              }
                            >
                              {record.enabled ? "Enabled" : "Disabled"}
                            </span>
                          )}
                        </td>
                        <td>
                          {record.emailVerified === undefined ? (
                            "—"
                          ) : (
                            <span
                              className={
                                record.emailVerified
                                  ? "badge badge-teal"
                                  : "badge badge-neutral"
                              }
                            >
                              {record.emailVerified ? "Verified" : "Pending"}
                            </span>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </section>
      )}

      {activeTab === "students" && (
        <section className="surface-card">
          <div className="card-header">
            <div className="card-title-group">
              <h2 className="card-title">Student Directory</h2>
              <span className="badge badge-success">
                {filteredDirectoryStudents.length} students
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
                  placeholder="Search students..."
                  value={directorySearch}
                  onChange={(e) => setDirectorySearch(e.target.value)}
                />
              </div>
              <button
                type="button"
                className="btn btn-secondary btn-sm"
                onClick={() => void refreshUsers()}
                disabled={usersLoading}
              >
                <RefreshIcon size={14} />
                Refresh
              </button>
            </div>
          </div>

          {usersLoading && students.length === 0 ? (
            <SkeletonTable rows={4} cols={4} />
          ) : filteredDirectoryStudents.length === 0 ? (
            <EmptyState
              icon={<GraduationCapIcon size={22} />}
              title="No students found"
              description="Assign the student role to accounts in the Users & Roles tab."
            />
          ) : (
            <div className="table-wrap">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Student</th>
                    <th>Username / ID</th>
                    <th>Email</th>
                    <th>Enrolled Modules</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredDirectoryStudents.map((student) => {
                    const enrolledMods = modules.filter((m) =>
                      m.studentIds.includes(student.id)
                    );
                    return (
                      <tr key={student.id}>
                        <td>
                          <div className="inline-controls" style={{ gap: 10 }}>
                            <UserAvatar
                              name={student.name}
                              fallback={student.username}
                            />
                            <span
                              style={{
                                fontWeight: 600,
                                color: "var(--text-primary)",
                              }}
                            >
                              {student.name}
                            </span>
                          </div>
                        </td>
                        <td className="mono">{student.studentNumber}</td>
                        <td>{student.email || "—"}</td>
                        <td>
                          <div className="inline-controls" style={{ gap: 6 }}>
                            {enrolledMods.length === 0 ? (
                              <span className="badge badge-neutral">None</span>
                            ) : (
                              enrolledMods.map((m) => (
                                <span key={m.id} className="badge badge-accent">
                                  {m.code}
                                </span>
                              ))
                            )}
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
      )}

      {activeTab === "teachers" && (
        <section className="surface-card">
          <div className="card-header">
            <div className="card-title-group">
              <h2 className="card-title">Faculty Directory</h2>
              <span className="badge badge-teal">
                {filteredDirectoryTeachers.length} teachers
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
                  placeholder="Search teachers..."
                  value={directorySearch}
                  onChange={(e) => setDirectorySearch(e.target.value)}
                />
              </div>
              <button
                type="button"
                className="btn btn-secondary btn-sm"
                onClick={() => void refreshUsers()}
                disabled={usersLoading}
              >
                <RefreshIcon size={14} />
                Refresh
              </button>
            </div>
          </div>

          {usersLoading && teachers.length === 0 ? (
            <SkeletonTable rows={4} cols={4} />
          ) : filteredDirectoryTeachers.length === 0 ? (
            <EmptyState
              icon={<UsersIcon size={22} />}
              title="No teachers found"
              description="Assign the teacher role to accounts in the Users & Roles tab."
            />
          ) : (
            <div className="table-wrap">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Teacher</th>
                    <th>Username</th>
                    <th>Email</th>
                    <th>Assigned Modules</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredDirectoryTeachers.map((teacher) => {
                    const assignedMods = modules.filter((m) =>
                      m.teacherIds.includes(teacher.id)
                    );
                    return (
                      <tr key={teacher.id}>
                        <td>
                          <div className="inline-controls" style={{ gap: 10 }}>
                            <UserAvatar
                              name={teacher.name}
                              fallback={teacher.username}
                            />
                            <span
                              style={{
                                fontWeight: 600,
                                color: "var(--text-primary)",
                              }}
                            >
                              {teacher.name}
                            </span>
                          </div>
                        </td>
                        <td className="mono">{teacher.username || "—"}</td>
                        <td>{teacher.email || "—"}</td>
                        <td>
                          <div className="inline-controls" style={{ gap: 6 }}>
                            {assignedMods.length === 0 ? (
                              <span className="badge badge-neutral">None</span>
                            ) : (
                              assignedMods.map((m) => (
                                <span key={m.id} className="badge badge-teal">
                                  {m.code}
                                </span>
                              ))
                            )}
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
      )}

      {editingModule && (
        <div
          className="modal-backdrop"
          role="dialog"
          aria-modal="true"
          aria-label="Edit module"
        >
          <div className="modal-panel" style={{ maxWidth: 480 }}>
            <div className="card-header">
              <h2 className="card-title">Edit {editingModule.code}</h2>
              <button
                type="button"
                className="btn btn-ghost btn-sm"
                onClick={() => setEditingModule(null)}
                aria-label="Close edit module modal"
              >
                <XIcon size={18} />
              </button>
            </div>

            <form className="form-stack" onSubmit={handleUpdateModule}>
              <div className="field">
                <label htmlFor="edit-module-code">Module Code</label>
                <input
                  id="edit-module-code"
                  className="input mono"
                  value={editModuleCode}
                  onChange={(e) => setEditModuleCode(e.target.value)}
                  required
                />
              </div>
              <div className="field">
                <label htmlFor="edit-module-name">Module Name</label>
                <input
                  id="edit-module-name"
                  className="input"
                  value={editModuleName}
                  onChange={(e) => setEditModuleName(e.target.value)}
                  required
                />
              </div>

              {editModuleError && (
                <AlertBanner
                  tone="error"
                  onDismiss={() => setEditModuleError(null)}
                >
                  {editModuleError}
                </AlertBanner>
              )}

              <div
                className="inline-controls"
                style={{ justifyContent: "flex-end" }}
              >
                <button
                  type="button"
                  className="btn btn-secondary"
                  onClick={() => setEditingModule(null)}
                  disabled={isUpdatingModule}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="btn btn-primary"
                  disabled={isUpdatingModule}
                >
                  {isUpdatingModule ? "Saving..." : "Save Changes"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {deletingModule && (
        <div
          className="modal-backdrop"
          role="dialog"
          aria-modal="true"
          aria-label="Delete module confirmation"
        >
          <div className="modal-panel" style={{ maxWidth: 460 }}>
            <div className="card-header">
              <h2 className="card-title" style={{ color: "var(--danger)" }}>
                Delete {deletingModule.code}?
              </h2>
              <button
                type="button"
                className="btn btn-ghost btn-sm"
                onClick={() => setDeletingModule(null)}
                aria-label="Close delete confirmation"
              >
                <XIcon size={18} />
              </button>
            </div>

            <p className="card-subtitle">
              Are you sure you want to delete{" "}
              <strong>
                {deletingModule.code} — {deletingModule.name}
              </strong>
              ? This will remove{" "}
              <strong>{deletingModule.teacherIds.length}</strong> teacher and{" "}
              <strong>{deletingModule.studentIds.length}</strong> student
              assignments from this module.
            </p>

            <div
              className="inline-controls"
              style={{ justifyContent: "flex-end" }}
            >
              <button
                type="button"
                className="btn btn-secondary"
                onClick={() => setDeletingModule(null)}
                disabled={isDeletingModule}
              >
                Cancel
              </button>
              <button
                type="button"
                className="btn btn-danger-soft"
                onClick={() => void handleConfirmDeleteModule()}
                disabled={isDeletingModule}
              >
                {isDeletingModule ? "Deleting..." : "Delete Module"}
              </button>
            </div>
          </div>
        </div>
      )}

      {selectedSessionId && (
        <div
          className="modal-backdrop"
          role="dialog"
          aria-modal="true"
          aria-label="Session attendance inspector"
        >
          <div className="modal-panel">
            <div className="card-header">
              <h2 className="card-title">
                {selectedSessionDetails?.title ||
                  sessions.find((s) => s.id === selectedSessionId)?.title ||
                  `Session #${selectedSessionId}`}
              </h2>
              <div className="inline-controls">
                <button
                  type="button"
                  className="btn btn-secondary btn-sm"
                  onClick={() =>
                    void handleLoadSessionAttendance(selectedSessionId)
                  }
                  disabled={attendanceLoading}
                >
                  <RefreshIcon size={14} />
                  Refresh
                </button>
                <button
                  type="button"
                  className="btn btn-ghost btn-sm"
                  onClick={() => {
                    setSelectedSessionId(null);
                    setSelectedSessionDetails(null);
                    setAttendanceError(null);
                  }}
                  aria-label="Close modal"
                >
                  <XIcon size={18} />
                </button>
              </div>
            </div>

            {selectedSessionDetails && (
              <div className="inline-controls" style={{ justifyContent: "space-between" }}>
                <div className="inline-controls">
                  <RoleBadge
                    role={`Session #${selectedSessionDetails.sessionId}`}
                  />
                  <span className="badge badge-success">
                    {selectedSessionDetails.presentCount} present
                  </span>
                  <SessionStatusBadge active={selectedSessionDetails.active} />
                </div>
                <button
                  type="button"
                  className={
                    selectedSessionDetails.active
                      ? "btn btn-danger-soft btn-sm"
                      : "btn btn-primary btn-sm"
                  }
                  onClick={() =>
                    void handleToggleSessionStatus(
                      selectedSessionDetails.sessionId,
                      !selectedSessionDetails.active
                    )
                  }
                  disabled={
                    updatingStatusSessionId === selectedSessionDetails.sessionId
                  }
                >
                  {updatingStatusSessionId === selectedSessionDetails.sessionId
                    ? "Updating..."
                    : selectedSessionDetails.active
                      ? "Close Session"
                      : "Reopen Session"}
                </button>
              </div>
            )}

            {attendanceError && (
              <AlertBanner tone="error">{attendanceError}</AlertBanner>
            )}

            {attendanceLoading && !selectedSessionDetails ? (
              <SkeletonTable rows={4} cols={4} />
            ) : !selectedSessionDetails ||
              selectedSessionDetails.students.length === 0 ? (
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
                    {selectedSessionDetails.students.map((record) => (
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
    </div>
  );
}
