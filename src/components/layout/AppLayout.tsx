/**
 * File: AppLayout.tsx
 *
 * Purpose:
 * Primary application shell layout providing phone-responsive navigation, mobile drawer controls,
 * header status widgets, background data preloading, and permission guard enforcement.
 *
 * Why this file exists:
 * Guarantees a unified, responsive viewport across mobile phones, tablets, and desktop workstations.
 * Manages mobile drawer toggle state and automatically closes on navigation route changes.
 *
 * Important:
 * - Automatically closes mobile navigation drawer when pathname changes.
 * - Enforces zero horizontal scroll on mobile with min-w-0 and overflow-x-hidden wrappers.
 *
 * Related features:
 * Sidebar, Header, ProtectedRoute, BackgroundPreloader.
 */
"use client";

import React, { useState, useEffect } from "react";
import { usePathname } from "next/navigation";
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
  const [isMobileNavOpen, setIsMobileNavOpen] = useState(false);
  const pathname = usePathname();

  // Close mobile navigation drawer whenever route changes
  useEffect(() => {
    setIsMobileNavOpen(false);
  }, [pathname]);

  useEffect(() => {
    backgroundPreloader.init();
  }, []);

  return (
    <ProtectedRoute permission={permission} noShell={true}>
      <div className="min-h-screen bg-background text-text-primary flex overflow-x-hidden">
        {/* Navigation Sidebar (Desktop Fixed + Mobile Drawer with Backdrop) */}
        <Sidebar
          isOpen={isMobileNavOpen}
          onClose={() => setIsMobileNavOpen(false)}
        />

        {/* Responsive Content Shell */}
        <div className="flex-1 flex flex-col min-w-0 w-full pl-0 md:pl-64 transition-all duration-300">
          <Header
            onToggleMobileNav={() => setIsMobileNavOpen((prev) => !prev)}
          />
          <main className="flex-1 pt-16 p-3 sm:p-5 md:p-8 min-w-0 max-w-full overflow-y-auto overflow-x-hidden">
            {children}
          </main>
        </div>
      </div>
    </ProtectedRoute>
  );
}
