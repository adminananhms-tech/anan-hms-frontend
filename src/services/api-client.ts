/**
 * File: api-client.ts
 *
 * Purpose:
 * Central HTTP client for making REST API calls to the NestJS backend with caching, deduplication, and auth handling.
 *
 * Why this file exists:
 * Injects JWT Bearer tokens automatically from either localStorage or sessionStorage, inspects responses
 * for 401/403 authentication and session expirations, purges stale credentials, and redirects users
 * to the login portal with structured notice codes.
 *
 * Important:
 * - Must retrieve tokens from both localStorage and sessionStorage to support both Remember Me and session-only modes.
 * - Distinguishes between session_expired and password_expired notices.
 * - Clears in-memory SWR data cache on auth expiration to prevent stale data leaks across users.
 *
 * Related features:
 * AuthContext, ProtectedRoute, SWR DataCache, Auto-Logout.
 */

/* eslint-disable @typescript-eslint/no-explicit-any */
import { dataCache } from "./data-cache";

/**
 * Function: isPublicRoute
 *
 * Why:
 * Centralizes public route matching so AuthContext and API error handlers never
 * force-redirect unauthenticated visitors away from marketing, demo, or legal pages.
 */
export function isPublicRoute(pathname: string): boolean {
  return (
    pathname === "/" ||
    pathname.startsWith("/hospital-management-software") ||
    pathname.startsWith("/book-a-demo") ||
    pathname.startsWith("/privacy") ||
    pathname.startsWith("/login") ||
    pathname.startsWith("/register")
  );
}

export interface ApiRequestOptions extends RequestInit {
  timeout?: number;
  params?: Record<string, string>;
  skipCache?: boolean;
  ttlMs?: number;
}

export interface ApiResponse<T = any> {
  success: boolean;
  data: T;
  statusCode?: number;
  fromCache?: boolean;
}

export class ApiError extends Error {
  statusCode?: number;
  errors?: string[];

  constructor(message: string, statusCode?: number, errors?: string[]) {
    super(message);
    this.name = "ApiError";
    this.statusCode = statusCode;
    this.errors = errors;
  }
}

export const BASE_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:4000/api";

// WHY: Mutex flag preventing concurrent 401/403 responses from triggering redundant storage wipes and window redirect loops.
let isRedirectingToLogin = false;

/**
 * Function: isJwtExpired
 *
 * Why:
 * Validates whether a given JWT token string has passed its expiration time (exp).
 *
 * Business rule:
 * Sessions expire after 24 hours. Preemptively detecting expired tokens prevents
 * sending doomed HTTP requests and speeds up session expiration detection.
 *
 * Important / Constraints:
 * - Includes a 10-second buffer to avoid race conditions right on the boundary.
 * - Handles malformed or non-JWT tokens safely by treating them as expired.
 *
 * Side effects / Dependencies:
 * None (pure validation function).
 */
export function isJwtExpired(token: string | null): boolean {
  if (!token) return true;
  try {
    const parts = token.split(".");
    if (parts.length !== 3) return true;
    const base64Url = parts[1];
    const base64 = base64Url.replace(/-/g, "+").replace(/_/g, "/");
    const jsonPayload = decodeURIComponent(
      atob(base64)
        .split("")
        .map((c) => "%" + ("00" + c.charCodeAt(0).toString(16)).slice(-2))
        .join("")
    );
    const { exp } = JSON.parse(jsonPayload);
    if (typeof exp === "number") {
      return Date.now() >= (exp - 10) * 1000;
    }
    return false;
  } catch {
    return true;
  }
}

/**
 * Function: apiClient
 *
 * Why:
 * Wraps native fetch with abort timeouts, bearer token injection, JSON parsing,
 * and global 401/403 session expiration interception.
 *
 * Business rule:
 * When session expires (401 or 403), credentials must be purged immediately
 * and user redirected to `/login?notice=session_expired` or `/login?notice=password_expired`.
 *
 * Important / Constraints:
 * - Must not redirect on public auth endpoints (login, register, forgot/reset-password).
 * - Must wipe both localStorage and sessionStorage credentials to prevent credential residue.
 *
 * Side effects / Dependencies:
 * Invalides DataCache, purges storage, triggers browser navigation on 401/403.
 */
