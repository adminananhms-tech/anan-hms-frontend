/**
 * File: SidebarContext.tsx
 *
 * Purpose:
 * Context provider managing collapsible sidebar navigation state across desktop and mobile viewports.
 *
 * Why this file exists:
 * Enables an expandable accordion sidebar with a slim collapsed icon-rail mode (modeled after console.azaonline.in)
 * and responsive mobile drawer toggling. Synchronizes sidebar width between the fixed sidebar, top header,
 * and main content shell while persisting user preferences in localStorage.
 *
 * Important:
 * - Persists `isCollapsed` state to localStorage key `anan_sidebar_collapsed`.
 * - Defaults to expanded on desktop and collapsed/closed on mobile.
 *
 * Related features:
 * Sidebar, Header, AppLayout, ProtectedRoute.
 */

"use client";

import React, { createContext, useContext, useState, useEffect, useCallback } from "react";

interface SidebarContextValue {
  isCollapsed: boolean;
  toggleCollapse: () => void;
  setCollapsed: (collapsed: boolean) => void;
  isMobileOpen: boolean;
  toggleMobileNav: () => void;
  setMobileOpen: (open: boolean) => void;
}

const SidebarContext = createContext<SidebarContextValue | undefined>(undefined);

export function SidebarProvider({ children }: { children: React.ReactNode }) {
  const [isCollapsed, setIsCollapsed] = useState(false);
  const [isMobileOpen, setIsMobileOpen] = useState(false);

  // Load saved sidebar preference on mount
  useEffect(() => {
    try {
      const saved = localStorage.getItem("anan_sidebar_collapsed");
      if (saved !== null) {
        setIsCollapsed(saved === "true");
      } else if (typeof window !== "undefined" && window.innerWidth < 1200) {
        // WHY: On tablets (iPad 768px-1024px) or smaller laptop screens, default to collapsed
        // slim rail mode (w-20) to maximize chart and table workspace without requiring manual collapse.
        setIsCollapsed(true);
      }
    } catch {
      // Ignore localStorage errors in SSR or restricted iframe
    }
  }, []);

  const toggleCollapse = useCallback(() => {
    setIsCollapsed((prev) => {
      const next = !prev;
      try {
        localStorage.setItem("anan_sidebar_collapsed", String(next));
      } catch {
        // Ignore
      }
      return next;
    });
  }, []);

  const setCollapsed = useCallback((collapsed: boolean) => {
    setIsCollapsed(collapsed);
    try {
      localStorage.setItem("anan_sidebar_collapsed", String(collapsed));
    } catch {
      // Ignore
    }
  }, []);

  const toggleMobileNav = useCallback(() => {
    setIsMobileOpen((prev) => !prev);
  }, []);

  const setMobileOpen = useCallback((open: boolean) => {
    setIsMobileOpen(open);
  }, []);

  return (
    <SidebarContext.Provider
      value={{
        isCollapsed,
        toggleCollapse,
        setCollapsed,
        isMobileOpen,
        toggleMobileNav,
        setMobileOpen,
      }}
    >
      {children}
    </SidebarContext.Provider>
  );
}

export function useSidebar(): SidebarContextValue {
  const context = useContext(SidebarContext);
  if (!context) {
    // Provide safe fallback if mounted outside provider
    return {
      isCollapsed: false,
      toggleCollapse: () => {},
      setCollapsed: () => {},
      isMobileOpen: false,
      toggleMobileNav: () => {},
      setMobileOpen: () => {},
    };
  }
  return context;
}
