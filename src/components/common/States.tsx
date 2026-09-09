"use client";

import React from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { Loader2, AlertTriangle, Inbox, ArrowLeft, Home, RefreshCw } from "lucide-react";

interface LoadingStateProps {
  message?: string;
}

export function LoadingState({
  message = "Loading system data...",
}: LoadingStateProps) {
  return (
    <div className="flex flex-col items-center justify-center p-12 space-y-4 text-center min-h-[300px]">
      <Loader2 className="w-12 h-12 text-primary animate-spin glow-text" />
      <p className="text-text-secondary font-medium tracking-wide animate-pulse">
        {message}
      </p>
    </div>
  );
}

interface ErrorStateProps {
  title?: string;
  message?: string;
  onRetry?: () => void;
  backHref?: string;
  backLabel?: string;
  onBack?: () => void;
  showHomeButton?: boolean;
}

export function ErrorState({
  title = "System Connection Error",
  message = "Failed to fetch data from the backend services. Please check your network connection.",
  onRetry,
  backHref,
  backLabel = "Go Back",
  onBack,
  showHomeButton = true,
}: ErrorStateProps) {
  const router = useRouter();

  const handleBack = () => {
    if (onBack) {
      onBack();
    } else if (backHref) {
      router.push(backHref);
    } else {
      router.back();
    }
  };

  return (
    <div className="flex flex-col items-center justify-center p-8 space-y-6 text-center max-w-md mx-auto min-h-[360px] glass-card rounded-2xl border border-border">
      <div className="p-4 bg-error/10 border border-error/20 rounded-full">
        <AlertTriangle className="w-8 h-8 text-error" />
      </div>
      <div className="space-y-2">
        <h3 className="text-lg font-bold text-text-primary">{title}</h3>
        <p className="text-sm text-text-muted leading-relaxed">{message}</p>
      </div>

      <div className="flex flex-wrap items-center justify-center gap-3 pt-2 w-full">
        <button
          onClick={handleBack}
          className="flex-1 min-w-[120px] px-4 py-2.5 bg-primary text-background hover:bg-primary-hover rounded-xl font-bold text-xs transition-all flex items-center justify-center space-x-1.5 shadow-md shadow-primary/20 cursor-pointer"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          <span>{backLabel}</span>
        </button>

        {onRetry && (
          <button
            onClick={onRetry}
            className="flex-1 min-w-[120px] px-4 py-2.5 bg-surface hover:bg-surface-hover border border-border hover:border-text-muted text-text-primary rounded-xl font-semibold text-xs transition-all flex items-center justify-center space-x-1.5 cursor-pointer"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            <span>Try Again</span>
          </button>
        )}
      </div>

      {showHomeButton && (
        <Link
          href="/dashboard"
          className="text-xs text-text-secondary hover:text-primary transition-colors flex items-center space-x-1.5 font-medium pt-1"
        >
          <Home className="w-3.5 h-3.5" />
          <span>Return to Dashboard</span>
        </Link>
      )}
    </div>
  );
}

interface EmptyStateProps {
  title?: string;
  message?: string;
  icon?: React.ReactNode;
  action?: React.ReactNode;
}

export function EmptyState({
  title = "No Records Found",
  message = "There are no items or clinical logs matching the query in this category.",
  icon,
  action,
}: EmptyStateProps) {
  return (
    <div className="flex flex-col items-center justify-center p-8 space-y-6 text-center max-w-md mx-auto min-h-[300px] glass-card">
      <div className="p-4 bg-primary/10 border border-primary/20 rounded-full">
        {icon || <Inbox className="w-8 h-8 text-primary" />}
      </div>
      <div className="space-y-2">
        <h3 className="text-lg font-bold text-text-primary">{title}</h3>
        <p className="text-sm text-text-muted">{message}</p>
      </div>
      {action && <div className="mt-2">{action}</div>}
    </div>
  );
}
