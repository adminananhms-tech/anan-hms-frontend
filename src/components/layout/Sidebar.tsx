/**
 * File: Sidebar.tsx
 *
 * Purpose:
 * Main sidebar navigation component rendering role-filtered navigation items and user context summary.
 *
 * Why this file exists:
 * Delivers continuous navigation across clinic modules, enforcing role-based permission visibility
 * and providing direct links to user profile management and logout.
 *
 * Important:
 * - Automatically filters items based on user role and granular permissions.
 * - Profile ("My Profile") is accessible to all logged-in roles.
 *
 * Related features:
 * Navigation, Role & Permissions, Profile Management.
 */
"use client";

import React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useAuth } from "@/context/AuthContext";
import { Permission, UserRole } from "@clinic-management/types";
import {
  LayoutDashboard,
  Users,
  Calendar,
  FileText,
  Settings,
  LogOut,
  ShieldAlert,
  UserCheck,
  User,
  Bed,
  FlaskConical,
  CreditCard,
  Layers,
  BellRing,
  BarChart3,
  ShieldCheck,
  Tv,
  ExternalLink,
  X,
  PlusCircle,
} from "lucide-react";
import { backgroundPreloader } from "@/services/background-preloader";

interface MenuItem {
  label: string;
  icon: React.ComponentType<{ className?: string }>;
  path: string;
  permission?: Permission;
  superAdminOnly?: boolean;
  apiEndpoint?: string;
  newTabUrl?: string;
}

const MENU_ITEMS: MenuItem[] = [
  { label: "Dashboard", icon: LayoutDashboard, path: "/dashboard", apiEndpoint: "reports/summary" },
  { label: "My Profile", icon: User, path: "/dashboard/profile", apiEndpoint: "users/profile/me" },
  {
    label: "Patient Portal",
    icon: Users,
    path: "/portal",
    apiEndpoint: "patients",
    newTabUrl: "/portal?fullscreen=true",
  },
  {
    label: "Patients",
    icon: Users,
    path: "/patients",
    permission: Permission.PATIENT_VIEW,
    apiEndpoint: "patients",
  },
  {
    label: "Appointments",
    icon: Calendar,
    path: "/appointments",
    permission: Permission.APPOINTMENT_VIEW,
    apiEndpoint: "appointments",
  },
  {
    label: "Live Queue",
    icon: Layers,
    path: "/queue",
    permission: Permission.APPOINTMENT_VIEW,
    apiEndpoint: "appointments",
  },
  {
    label: "TV Waiting Screen",
    icon: Tv,
    path: "/tv-display",
    permission: Permission.APPOINTMENT_VIEW,
    apiEndpoint: "appointments",
  },
  {
    label: "Consultations",
    icon: FileText,
    path: "/consultations",
    permission: Permission.CONSULTATION_VIEW,
    apiEndpoint: "consultations",
  },
  {
    label: "Inpatient (IPD)",
    icon: Bed,
    path: "/ipd",
    permission: Permission.IPD_VIEW,
    apiEndpoint: "ipd/admissions",
  },
  {
    label: "Laboratory",
    icon: FlaskConical,
    path: "/lab",
    permission: Permission.LAB_VIEW,
    apiEndpoint: "labs/orders",
  },
  {
    label: "Billing",
    icon: CreditCard,
    path: "/billing",
    permission: Permission.INVOICE_VIEW,
    apiEndpoint: "invoices",
  },
  {
    label: "Revenue Control ⭐",
    icon: ShieldAlert,
    path: "/revenue-control",
    permission: Permission.REVENUE_AUDIT_VIEW,
    apiEndpoint: "revenue-control/summary",
  },
  {
    label: "Automations & Alerts",
    icon: BellRing,
    path: "/notifications",
    permission: Permission.NOTIFICATION_VIEW,
    apiEndpoint: "notifications",
  },
  {
    label: "Reports & Analytics",
    icon: BarChart3,
    path: "/reports",
    permission: Permission.REPORT_VIEW,
    apiEndpoint: "reports/summary",
  },
  {
    label: "Super Admin Platform",
    icon: ShieldCheck,
    path: "/admin",
    superAdminOnly: true,
    apiEndpoint: "clinics/platform/summary",
  },
  {
    label: "Create Clinic & Admin",
    icon: PlusCircle,
    path: "/admin/create",
    superAdminOnly: true,
  },
  {
    label: "Audit Logs & Security",
    icon: ShieldCheck,
    path: "/audit-logs",
    permission: Permission.AUDIT_LOG_VIEW,
    apiEndpoint: "audit-logs",
  },
  {
    label: "System Settings",
    icon: Settings,
    path: "/dashboard/settings",
    permission: Permission.CLINIC_SETTINGS,
  },
];

export interface SidebarProps {
  isOpen?: boolean;
  onClose?: () => void;
}

