/**
 * File: CommandPalette.tsx
 *
 * Purpose:
 * Global spotlight / command bar overlay triggered with Cmd+K (Mac) or Ctrl+K (Windows/Linux).
 * Enables instant searching across Patients, Appointments, and Invoices, along
 * with quick shortcuts to common clinic workflows (New Patient, Queue, Profile).
 *
 * Why this file exists:
 * High-velocity clinic operations require receptionists and doctors to jump
 * between patient records, billing, and queue management without searching
 * through nested sidebars or clicking multiple navigation steps.
 *
 * Important:
 * - Listens for global keydown events `(e.metaKey || e.ctrlKey) && e.key === 'k'`.
 * - Auto-debounces search queries against backend API endpoints.
 * - Closes automatically upon route selection or `Escape` key press.
 *
 * Related features:
 * Header search bar, Patients directory, Queue management, Appointments.
 */
"use client";

import React, { useState, useEffect, useRef, useCallback, useMemo } from "react";
import { useRouter } from "next/navigation";
import { api } from "@/services/api-client";
import {
  Search,
  User,
  Calendar,
  PlusCircle,
  ListOrdered,
  Settings,
  UserCheck,
  X,
  ArrowRight,
} from "lucide-react";

interface SearchResult {
  id: string;
  type: "patient" | "appointment" | "action" | "invoice";
  title: string;
  subtitle: string;
  badge?: string;
  icon: React.ReactNode;
  url: string;
}

interface PatientSearchItem {
  id: string;
  firstName: string;
  lastName: string;
  patientCode?: string;
  phone?: string;
}

