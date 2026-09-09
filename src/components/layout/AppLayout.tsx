"use client";

import React, { useEffect } from "react";
import { Sidebar } from "./Sidebar";
import { Header } from "./Header";
import { ProtectedRoute } from "@/components/common/ProtectedRoute";
import { Permission } from "@clinic-management/types";
import { backgroundPreloader } from "@/services/background-preloader";

interface AppLayoutProps {
  children: React.ReactNode;
  permission?: Permission;
}

export function AppLayout({ children, permission }: AppLayoutProps) {
  useEffect(() => {
    backgroundPreloader.init();
  }, []);

  return (
    <ProtectedRoute permission={permission}>
      <div className="min-h-screen bg-background text-text-primary flex">
        <Sidebar />
        <div className="flex-1 flex flex-col pl-64">
          <Header />
          <main className="flex-1 pt-16 p-8 overflow-y-auto">{children}</main>
        </div>
      </div>
    </ProtectedRoute>
  );
}
