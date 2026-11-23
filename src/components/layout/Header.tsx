/**
 * File: Header.tsx
 *
 * Purpose:
 * Top navigation header providing current view title, global Command Palette (Cmd+K)
 * search bar trigger, notification center popover, theme mode toggle, and user profile popover.
 *
 * Why this file exists:
 * Anchors the primary interface controls at the top of all clinical views,
 * ensuring staff members have instant access to search, notification alerts, and theme preferences.
 *
 * Important:
 * - Refreshes notifications every 20 seconds with tab visibility auto-pause.
 * - Handles dropdown outside-clicks via mousedown listeners.
 *
 * Related features:
 * Notifications Hub, My Profile, Command Palette, Theme Customizer.
 */
"use client";

import React, { useEffect, useState, useCallback, useRef } from "react";
import { usePathname } from "next/navigation";
import Link from "next/link";
import {
  Bell,
  User,
  ShieldCheck,
  Check,
  Clock,
  Sparkles,
  ExternalLink,
  CheckCheck,
  Stethoscope,
  FlaskConical,
  Receipt,
  AlertTriangle,
  Settings,
  LogOut,
  ChevronDown,
  Search,
  Menu,
} from "lucide-react";
import { api } from "@/services/api-client";
import { useAuth } from "@/context/AuthContext";
import { useSidebar } from "@/context/SidebarContext";
import { NotificationDetails } from "@clinic-management/types";

export interface HeaderProps {
  onToggleMobileNav?: () => void;
}

