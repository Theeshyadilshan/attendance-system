import { useMemo, useState } from "react";
import { Link } from "react-router-dom";
import {
  ArrowRightIcon,
  BookOpenIcon,
  CheckCircleIcon,
  ClockIcon,
  SearchIcon,
} from "../../components/Icons";
import { EmptyState, SkeletonTable, StatCard } from "../../components/ui";
import { usePortal } from "../../state/portalContext";

type StatusFilter = "all" | "present" | "open" | "absent";

export function StudentAttendancePage() {
  const {
    enrolledModules,
    studentAttendance,
    studentAttendanceLoading,
  } = usePortal();

  const [search, setSearch] = useState("");
  const [moduleFilter, setModuleFilter] = useState("");
  const [statusFilter, setStatusFilter] = useState<StatusFilter>("all");

  const stats = useMemo(() => {
    const total = studentAttendance.length;
    const present = studentAttendance.filter((s) => s.present).length;
    const open = studentAttendance.filter((s) => !s.present && s.active).length;
    const absent = studentAttendance.filter(
      (s) => !s.present && !s.active
    ).length;
    const rate = total > 0 ? Math.round((present / total) * 100) : 0;
    return { total, present, open, absent, rate };
  }, [studentAttendance]);

  const courseBreakdown = useMemo(() => {
    const map = new Map<
      string,
      {
        moduleId: string;
        code: string;
        name: string;
        present: number;
        total: number;
      }
    >();

    for (const mod of enrolledModules) {
      map.set(mod.id, {
        moduleId: mod.id,
        code: mod.code,
        name: mod.name,
        present: 0,
        total: 0,
      });
    }

    for (const item of studentAttendance) {
      const existing = map.get(item.moduleId);
      if (existing) {
        existing.total += 1;
        if (item.present) existing.present += 1;
      } else {
        map.set(item.moduleId, {
          moduleId: item.moduleId,
          code: item.moduleCode || `Course #${item.moduleId}`,
          name: item.moduleName || "Course Sessions",
          present: item.present ? 1 : 0,
          total: 1,
        });
      }
    }

    return Array.from(map.values());
  }, [enrolledModules, studentAttendance]);

  const filteredRows = useMemo(() => {
    const q = search.trim().toLowerCase();
    return studentAttendance.filter((item) => {
      if (moduleFilter && item.moduleId !== moduleFilter) {
        return false;
      }
      if (statusFilter === "present" && !item.present) {
        return false;
      }
      if (statusFilter === "open" && (item.present || !item.active)) {
        return false;
      }
      if (statusFilter === "absent" && (item.present || item.active)) {
        return false;
      }
      if (!q) return true;
      return (
        item.title.toLowerCase().includes(q) ||
        (item.moduleCode ?? "").toLowerCase().includes(q) ||
        (item.moduleName ?? "").toLowerCase().includes(q)
      );
    });
  }, [studentAttendance, moduleFilter, statusFilter, search]);

  return (
    <>
      <section className="kpi-grid" aria-label="Attendance summary">
        <StatCard
          label="Attendance Rate"
          value={`${stats.rate}%`}
          meta={`${stats.present} of ${stats.total} sessions attended`}
          icon={<CheckCircleIcon size={20} />}
          tone="success"
        />
        <StatCard
          label="Sessions Attended"
          value={stats.present}
          meta="Marked present"
          icon={<CheckCircleIcon size={20} />}
          tone="teal"
        />
        <StatCard
          label="Open Check-Ins"
          value={stats.open}
          meta="Available to mark now"
          icon={<ClockIcon size={20} />}
          tone="accent"
        />
        <StatCard
          label="Missed Sessions"
          value={stats.absent}
          meta="Closed without attendance"
          icon={<BookOpenIcon size={20} />}
          tone="warning"
        />
      </section>

      {courseBreakdown.length > 0 && (
        <section
          aria-label="Course Attendance Breakdown"
          style={{ display: "flex", flexDirection: "column", gap: 14 }}
        >
          <div className="card-header">
            <div className="card-title-group">
              <h2 className="card-title">Course Attendance Breakdown</h2>
              <span className="badge badge-neutral">
                {courseBreakdown.length} courses
              </span>
            </div>
          </div>

          <div className="grid-3">
            {courseBreakdown.map((course) => {
              const pct =
                course.total > 0
                  ? Math.round((course.present / course.total) * 100)
                  : 0;
              return (
                <div
                  key={course.moduleId}
                  className="surface-card surface-card-compact"
                  style={{ gap: 10 }}
                >
                  <div className="card-header">
                    <span className="badge badge-teal mono">{course.code}</span>
                    <span
                      style={{
                        fontWeight: 700,
                        fontSize: 14,
                        color: "var(--text-primary)",
                        fontVariantNumeric: "tabular-nums",
                      }}
                    >
                      {pct}%
                    </span>
                  </div>
                  <div
                    style={{
                      fontWeight: 600,
                      fontSize: 14.5,
                      color: "var(--text-primary)",
                    }}
                  >
                    {course.name}
                  </div>
                  <div className="progress-track">
                    <div
                      className="progress-fill teal"
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                  <div
                    style={{
                      fontSize: 12.5,
                      color: "var(--text-muted)",
                      fontVariantNumeric: "tabular-nums",
                    }}
                  >
                    {course.present} of {course.total} sessions attended
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      )}

      <section className="surface-card">
        <div className="card-header">
          <div className="card-title-group">
            <h2 className="card-title">Session Attendance History</h2>
            <span className="badge badge-neutral">
              {filteredRows.length} sessions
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
                placeholder="Search session or course..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />
            </div>

            <select
              aria-label="Filter by course"
              className="select select-compact"
              value={moduleFilter}
              onChange={(e) => setModuleFilter(e.target.value)}
            >
              <option value="">All courses</option>
              {courseBreakdown.map((c) => (
                <option key={c.moduleId} value={c.moduleId}>
                  {c.code}
                </option>
              ))}
            </select>

            <select
              aria-label="Filter by attendance status"
              className="select select-compact"
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value as StatusFilter)}
            >
              <option value="all">All statuses</option>
              <option value="present">Present</option>
              <option value="open">Open — Not Marked</option>
              <option value="absent">Absent</option>
            </select>
          </div>
        </div>

        {studentAttendanceLoading && studentAttendance.length === 0 ? (
          <SkeletonTable rows={5} cols={5} />
        ) : filteredRows.length === 0 ? (
          <EmptyState
            icon={<CheckCircleIcon size={22} />}
            title={
              studentAttendance.length === 0
                ? "No attendance sessions recorded yet"
                : "No sessions match your filters"
            }
            description={
              studentAttendance.length === 0
                ? "Once your instructors launch sessions for your enrolled courses or you check in with a 4-digit code, your attendance will appear here."
                : "Try clearing your search or status filter."
            }
            action={
              studentAttendance.length === 0 ? (
                <Link to="/student" className="btn btn-primary btn-sm">
                  Go to Session Check-In
                  <ArrowRightIcon size={14} />
                </Link>
              ) : undefined
            }
          />
        ) : (
          <div className="table-wrap">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Course</th>
                  <th>Session</th>
                  <th>Date &amp; Time</th>
                  <th>Status</th>
                  <th>Action</th>
                </tr>
              </thead>
              <tbody>
                {filteredRows.map((row) => (
                  <tr key={row.sessionId}>
                    <td>
                      <div style={{ display: "flex", flexDirection: "column", gap: 2 }}>
                        <span className="mono" style={{ fontWeight: 700, color: "var(--text-primary)" }}>
                          {row.moduleCode || `Course #${row.moduleId}`}
                        </span>
                        {row.moduleName && (
                          <span style={{ fontSize: 12, color: "var(--text-muted)" }}>
                            {row.moduleName}
                          </span>
                        )}
                      </div>
                    </td>
                    <td style={{ fontWeight: 600, color: "var(--text-primary)" }}>
                      {row.title}
                    </td>
                    <td>{new Date(row.createdAt).toLocaleString()}</td>
                    <td>
                      {row.present ? (
                        <span className="badge badge-success">Present</span>
                      ) : row.active ? (
                        <span className="badge badge-teal">
                          <span className="dot-live" />
                          Open
                        </span>
                      ) : (
                        <span className="badge badge-danger">Absent</span>
                      )}
                    </td>
                    <td>
                      {!row.present && row.active ? (
                        <Link to="/student" className="btn btn-primary btn-sm">
                          Check In
                          <ArrowRightIcon size={13} />
                        </Link>
                      ) : (
                        <span style={{ color: "var(--text-muted)", fontSize: 13 }}>
                          —
                        </span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </>
  );
}
