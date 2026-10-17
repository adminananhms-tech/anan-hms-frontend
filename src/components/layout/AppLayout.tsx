/**
 * File: AppLayout.tsx
 *
 * Purpose:
 * Primary application shell layout providing responsive navigation, mobile drawer controls,
 * dynamic sidebar margin adjustments (w-64 expanded vs w-20 collapsed), and unconstrained document-level scrolling.
 *
 * Why this file exists:
 * Guarantees a unified viewport across all clinical workstations and mobile devices. Eliminates
 * nested overflow traps (`overflow-y-auto` deadlock) so high-density pages like Reports, Consultations,
 * and Billing can scroll smoothly with standard browser and mouse wheel gestures.
 *
 * Important:
 * - Dynamically adjusts main content left padding (`md:pl-64` or `md:pl-20`) based on `isCollapsed`.
 * - Automatically closes mobile navigation drawer when pathname changes.
 * - Enforces zero horizontal scroll on mobile with min-w-0 wrappers.
 *
 * Related features:
 * Sidebar, Header, ProtectedRoute, BackgroundPreloader, SidebarContext.
 */

"use client";

import React, { useEffect } from "react";
import { usePathname } from "next/navigation";
import { Sidebar } from "./Sidebar";
import { Header } from "./Header";
import { ProtectedRoute } from "@/components/common/ProtectedRoute";
import { Permission } from "@clinic-management/types";
import { backgroundPreloader } from "@/services/background-preloader";
import { useSidebar } from "@/context/SidebarContext";

interface AppLayoutProps {
  children: React.ReactNode;
  permission?: Permission;
}

/**
 * Function: AppLayout
 *
 * Why:
 * Wraps authorized clinic pages with the application shell, synchronizing layout padding
 * with the collapsible sidebar and allowing natural document-level scrolling.
 *
 * Business rule:
 * Users must satisfy the optional module permission or be blocked by ProtectedRoute.
 *
 * Important / Constraints:
 * - Do NOT put `overflow-y-auto` or `h-screen` on `<main>`, as this locks the scrollbar
 *   and clips long reports/tables on modern desktop browsers.
 *
 * Side effects / Dependencies:
 * Inits BackgroundPreloader, synchronizes SidebarContext.
 */
export function AppLayout({ children, permission }: AppLayoutProps) {
  const { isCollapsed, isMobileOpen, setMobileOpen, toggleMobileNav } = useSidebar();
  const pathname = usePathname();

  // Close mobile navigation drawer whenever route changes
  useEffect(() => {
    setMobileOpen(false);
  }, [pathname, setMobileOpen]);

  useEffect(() => {
    backgroundPreloader.init();
  }, []);

  return (
    <ProtectedRoute permission={permission} noShell={true}>
      <div className="min-h-screen bg-background text-text-primary">
        {/* Navigation Sidebar (Desktop Fixed + Mobile Drawer with Backdrop) */}
        <Sidebar
          isOpen={isMobileOpen}
          onClose={() => setMobileOpen(false)}
        />

        {/* Responsive Content Shell - Smooth padding transition matching sidebar collapse state */}
        <div
          className={`min-w-0 transition-all duration-300 ${
            isCollapsed ? "md:pl-20" : "md:pl-64"
          }`}
        >
          <Header onToggleMobileNav={toggleMobileNav} />
          {/* WHY: Natural window scrolling without overflow-y-auto trap allows full-page scrolling without clipping */}
          <main className="pt-20 md:pt-24 px-4 sm:px-6 md:px-8 pb-12 min-w-0 max-w-full">
            {children}
          </main>
        </div>
      </div>
    </ProtectedRoute>
  );
}