export function Sidebar({ isOpen = false, onClose }: SidebarProps) {
  const pathname = usePathname();
  const { user, role, logout, hasPermission } = useAuth();

  const filteredMenuItems = MENU_ITEMS.filter((item) => {
    if (item.superAdminOnly) {
      return role === UserRole.SUPER_ADMIN;
    }
    if (!item.permission) return true;
    return hasPermission(item.permission);
  });

  const handleWarmLink = (endpoint?: string) => {
    if (endpoint) {
      backgroundPreloader.warmEndpoint(endpoint);
    }
  };

  const handleLinkClick = () => {
    if (onClose) {
      onClose();
    }
  };

  const navContent = (
    <>
      {/* Navigation Links */}
      <nav className="flex-1 px-4 py-4 space-y-1 overflow-y-auto">
        {filteredMenuItems.map((item) => {
          const Icon = item.icon;
          const isActive =
            pathname === item.path || pathname.startsWith(`${item.path}/`);

          return (
            <div key={item.path} className="flex items-center group">
              <Link
                href={item.path}
                prefetch={true}
                onClick={handleLinkClick}
                onMouseEnter={() => handleWarmLink(item.apiEndpoint)}
                onFocus={() => handleWarmLink(item.apiEndpoint)}
                className={`flex-1 flex items-center space-x-3 px-3.5 py-2.5 rounded-lg text-sm font-medium transition-all duration-200 ${
                  isActive
                    ? "bg-primary/10 text-primary border-l-2 border-primary pl-3"
                    : "text-text-secondary hover:bg-surface-hover hover:text-text-primary"
                }`}
              >
                <Icon className={`w-5 h-5 flex-shrink-0 ${isActive ? "text-primary" : ""}`} />
                <span className="flex-1 truncate">{item.label}</span>
              </Link>
              {item.newTabUrl && (
                <a
                  href={item.newTabUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="p-2 mr-1 opacity-0 group-hover:opacity-100 text-text-muted hover:text-primary hover:bg-surface-hover rounded-lg transition-all"
                  title="Open full screen in new tab"
                >
                  <ExternalLink className="w-3.5 h-3.5" />
                </a>
              )}
            </div>
          );
        })}
      </nav>

      {/* Sidebar Footer displaying User context */}
      <div className="p-4 border-t border-border bg-surface/30 space-y-3 flex-shrink-0">
        {user && (
          <Link
            href="/dashboard/profile"
            onClick={handleLinkClick}
            className="block px-3 py-2 rounded-xl bg-surface/50 border border-border hover:border-primary/40 hover:bg-surface-hover transition-all space-y-0.5 group"
            title="Manage My Profile"
          >
            <div className="flex items-center justify-between">
              <p className="text-[10px] font-bold text-text-muted uppercase tracking-wider">
                Connected as
              </p>
              <User className="w-3.5 h-3.5 text-text-muted group-hover:text-primary transition-colors" />
            </div>
            <p className="text-sm font-bold text-text-primary group-hover:text-primary transition-colors truncate">{`${user.firstName} ${user.lastName}`}</p>
            <p className="text-xs text-primary font-semibold truncate flex items-center gap-1">
              <UserCheck className="w-3 h-3 flex-shrink-0" />
              <span className="truncate">{role?.replace("_", " ")}</span>
            </p>
          </Link>
        )}
        <button
          onClick={() => {
            handleLinkClick();
            logout();
          }}
          className="w-full flex items-center space-x-3 px-4 py-2.5 text-sm font-medium text-error hover:bg-error/10 rounded-lg transition-all duration-200 cursor-pointer"
        >
          <LogOut className="w-5 h-5 flex-shrink-0" />
          <span>Sign Out</span>
        </button>
      </div>
    </>
  );

  return (
    <>
      {/* 1. Desktop Fixed Sidebar */}
      <aside className="hidden md:flex w-64 glass border-r border-border flex-col h-screen fixed left-0 top-0 z-20">
        {/* Desktop Brand Logo Header */}
        <div className="h-16 flex items-center px-6 border-b border-border flex-shrink-0">
          <Link href="/dashboard" className="flex items-center space-x-3 group">
            {/* WHY: Sleek Black Box Anan brand mark consistent with web favicon and mobile icon */}
            <div className="w-8 h-8 rounded-lg bg-[#0A0C10] border border-slate-700/80 flex items-center justify-center shadow-md shadow-cyan-950/20 transition-transform duration-150 group-hover:scale-105 flex-shrink-0">
              <span className="text-white font-black text-xs tracking-tighter select-none font-sans">
                Anan
              </span>
            </div>
            <span className="text-lg font-bold text-text-primary font-sans tracking-wide truncate">
              Anan HMS
            </span>
          </Link>
        </div>
        {navContent}
      </aside>

      {/* 2. Mobile Drawer Backdrop Overlay */}
      <div
        className={`fixed inset-0 bg-black/70 backdrop-blur-sm z-40 transition-opacity duration-300 md:hidden ${
          isOpen ? "opacity-100 pointer-events-auto" : "opacity-0 pointer-events-none"
        }`}
        onClick={onClose}
        aria-hidden="true"
      />

      {/* 3. Mobile Sliding Drawer */}
      <aside
        className={`fixed inset-y-0 left-0 z-50 w-72 max-w-[85vw] bg-surface border-r border-border flex flex-col h-screen transform transition-transform duration-300 ease-in-out md:hidden shadow-2xl ${
          isOpen ? "translate-x-0" : "-translate-x-full"
        }`}
      >
        {/* Mobile Drawer Header with Close Button */}
        <div className="h-16 flex items-center justify-between px-5 border-b border-border flex-shrink-0">
          <Link href="/dashboard" onClick={handleLinkClick} className="flex items-center space-x-3">
            <div className="w-8 h-8 rounded-lg bg-[#0A0C10] border border-slate-700/80 flex items-center justify-center shadow-md shadow-cyan-950/20 flex-shrink-0">
              <span className="text-white font-black text-xs tracking-tighter select-none font-sans">
                Anan
              </span>
            </div>
            <span className="text-lg font-bold text-text-primary font-sans tracking-wide">
              Anan HMS
            </span>
          </Link>
          <button
            onClick={onClose}
            className="p-2 rounded-xl text-text-muted hover:text-text-primary hover:bg-surface-hover transition-colors cursor-pointer"
            aria-label="Close Navigation"
          >
            <X className="w-5 h-5" />
          </button>
        </div>
        {navContent}
      </aside>
    </>
  );
}
