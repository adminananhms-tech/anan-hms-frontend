/**
 * File: ProtectedRoute.tsx
 *
 * Purpose:
 * Higher-order layout wrapper enforcing authentication and granular role-based permissions on frontend pages.
 * Provides fallback application shells (Sidebar & Header) with dynamic width synchronization and unrestricted scrolling.
 *
 * Why this file exists:
 * Restricts unauthenticated access to clinical modules, redirects expired sessions to `/login?notice=session_expired`,
 * renders standard clinical application shells (Sidebar & Header), and provides a 403 Forbidden screen
 * when a user lacks required module permissions.
 *
 * Important:
 * - Directs unauthenticated attempts to login with the explicit `notice=session_expired` query parameter.
 * - Displays 403 access restriction screen rather than hard crashes when a user lacks permission.
 * - Uses dynamic sidebar offset (`md:pl-64` vs `md:pl-20`) synchronized with `SidebarContext`.
 * - Allows natural document-level window scrolling instead of trapping wheel events in `<main>`.
 *
 * Related features:
 * AuthContext, SidebarContext, Sidebar, Header, Permission matrices.
 */

"use client";

import React, { useEffect } from "react";
import { useAuth } from "@/context/AuthContext";
import { useSidebar } from "@/context/SidebarContext";
import { useRouter, usePathname } from "next/navigation";
import { LoadingState } from "./States";
import { Permission } from "@clinic-management/types";
import { Sidebar } from "@/components/layout/Sidebar";
import { Header } from "@/components/layout/Header";

interface ProtectedRouteProps {
  children: React.ReactNode;
  permission?: Permission;
  noShell?: boolean;
}

/**
 * Function: ProtectedRoute
 *
 * Why:
 * Guards children components by validating authentication and permission state.
 *
 * Business rule:
 * Unauthenticated users are redirected to login with session_expired notice. Users lacking
 * required module permission are shown a 403 restricted access screen.
 *
 * Important / Constraints:
 * - Must wait until isLoading is false before issuing redirection decisions.
 * - Natural window scrolling must be preserved to prevent clipping of long charts and tables.
 *
 * Side effects / Dependencies:
 * Evaluates AuthContext, navigates via useRouter, synchronizes with SidebarContext.
 */
export function ProtectedRoute({
  children,
  permission,
  noShell = false,
}: ProtectedRouteProps) {
  const { isAuthenticated, isLoading, hasPermission } = useAuth();
  const { isCollapsed, isMobileOpen, setMobileOpen, toggleMobileNav } = useSidebar();
  const router = useRouter();
  const pathname = usePathname();

  useEffect(() => {
    setMobileOpen(false);
  }, [pathname, setMobileOpen]);

  useEffect(() => {
    if (!isLoading && !isAuthenticated) {
      // WHY: If user attempts to access any protected clinical view without authentication,
      // demand credentials by redirecting to /login. If they previously had a session that expired,
      // notify them with session_expired; otherwise, display auth_required.
      const hadSession =
        typeof window !== "undefined" &&
        (sessionStorage.getItem("had_session") ||
          localStorage.getItem("remembered_email"));

      router.push(
        hadSession
          ? "/login?notice=session_expired"
          : "/login?notice=auth_required"
      );
    }
  }, [isLoading, isAuthenticated, router]);

  if (isLoading) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center p-4">
        <LoadingState message="Verifying session credentials..." />
      </div>
    );
  }

  if (!isAuthenticated) {
    return null;
  }

  // 403 Forbidden State when user lacks required granular permission
  if (permission && !hasPermission(permission)) {
    return (
      <div className="min-h-screen bg-background text-text-primary">
        <Sidebar
          isOpen={isMobileOpen}
          onClose={() => setMobileOpen(false)}
        />
        <div
          className={`min-w-0 transition-all duration-300 ${
            isCollapsed ? "md:pl-20" : "md:pl-64"
          }`}
        >
          <Header onToggleMobileNav={toggleMobileNav} />
          <main className="px-4 sm:px-6 md:px-8 py-6 md:py-8 pb-16 min-w-0 max-w-full">
            <div className="flex flex-col items-center justify-center text-center p-6 sm:p-12 space-y-6 max-w-md mx-auto min-h-[400px]">
              <div className="p-4 bg-error/15 border border-error/20 rounded-full text-error font-mono text-2xl font-bold">
                403
              </div>
              <div className="space-y-2">
                <h3 className="text-lg font-bold text-text-primary">
                  Clinical Access Restricted
                </h3>
                <p className="text-sm text-text-secondary">
                  Your account does not have authorization to view this module.
                  Please contact your Clinic Administrator to request access.
                </p>
              </div>
              <div className="flex gap-3 pt-2">
                <button
                  onClick={() => router.push("/dashboard")}
                  className="px-4 py-2 bg-primary text-white rounded-lg text-sm font-semibold hover:bg-primary/90 transition-colors shadow-sm cursor-pointer"
                >
                  Return to Dashboard
                </button>
                <button
                  onClick={() => router.back()}
                  className="px-4 py-2 bg-surface hover:bg-surface-hover border border-border rounded-lg text-sm text-text-secondary transition-colors cursor-pointer"
                >
                  Go Back
                </button>
              </div>
            </div>
          </main>
        </div>
      </div>
    );
  }

  // When noShell is true, the consumer component manages its own shell (e.g. AppLayout)
  if (noShell) {
    return <>{children}</>;
  }

  // Default protected view shell with responsive, collapsible sidebar and unconstrained scrolling
  return (
    <div className="min-h-screen bg-background text-text-primary">
      <Sidebar
        isOpen={isMobileOpen}
        onClose={() => setMobileOpen(false)}
      />
      <div
        className={`min-w-0 transition-all duration-300 ${
          isCollapsed ? "md:pl-20" : "md:pl-64"
        }`}
      >
        <Header onToggleMobileNav={toggleMobileNav} />
        {/* WHY: Natural window scrolling allows large dashboards and reports to scroll to bottom without clipping */}
        <main className="px-4 sm:px-6 md:px-8 py-6 md:py-8 pb-16 min-w-0 max-w-full">
          {children}
        </main>
      </div>
    </div>
  );
}