export async function apiClient<T = any>(
  endpoint: string,
  options: ApiRequestOptions = {},
): Promise<ApiResponse<T>> {
  // WHY: 30s default prevents false "Request timed out" failures when serverless API + DB wake from idle.
  const { timeout = 30000, params, headers, ...restOptions } = options;

  // Build URL with query params
  let url = `${BASE_URL}/${endpoint.replace(/^\//, "")}`;
  if (params) {
    const searchParams = new URLSearchParams(params);
    url += `?${searchParams.toString()}`;
  }

  // Handle Timeout
  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), timeout);

  const defaultHeaders: Record<string, string> = {
    "Content-Type": "application/json",
    Accept: "application/json",
  };

  // WHY: Support both persistent localStorage (Remember Me checked) and transient sessionStorage
  if (typeof window !== "undefined") {
    const token =
      localStorage.getItem("access_token") ||
      sessionStorage.getItem("access_token");
    if (token) {
      defaultHeaders["Authorization"] = `Bearer ${token}`;
    }
  }

  try {
    const response = await fetch(url, {
      ...restOptions,
      headers: {
        ...defaultHeaders,
        ...headers,
      },
      signal: controller.signal,
    });

    clearTimeout(timeoutId);

    const contentType = response.headers.get("content-type");
    let responseData: any = {};
    if (contentType && contentType.includes("application/json")) {
      responseData = await response.json();
    } else {
      responseData = { success: response.ok, data: await response.text() };
    }

    if (!response.ok) {
      // WHY: If session or password expired (HTTP 401 or HTTP 403 with expiration/inactivity message),
      // we must purge credentials and immediately redirect the user to the login screen.
      const isAuthExpiry =
        response.status === 401 ||
        (response.status === 403 &&
          (responseData?.message?.toLowerCase().includes("expired") ||
            responseData?.message?.toLowerCase().includes("password") ||
            responseData?.message?.toLowerCase().includes("session") ||
            responseData?.message?.toLowerCase().includes("token") ||
            responseData?.message?.toLowerCase().includes("inactive") ||
            responseData?.message?.toLowerCase().includes("login")));

      const isPublicAuthEndpoint =
        endpoint.includes("auth/login") ||
        endpoint.includes("auth/register") ||
        endpoint.includes("auth/change-password") ||
        endpoint.includes("auth/forgot-password") ||
        endpoint.includes("auth/reset-password") ||
        endpoint.includes("auth/accept-invite");

      if (isAuthExpiry && typeof window !== "undefined" && !isPublicAuthEndpoint) {
        if (!isRedirectingToLogin) {
          isRedirectingToLogin = true;

          // WARNING: Purging stored credentials across all web storage engines
          // forces the client to re-authenticate and prevents infinite request loops with stale tokens.
          localStorage.removeItem("access_token");
          localStorage.removeItem("refresh_token");
          localStorage.removeItem("user_context");
          sessionStorage.removeItem("access_token");
          sessionStorage.removeItem("refresh_token");
          sessionStorage.removeItem("user_context");
          dataCache.clear();

          const noticeCode = responseData?.message?.toLowerCase().includes("password")
            ? "password_expired"
            : "session_expired";

          // WHY: Only redirect unauthenticated/expired sessions if they are on protected views.
          // Public landing/demo/legal visitors should never be force-routed to login.
          if (!isPublicRoute(window.location.pathname)) {
            window.location.href = `/login?notice=${noticeCode}`;
          } else {
            isRedirectingToLogin = false;
          }
        }
      }

      throw new ApiError(
        responseData.message || `Request failed with status ${response.status}`,
        response.status,
        responseData.errors,
      );
    }

    // Wrap or return the structured format
    if (
      responseData &&
      typeof responseData === "object" &&
      "success" in responseData
    ) {
      return responseData as ApiResponse<T>;
    }

    return {
      success: true,
      data: responseData as T,
      statusCode: response.status,
    };
  } catch (error: any) {
    clearTimeout(timeoutId);

    if (error.name === "AbortError") {
      throw new ApiError("Request timed out", 408);
    }
    if (error instanceof ApiError) {
      throw error;
    }

    throw new ApiError(error.message || "Network error occurred", 500);
  }
}