export function CommandPalette() {
  const router = useRouter();
  const [isOpen, setIsOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<SearchResult[]>([]);
  const [selectedIndex, setSelectedIndex] = useState(0);
  const [isLoading, setIsLoading] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  // Quick navigation shortcuts shown when search query is empty
  const defaultActions: SearchResult[] = useMemo(
    () => [
      {
        id: "action-new-patient",
        type: "action",
        title: "Register New Patient",
        subtitle: "Quick front-desk patient intake & appointment slot",
        badge: "Action",
        icon: <PlusCircle className="w-4 h-4 text-cyan-400" />,
        url: "/patients",
      },
      {
        id: "action-queue",
        type: "action",
        title: "Open Live Waiting Queue",
        subtitle: "Manage token callouts, consultations, and doctor status",
        badge: "Queue",
        icon: <ListOrdered className="w-4 h-4 text-emerald-400" />,
        url: "/queue",
      },
      {
        id: "action-appointments",
        type: "action",
        title: "Book & View Appointments",
        subtitle: "Doctor schedule matrix and appointment bookings",
        badge: "Schedule",
        icon: <Calendar className="w-4 h-4 text-blue-400" />,
        url: "/appointments",
      },
      {
        id: "action-profile",
        type: "action",
        title: "My User Profile",
        subtitle: "View credentials, personal information, and active permissions",
        badge: "Account",
        icon: <UserCheck className="w-4 h-4 text-amber-400" />,
        url: "/dashboard/profile",
      },
      {
        id: "action-settings",
        type: "action",
        title: "Clinic Settings & Permissions",
        subtitle: "Manage clinic profile and custom role-permission matrix",
        badge: "Admin",
        icon: <Settings className="w-4 h-4 text-slate-400" />,
        url: "/dashboard/settings",
      },
      {
        id: "action-users",
        type: "action",
        title: "User Management & Staff Directory",
        subtitle: "Manage clinic users, Clinic Heads, roles, tags, and account statuses",
        badge: "Admin",
        icon: <User className="w-4 h-4 text-purple-400" />,
        url: "/users",
      },
    ],
    [],
  );


  /**
   * Function: handleKeyDownGlobal
   *
   * Why:
   * Registers global window listener for Cmd+K and Ctrl+K shortcuts.
   */
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setIsOpen((prev) => !prev);
      } else if (e.key === "Escape") {
        setIsOpen(false);
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, []);

  // Focus search input on open
  useEffect(() => {
    if (isOpen) {
      setTimeout(() => inputRef.current?.focus(), 50);
      setQuery("");
      setSelectedIndex(0);
    }
  }, [isOpen]);

  /**
   * Function: executeSearch
   *
   * Why:
   * Fetches matching patient records, appointments, or invoices based on search query.
   */
  useEffect(() => {
    if (!query.trim()) {
      setResults(defaultActions);
      setSelectedIndex(0);
      return;
    }

    const timer = setTimeout(async () => {
      setIsLoading(true);
      try {
        const patientRes = await api.get<PatientSearchItem[]>("patients", {
          params: { search: query.trim() },
        });

        const patientItems: SearchResult[] = (patientRes.data || []).slice(0, 6).map((p) => ({
          id: `patient-${p.id}`,
          type: "patient",
          title: `${p.firstName} ${p.lastName}`,
          subtitle: `Code: ${p.patientCode || "N/A"} • Phone: ${p.phone || "N/A"}`,
          badge: "Patient",
          icon: <User className="w-4 h-4 text-cyan-400" />,
          url: `/patients/${p.id}`,
        }));

        // Filter default action shortcuts that match query
        const matchingActions = defaultActions.filter((a) =>
          a.title.toLowerCase().includes(query.toLowerCase()) ||
          a.subtitle.toLowerCase().includes(query.toLowerCase()),
        );

        setResults([...patientItems, ...matchingActions]);
        setSelectedIndex(0);
      } catch (err) {
        console.error("Command palette search error:", err);
      } finally {
        setIsLoading(false);
      }
    }, 200);

    return () => clearTimeout(timer);
  }, [query, defaultActions]);

  /**
   * Function: handleSelect
   *
   * Why:
   * Navigates to the selected result URL and closes the palette.
   */
  const handleSelect = useCallback(
    (result: SearchResult) => {
      setIsOpen(false);
      router.push(result.url);
    },
    [router],
  );

  const handleKeyNavigation = (e: React.KeyboardEvent) => {
    if (results.length === 0) return;

    if (e.key === "ArrowDown") {
      e.preventDefault();
      setSelectedIndex((prev) => (prev + 1) % results.length);
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setSelectedIndex((prev) => (prev - 1 + results.length) % results.length);
    } else if (e.key === "Enter") {
      e.preventDefault();
      if (results[selectedIndex]) {
        handleSelect(results[selectedIndex]);
      }
    }
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-[100] flex items-start justify-center pt-20 px-4 bg-slate-950/70 backdrop-blur-sm animate-in fade-in duration-150">
      <div
        className="w-full max-w-xl bg-slate-900 border border-slate-700/80 rounded-2xl shadow-2xl overflow-hidden flex flex-col max-h-[80vh] animate-in zoom-in-95 duration-150"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Search Input Bar */}
        <div className="flex items-center gap-3 px-4 py-3.5 border-b border-slate-800 bg-slate-900/90">
          <Search className="w-5 h-5 text-slate-400 shrink-0" />
          <input
            ref={inputRef}
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            onKeyDown={handleKeyNavigation}
            placeholder="Search patients, actions, or jump to page... (↑↓ to navigate)"
            className="flex-1 bg-transparent text-slate-100 placeholder-slate-400 text-sm focus:outline-none"
          />
          {query && (
            <button
              onClick={() => setQuery("")}
              className="text-slate-400 hover:text-slate-200 p-1"
            >
              <X className="w-4 h-4" />
            </button>
          )}
          <kbd className="hidden sm:inline-flex items-center gap-1 text-[10px] font-semibold text-slate-400 bg-slate-800 px-2 py-0.5 rounded border border-slate-700">
            ESC
          </kbd>
        </div>

        {/* Results List */}
        <div className="overflow-y-auto p-2 flex-1 divide-y divide-slate-800/40">
          {isLoading ? (
            <div className="p-8 text-center text-sm text-slate-400">
              Searching records...
            </div>
          ) : results.length === 0 ? (
            <div className="p-8 text-center text-sm text-slate-400">
              No matching records or actions found for &ldquo;{query}&rdquo;
            </div>
          ) : (
            results.map((item, idx) => {
              const isSelected = idx === selectedIndex;
              return (
                <div
                  key={item.id}
                  onClick={() => handleSelect(item)}
                  onMouseEnter={() => setSelectedIndex(idx)}
                  className={`flex items-center gap-3 p-3 rounded-xl cursor-pointer transition-colors ${
                    isSelected
                      ? "bg-cyan-500/10 text-cyan-200 border border-cyan-500/20"
                      : "hover:bg-slate-800/60 text-slate-300"
                  }`}
                >
                  <div
                    className={`p-2 rounded-lg shrink-0 ${
                      isSelected ? "bg-cyan-500/20 text-cyan-300" : "bg-slate-800 text-slate-400"
                    }`}
                  >
                    {item.icon}
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2">
                      <span className="text-sm font-semibold truncate text-slate-100">
                        {item.title}
                      </span>
                      {item.badge && (
                        <span className="text-[10px] font-medium px-2 py-0.5 rounded bg-slate-800 text-slate-400 border border-slate-700/50">
                          {item.badge}
                        </span>
                      )}
                    </div>
                    <p className="text-xs text-slate-400 truncate mt-0.5">
                      {item.subtitle}
                    </p>
                  </div>
                  <ArrowRight
                    className={`w-4 h-4 shrink-0 transition-opacity ${
                      isSelected ? "opacity-100 text-cyan-400" : "opacity-0"
                    }`}
                  />
                </div>
              );
            })
          )}
        </div>

        {/* Footer shortcuts helper */}
        <div className="flex items-center justify-between px-4 py-2.5 bg-slate-950/60 border-t border-slate-800/80 text-[11px] text-slate-400">
          <div className="flex items-center gap-3">
            <span>
              <kbd className="bg-slate-800 px-1.5 py-0.5 rounded text-slate-300 border border-slate-700">↑↓</kbd> to navigate
            </span>
            <span>
              <kbd className="bg-slate-800 px-1.5 py-0.5 rounded text-slate-300 border border-slate-700">↵</kbd> to select
            </span>
          </div>
          <span>
            <kbd className="bg-slate-800 px-1.5 py-0.5 rounded text-slate-300 border border-slate-700">ESC</kbd> to close
          </span>
        </div>
      </div>
    </div>
  );
}
