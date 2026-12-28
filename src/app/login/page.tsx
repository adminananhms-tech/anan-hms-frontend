/**
 * File: page.tsx (Login)
 *
 * Purpose:
 * Primary authentication portal for staff, practitioners, and administrators of Anan HMS.
 *
 * Why this file exists:
 * Authenticates users using their registered Email, Mobile / Phone Number, or short ID prefix (e.g. admin.anan.hms),
 * validates input strings, provides persistent "remember me" session storage, and redirects
 * authenticated sessions to the main clinical dashboard.
 *
 * Important:
 * - Must accept Email, Mobile Phone Number (+91 formatted, unformatted, or 10-digit), and short ID without browser email regex blocking.
 * - Trims input strings to prevent mobile keyboard trailing whitespace errors.
 *
 * Related features:
 * AuthContext, ProtectedRoute, Dashboard.
 */
"use client";

import React, { useState, useEffect } from "react";
import { useAuth } from "@/context/AuthContext";
import { BASE_URL } from "@/services/api-client";
import {
  AlertCircle,
  Loader2,
  Lock,
  ArrowRight,
  CheckCircle2,
  Clock,
  X,
  Eye,
  EyeOff,
} from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";

export default function LoginPage() {
  const { login, error: authError, clearError, isAuthenticated, isLoading: authLoading } = useAuth();
  const router = useRouter();
  const [identifier, setIdentifier] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [rememberMe, setRememberMe] = useState(true);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState<{
    type: "warning" | "success";
    title?: string;
    message: string;
  } | null>(null);
  const [isLoading, setIsLoading] = useState(false);

  // WHY: If user already has an active authenticated session, immediately route to dashboard
  useEffect(() => {
    if (!authLoading && isAuthenticated) {
      router.replace("/dashboard");
    }
  }, [authLoading, isAuthenticated, router]);

  // WHY: Silently wake the serverless API and database while the user types so Sign In does not cold-start timeout.
  useEffect(() => {
    if (typeof fetch === "function") {
      fetch(`${BASE_URL}/health`, { method: "GET", cache: "no-store" }).catch(() => {});
    }
  }, []);

  // Load remembered credentials and notice on mount
  useEffect(() => {
    if (typeof window !== "undefined") {
      const savedCredential = localStorage.getItem("remembered_identifier") || localStorage.getItem("remembered_email");
      if (savedCredential) {
        setIdentifier(savedCredential);
        setRememberMe(true);
      }

      // Check query parameter for security notices (only when a session genuinely expired or password changed)
      const urlParams = new URLSearchParams(window.location.search);
      const noticeParam = urlParams.get("notice");
      if (noticeParam === "password_changed") {
        setNotice({
          type: "success",
          title: "Password Updated",
          message: "Your password was changed successfully. Please sign in with your new password.",
        });
      } else if (noticeParam === "session_expired") {
        setNotice({
          type: "warning",
          title: "Session Timed Out",
          message: "For your security and patient privacy, your session has timed out. Please sign in again to continue.",
        });
      } else if (noticeParam === "password_expired") {
        setNotice({
          type: "warning",
          title: "Password Expired",
          message: "Your password has expired. Please sign in to update it.",
        });
      }

      // Clean the query parameter from the address bar so it does not persist on page refresh or bookmark
      if (noticeParam && window.history?.replaceState) {
        window.history.replaceState({}, document.title, window.location.pathname);
      }
    }
  }, []);

  /**
   * Function: handleSubmit
   *
   * Why:
   * Validates credentials (email or mobile phone number and password), manages submission state,
   * and executes user authentication.
   *
   * Business rule:
   * Trims whitespace and validates presence of credentials before dispatching to API.
   *
   * Important / Constraints:
   * - Must clear previous error alerts before attempting new authentication requests.
   * - Must accept both emails and mobile phone numbers without browser blocking.
   */
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    clearError();

    const cleanIdentifier = identifier.trim();
    const cleanPassword = password.trim();

    if (!cleanIdentifier || !cleanPassword) {
      setError("Please fill in both Email / Mobile Number and Password.");
      return;
    }

    setIsLoading(true);

    try {
      // Save or remove remembered credentials
      if (typeof window !== "undefined") {
        if (rememberMe) {
          localStorage.setItem("remembered_identifier", cleanIdentifier);
          localStorage.setItem("remembered_email", cleanIdentifier);
        } else {
          localStorage.removeItem("remembered_identifier");
          localStorage.removeItem("remembered_email");
        }
      }

      await login(cleanIdentifier, cleanPassword, rememberMe);
    } catch (err: unknown) {
      const errorMsg =
        err instanceof Error
          ? err.message
          : "Incorrect email, mobile number, or password. Please try again.";
      setError(errorMsg);
    } finally {
      setIsLoading(false);
    }
  };

  const displayError = error || authError;

  return (
    <div className="min-h-screen bg-background flex items-center justify-center p-4">
      {/* Background decoration */}
      <div className="absolute top-1/4 left-1/4 w-96 h-96 bg-primary/10 rounded-full filter blur-[100px] pointer-events-none"></div>
      <div className="absolute bottom-1/4 right-1/4 w-96 h-96 bg-accent/10 rounded-full filter blur-[100px] pointer-events-none"></div>

      <div className="w-full max-w-md glass-card p-5 sm:p-8 space-y-7 z-10">
        {/* Brand Header */}
        <div className="flex flex-col items-center text-center space-y-3">
          {/* WHY: Classic Light Blue Anan brand emblem representing the core healthcare identity */}
          <div className="w-16 h-16 bg-gradient-to-br from-sky-500 to-blue-600 border border-sky-400/40 rounded-2xl flex items-center justify-center shadow-xl shadow-sky-500/20 transition-transform duration-200 hover:scale-105">
            <span className="text-white font-extrabold text-xl tracking-tight flex items-center select-none font-sans">
              Anan<span className="text-sky-200 text-2xl leading-none ml-0.5">•</span>
            </span>
          </div>
          <div>
            <h1 className="text-2xl font-bold text-text-primary tracking-tight font-sans">
              Anan HMS
            </h1>
            <p className="text-sm text-text-secondary mt-1">
              Sign in to access your clinic management portal
            </p>
          </div>
        </div>

        {/* Security / Session Notice Banner */}
        {notice && (
          <div
            className={`flex items-start justify-between gap-3 p-3.5 rounded-xl border text-xs animate-fade-in ${
              notice.type === "success"
                ? "bg-emerald-500/10 border-emerald-500/20 text-emerald-800"
                : "bg-amber-500/10 border-amber-500/25 text-amber-900"
            }`}
          >
            <div className="flex items-start gap-2.5">
              {notice.type === "success" ? (
                <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
              ) : (
                <Clock className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
              )}
              <div className="space-y-0.5">
                {notice.title && (
                  <p className="font-semibold text-xs tracking-tight">{notice.title}</p>
                )}
                <p className="text-text-secondary leading-relaxed">{notice.message}</p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setNotice(null)}
              className="text-text-muted hover:text-text-primary p-0.5 rounded transition-colors shrink-0"
              title="Dismiss notice"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        )}

        {/* Error Alert */}
        {displayError && (
          <div className="flex items-start space-x-3 p-3.5 bg-error/10 border border-error/20 rounded-lg text-error text-sm animate-fade-in">
            <AlertCircle className="w-5 h-5 flex-shrink-0 mt-0.5" />
            <span>{displayError}</span>
          </div>
        )}

        {/* Login Form */}
        <form className="space-y-5" onSubmit={handleSubmit}>
          {/* Email or Mobile Number field */}
          <div className="space-y-1.5">
            <label className="text-xs font-semibold text-text-secondary uppercase tracking-wider flex items-center gap-1.5">
              <span>Email or Mobile Number</span>
              <span className="text-[10px] text-text-muted lowercase font-normal">(or ID)</span>
            </label>
            <input
              type="text"
              autoCapitalize="none"
              autoCorrect="off"
              placeholder="doctor@hospital.org, +91 98765 43210 or admin.anan.hms"
              value={identifier}
              onChange={(e) => setIdentifier(e.target.value)}
              disabled={isLoading}
              className="w-full bg-surface border border-border focus:border-primary px-4 py-2.5 text-sm rounded-lg text-text-primary outline-none transition-colors duration-150"
              required
            />
          </div>

          {/* Password field */}
          <div className="space-y-1.5">
            <div className="flex justify-between items-center">
              <label className="text-xs font-semibold text-text-secondary uppercase tracking-wider">
                Password
              </label>
              <Link
                href="/login/forgot-password"
                className="text-xs text-primary hover:underline font-medium"
              >
                Forgot password?
              </Link>
            </div>
            <div className="relative">
              <input
                type={showPassword ? "text" : "password"}
                placeholder="••••••••"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                disabled={isLoading}
                className="w-full bg-surface border border-border focus:border-primary pl-4 pr-11 py-2.5 text-sm rounded-lg text-text-primary outline-none transition-colors duration-150"
                required
              />
              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                tabIndex={-1}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-text-secondary hover:text-text-primary p-1 rounded-md transition-colors cursor-pointer"
                aria-label={showPassword ? "Hide password" : "Show password"}
                title={showPassword ? "Hide password" : "Show password"}
              >
                {showPassword ? (
                  <EyeOff className="w-4 h-4 text-text-secondary hover:text-text-primary" />
                ) : (
                  <Eye className="w-4 h-4 text-text-secondary hover:text-text-primary" />
                )}
              </button>
            </div>
          </div>

          {/* Remember me */}
          <div className="flex items-center justify-between">
            <label className="flex items-center space-x-2 cursor-pointer select-none">
              <input
                type="checkbox"
                id="remember"
                checked={rememberMe}
                onChange={(e) => setRememberMe(e.target.checked)}
                className="rounded bg-surface border-border text-primary focus:ring-primary h-4 w-4 cursor-pointer accent-primary"
              />
              <span className="text-xs font-medium text-text-secondary">
                Remember me on this device
              </span>
            </label>
          </div>

          {/* Submit Button */}
          <button
            type="submit"
            disabled={isLoading}
            className="w-full flex items-center justify-center space-x-2 px-4 py-3 bg-primary hover:bg-primary-hover disabled:bg-primary/50 text-background rounded-lg font-bold text-sm transition-all duration-200 shadow-md shadow-primary/10 active:scale-[0.99] cursor-pointer"
          >
            {isLoading ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                <span>Signing in...</span>
              </>
            ) : (
              <>
                <Lock className="w-4 h-4" />
                <span>Sign In</span>
              </>
            )}
          </button>
        </form>

        {/* Demo / New Clinic footer link */}
        <div className="pt-3 border-t border-border text-center text-xs text-text-secondary flex items-center justify-center space-x-1">
          <span>New hospital or clinic?</span>
          <Link
            href="/book-a-demo"
            className="text-primary font-bold hover:underline flex items-center space-x-1"
          >
            <span>Request a Demo</span>
            <ArrowRight className="w-3 h-3 inline" />
          </Link>
        </div>
      </div>
    </div>
  );
}