export const api = {
  get: <T = any>(endpoint: string, options?: ApiRequestOptions) =>
    apiClient<T>(endpoint, { ...options, method: "GET" }),

  /**
   * SWR Cached GET: Returns cached data immediately if available,
   * while revalidating fresh data in the background silently.
   */
  getWithCache: async <T = any>(
    endpoint: string,
    options?: ApiRequestOptions,
    ttlMs = 180000,
  ): Promise<ApiResponse<T>> => {
    const cacheKey = dataCache.makeKey(endpoint, options?.params);

    // If cache not skipped, check memory/session cache
    if (!options?.skipCache) {
      const cached = dataCache.get<T>(cacheKey);
      if (cached) {
        // If stale, revalidate in background without blocking caller
        if (cached.isStale) {
          dataCache.dedupe(cacheKey, async () => {
            try {
              const fresh = await apiClient<T>(endpoint, {
                ...options,
                method: "GET",
              });
              dataCache.set(cacheKey, fresh.data, ttlMs);
              return fresh.data;
            } catch {
              // Silently fail background revalidation and keep using cache
            }
          });
        }

        return {
          success: true,
          data: cached.data,
          fromCache: true,
        };
      }
    }

    // Fetch and cache result
    return dataCache.dedupe(cacheKey, async () => {
      const response = await apiClient<T>(endpoint, {
        ...options,
        method: "GET",
      });
      dataCache.set(cacheKey, response.data, ttlMs);
      return response;
    });
  },

  /**
   * Background prefetch helper with low priority
   */
  prefetch: <T = any>(
    endpoint: string,
    params?: Record<string, string>,
    ttlMs = 180000,
  ): void => {
    const cacheKey = dataCache.makeKey(endpoint, params);
    const cached = dataCache.get<T>(cacheKey);
    if (!cached || cached.isStale) {
      if (typeof window !== "undefined" && "requestIdleCallback" in window) {
        (window as any).requestIdleCallback(() => {
          api
            .get<T>(endpoint, { params })
            .then((res) => dataCache.set(cacheKey, res.data, ttlMs))
            .catch(() => {});
        });
      } else {
        setTimeout(() => {
          api
            .get<T>(endpoint, { params })
            .then((res) => dataCache.set(cacheKey, res.data, ttlMs))
            .catch(() => {});
        }, 100);
      }
    }
  },

  post: async <T = any>(
    endpoint: string,
    body: any,
    options?: ApiRequestOptions,
  ) => {
    // Invalidate related cache entries
    const rootPath = endpoint.split("/")[0];
    dataCache.invalidate(rootPath);
    dataCache.invalidate("reports");
    dataCache.invalidate("revenue-control");

    return apiClient<T>(endpoint, {
      ...options,
      method: "POST",
      body: JSON.stringify(body),
    });
  },

  put: async <T = any>(
    endpoint: string,
    body: any,
    options?: ApiRequestOptions,
  ) => {
    const rootPath = endpoint.split("/")[0];
    dataCache.invalidate(rootPath);
    dataCache.invalidate("reports");
    dataCache.invalidate("revenue-control");

    return apiClient<T>(endpoint, {
      ...options,
      method: "PUT",
      body: JSON.stringify(body),
    });
  },

  patch: async <T = any>(
    endpoint: string,
    body: any,
    options?: ApiRequestOptions,
  ) => {
    const rootPath = endpoint.split("/")[0];
    dataCache.invalidate(rootPath);
    dataCache.invalidate("reports");
    dataCache.invalidate("revenue-control");

    return apiClient<T>(endpoint, {
      ...options,
      method: "PATCH",
      body: JSON.stringify(body),
    });
  },

  delete: async <T = any>(endpoint: string, options?: ApiRequestOptions) => {
    const rootPath = endpoint.split("/")[0];
    dataCache.invalidate(rootPath);
    dataCache.invalidate("reports");
    dataCache.invalidate("revenue-control");

    return apiClient<T>(endpoint, { ...options, method: "DELETE" });
  },
};
