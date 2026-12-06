import { createContext, useContext } from "react";
import type { PortalRole } from "../types/portal";

export interface AuthUser {
  id?: string;
  username?: string;
  name?: string;
  email?: string;
  roles: string[];
}

export interface AuthContextValue {
  authenticated: boolean;
  isAdmin: boolean;
  isTeacher: boolean;
  isStudent: boolean;
  hasRole: (role: PortalRole) => boolean;
  user: AuthUser | null;
  initError: string | null;
  login: (redirectPath?: string) => Promise<void>;
  logout: () => Promise<void>;
}

export const AuthContext = createContext<AuthContextValue | null>(null);

export function useAuth(): AuthContextValue {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error("useAuth must be used within an AuthProvider");
  }
  return context;
}
