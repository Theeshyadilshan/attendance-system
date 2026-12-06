import { useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  ArrowRightIcon,
  BookOpenIcon,
  RefreshIcon,
  SearchIcon,
  UsersIcon,
} from "../../components/Icons";
import {
  AlertBanner,
  EmptyState,
  SkeletonTable,
  UserAvatar,
} from "../../components/ui";
import { useTeacherWorkspace } from "./teacherWorkspaceContext";

export function TeacherModulesPage() {
  const navigate = useNavigate();
  const {
    assignedModules,
    assignedModulesLoading,
    setSelectedModuleId,
    effectiveModuleId,
    studentsByModule,
    refreshModuleStudents,
  } = useTeacherWorkspace();

  const [moduleSearch, setModuleSearch] = useState("");
  const [studentSearch, setStudentSearch] = useState("");

  const filteredModules = useMemo(() => {
    const q = moduleSearch.trim().toLowerCase();
    if (!q) return assignedModules;
    return assignedModules.filter(
      (m) =>
        m.code.toLowerCase().includes(q) || m.name.toLowerCase().includes(q)
    );
  }, [assignedModules, moduleSearch]);

  const selectedModule =
    assignedModules.find((m) => m.id === effectiveModuleId) ?? null;
  const selectedStudentsState = effectiveModuleId
    ? studentsByModule[effectiveModuleId]
    : undefined;
  const selectedStudents = useMemo(
    () => selectedStudentsState?.items ?? [],
    [selectedStudentsState?.items]
  );

  const filteredSelectedStudents = useMemo(() => {
    const q = studentSearch.trim().toLowerCase();
    if (!q) return selectedStudents;
    return selectedStudents.filter(
      (s) =>
        s.name.toLowerCase().includes(q) ||
        s.username.toLowerCase().includes(q) ||
        s.email.toLowerCase().includes(q)
    );
  }, [selectedStudents, studentSearch]);

  const selectedStudentsLoading =
    Boolean(effectiveModuleId) &&
    (selectedStudentsState === undefined || selectedStudentsState.loading);

  return (
    <div className="grid-sidebar">
      <section className="surface-card" aria-label="Assigned modules">
        <div className="card-header">
          <div className="card-title-group">
            <h2 className="card-title">My Assigned Modules</h2>
            <span className="badge badge-teal">{assignedModules.length}</span>
          </div>
          <div className="search-input-wrap">
            <span className="search-input-icon">
              <SearchIcon size={15} />
            </span>
            <input
              type="search"
              className="input input-compact search-input"
              placeholder="Filter modules..."
              value={moduleSearch}
              onChange={(e) => setModuleSearch(e.target.value)}
            />
          </div>
        </div>

        {assignedModulesLoading && assignedModules.length === 0 ? (
          <SkeletonTable rows={3} cols={3} />
        ) : filteredModules.length === 0 ? (
          <EmptyState
            icon={<BookOpenIcon size={20} />}
            title={
              assignedModules.length === 0
                ? "No modules assigned yet"
                : "No matching modules"
            }
            description={
              assignedModules.length === 0
                ? "Ask an administrator to assign you to a module in the Admin Console."
                : "Try clearing your module search filter."
            }
          />
        ) : (
          <div className="table-wrap">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Code</th>
                  <th>Module</th>
                  <th>Students</th>
                </tr>
              </thead>
              <tbody>
                {filteredModules.map((mod) => {
                  const modStudentsState = studentsByModule[mod.id];
                  const studentCount = modStudentsState
                    ? modStudentsState.items.length
                    : mod.studentIds.length;
                  const isSelected = mod.id === effectiveModuleId;
                  return (
                    <tr
                      key={mod.id}
                      className={isSelected ? "row-selected" : undefined}
                      onClick={() => setSelectedModuleId(mod.id)}
                      style={{ cursor: "pointer" }}
                    >
                      <td className="mono" style={{ fontWeight: 700 }}>
                        {mod.code}
                      </td>
                      <td
                        style={{
                          color: "var(--text-primary)",
                          fontWeight: 500,
                        }}
                      >
                        {mod.name}
                      </td>
                      <td>
                        <span className="badge badge-neutral">
                          {studentCount}
                        </span>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>

      <section className="surface-card" aria-label="Module enrolled students">
        <div className="card-header">
          <div className="card-title-group">
            <h2 className="card-title">
              {selectedModule
                ? `${selectedModule.code} — Enrolled Roster`
                : "Enrolled Roster"}
            </h2>
            {selectedModule && (
              <span className="badge badge-accent">
                {selectedStudents.length} students
              </span>
            )}
          </div>

          {selectedModule && (
            <div className="inline-controls">
              <div className="search-input-wrap">
                <span className="search-input-icon">
                  <SearchIcon size={15} />
                </span>
                <input
                  type="search"
                  className="input input-compact search-input"
                  placeholder="Filter students..."
                  value={studentSearch}
                  onChange={(e) => setStudentSearch(e.target.value)}
                />
              </div>
              <button
                type="button"
                className="btn btn-secondary btn-sm"
                onClick={() => refreshModuleStudents(selectedModule.id)}
                disabled={selectedStudentsLoading}
              >
                <RefreshIcon size={14} />
                {selectedStudentsLoading ? "Loading..." : "Refresh"}
              </button>
              <button
                type="button"
                className="btn btn-primary btn-sm"
                onClick={() => {
                  setSelectedModuleId(selectedModule.id);
                  navigate("/teacher");
                }}
              >
                Launch Session
                <ArrowRightIcon size={14} />
              </button>
            </div>
          )}
        </div>

        {!selectedModule ? (
          <EmptyState
            icon={<UsersIcon size={20} />}
            title="Select a module"
            description="Click any assigned module on the left to inspect its enrolled students."
          />
        ) : (
          <>
            {selectedStudentsState?.error && (
              <AlertBanner tone="error">
                {selectedStudentsState.error}
              </AlertBanner>
            )}

            {selectedStudentsLoading && selectedStudents.length === 0 ? (
              <SkeletonTable rows={4} cols={3} />
            ) : filteredSelectedStudents.length === 0 ? (
              <EmptyState
                icon={<UsersIcon size={20} />}
                title={
                  selectedStudents.length === 0
                    ? "No students enrolled"
                    : "No matching students"
                }
                description={
                  selectedStudents.length === 0
                    ? `No students are currently assigned to ${selectedModule.code}.`
                    : "Try clearing your search filter."
                }
              />
            ) : (
              <div className="table-wrap">
                <table className="data-table">
                  <thead>
                    <tr>
                      <th>Student</th>
                      <th>Username</th>
                      <th>Email</th>
                    </tr>
                  </thead>
                  <tbody>
                    {filteredSelectedStudents.map((student) => (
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
                        <td className="mono">
                          {student.username || student.studentNumber || "—"}
                        </td>
                        <td>{student.email || "—"}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </>
        )}
      </section>
    </div>
  );
}
