import { useState } from "react";
import { Navigate, useLocation } from "react-router-dom";
import { useAuth } from "../auth/authContext";
import { ArrowRightIcon, LogInIcon } from "../components/Icons";
import { AlertBanner } from "../components/ui";
import "./LoginPage.css";

interface LocationState {
  from?: {
    pathname?: string;
    search?: string;
  };
}

export function LoginPage() {
  const { authenticated, initError, login } = useAuth();
  const location = useLocation();
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [loginError, setLoginError] = useState<string | null>(null);

  const state = location.state as LocationState | null;
  const fromPath = state?.from?.pathname
    ? `${state.from.pathname}${state.from.search ?? ""}`
    : "/";

  if (authenticated) {
    return <Navigate to={fromPath} replace />;
  }

  const handleLogin = async () => {
    setLoginError(null);
    setIsSubmitting(true);
    try {
      await login(fromPath);
    } catch (error) {
      const message =
        error instanceof Error
          ? error.message
          : "Unable to redirect to sign-in page.";
      setLoginError(message);
      setIsSubmitting(false);
    }
  };

  const errorMessage = loginError ?? initError;

  return (
    <div className="login-page">
      <section className="login-card" aria-labelledby="login-heading">
        <div className="login-header">
          <h1 id="login-heading" className="login-title">
            Sign in to AttendFlow
          </h1>
          <p className="card-subtitle">
            Continue with your Keycloak campus account to open your Student,
            Teacher, or Admin workspace.
          </p>
        </div>

        {errorMessage && (
          <AlertBanner tone="error">{errorMessage}</AlertBanner>
        )}

        <button
          type="button"
          className="btn btn-primary btn-lg"
          onClick={() => void handleLogin()}
          disabled={isSubmitting || Boolean(initError)}
          style={{ width: "100%" }}
        >
          <LogInIcon size={17} />
          {isSubmitting ? "Redirecting to Sign-In..." : "Continue to Sign In"}
          <ArrowRightIcon size={16} />
        </button>

        <p className="login-meta">
          Access is routed automatically based on the role assigned to your
          institutional account.
        </p>
      </section>
    </div>
  );
}
