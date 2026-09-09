"use client";

import React, { useEffect } from "react";
import { useAuth } from "@/context/AuthContext";
import { useRouter } from "next/navigation";
import { LoadingState } from "./States";
import { Permission } from "@clinic-management/types";
import { Sidebar } from "@/components/layout/Sidebar";
import { Header } from "@/components/layout/Header";

interface ProtectedRouteProps {
  children: React.ReactNode;
  permission?: Permission;
  noShell?: boolean;
}

export function ProtectedRoute({
  children,
  permission,
  noShell = false,
}: ProtectedRouteProps) {
  const { isAuthenticated, isLoading, hasPermission } = useAuth();
  const router = useRouter();

  useEffect(() => {
    if (!isLoading && !isAuthenticated) {
      router.push("/login");
    }
  }, [isLoading, isAuthenticated, router]);

  if (isLoading) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <LoadingState message="Verifying session credentials..." />
      </div>
    );
  }

  if (!isAuthenticated) {
    return null;
  }

  if (permission && !hasPermission(permission)) {
    return (
      <div className="min-h-screen bg-background text-text-primary flex">
        <Sidebar />
        <div className="flex-1 flex flex-col pl-64">
          <Header />
          <main className="flex-1 pt-16 p-8 overflow-y-auto">
            <div className="flex flex-col items-center justify-center text-center p-12 space-y-6 max-w-md mx-auto min-h-[400px]">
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
                  className="px-4 py-2 bg-primary text-white rounded-lg text-sm font-semibold hover:bg-primary/90 transition-colors shadow-sm"
                >
                  Return to Dashboard
                </button>
                <button
                  onClick={() => router.back()}
                  className="px-4 py-2 bg-surface hover:bg-surface-hover border border-border rounded-lg text-sm text-text-secondary transition-colors"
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
    <div className="min-h-screen bg-background text-text-primary flex">
      <Sidebar />
      <div className="flex-1 flex flex-col pl-64">
        <Header />
        <main className="flex-1 pt-16 p-8 overflow-y-auto">{children}</main>
      </div>
    </div>
  );
}
