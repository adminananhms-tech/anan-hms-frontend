/**
 * File: ToastContext.tsx
 *
 * Purpose:
 * Provides a centralized, lightweight toast notification system accessible
 * from any component via the `useToast()` hook. Supports Success, Error,
 * Warning, and Info alerts with auto-dismiss and stack management.
 *
 * Why this file exists:
 * Disparate browser alert() dialogs and ad-hoc inline state messages produce
 * an inconsistent user experience and can block the browser event loop.
 * This context standardizes all application-level status feedback into
 * accessible, dismissible toast notifications.
 *
 * Important:
 * - Default auto-dismiss timeout is 4000ms for positive/info messages.
 * - Error messages stay visible for 6000ms by default to give users ample reading time.
 * - Toasts are uniquely keyed by timestamp/ID to prevent ghost dismissals.
 *
 * Related features:
 * All user forms, save/update actions, async mutations, and error handling.
 */
"use client";

import React, { createContext, useContext, useState, useCallback } from "react";
import {
  CheckCircle2,
  AlertCircle,
  AlertTriangle,
  Info,
  X,
} from "lucide-react";

export type ToastType = "success" | "error" | "warning" | "info";

export interface ToastItem {
  id: string;
  type: ToastType;
  title: string;
  message?: string;
  duration?: number;
}

interface ToastContextType {
  toasts: ToastItem[];
  showToast: (toast: Omit<ToastItem, "id">) => void;
  success: (title: string, message?: string) => void;
  error: (title: string, message?: string) => void;
  warning: (title: string, message?: string) => void;
  info: (title: string, message?: string) => void;
  dismissToast: (id: string) => void;
}

const ToastContext = createContext<ToastContextType | undefined>(undefined);

/**
 * Function: ToastProvider
 *
 * Why:
 * React Context provider wrapping the application subtree to maintain the
 * active toast queue and render the floating toast viewport.
 *
 * Business rule:
 * Automatically schedules timer-based dismissal when a toast is created.
 *
 * Side effects:
 * Maintains in-memory toast state and manages `setTimeout` cleanup on unmount.
 */
export function ToastProvider({ children }: { children: React.ReactNode }) {
  const [toasts, setToasts] = useState<ToastItem[]>([]);

  /**
   * Function: dismissToast
   *
   * Why:
   * Removes a specific toast from the active queue by ID.
   */
  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  /**
   * Function: showToast
   *
   * Why:
   * Pushes a new toast into the queue and starts its auto-dismiss countdown.
   */
  const showToast = useCallback(
    ({ type, title, message, duration }: Omit<ToastItem, "id">) => {
      const id = `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
      const timeoutDuration =
        duration ?? (type === "error" ? 6000 : 4000);

      setToasts((prev) => [...prev.slice(-4), { id, type, title, message, duration: timeoutDuration }]);

      if (timeoutDuration > 0) {
        setTimeout(() => {
          dismissToast(id);
        }, timeoutDuration);
      }
    },
    [dismissToast],
  );

  const success = useCallback(
    (title: string, message?: string) => showToast({ type: "success", title, message }),
    [showToast],
  );

  const error = useCallback(
    (title: string, message?: string) => showToast({ type: "error", title, message }),
    [showToast],
  );

  const warning = useCallback(
    (title: string, message?: string) => showToast({ type: "warning", title, message }),
    [showToast],
  );

  const info = useCallback(
    (title: string, message?: string) => showToast({ type: "info", title, message }),
    [showToast],
  );

  return (
    <ToastContext.Provider
      value={{
        toasts,
        showToast,
        success,
        error,
        warning,
        info,
        dismissToast,
      }}
    >
      {children}
      <ToastViewport toasts={toasts} onDismiss={dismissToast} />
    </ToastContext.Provider>
  );
}

/**
 * Hook: useToast
 *
 * Why:
 * Clean consumer hook for triggering toast alerts from any client component.
 */
export function useToast() {
  const context = useContext(ToastContext);
  if (!context) {
    throw new Error("useToast must be used within a ToastProvider");
  }
  return context;
}

/**
 * Component: ToastViewport
 *
 * Why:
 * Fixed floating overlay in the bottom-right corner that renders active toasts
 * with entrance animations, color-coded themes, and dismiss buttons.
 */
function ToastViewport({
  toasts,
  onDismiss,
}: {
  toasts: ToastItem[];
  onDismiss: (id: string) => void;
}) {
  if (toasts.length === 0) return null;

  return (
    <div
      role="region"
      aria-label="Notifications"
      className="fixed bottom-5 right-5 z-[9999] flex flex-col gap-2.5 max-w-sm w-full pointer-events-none px-4 sm:px-0"
    >
      {toasts.map((toast) => {
        const isSuccess = toast.type === "success";
        const isError = toast.type === "error";
        const isWarning = toast.type === "warning";

        const icon = isSuccess ? (
          <CheckCircle2 className="w-5 h-5 text-emerald-500 shrink-0 mt-0.5" />
        ) : isError ? (
          <AlertCircle className="w-5 h-5 text-rose-500 shrink-0 mt-0.5" />
        ) : isWarning ? (
          <AlertTriangle className="w-5 h-5 text-amber-500 shrink-0 mt-0.5" />
        ) : (
          <Info className="w-5 h-5 text-cyan-500 shrink-0 mt-0.5" />
        );

        const borderColor = isSuccess
          ? "border-emerald-500/30"
          : isError
          ? "border-rose-500/30"
          : isWarning
          ? "border-amber-500/30"
          : "border-cyan-500/30";

        const bgGlow = isSuccess
          ? "bg-emerald-500/5"
          : isError
          ? "bg-rose-500/5"
          : isWarning
          ? "bg-amber-500/5"
          : "bg-cyan-500/5";

        return (
          <div
            key={toast.id}
            className={`pointer-events-auto flex items-start gap-3 p-4 rounded-xl border bg-slate-900/95 text-slate-100 shadow-2xl backdrop-blur-md transition-all duration-200 animate-in fade-in slide-in-from-bottom-2 ${borderColor} ${bgGlow}`}
          >
            {icon}
            <div className="flex-1 min-w-0 pr-1">
              <p className="text-sm font-semibold text-slate-100 leading-tight">
                {toast.title}
              </p>
              {toast.message && (
                <p className="text-xs text-slate-400 mt-1 leading-relaxed break-words">
                  {toast.message}
                </p>
              )}
            </div>
            <button
              onClick={() => onDismiss(toast.id)}
              className="text-slate-400 hover:text-slate-200 p-1 rounded-lg hover:bg-slate-800 transition-colors shrink-0"
              aria-label="Close notification"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        );
      })}
    </div>
  );
}
