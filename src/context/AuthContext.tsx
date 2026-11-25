/**
 * File: AuthContext.tsx
 *
 * Purpose:
 * Core React Context managing client-side authentication lifecycle, JWT token storage, user roles, and granular permissions.
 *
 * Why this file exists:
 * Provides unified authentication state across the entire Next.js frontend application.
 * Manages silent token refreshing, proactive local JWT expiration validation, user profile rehydration,
 * and seamless redirection to the login portal with structured notice codes upon session termination.
 *
 * Important:
 * - Automatically detects expired refresh tokens before attempting network requests to prevent spurious error cascades.
 * - Supports dual-storage strategy (localStorage for persistent Remember Me, sessionStorage for transient tabs).
 * - Restores dynamic permission matrices and permission scopes for UI action-level authorization.
 *
 * Related features:
 * ProtectedRoute, LoginPage, Navigation Sidebar, API Client, Dynamic Permissions.
 */

"use client";

import React, {
  createContext,
  useContext,
  useState,
  useEffect,
  useCallback,
} from "react";
import { api, isJwtExpired } from "@/services/api-client";
import {
  AuthResponse,
  UserRole,
  Permission,
  ROLE_PERMISSIONS,
  PermissionScope,
} from "@clinic-management/types";
import { useRouter } from "next/navigation";

/**
 * Helper function to determine whether a given pathname is a publicly accessible route.
 *
 * WHY:
 * The root home page ('/'), marketing routes, login, and registration pages
 * must remain fully accessible to prospective clients and unauthenticated visitors.
 * Redirection to '/login' must only occur when unauthenticated users attempt to navigate
 * to protected clinical workspace routes (e.g. /dashboard, /appointments, /patients).
 */
function isPublicRoute(pathname: string): boolean {
  return (
    pathname === "/" ||
    pathname.startsWith("/hospital-management-software") ||
    pathname.startsWith("/login") ||
    pathname.startsWith("/register")
  );
}

interface AuthContextType {
  isAuthenticated: boolean;
  isLoading: boolean;
  accessToken: string | null;
  user: AuthResponse["user"] | null;
  clinic: AuthResponse["clinic"] | null;
  role: UserRole | null;
  permissions: string[];
  scopes: Record<string, PermissionScope>;
  error: string | null;
  login: (email: string, password: string, rememberMe?: boolean) => Promise<void>;
  registerClinic: (payload: Record<string, unknown>) => Promise<void>;
  logout: () => Promise<void>;
  hasPermission: (permission: Permission | string) => boolean;
  getPermissionScope: (permission: Permission | string) => PermissionScope;
  refreshPermissions: () => Promise<void>;
  clearError: () => void;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [accessToken, setAccessToken] = useState<string | null>(null);
  const [user, setUser] = useState<AuthResponse["user"] | null>(null);
  const [clinic, setClinic] = useState<AuthResponse["clinic"] | null>(null);
  const [role, setRole] = useState<UserRole | null>(null);
  const [permissions, setPermissions] = useState<string[]>([]);
  const [scopes, setScopes] = useState<Record<string, PermissionScope>>({});
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const router = useRouter();

  const getStorageItem = (key: string): string | null => {
    if (typeof window === "undefined") return null;
    return localStorage.getItem(key) || sessionStorage.getItem(key);
  };

  /**
   * Function: clearSession
   *
   * Why:
   * Completely purges in-memory and persistent storage tokens and user profile state.
   *
   * Business rule:
   * Invoked upon explicit logout or token expiration to guarantee zero residual access rights.
   *
   * Important / Constraints:
   * - Must clear credentials across both localStorage and sessionStorage.
   *
   * Side effects / Dependencies:
   * Clears access_token, refresh_token, and user_context storage keys.
   */
  // WARNING: Purging stored credentials forces immediate re-authentication across all views.
  const clearSession = useCallback(() => {
    setAccessToken(null);
    setUser(null);
    setClinic(null);
    setRole(null);
    setPermissions([]);
    setScopes({});
    if (typeof window !== "undefined") {
      localStorage.removeItem("access_token");
      localStorage.removeItem("refresh_token");
      localStorage.removeItem("user_context");
      localStorage.removeItem("had_session");
      sessionStorage.removeItem("access_token");
      sessionStorage.removeItem("refresh_token");
      sessionStorage.removeItem("user_context");
      sessionStorage.removeItem("had_session");
    }
  }, []);

