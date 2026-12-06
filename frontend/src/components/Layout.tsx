import { Link, Outlet } from "react-router-dom";
import { Navbar } from "./Navbar";

export function Layout() {
  return (
    <div className="app-shell">
      <Navbar />
      <main className="app-main">
        <Outlet />
      </main>
      <footer className="app-footer">
        <div className="app-footer-inner">
          <span>
            AttendFlow &bull; Campus Attendance &amp; Role Management
          </span>
          <div className="app-footer-links">
            <Link to="/">Overview</Link>
            <Link to="/login">SSO Sign-In</Link>
          </div>
        </div>
      </footer>
    </div>
  );
}
