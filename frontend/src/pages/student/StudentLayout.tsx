import { NavLink, Outlet } from "react-router-dom";
import { useAuth } from "../../auth/authContext";
import { RefreshIcon } from "../../components/Icons";
import { AlertBanner } from "../../components/ui";
import { usePortal } from "../../state/portalContext";

export function StudentLayout() {
  const { user } = useAuth();
  const {
    studentAttendance,
    studentAttendanceLoading,
    studentAttendanceError,
    enrolledModulesLoading,
    enrolledModulesError,
    refreshStudentAttendance,
    refreshEnrolledModules,
  } = usePortal();

  const studentDisplayName = user?.name || user?.username || "Student";
  const attendedCount = studentAttendance.filter((item) => item.present).length;
  const isRefreshing = studentAttendanceLoading || enrolledModulesLoading;

  return (
    <div className="page-container">
      <header className="workspace-header">
        <div className="workspace-header-main">
          <div className="workspace-title-row">
            <h1 className="workspace-title">Attendance &amp; Check-In</h1>
            <span className="badge badge-success">Student Role</span>
            <span className="badge badge-neutral">{studentDisplayName}</span>
          </div>
          <p className="workspace-subtitle">
            Mark your attendance using your instructor&apos;s 4-digit code or
            review your course attendance history.
          </p>
        </div>

        <div className="workspace-actions">
          <button
            type="button"
            className="btn btn-secondary"
            onClick={() => {
              void refreshStudentAttendance();
              void refreshEnrolledModules();
            }}
            disabled={isRefreshing}
          >
            <RefreshIcon size={15} />
            {isRefreshing ? "Refreshing..." : "Refresh Attendance"}
          </button>
        </div>
      </header>

      <nav className="segmented-tabs" aria-label="Student workspace pages">
        <NavLink
          to="/student"
          end
          className={({ isActive }) =>
            isActive ? "segmented-tab active" : "segmented-tab"
          }
          style={{ textDecoration: "none" }}
        >
          Session Check-In
        </NavLink>
        <NavLink
          to="/student/attendance"
          className={({ isActive }) =>
            isActive ? "segmented-tab active" : "segmented-tab"
          }
          style={{ textDecoration: "none" }}
        >
          My Attendance
          <span className="tab-count">{attendedCount} present</span>
        </NavLink>
      </nav>

      {studentAttendanceError && (
        <AlertBanner tone="error">{studentAttendanceError}</AlertBanner>
      )}
      {enrolledModulesError && (
        <AlertBanner tone="error">{enrolledModulesError}</AlertBanner>
      )}

      <Outlet />
    </div>
  );
}
