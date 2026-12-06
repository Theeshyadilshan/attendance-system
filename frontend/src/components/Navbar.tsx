import { useState } from "react";
import { Link, NavLink } from "react-router-dom";
import { useAuth } from "../auth/authContext";
import { useTheme } from "../state/themeContext";
import {
  LogInIcon,
  LogOutIcon,
  MenuIcon,
  MoonIcon,
  ShieldCheckIcon,
  SunIcon,
  XIcon,
} from "./Icons";
import { UserAvatar } from "./ui";
import "./Navbar.css";

export function Navbar() {
  const { authenticated, isAdmin, isTeacher, isStudent, user, logout } =
    useAuth();
  const { theme, toggleTheme } = useTheme();
  const [mobileOpen, setMobileOpen] = useState(false);

  const displayName = user?.name || user?.username || "Signed in user";
  const primaryRole = isAdmin
    ? "Admin"
    : isTeacher
      ? "Teacher"
      : isStudent
        ? "Student"
        : user?.roles?.[0] || "User";

  const closeMobile = () => setMobileOpen(false);

  return (
    <header className="navbar-header">
      <div className="navbar-inner">
        <div className="navbar-left">
          <Link to="/" className="navbar-brand" onClick={closeMobile}>
            <span className="navbar-brand-mark">
              <ShieldCheckIcon size={18} />
            </span>
            <span>AttendFlow</span>
          </Link>

          <nav className="navbar-links" aria-label="Main navigation">
            <NavLink
              to="/"
              end
              className={({ isActive }) =>
                isActive ? "navbar-link active" : "navbar-link"
              }
            >
              Home
            </NavLink>
            {isAdmin && (
              <NavLink
                to="/admin"
                className={({ isActive }) =>
                  isActive ? "navbar-link active" : "navbar-link"
                }
              >
                Admin Console
              </NavLink>
            )}
            {isTeacher && (
              <NavLink
                to="/teacher"
                className={({ isActive }) =>
                  isActive ? "navbar-link active" : "navbar-link"
                }
              >
                Teacher Workspace
              </NavLink>
            )}
            {isStudent && (
              <NavLink
                to="/student"
                className={({ isActive }) =>
                  isActive ? "navbar-link active" : "navbar-link"
                }
              >
                Student Check-In
              </NavLink>
            )}
          </nav>
        </div>

        <div className="navbar-right">
          <button
            type="button"
            className="theme-toggle"
            onClick={toggleTheme}
            aria-label={`Switch to ${theme === "light" ? "dark" : "light"} theme`}
            title={`Switch to ${theme === "light" ? "dark" : "light"} mode`}
          >
            {theme === "light" ? <MoonIcon size={16} /> : <SunIcon size={16} />}
          </button>

          <div className="navbar-desktop-auth inline-controls">
            {authenticated ? (
              <>
                <span className="navbar-user-chip" data-testid="navbar-username">
                  <UserAvatar name={displayName} size={26} />
                  <span>{displayName}</span>
                  <span className="navbar-user-role">{primaryRole}</span>
                </span>
                <button
                  type="button"
                  className="btn btn-secondary btn-sm"
                  onClick={() => void logout()}
                >
                  <LogOutIcon size={14} />
                  Sign out
                </button>
              </>
            ) : (
              <Link to="/login" className="btn btn-primary btn-sm">
                <LogInIcon size={14} />
                Sign in
              </Link>
            )}
          </div>

          <button
            type="button"
            className="theme-toggle navbar-mobile-btn"
            onClick={() => setMobileOpen((prev) => !prev)}
            aria-label="Toggle navigation menu"
            aria-expanded={mobileOpen}
          >
            {mobileOpen ? <XIcon size={18} /> : <MenuIcon size={18} />}
          </button>
        </div>
      </div>

      {mobileOpen && (
        <div className="navbar-mobile-drawer">
          <NavLink
            to="/"
            end
            className={({ isActive }) =>
              isActive ? "navbar-link active" : "navbar-link"
            }
            onClick={closeMobile}
          >
            Home
          </NavLink>
          {isAdmin && (
            <NavLink
              to="/admin"
              className={({ isActive }) =>
                isActive ? "navbar-link active" : "navbar-link"
              }
              onClick={closeMobile}
            >
              Admin Console
            </NavLink>
          )}
          {isTeacher && (
            <NavLink
              to="/teacher"
              className={({ isActive }) =>
                isActive ? "navbar-link active" : "navbar-link"
              }
              onClick={closeMobile}
            >
              Teacher Workspace
            </NavLink>
          )}
          {isStudent && (
            <NavLink
              to="/student"
              className={({ isActive }) =>
                isActive ? "navbar-link active" : "navbar-link"
              }
              onClick={closeMobile}
            >
              Student Check-In
            </NavLink>
          )}
          <div
            style={{
              borderTop: "1px solid var(--border)",
              paddingTop: 10,
              marginTop: 4,
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
              gap: 10,
            }}
          >
            {authenticated ? (
              <>
                <span className="navbar-user-chip">
                  <UserAvatar name={displayName} size={24} />
                  <span>{displayName}</span>
                </span>
                <button
                  type="button"
                  className="btn btn-secondary btn-sm"
                  onClick={() => {
                    closeMobile();
                    void logout();
                  }}
                >
                  <LogOutIcon size={14} />
                  Sign out
                </button>
              </>
            ) : (
              <Link
                to="/login"
                className="btn btn-primary btn-sm"
                style={{ width: "100%" }}
                onClick={closeMobile}
              >
                <LogInIcon size={14} />
                Sign in
              </Link>
            )}
          </div>
        </div>
      )}
    </header>
  );
}