export function Header({ onToggleMobileNav }: HeaderProps) {
  const pathname = usePathname();
  const { user, role, logout } = useAuth();
  const { toggleMobileNav } = useSidebar();
  const [unreadCount, setUnreadCount] = useState(0);
  const [notifications, setNotifications] = useState<NotificationDetails[]>([]);
  const [showDropdown, setShowDropdown] = useState(false);
  const [showUserMenu, setShowUserMenu] = useState(false);
  const [myDutyStatus, setMyDutyStatus] = useState<string>("AVAILABLE");
  const [showDutyMenu, setShowDutyMenu] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);
  const userMenuRef = useRef<HTMLDivElement>(null);
  const dutyMenuRef = useRef<HTMLDivElement>(null);

  const getPageTitle = () => {
    const segments = pathname.split("/").filter(Boolean);
    if (segments.length === 0) return "Overview";
    const firstSegment = segments[0];
    if (firstSegment === "revenue-control") return "Revenue Control ⭐";
    if (firstSegment === "ipd") return "Inpatient Management (IPD)";
    if (firstSegment === "lab") return "Clinical Laboratory Hub";
    if (firstSegment === "notifications") return "Automations & Alerts Hub";
    return firstSegment.charAt(0).toUpperCase() + firstSegment.slice(1);
  };

  const fetchNotifications = useCallback(async () => {
    try {
      const res = await api.get<{ notifications: NotificationDetails[]; unreadCount: number }>("notifications");
      if (res.data) {
        setNotifications(res.data.notifications || []);
        setUnreadCount(res.data.unreadCount || 0);
      }
    } catch {
      // Ignore notification fetch errors on unauth
    }
  }, []);

  useEffect(() => {
    fetchNotifications();

    // WHY: Pause polling when tab is hidden to dramatically reduce CPU and battery usage on mobile/laptops
    const interval = setInterval(() => {
      if (typeof document !== "undefined" && document.visibilityState !== "visible") {
        return;
      }
      fetchNotifications();
    }, 20000);

    const handleVisibilityChange = () => {
      if (document.visibilityState === "visible") {
        fetchNotifications();
      }
    };

    document.addEventListener("visibilitychange", handleVisibilityChange);

    return () => {
      clearInterval(interval);
      document.removeEventListener("visibilitychange", handleVisibilityChange);
    };
  }, [fetchNotifications]);

  // Click outside to close dropdowns
  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setShowDropdown(false);
      }
      if (userMenuRef.current && !userMenuRef.current.contains(event.target as Node)) {
        setShowUserMenu(false);
      }
      if (dutyMenuRef.current && !dutyMenuRef.current.contains(event.target as Node)) {
        setShowDutyMenu(false);
      }
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const handleUpdateDuty = async (newStatus: string) => {
    setMyDutyStatus(newStatus);
    setShowDutyMenu(false);
    try {
      await api.patch("staff-duty/my-status", { status: newStatus });
    } catch {
      // Graceful fallback
    }
  };

  const handleMarkAsRead = async (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    try {
      await api.patch(`notifications/${id}/read`, {});
      setNotifications((prev) =>
        prev.map((n) => (n.id === id ? { ...n, isRead: true } : n))
      );
      setUnreadCount((prev) => Math.max(0, prev - 1));
    } catch (err) {
      console.error("Failed to mark as read:", err);
    }
  };

  const handleMarkAllAsRead = async () => {
    try {
      await api.patch("notifications/read-all", {});
      setNotifications((prev) => prev.map((n) => ({ ...n, isRead: true })));
      setUnreadCount(0);
    } catch (err) {
      console.error("Failed to mark all as read:", err);
    }
  };

  const getEventIcon = (type: string) => {
    if (type.startsWith("APPOINTMENT_")) return <Clock className="w-3.5 h-3.5 text-cyan-400" />;
    if (type.startsWith("QUEUE_")) return <Stethoscope className="w-3.5 h-3.5 text-emerald-400" />;
    if (type.startsWith("LAB_")) return <FlaskConical className="w-3.5 h-3.5 text-purple-400" />;
    if (type.startsWith("INVOICE_") || type.startsWith("PAYMENT_")) return <Receipt className="w-3.5 h-3.5 text-amber-400" />;
    return <AlertTriangle className="w-3.5 h-3.5 text-amber-400" />;
  };

  const displayUserName = user ? `${user.firstName} ${user.lastName}` : "Alexander Wright";
  const displayUserRole = role ? role.replace("_", " ") : "Super Admin";

  return (
    <header className="h-16 glass border-b border-border flex items-center justify-between px-3 sm:px-6 md:px-8 sticky top-0 z-30 w-full transition-all duration-300">
      {/* Title & Mobile Nav block */}
      <div className="flex items-center gap-2 sm:gap-4 md:gap-6 min-w-0">
        {/* Mobile Hamburger Menu Toggle */}
        <button
          type="button"
          onClick={onToggleMobileNav || toggleMobileNav}
          className="md:hidden p-2 -ml-1 text-text-secondary hover:text-text-primary hover:bg-surface-hover rounded-xl transition-colors cursor-pointer"
          aria-label="Open navigation menu"
        >
          <Menu className="w-5 h-5" />
        </button>

        {/* Mobile Brand Mark */}
        <Link href="/dashboard" className="md:hidden flex items-center gap-1.5 flex-shrink-0">
          <div className="w-7 h-7 rounded-lg bg-gradient-to-br from-sky-500 to-blue-600 border border-sky-400/40 flex items-center justify-center shadow-md shadow-sky-500/20">
            <span className="text-white font-black text-[10px]">Anan</span>
          </div>
        </Link>

        <h1 className="text-sm sm:text-lg md:text-xl font-bold text-text-primary tracking-tight font-sans truncate max-w-[120px] sm:max-w-xs md:max-w-none">
          {getPageTitle()}
        </h1>

        {/* Global Command Palette search bar trigger (Desktop) */}
        <button
          onClick={() => {
            window.dispatchEvent(
              new KeyboardEvent("keydown", {
                key: "k",
                metaKey: true,
                bubbles: true,
              }),
            );
          }}
          className="hidden md:flex items-center gap-3 px-3 py-1.5 rounded-xl bg-surface/70 hover:bg-surface-hover border border-border text-text-muted hover:text-text-secondary transition-all text-xs group cursor-pointer"
          aria-label="Open Command Palette"
        >
          <Search className="w-3.5 h-3.5 text-text-muted group-hover:text-primary transition-colors" />
          <span className="text-text-muted">Search patients, actions...</span>
          <kbd className="inline-flex items-center gap-0.5 text-[10px] font-semibold text-text-muted bg-surface-hover px-1.5 py-0.5 rounded border border-border">
            ⌘K
          </kbd>
        </button>
      </div>

      {/* Right widgets */}
      <div className="flex items-center space-x-1.5 sm:space-x-3 md:space-x-6 flex-shrink-0">
        {/* Mobile / Tablet Quick Search Trigger */}
        <button
          type="button"
          onClick={() => {
            window.dispatchEvent(
              new KeyboardEvent("keydown", {
                key: "k",
                metaKey: true,
                bubbles: true,
              }),
            );
          }}
          className="flex md:hidden p-2 text-text-secondary hover:text-text-primary hover:bg-surface-hover rounded-xl transition-all cursor-pointer"
          aria-label="Search patients and actions"
          title="Search"
        >
          <Search className="w-5 h-5 text-text-muted" />
        </button>

        {/* Live Staff Duty Presence Indicator & Switcher */}
        <div className="relative" ref={dutyMenuRef}>
          <button
            type="button"
            onClick={() => setShowDutyMenu(!showDutyMenu)}
            className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl border border-border bg-surface/80 hover:bg-surface-hover text-xs font-semibold transition-all shadow-sm cursor-pointer"
            title="Click to toggle your live hospital duty presence"
          >
            <span
              className={`w-2 h-2 rounded-full ${
                myDutyStatus === "AVAILABLE"
                  ? "bg-success animate-pulse"
                  : myDutyStatus === "IN_PROCEDURE"
                  ? "bg-warning"
                  : myDutyStatus === "ON_BREAK"
                  ? "bg-amber-500"
                  : myDutyStatus === "ON_CALL"
                  ? "bg-cyan-400"
                  : "bg-slate-400"
              }`}
            />
            <span className="hidden lg:inline text-text-primary text-[11px] font-medium">
              {myDutyStatus.replace(/_/g, " ")}
            </span>
            <ChevronDown className="w-3 h-3 text-text-muted" />
          </button>

          {showDutyMenu && (
            <div className="absolute right-0 mt-2 w-48 bg-surface border border-border rounded-xl shadow-xl z-50 p-2 space-y-1 text-xs animate-fade-in">
              <div className="px-2 py-1 text-[10px] font-bold text-text-muted uppercase tracking-wider">
                My Hospital Duty Status
              </div>
              <button
                type="button"
                onClick={() => handleUpdateDuty("AVAILABLE")}
                className="w-full text-left px-2.5 py-1.5 rounded-lg flex items-center gap-2 hover:bg-surface-hover text-text-primary font-medium"
              >
                <span className="w-2 h-2 rounded-full bg-success" />
                <span>🟢 Available / On Duty</span>
              </button>
              <button
                type="button"
                onClick={() => handleUpdateDuty("IN_PROCEDURE")}
                className="w-full text-left px-2.5 py-1.5 rounded-lg flex items-center gap-2 hover:bg-surface-hover text-text-primary font-medium"
              >
                <span className="w-2 h-2 rounded-full bg-warning" />
                <span>🟡 In Procedure / Busy</span>
              </button>
              <button
                type="button"
                onClick={() => handleUpdateDuty("ON_BREAK")}
                className="w-full text-left px-2.5 py-1.5 rounded-lg flex items-center gap-2 hover:bg-surface-hover text-text-primary font-medium"
              >
                <span className="w-2 h-2 rounded-full bg-amber-500" />
                <span>☕ On Break</span>
              </button>
              <button
                type="button"
                onClick={() => handleUpdateDuty("ON_CALL")}
                className="w-full text-left px-2.5 py-1.5 rounded-lg flex items-center gap-2 hover:bg-surface-hover text-text-primary font-medium"
              >
                <span className="w-2 h-2 rounded-full bg-cyan-400" />
                <span>📞 On Call</span>
              </button>
              <button
                type="button"
                onClick={() => handleUpdateDuty("OFF_DUTY")}
                className="w-full text-left px-2.5 py-1.5 rounded-lg flex items-center gap-2 hover:bg-surface-hover text-text-muted font-medium"
              >
                <span className="w-2 h-2 rounded-full bg-slate-400" />
                <span>⚪ Off Duty</span>
              </button>
            </div>
          )}
        </div>

        {/* Notifications Bell with Live Popover */}
        <div className="relative" ref={dropdownRef}>
          <button
            onClick={() => setShowDropdown(!showDropdown)}
            className="relative p-2 text-text-secondary hover:text-text-primary hover:bg-surface-hover rounded-lg transition-all duration-200"
            aria-label="Notifications"
          >
            <Bell className="w-5 h-5" />
            {unreadCount > 0 && (
              <span className="absolute -top-0.5 -right-0.5 min-w-4 h-4 px-1 bg-error text-background font-black text-xxs rounded-full flex items-center justify-center animate-pulse">
                {unreadCount > 9 ? "9+" : unreadCount}
              </span>
            )}
          </button>

          {/* Notifications Dropdown Panel */}
          {showDropdown && (
            <div className="fixed sm:absolute top-16 sm:top-full right-2 sm:right-0 mt-2 w-[calc(100vw-16px)] sm:w-96 max-w-sm bg-surface border border-border rounded-2xl shadow-2xl z-50 overflow-hidden text-xs animate-fade-in max-h-[85vh] flex flex-col">
              {/* Header */}
              <div className="p-4 border-b border-border bg-surface-hover flex justify-between items-center">
                <div className="flex items-center space-x-2">
                  <Sparkles className="w-4 h-4 text-primary" />
                  <span className="font-bold text-text-primary">Clinical Alerts</span>
                  {unreadCount > 0 && (
                    <span className="px-1.5 py-0.5 bg-primary/20 text-primary font-bold rounded text-xxs">
                      {unreadCount} new
                    </span>
                  )}
                </div>

                {unreadCount > 0 && (
                  <button
                    onClick={handleMarkAllAsRead}
                    className="text-xxs text-primary hover:underline flex items-center space-x-1 font-semibold"
                  >
                    <CheckCheck className="w-3 h-3" />
                    <span>Mark all read</span>
                  </button>
                )}
              </div>

              {/* Notification List */}
              <div className="max-h-80 overflow-y-auto divide-y divide-border">
                {notifications.length === 0 ? (
                  <div className="p-6 text-center text-text-secondary">
                    <Check className="w-6 h-6 text-success mx-auto mb-1" />
                    <p className="font-semibold text-text-primary text-xs">All Caught Up</p>
                    <p className="text-xxs text-text-muted mt-0.5">No new alerts or notifications pending.</p>
                  </div>
                ) : (
                  notifications.slice(0, 10).map((n) => (
                    <div
                      key={n.id}
                      className={`p-3.5 hover:bg-surface-hover/50 transition-colors flex items-start justify-between space-x-3 ${
                        !n.isRead ? "bg-primary/5 border-l-2 border-l-primary" : ""
                      }`}
                    >
                      <div className="flex items-start space-x-2.5">
                        <div className="p-1.5 bg-background border border-border rounded-lg mt-0.5 flex-shrink-0">
                          {getEventIcon(n.eventType)}
                        </div>
                        <div className="space-y-0.5">
                          <p className={`text-xs ${!n.isRead ? "font-bold text-text-primary" : "text-text-secondary"}`}>
                            {n.title}
                          </p>
                          <p className="text-xxs text-text-secondary line-clamp-2">
                            {n.message}
                          </p>
                          <span className="text-xxs text-text-muted block font-mono">
                            {new Date(n.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                          </span>
                        </div>
                      </div>

                      {!n.isRead && (
                        <button
                          onClick={(e) => handleMarkAsRead(n.id, e)}
                          className="p-1 hover:bg-primary/20 text-primary rounded transition-colors flex-shrink-0"
                          title="Mark as read"
                        >
                          <Check className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>
                  ))
                )}
              </div>

              {/* Footer */}
              <div className="p-3 border-t border-border bg-surface-hover/60 text-center">
                <Link
                  href="/notifications"
                  onClick={() => setShowDropdown(false)}
                  className="inline-flex items-center space-x-1.5 text-xs text-primary font-bold hover:underline"
                >
                  <span>Open Notification & Automations Hub</span>
                  <ExternalLink className="w-3.5 h-3.5" />
                </Link>
              </div>
            </div>
          )}
        </div>

        {/* Vertical divider */}
        <div className="h-5 w-px bg-border"></div>

        {/* User Menu Dropdown */}
        <div className="relative" ref={userMenuRef}>
          <button
            onClick={() => setShowUserMenu(!showUserMenu)}
            className="flex items-center space-x-3 p-1.5 rounded-xl hover:bg-surface-hover transition-colors text-left group"
            aria-label="User profile menu"
          >
            <div className="flex flex-col text-right hidden sm:flex">
              <span className="text-sm font-semibold text-text-primary group-hover:text-primary transition-colors">
                {displayUserName}
              </span>
              <span className="text-xs text-text-muted flex items-center justify-end space-x-1">
                <ShieldCheck className="w-3 h-3 text-primary" />
                <span>{displayUserRole}</span>
              </span>
            </div>
            <div className="w-10 h-10 rounded-full bg-primary/10 border border-primary/30 flex items-center justify-center text-primary group-hover:bg-primary/20 transition-colors">
              <User className="w-5 h-5" />
            </div>
            <ChevronDown className="w-3.5 h-3.5 text-text-muted group-hover:text-text-primary transition-colors hidden sm:block" />
          </button>

          {/* Popover Menu */}
          {showUserMenu && (
            <div className="fixed sm:absolute top-16 sm:top-full right-2 sm:right-0 mt-2 w-[calc(100vw-16px)] sm:w-64 max-w-xs bg-surface border border-border rounded-2xl shadow-2xl z-50 overflow-hidden text-xs animate-fade-in divide-y divide-border">
              {/* User Header */}
              <div className="p-4 bg-surface-hover/50">
                <p className="font-bold text-sm text-text-primary truncate">{displayUserName}</p>
                <p className="text-xxs text-text-muted truncate mt-0.5">{user?.email}</p>
                <span className="inline-flex items-center gap-1 mt-2 px-2 py-0.5 rounded-full bg-primary/10 text-primary font-bold text-xxs uppercase">
                  <ShieldCheck className="w-3 h-3" />
                  <span>{displayUserRole}</span>
                </span>
              </div>

              {/* Menu Links */}
              <div className="p-1.5 space-y-0.5">
                <Link
                  href="/dashboard/profile"
                  onClick={() => setShowUserMenu(false)}
                  className="flex items-center space-x-2.5 px-3 py-2 rounded-lg text-text-secondary hover:text-text-primary hover:bg-surface-hover transition-colors font-medium"
                >
                  <User className="w-4 h-4 text-primary" />
                  <span>My Profile</span>
                </Link>

                <Link
                  href="/notifications"
                  onClick={() => setShowUserMenu(false)}
                  className="flex items-center space-x-2.5 px-3 py-2 rounded-lg text-text-secondary hover:text-text-primary hover:bg-surface-hover transition-colors font-medium"
                >
                  <Bell className="w-4 h-4 text-primary" />
                  <span>Notifications & Alerts</span>
                </Link>

                <Link
                  href="/dashboard/settings"
                  onClick={() => setShowUserMenu(false)}
                  className="flex items-center space-x-2.5 px-3 py-2 rounded-lg text-text-secondary hover:text-text-primary hover:bg-surface-hover transition-colors font-medium"
                >
                  <Settings className="w-4 h-4 text-primary" />
                  <span>Settings</span>
                </Link>
              </div>

              {/* Logout Button */}
              <div className="p-1.5">
                <button
                  onClick={() => {
                    setShowUserMenu(false);
                    logout();
                  }}
                  className="w-full flex items-center space-x-2.5 px-3 py-2 rounded-lg text-rose-500 hover:bg-rose-500/10 transition-colors font-medium text-left"
                >
                  <LogOut className="w-4 h-4" />
                  <span>Sign Out</span>
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </header>
  );
}
