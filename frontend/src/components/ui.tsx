import { type ReactNode } from "react";
import { AlertCircleIcon, CheckCircleIcon } from "./Icons";

interface StatCardProps {
  label: string;
  value: string | number;
  meta?: string;
  icon: ReactNode;
  tone?: "accent" | "teal" | "success" | "warning";
}

export function StatCard({
  label,
  value,
  meta,
  icon,
  tone = "accent",
}: StatCardProps) {
  const iconClass = tone === "accent" ? "stat-icon" : `stat-icon ${tone}`;
  return (
    <div className="stat-card">
      <div className="stat-card-body">
        <span className="stat-label">{label}</span>
        <span className="stat-value">{value}</span>
        {meta && <span className="stat-meta">{meta}</span>}
      </div>
      <div className={iconClass}>{icon}</div>
    </div>
  );
}

export function SkeletonTable({
  rows = 4,
  cols = 4,
}: {
  rows?: number;
  cols?: number;
}) {
  return (
    <div className="table-wrap">
      <table className="data-table">
        <thead>
          <tr>
            {Array.from({ length: cols }).map((_, idx) => (
              <th key={idx}>
                <div className="skeleton" style={{ width: "65%" }} />
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {Array.from({ length: rows }).map((_, rIdx) => (
            <tr key={rIdx}>
              {Array.from({ length: cols }).map((__, cIdx) => (
                <td key={cIdx}>
                  <div
                    className="skeleton"
                    style={{ width: cIdx === 0 ? "55%" : "80%" }}
                  />
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export function EmptyState({
  icon,
  title,
  description,
  action,
}: {
  icon: ReactNode;
  title: string;
  description: string;
  action?: ReactNode;
}) {
  return (
    <div className="empty-state">
      <div className="empty-state-icon">{icon}</div>
      <h3>{title}</h3>
      <p>{description}</p>
      {action}
    </div>
  );
}

export function AlertBanner({
  tone,
  children,
  onDismiss,
}: {
  tone: "success" | "error" | "info" | "warning";
  children: ReactNode;
  onDismiss?: () => void;
}) {
  return (
    <div
      className={`alert alert-${tone}`}
      role={tone === "error" ? "alert" : "status"}
    >
      <span className="alert-icon">
        {tone === "success" ? (
          <CheckCircleIcon size={16} />
        ) : (
          <AlertCircleIcon size={16} />
        )}
      </span>
      <span style={{ flex: 1 }}>{children}</span>
      {onDismiss && (
        <button
          type="button"
          className="btn btn-ghost btn-sm"
          onClick={onDismiss}
          aria-label="Dismiss notification"
          style={{ padding: "2px 6px" }}
        >
          ×
        </button>
      )}
    </div>
  );
}

export function UserAvatar({
  name,
  fallback = "U",
  size = 32,
}: {
  name?: string;
  fallback?: string;
  size?: number;
}) {
  const source = (name || fallback).trim();
  const parts = source.split(/\s+/).filter(Boolean);
  const initials =
    parts.length >= 2
      ? `${parts[0][0]}${parts[1][0]}`.toUpperCase()
      : source.slice(0, 2).toUpperCase();

  return (
    <span
      className="avatar"
      style={{
        width: size,
        height: size,
        fontSize: Math.max(10, Math.round(size * 0.37)),
      }}
      aria-hidden="true"
    >
      {initials}
    </span>
  );
}

export function RoleBadge({ role }: { role: string }) {
  const lower = role.toLowerCase();
  const toneClass =
    lower === "admin"
      ? "badge-accent"
      : lower === "teacher"
        ? "badge-teal"
        : lower === "student"
          ? "badge-success"
          : "badge-neutral";
  return <span className={`badge ${toneClass}`}>{role}</span>;
}

export function SessionStatusBadge({ active }: { active: boolean }) {
  if (!active) {
    return <span className="badge badge-danger">Closed</span>;
  }

  return (
    <span className="badge badge-success">
      <span className="dot-live" />
      Open
    </span>
  );
}
