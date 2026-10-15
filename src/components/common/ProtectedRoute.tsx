/**
 * File: ProtectedRoute.tsx
 *
 * Purpose:
 * Higher-order layout wrapper enforcing authentication and granular role-based permissions on frontend pages.
 *
 * Why this file exists:
 * Restricts unauthenticated access to clinical modules, redirects expired sessions to `/login?notice=session_expired`,
 * renders standard clinical application shells (Sidebar & Header), and provides a 403 Forbidden screen
 * when a user lacks required module permissions.
 *
 * Important:
 * - Directs unauthenticated attempts to login with the explicit `notice=session_expired` query parameter.
 * - Displays 403 access restriction screen rather than hard crashes when a user lacks permission.
 *
 * Related features:
 * AuthContext, Sidebar, Header, Permission matrices.
 */

"use client";

import React, { useState, useEffect } from "react";
import { useAuth } from "@/context/AuthContext";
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
 *
 * Side effects / Dependencies:
 * Evaluates AuthContext, navigates via useRouter.
 */
export function ProtectedRoute({
  children,
  permission,
  noShell = false,
}: ProtectedRouteProps) {
  const { isAuthenticated, isLoading, hasPermission } = useAuth();
  const [isMobileNavOpen, setIsMobileNavOpen] = useState(false);
  const router = useRouter();
  const pathname = usePathname();

  useEffect(() => {
    setIsMobileNavOpen(false);
  }, [pathname]);

  useEffect(() => {
    if (!isLoading && !isAuthenticated) {
      // WHY: If user is not authenticated when landing on a protected clinical view,
      // redirect them to the login screen with the session_expired notice.
      router.push("/login?notice=session_expired");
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

  if (permission && !hasPermission(permission)) {
    return (
      <div className="min-h-screen bg-background text-text-primary flex overflow-x-hidden">
        <Sidebar
          isOpen={isMobileNavOpen}
          onClose={() => setIsMobileNavOpen(false)}
        />
        <div className="flex-1 flex flex-col min-w-0 w-full pl-0 md:pl-64 transition-all duration-300">
          <Header
            onToggleMobileNav={() => setIsMobileNavOpen((prev) => !prev)}
          />
          <main className="flex-1 pt-16 p-3 sm:p-5 md:p-8 min-w-0 max-w-full overflow-y-auto overflow-x-hidden">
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

  if (noShell) {
    return <>{children}</>;
  }

  return (
    <div className="min-h-screen bg-background text-text-primary flex overflow-x-hidden">
      <Sidebar
        isOpen={isMobileNavOpen}
        onClose={() => setIsMobileNavOpen(false)}
      />
      <div className="flex-1 flex flex-col min-w-0 w-full pl-0 md:pl-64 transition-all duration-300">
        <Header
          onToggleMobileNav={() => setIsMobileNavOpen((prev) => !prev)}
        />
        <main className="flex-1 pt-16 p-3 sm:p-5 md:p-8 min-w-0 max-w-full overflow-y-auto overflow-x-hidden">{children}</main>
      </div>
    </div>
  );
}
