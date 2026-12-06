import { useCallback, useEffect, useMemo, useState, type ReactNode } from "react";
import type { KeycloakTokenParsed } from "keycloak-js";
import type { PortalRole } from "../types/portal";
import keycloak from "./keycloak";
import { AuthContext, type AuthContextValue, type AuthUser } from "./authContext";

interface AuthProviderProps {
  children: ReactNode;
  initialError?: string | null;
}

function collectRoles(tokenParsed: KeycloakTokenParsed): string[] {
  const record = tokenParsed as Record<string, unknown>;
  const roles = new Set<string>();

  const realmAccess = record.realm_access as { roles?: unknown } | undefined;
  if (Array.isArray(realmAccess?.roles)) {
    for (const role of realmAccess.roles) {
      if (typeof role === "string") {
        roles.add(role);
      }
    }
  }

  const resourceAccess = record.resource_access as
    | Record<string, { roles?: unknown } | undefined>
    | undefined;
  if (resourceAccess && typeof resourceAccess === "object") {
    for (const clientAccess of Object.values(resourceAccess)) {
      if (Array.isArray(clientAccess?.roles)) {
        for (const role of clientAccess.roles) {
          if (typeof role === "string") {
            roles.add(role);
          }
        }
      }
    }
  }

  return Array.from(roles);
}

function extractUser(tokenParsed?: KeycloakTokenParsed): AuthUser | null {
  if (!tokenParsed) {
    return null;
  }

  const record = tokenParsed as Record<string, unknown>;

  return {
    id: typeof record.sub === "string" ? record.sub : undefined,
    username:
      typeof record.preferred_username === "string"
        ? record.preferred_username
        : undefined,
    name: typeof record.name === "string" ? record.name : undefined,
    email: typeof record.email === "string" ? record.email : undefined,
    roles: collectRoles(tokenParsed),
  };
}

function matchesRole(user: AuthUser | null, role: PortalRole): boolean {
  if (!user) {
    return false;
  }

  return user.roles.some((entry) => {
    const normalized = entry.toLowerCase();
    if (role === "admin") {
      return normalized === "admin" || normalized === "realm-admin";
    }
    return normalized === role;
  });
}

export function AuthProvider({ children, initialError = null }: AuthProviderProps) {
  const [authenticated, setAuthenticated] = useState<boolean>(
    Boolean(keycloak.authenticated)
  );
  const [user, setUser] = useState<AuthUser | null>(() =>
    keycloak.authenticated ? extractUser(keycloak.tokenParsed) : null
  );
  const [initError] = useState<string | null>(initialError);

  useEffect(() => {
    const syncAuthState = () => {
      const isAuthed = Boolean(keycloak.authenticated);
      setAuthenticated(isAuthed);
      setUser(isAuthed ? extractUser(keycloak.tokenParsed) : null);
    };

    keycloak.onAuthSuccess = syncAuthState;
    keycloak.onAuthRefreshSuccess = syncAuthState;
    keycloak.onAuthLogout = () => {
      setAuthenticated(false);
      setUser(null);
    };
    keycloak.onTokenExpired = () => {
      keycloak.updateToken(30).catch(() => {
        setAuthenticated(false);
        setUser(null);
      });
    };

    return () => {
      keycloak.onAuthSuccess = undefined;
      keycloak.onAuthRefreshSuccess = undefined;
      keycloak.onAuthLogout = undefined;
      keycloak.onTokenExpired = undefined;
    };
  }, []);

  const login = useCallback(async (redirectPath = "/") => {
    const redirectUri = new URL(redirectPath, window.location.origin).toString();
    await keycloak.login({ redirectUri });
  }, []);

  const logout = useCallback(async () => {
    const redirectUri = new URL("/login", window.location.origin).toString();
    await keycloak.logout({ redirectUri });
  }, []);

  const hasRole = useCallback(
    (role: PortalRole) => authenticated && matchesRole(user, role),
    [authenticated, user]
  );

  const isAdmin = useMemo(() => hasRole("admin"), [hasRole]);
  const isTeacher = useMemo(() => hasRole("teacher"), [hasRole]);
  const isStudent = useMemo(() => hasRole("student"), [hasRole]);

  const value = useMemo<AuthContextValue>(
    () => ({
      authenticated,
      isAdmin,
      isTeacher,
      isStudent,
      hasRole,
      user,
      initError,
      login,
      logout,
    }),
    [
      authenticated,
      isAdmin,
      isTeacher,
      isStudent,
      hasRole,
      user,
      initError,
      login,
      logout,
    ]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}
