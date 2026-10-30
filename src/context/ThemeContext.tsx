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
      const savedTheme = localStorage.getItem("clinic_theme") as ThemeColor;
      const savedMode = localStorage.getItem("clinic_mode") as ThemeMode;

      if (savedTheme && THEME_OPTIONS.some((o) => o.id === savedTheme)) {
        setThemeState(savedTheme);
      }
      if (savedMode === "light" || savedMode === "dark") {
        setModeState(savedMode);
      } else {
        setModeState("light");
      }
    } catch {
      // Ignore localStorage errors
    }
    setMounted(true);
  }, []);

  useEffect(() => {
    if (!mounted) return;
    try {
      document.documentElement.setAttribute("data-theme", theme);
      document.documentElement.setAttribute("data-mode", mode);
      localStorage.setItem("clinic_theme", theme);
      localStorage.setItem("clinic_mode", mode);
    } catch {
      // Ignore
    }
  }, [theme, mode, mounted]);

  const setTheme = (newTheme: ThemeColor) => {
    setThemeState(newTheme);
  };

  const setMode = (newMode: ThemeMode) => {
    setModeState(newMode);
  };

  const toggleMode = () => {
    setModeState((prev) => (prev === "dark" ? "light" : "dark"));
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
