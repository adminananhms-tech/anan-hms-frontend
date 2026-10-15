/**
 * File: page.tsx (Root Index)
 *
 * Purpose:
 * Root route router redirecting authenticated users to the dashboard and guests/expired sessions to login.
 *
 * Why this file exists:
 * Inspects client authentication state dynamically. If an active session exists, seamlessly navigates
 * to `/dashboard`. If the user has an expired session or is unauthenticated, redirects to `/login`
 * with appropriate session expiration context.
 *
 * Important:
 * - Avoids static unconditional redirect to `/login` which bypassed active sessions and hid expiry notices.
 *
 * Related features:
 * AuthContext, ProtectedRoute, Dashboard, LoginPage.
 */
"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "@/context/AuthContext";
import { Loader2 } from "lucide-react";

/**
 * Function: RootIndexPage
 *
 * Why:
 * Serves as the landing dispatcher. Evaluates whether a user has an active session, an expired session,
 * or is visiting for the first time.
 *
 * Business rule:
 * Authenticated users go to /dashboard. Users with previous but expired sessions go to /login?notice=session_expired.
 * New visitors go to /login.
 *
 * Important / Constraints:
 * - Must wait for AuthContext isLoading to complete before routing.
 *
 * Side effects / Dependencies:
 * Executes Next.js client-side redirection via useRouter.
 */
export default function RootIndexPage() {
  const { isAuthenticated, isLoading } = useAuth();
  const router = useRouter();

  useEffect(() => {
    if (!isLoading) {
      if (isAuthenticated) {
        router.replace("/dashboard");
      } else {
        const hadSession =
          typeof window !== "undefined" &&
          (sessionStorage.getItem("had_session") ||
            localStorage.getItem("remembered_email"));

        if (hadSession) {
          router.replace("/login?notice=session_expired");
        } else {
          router.replace("/login");
        }
      }
    }
  }, [isAuthenticated, isLoading, router]);

  return (
    <div className="min-h-screen bg-background flex flex-col items-center justify-center p-4">
      <div className="flex flex-col items-center space-y-4">
        <div className="w-14 h-14 bg-[#0A0C10] border border-slate-700/80 rounded-2xl flex items-center justify-center shadow-xl shadow-cyan-950/30">
          <span className="text-white font-extrabold text-xl tracking-tight flex items-center font-sans">
            Anan<span className="text-cyan-400 text-2xl leading-none ml-0.5">•</span>
          </span>
        </div>
        <div className="flex items-center space-x-2 text-text-secondary text-sm">
          <Loader2 className="w-4 h-4 animate-spin text-primary" />
          <span>Verifying authentication state...</span>
        </div>
      </div>
    </div>
  );
}
