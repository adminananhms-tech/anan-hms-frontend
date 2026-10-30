/**
 * File: src/components/common/ThemeSelector.tsx
 *
 * Purpose:
 * Header theme mode toggle providing 1-click switching between Light Mode and Dark Mode.
 *
 * Why this file exists:
 * Delivers immediate mode toggling for practitioners working in varying clinical lighting
 * environments while maintaining the standardized Classic Medical Light Blue & White theme.
 *
 * Important:
 * - Removed dynamic 'Primary Brand Accent' color selector to enforce brand consistency
 *   across web and application interfaces.
 * - Mode state (light/dark) is persisted in localStorage via ThemeContext.
 *
 * Related features:
 * ThemeContext, Header, AppLayout.
 */

"use client";

import React from "react";
import { useTheme } from "@/context/ThemeContext";
import { Sun, Moon } from "lucide-react";

/**
 * Function: ThemeSelector
 *
 * Why:
 * Renders the top-level theme mode toggle button in the clinical application header.
 *
 * Business rule:
 * Standardized on Classic Medical Light Blue with instant toggling between light and dark modes.
 *
 * Important / Constraints:
 * - Dynamic color palettes and 'Primary Brand Accent' pickers are eliminated to maintain uniform clinical branding.
 *
 * Side effects / Dependencies:
 * Toggles mode in ThemeContext.
 */
export function ThemeSelector() {
  const { mode, toggleMode } = useTheme();

  return (
    <button
      type="button"
      onClick={toggleMode}
      className="flex items-center space-x-1.5 px-2.5 py-1.5 rounded-lg border border-border bg-surface hover:bg-surface-hover text-text-secondary hover:text-text-primary transition-all text-xs cursor-pointer shadow-xs"
      title={mode === "dark" ? "Switch to Light Mode" : "Switch to Dark Mode"}
      aria-label="Toggle theme mode"
    >
      {mode === "dark" ? (
        <>
          <Sun className="w-3.5 h-3.5 text-amber-400" />
          <span className="hidden md:inline font-medium">Light</span>
        </>
      ) : (
        <>
          <Moon className="w-3.5 h-3.5 text-sky-500" />
          <span className="hidden md:inline font-medium">Dark</span>
        </>
      )}
    </button>
  );
}
