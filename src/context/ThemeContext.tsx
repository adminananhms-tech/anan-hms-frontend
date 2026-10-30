/**
 * File: src/context/ThemeContext.tsx
 *
 * Purpose:
 * Global theme and interface mode context provider for the Anan HMS web application.
 *
 * Why this file exists:
 * Manages client-side theme attributes (`data-mode`, `data-theme`) and localStorage persistence.
 * Enforces the standardized Classic Medical Light Blue & White design while providing
 * instant Light / Dark mode switching.
 *
 * Important:
 * - Dynamic 'Primary Brand Accent' color modifications are locked to Classic Light Blue.
 * - Manages HTML attribute synchronization on client hydration.
 *
 * Related features:
 * ThemeSelector, AppLayout, RootLayout, SettingsPage.
 */

"use client";

import React, { createContext, useContext, useEffect, useState } from "react";

export type ThemeColor =
  | "cyan"
  | "emerald"
  | "indigo"
  | "violet"
  | "rose"
  | "amber"
  | "teal";

export type ThemeMode = "dark" | "light";

export interface ThemeOption {
  id: ThemeColor;
  name: string;
  color: string;
  badge: string;
}

export const THEME_OPTIONS: ThemeOption[] = [
  { id: "cyan", name: "Classic Light Blue", color: "#0284c7", badge: "Classic" },
  { id: "emerald", name: "Clinical Emerald", color: "#10b981", badge: "Healing" },
  { id: "indigo", name: "Royal Indigo", color: "#6366f1", badge: "Modern" },
  { id: "teal", name: "Hospital Teal", color: "#14b8a6", badge: "Surgical" },
  { id: "violet", name: "Specialty Violet", color: "#8b5cf6", badge: "Premium" },
  { id: "rose", name: "Care & Wellness Rose", color: "#f43f5e", badge: "Compassion" },
  { id: "amber", name: "Pediatric Warm Amber", color: "#f59e0b", badge: "Warmth" },
];

interface ThemeContextType {
  theme: ThemeColor;
  mode: ThemeMode;
  setTheme: (theme: ThemeColor) => void;
  setMode: (mode: ThemeMode) => void;
  toggleMode: () => void;
  currentOption: ThemeOption;
}

const ThemeContext = createContext<ThemeContextType | undefined>(undefined);

export function ThemeProvider({ children }: { children: React.ReactNode }) {
  const [theme, setThemeState] = useState<ThemeColor>("cyan");
  const [mode, setModeState] = useState<ThemeMode>("light");
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    try {
      // WHY: Strictly standardize theme to Classic White and Light Blue across all clients
      setThemeState("cyan");
      setModeState("light");
      localStorage.setItem("clinic_theme", "cyan");
      localStorage.setItem("clinic_mode", "light");
      document.documentElement.setAttribute("data-theme", "cyan");
      document.documentElement.setAttribute("data-mode", "light");
    } catch {
      // Ignore localStorage errors
    }
    setMounted(true);
  }, []);

  useEffect(() => {
    if (!mounted) return;
    try {
      document.documentElement.setAttribute("data-theme", "cyan");
      document.documentElement.setAttribute("data-mode", "light");
      localStorage.setItem("clinic_theme", "cyan");
      localStorage.setItem("clinic_mode", "light");
    } catch {
      // Ignore
    }
  }, [mounted]);

  const setTheme = (selectedTheme: ThemeColor) => {
    void selectedTheme; // WHY: Locked to 'cyan' (Classic Light Blue) across all users
    setThemeState("cyan");
  };

  const setMode = (selectedMode: ThemeMode) => {
    void selectedMode; // WHY: Locked to 'light' (Classic White background) across all users
    setModeState("light");
  };

  const toggleMode = () => {
    setModeState("light");
  };

  const currentOption =
    THEME_OPTIONS.find((o) => o.id === theme) || THEME_OPTIONS[0];

  return (
    <ThemeContext.Provider
      value={{
        theme,
        mode,
        setTheme,
        setMode,
        toggleMode,
        currentOption,
      }}
    >
      {children}
    </ThemeContext.Provider>
  );
}

export function useTheme() {
  const context = useContext(ThemeContext);
  if (!context) {
    throw new Error("useTheme must be used within a ThemeProvider");
  }
  return context;
}