  /**
   * Function: restoreSession
   *
   * Why:
   * Rehydrates user session on initial web app boot, validates token expiration locally,
   * performs token rotation via `/auth/refresh`, and pulls fresh permissions from `/auth/me`.
   *
   * Business rule:
   * If refresh token is expired or rejected by the backend, user is immediately redirected
   * to `/login?notice=session_expired` to enforce the 24-hour medical data security policy.
   *
   * Important / Constraints:
   * - Checks local JWT expiration before firing refresh request to eliminate doomed requests.
   * - Resets loading state safely in finally block.
   *
   * Side effects / Dependencies:
   * Rotates refresh tokens, populates user_context, triggers navigation if expired.
   */
  const restoreSession = useCallback(async () => {
    if (typeof window === "undefined") return;

    const storedAccessToken = getStorageItem("access_token");
    const refreshToken = getStorageItem("refresh_token");
    const storedContext = getStorageItem("user_context");

    // If no tokens or session context exist, stop loading immediately
    if (!refreshToken && !storedAccessToken && !storedContext) {
      setIsLoading(false);
      return;
    }

    // WHY: Check if the refresh token is expired locally. If so, immediately trigger session_expired notice on protected views.
    if (refreshToken && isJwtExpired(refreshToken)) {
      clearSession();
      setIsLoading(false);
      if (!isPublicRoute(window.location.pathname)) {
        router.push("/login?notice=session_expired");
      }
      return;
    }

    if (!refreshToken || !storedContext) {
      clearSession();
      setIsLoading(false);
      // WHY: Allow unauthenticated visitors to stay on public routes without redirection.
      // If visiting a protected route without any prior tokens, route cleanly to /login without spurious notices.
      if (!isPublicRoute(window.location.pathname)) {
        router.push("/login");
      }
      return;
    }

    try {
      // 1. Parse local cache immediately for responsive UI
      try {
        const parsed = JSON.parse(storedContext);
        if (parsed.permissions) setPermissions(parsed.permissions);
        if (parsed.scopes) setScopes(parsed.scopes);
      } catch {}

      // 2. Get new access token
      const refreshResponse = await api.post("auth/refresh", { refreshToken });
      const newAccessToken = refreshResponse.data.accessToken;
      const newRefreshToken = refreshResponse.data.refreshToken;

      setAccessToken(newAccessToken);

      const storage = localStorage.getItem("refresh_token") ? localStorage : sessionStorage;
      storage.setItem("access_token", newAccessToken);
      storage.setItem("refresh_token", newRefreshToken);

      // 3. Fetch fresh profile & dynamic permissions from backend
      const meResponse = await api.get<{
        user: AuthResponse["user"];
        clinic: AuthResponse["clinic"];
        role: UserRole;
        permissions?: string[];
        scopes?: Record<string, PermissionScope>;
      }>("auth/me", {
        headers: { Authorization: `Bearer ${newAccessToken}` },
      });

      setUser(meResponse.data.user);
      setClinic(meResponse.data.clinic);
      setRole(meResponse.data.role);

      const activePerms =
        meResponse.data.permissions ||
        (meResponse.data.role ? ROLE_PERMISSIONS[meResponse.data.role] : []) ||
        [];
      const activeScopes = meResponse.data.scopes || {};
      setPermissions(activePerms);
      setScopes(activeScopes);

      storage.setItem(
        "user_context",
        JSON.stringify({
          user: meResponse.data.user,
          clinic: meResponse.data.clinic,
          role: meResponse.data.role,
          permissions: activePerms,
          scopes: activeScopes,
        }),
      );
    } catch {
      clearSession();
      if (typeof window !== "undefined" && !isPublicRoute(window.location.pathname)) {
        router.push("/login?notice=session_expired");
      }
    } finally {
      setIsLoading(false);
    }
  }, [clearSession, router]);

  useEffect(() => {
    restoreSession();
  }, [restoreSession]);

  /**
   * Function: login
   *
   * Why:
   * Authenticates user against `/auth/login`, saves JWT access and refresh tokens,
   * configures dynamic permissions and scopes, and navigates to the dashboard.
   *
   * Business rule:
   * Validates credentials against cloud backend and stores session persistently if rememberMe is enabled.
   *
   * Important / Constraints:
   * - Must cleanly switch storage engines between localStorage and sessionStorage based on rememberMe.
   *
   * Side effects / Dependencies:
   * Updates state variables, mutates web storage, navigates to `/dashboard`.
   */
  const login = async (email: string, password: string, rememberMe = true) => {
    setError(null);
    setIsLoading(true);
    try {
      const response = await api.post<
        AuthResponse & {
          permissions?: string[];
          scopes?: Record<string, PermissionScope>;
        }
      >("auth/login", {
        email: email.trim(),
        password: password.trim(),
      });
      const {
        accessToken: token,
        refreshToken,
        user: u,
        clinic: c,
        role: r,
        permissions: p,
        scopes: s,
      } = response.data;

      const activePerms = p || (r ? ROLE_PERMISSIONS[r] : []) || [];
      const activeScopes = s || {};

      setAccessToken(token);
      setUser(u);
      setClinic(c || null);
      setRole(r || null);
      setPermissions(activePerms);
      setScopes(activeScopes);

      if (typeof window !== "undefined") {
        const storage = rememberMe ? localStorage : sessionStorage;
        (rememberMe ? sessionStorage : localStorage).removeItem("access_token");
        (rememberMe ? sessionStorage : localStorage).removeItem("refresh_token");
        (rememberMe ? sessionStorage : localStorage).removeItem("user_context");

        storage.setItem("access_token", token);
        storage.setItem("refresh_token", refreshToken);
        sessionStorage.setItem("had_session", "true");
        storage.setItem(
          "user_context",
          JSON.stringify({
            user: u,
            clinic: c,
            role: r,
            permissions: activePerms,
            scopes: activeScopes,
          }),
        );
      }

      router.push("/dashboard");
    } catch (err: unknown) {
      const errorMsg = err instanceof Error ? err.message : "Login failed.";
      setError(errorMsg);
      throw err;
    } finally {
      setIsLoading(false);
    }
  };

