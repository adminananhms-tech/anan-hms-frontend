"use client";

import React, { useState, useRef, useEffect } from "react";
import { useTheme, THEME_OPTIONS, ThemeColor } from "@/context/ThemeContext";
import { Palette, Sun, Moon, Check, Sparkles } from "lucide-react";

export function ThemeSelector() {
  const { theme, mode, setTheme, toggleMode, currentOption } = useTheme();
  const [isOpen, setIsOpen] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (
        dropdownRef.current &&
        !dropdownRef.current.contains(event.target as Node)
      ) {
        setIsOpen(false);
      }
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  return (
    <div className="relative" ref={dropdownRef}>
      <button
        onClick={() => setIsOpen(!isOpen)}
        className="flex items-center space-x-2 px-2.5 py-1.5 rounded-lg border border-border bg-surface hover:bg-surface-hover text-text-secondary hover:text-text-primary transition-all text-xs"
        title="Change Theme & Appearance"
      >
        <span
          className="w-3.5 h-3.5 rounded-full shadow-sm flex-shrink-0"
          style={{ backgroundColor: currentOption.color }}
        />
        <span className="hidden md:inline font-medium">{currentOption.name}</span>
        <Palette className="w-3.5 h-3.5 text-text-muted" />
      </button>

      {isOpen && (
        <div className="fixed sm:absolute top-16 sm:top-full right-2 sm:right-0 mt-2 w-[calc(100vw-24px)] sm:w-72 max-w-xs bg-surface border border-border rounded-2xl shadow-2xl z-50 p-4 space-y-4 animate-fade-in">
          {/* Header */}
          <div className="flex items-center justify-between border-b border-border pb-3">
            <div className="flex items-center space-x-2">
              <Sparkles className="w-4 h-4 text-primary" />
              <span className="font-bold text-text-primary text-xs">
                Clinic Appearance
              </span>
            </div>
            <button
              onClick={toggleMode}
              className="flex items-center space-x-1.5 px-2 py-1 bg-surface-hover hover:bg-border rounded-lg text-xxs font-semibold text-text-primary transition-colors border border-border"
            >
              {mode === "dark" ? (
                <>
                  <Sun className="w-3 h-3 text-amber-400" />
                  <span>Light Mode</span>
                </>
              ) : (
                <>
                  <Moon className="w-3 h-3 text-indigo-400" />
                  <span>Dark Mode</span>
                </>
              )}
            </button>
          </div>

          {/* Color Palettes Grid */}
          <div className="space-y-1.5">
            <span className="text-xxs font-bold uppercase tracking-wider text-text-muted block">
              Primary Brand Accent
            </span>
            <div className="grid grid-cols-1 gap-1.5">
              {THEME_OPTIONS.map((opt) => {
                const isSelected = theme === opt.id;
                return (
                  <button
                    key={opt.id}
                    onClick={() => {
                      setTheme(opt.id as ThemeColor);
                    }}
                    className={`flex items-center justify-between p-2 rounded-xl transition-all text-left text-xs ${
                      isSelected
                        ? "bg-primary/10 border border-primary text-text-primary"
                        : "hover:bg-surface-hover border border-transparent text-text-secondary"
                    }`}
                  >
                    <div className="flex items-center space-x-2.5">
                      <span
                        className="w-4 h-4 rounded-full shadow-inner flex-shrink-0"
                        style={{ backgroundColor: opt.color }}
                      />
                      <span className="font-medium">{opt.name}</span>
                    </div>
                    {isSelected ? (
                      <Check className="w-3.5 h-3.5 text-primary" />
                    ) : (
                      <span className="text-xxs text-text-muted bg-surface px-1.5 py-0.5 rounded border border-border">
                        {opt.badge}
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
