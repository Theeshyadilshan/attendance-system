import type { ReactNode } from "react";
import { Link, Navigate, useLocation } from "react-router-dom";
import { useAuth } from "../auth/authContext";
import { AlertCircleIcon } from "./Icons";
import type { PortalRole } from "../types/portal";

interface ProtectedRouteProps {
  children: ReactNode;
  allowedRoles?: PortalRole[];
}

export function ProtectedRoute({
  children,
  allowedRoles,
}: ProtectedRouteProps) {
  const { authenticated, hasRole } = useAuth();
  const location = useLocation();

  if (!authenticated) {
    return <Navigate to="/login" state={{ from: location }} replace />;
  }

  if (allowedRoles && allowedRoles.length > 0) {
    const isAuthorized = allowedRoles.some((role) => hasRole(role));
    if (!isAuthorized) {
      return (
        <div className="page-container">
          <section className="surface-card" role="alert">
            <div className="card-header">
              <div className="card-title-group">
                <AlertCircleIcon size={20} style={{ color: "var(--danger)" }} />
                <h2 className="card-title">Access Denied</h2>
              </div>
              <span className="badge badge-danger">403 Forbidden</span>
            </div>
            <p className="card-subtitle">
              You do not have the required role (
              <code>{allowedRoles.join(", ")}</code>) to access this workspace.
            </p>
            <div>
              <Link to="/" className="btn btn-primary">
                Back to Home
              </Link>
            </div>
          </section>
        </div>
      );
    }
  }

  return <>{children}</>;
}