  /**
   * Function: registerClinic
   *
   * Why:
   * Self-service registration endpoint establishing a new tenant clinic and initial administrator account.
   *
   * Business rule:
   * Auto-authenticates administrator upon successful registration and redirects to `/dashboard`.
   *
   * Important / Constraints:
   * - Sets initial default permissions mapped from UserRole.
   */
  const registerClinic = async (payload: Record<string, unknown>) => {
    setError(null);
    setIsLoading(true);
    try {
      const response = await api.post<AuthResponse>("auth/register", payload);
      const {
        accessToken: token,
        refreshToken,
        user: u,
        clinic: c,
        role: r,
      } = response.data;

      const defaultPerms = (r ? ROLE_PERMISSIONS[r] : []) || [];
      setAccessToken(token);
      setUser(u);
      setClinic(c || null);
      setRole(r || null);
      setPermissions(defaultPerms);
      setScopes({});

      if (typeof window !== "undefined") {
        localStorage.setItem("access_token", token);
        localStorage.setItem("refresh_token", refreshToken);
        sessionStorage.setItem("had_session", "true");
        localStorage.setItem(
          "user_context",
          JSON.stringify({
            user: u,
            clinic: c,
            role: r,
            permissions: defaultPerms,
            scopes: {},
          }),
        );
      }

      router.push("/dashboard");
    } catch (err: unknown) {
      const errorMsg =
        err instanceof Error ? err.message : "Registration failed.";
      setError(errorMsg);
      throw err;
    } finally {
      setIsLoading(false);
    }
  };

  /**
   * Function: logout
   *
   * Why:
   * Revokes user refresh tokens via the backend `/auth/logout` API, purges local credentials,
   * and returns the user to `/login`.
   *
   * Business rule:
   * Backend token invalidation is attempted; local storage is always wiped regardless of network status.
   *
   * Side effects / Dependencies:
   * Calls clearSession(), redirects to `/login`.
   */
  // WARNING: Logging out revokes active session state and redirects to the login screen.
  const logout = async () => {
    setIsLoading(true);
    try {
      const token = accessToken || localStorage.getItem("access_token") || sessionStorage.getItem("access_token");
      if (token) {
        await api.post(
          "auth/logout",
          {},
          {
            headers: { Authorization: `Bearer ${token}` },
          },
        );
      }
    } catch {
      // Ignore failure in API logout
    } finally {
      clearSession();
      setIsLoading(false);
      router.push("/login");
    }
  };

  const hasPermission = useCallback(
    (permission: Permission | string): boolean => {
      if (!role) return false;
      if (role === UserRole.SUPER_ADMIN) return true;

      if (permissions && permissions.length > 0) {
        return permissions.includes(permission as string);
      }
      const defaultPerms = ROLE_PERMISSIONS[role] || [];
      return defaultPerms.includes(permission as Permission);
    },
    [role, permissions],
  );

  const getPermissionScope = useCallback(
    (permission: Permission | string): PermissionScope => {
      return (scopes && scopes[permission as string]) || "ALL";
    },
    [scopes],
  );

  const refreshPermissions = useCallback(async () => {
    try {
      const meResponse = await api.get<{
        user: AuthResponse["user"];
        clinic: AuthResponse["clinic"];
        role: UserRole;
        permissions?: string[];
        scopes?: Record<string, PermissionScope>;
      }>("auth/me");

      if (meResponse.data.permissions) {
        setPermissions(meResponse.data.permissions);
      }
      if (meResponse.data.scopes) {
        setScopes(meResponse.data.scopes);
      }

      if (typeof window !== "undefined") {
        const storedContext = getStorageItem("user_context");
        if (storedContext) {
          const parsed = JSON.parse(storedContext);
          parsed.permissions = meResponse.data.permissions;
          parsed.scopes = meResponse.data.scopes;
          const storage = localStorage.getItem("user_context") ? localStorage : sessionStorage;
          storage.setItem("user_context", JSON.stringify(parsed));
        }
      }
    } catch (err) {
      console.error("Failed to refresh dynamic permissions:", err);
    }
  }, []);

  const clearError = () => setError(null);

  return (
    <AuthContext.Provider
      value={{
        isAuthenticated: !!accessToken,
        isLoading,
        accessToken,
        user,
        clinic,
        role,
        permissions,
        scopes,
        error,
        login,
        registerClinic,
        logout,
        hasPermission,
        getPermissionScope,
        refreshPermissions,
        clearError,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error("useAuth must be used within an AuthProvider");
  }
  return context;
}
