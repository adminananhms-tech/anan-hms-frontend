/**
 * File: Sidebar.tsx
 *
 * Purpose:
 * Primary collapsible navigation sidebar featuring an accordion menu modeled after console.azaonline.in,
 * supporting an expanded categorized layout (w-64) with child links, a collapsed icon rail (w-20) with
 * hover flyouts, and a responsive mobile sliding drawer.
 *
 * Why this file exists:
 * Solves the navigation density challenge in clinic operations by organizing extensive healthcare modules
 * (Appointments, Clinical Care, Finance & Reports, Operations, Administration) into expandable accordions,
 * while giving staff members the ability to collapse the sidebar into a slim rail for maximum chart/table screen space.
 *
 * Important:
 * - Syncs collapse state with SidebarContext and localStorage (`anan_sidebar_collapsed`).
 * - Automatically expands the accordion section matching the current URL route.
 * - Enforces role-based permissions (RBAC) and hides unauthorized menu items.
 * - Provides background pre-warming of API endpoints on hover via `backgroundPreloader`.
 *
 * Related features:
 * SidebarContext, Header, AppLayout, ProtectedRoute, RBAC Authorization.
 */

"use client";

import React, { useState, useEffect, useMemo } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useAuth } from "@/context/AuthContext";
import { useSidebar } from "@/context/SidebarContext";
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
  Monitor,
  ExternalLink,
  X,
  PlusCircle,
  ChevronDown,
  ChevronRight,
  Menu,
  Activity,
  SlidersHorizontal,
  Pill,
  HeartPulse,
  Building2,
  Scissors,
  Siren,
  Globe,
} from "lucide-react";
import { backgroundPreloader } from "@/services/background-preloader";

/**
 * Interface representing an individual sub-menu link in the sidebar.
 */
interface MenuItem {
  label: string;
  icon: React.ComponentType<{ className?: string }>;
  path: string;
  permission?: Permission;
  superAdminOnly?: boolean;
  apiEndpoint?: string;
  newTabUrl?: string;
}

/**
 * Interface representing a collapsible accordion section.
 */
interface MenuCategory {
  id: string;
  title: string;
  icon: React.ComponentType<{ className?: string }>;
  items: MenuItem[];
}

/**
 * Categorized navigation structure matching healthcare workflow domains.
 * WHY: Grouping related clinical workflows into accordions prevents visual clutter
 * while keeping all 18+ clinical modules easily discoverable.
 */
const MENU_CATEGORIES: MenuCategory[] = [
  {
    id: "overview",
    title: "Overview",
    icon: LayoutDashboard,
    items: [
      {
        label: "Dashboard",
        icon: LayoutDashboard,
        path: "/dashboard",
        apiEndpoint: "reports/summary",
      },
      {
        label: "Live Queue",
        icon: Layers,
        path: "/queue",
        permission: Permission.APPOINTMENT_VIEW,
        apiEndpoint: "appointments",
      },
      {
        label: "Appointments",
        icon: Calendar,
        path: "/appointments",
        permission: Permission.APPOINTMENT_VIEW,
        apiEndpoint: "appointments",
      },
    ],
  },
  {
    id: "clinical",
    title: "Clinical Care",
    icon: Activity,
    items: [
      {
        label: "Patients Directory",
        icon: Users,
        path: "/patients",
        permission: Permission.PATIENT_VIEW,
        apiEndpoint: "patients",
      },
      {
        label: "Consultations & Rx",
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
        label: "Pharmacy & Stock",
        icon: Pill,
        path: "/pharmacy",
        permission: Permission.PHARMACY_VIEW,
        apiEndpoint: "pharmacy/items",
      },
      {
        label: "Nursing Station (MAR)",
        icon: HeartPulse,
        path: "/nursing",
        permission: Permission.NURSE_MAR_VIEW,
        apiEndpoint: "nursing/schedules",
      },
      {
        label: "Operation Theatre (OT)",
        icon: Scissors,
        path: "/ot",
        permission: Permission.OT_VIEW,
        apiEndpoint: "ot/bookings",
      },
      {
        label: "Emergency & Trauma (ER)",
        icon: Siren,
        path: "/emergency",
        permission: Permission.EMERGENCY_VIEW,
        apiEndpoint: "emergency/encounters",
      },
    ],
  },
  {
    id: "finance",
    title: "Finance & Reports",
    icon: CreditCard,
    items: [
      {
        label: "Billing & POS",
        icon: CreditCard,
        path: "/billing",
        permission: Permission.INVOICE_VIEW,
        apiEndpoint: "invoices",
      },
      {
        label: "TPA & Insurance Desk",
        icon: Building2,
        path: "/tpa",
        permission: Permission.INSURANCE_VIEW,
        apiEndpoint: "insurance/claims",
      },
      {
        label: "Revenue Control",
        icon: ShieldAlert,
        path: "/revenue-control",
        permission: Permission.REVENUE_AUDIT_VIEW,
        apiEndpoint: "revenue-control/summary",
      },
      {
        label: "Analytics & Reports",
        icon: BarChart3,
        path: "/reports",
        permission: Permission.REPORT_VIEW,
        apiEndpoint: "reports/summary",
      },
      {
        label: "Audit Logs",
        icon: ShieldCheck,
        path: "/audit-logs",
        permission: Permission.AUDIT_LOG_VIEW,
        apiEndpoint: "audit-logs",
      },
    ],
  },
  {
    id: "operations",
    title: "Operations & Portals",
    icon: Monitor,
    items: [
      {
        label: "Patient Kiosk",
        icon: Users,
        path: "/portal",
        apiEndpoint: "patients",
        newTabUrl: "/portal?fullscreen=true",
      },
      {
        label: "Staff Duty & Operations",
        icon: Activity,
        path: "/operations/duty",
        permission: Permission.CLINIC_SETTINGS,
      },
      {
        label: "Alerts & Triggers",
        icon: BellRing,
        path: "/notifications",
        permission: Permission.NOTIFICATION_VIEW,
        apiEndpoint: "notifications",
      },
      {
        label: "ABDM & FHIR Gateway",
        icon: Globe,
        path: "/abdm",
        permission: Permission.ABDM_PROFILE_VIEW,
        apiEndpoint: "abdm/summary",
      },
    ],
  },
  {
    id: "admin",
    title: "Administration",
    icon: SlidersHorizontal,
    items: [
      {
        label: "Users",
        icon: UserCheck,
        path: "/users",
        permission: Permission.USER_MANAGE,
        apiEndpoint: "users",
      },
      {
        label: "Super Admin Platform",
        icon: ShieldCheck,
        path: "/admin",
        superAdminOnly: true,
        apiEndpoint: "clinics/platform/summary",
      },
      {
        label: "Create Clinic",
        icon: PlusCircle,
        path: "/admin/create",
        superAdminOnly: true,
      },
      {
        label: "Clinic Settings",
        icon: Settings,
        path: "/dashboard/settings",
        permission: Permission.CLINIC_SETTINGS,
      },
      {
        label: "Permissions Matrix",
        icon: ShieldCheck,
        path: "/dashboard/settings/permissions",
        permission: Permission.CLINIC_SETTINGS,
      },
    ],
  },
];

export interface SidebarProps {
  isOpen?: boolean;
  onClose?: () => void;
}

/**
 * Function: Sidebar
 *
 * Why:
 * Renders the persistent desktop navigation and mobile drawer with expandable accordions
 * and collapsed icon rail capabilities modeled after modern enterprise consoles.
 *
 * Business rule:
 * Users must only see menu items matching their authenticated role and assigned permissions.
 * Super admin features are exclusively accessible to users with SUPER_ADMIN role.
 *
 * Important / Constraints:
 * - Preserves user-selected collapse state across view transitions via SidebarContext.
 * - Clicking links pre-warms backend cache for snappy navigation.
 *
 * Side effects / Dependencies:
 * Reads and toggles SidebarContext, invokes AuthContext logout, triggers background preloader.
 */
export function Sidebar({ isOpen = false, onClose }: SidebarProps) {
  const pathname = usePathname();
  const { user, role, logout, hasPermission } = useAuth();
  const { isCollapsed, toggleCollapse } = useSidebar();

  /**
   * Filter items based on user role and granular permissions.
   */
  const filterItem = (item: MenuItem): boolean => {
    if (item.superAdminOnly) {
      return role === UserRole.SUPER_ADMIN;
    }
    if (!item.permission) return true;
    return hasPermission(item.permission);
  };

  /**
   * Determine which category corresponds to the current route to automatically expand it.
   */
  const activeCategoryId = useMemo(() => {
    for (const category of MENU_CATEGORIES) {
      const match = category.items.some(
        (item) => pathname === item.path || pathname.startsWith(`${item.path}/`)
      );
      if (match) return category.id;
    }
    return "overview";
  }, [pathname]);

  // State tracking open accordion sections
  const [openSections, setOpenSections] = useState<Record<string, boolean>>({
    [activeCategoryId]: true,
  });

  // Whenever active route changes to a new section, ensure that section is expanded
  useEffect(() => {
    if (activeCategoryId) {
      setOpenSections((prev) => ({
        ...prev,
        [activeCategoryId]: true,
      }));
    }
  }, [activeCategoryId]);

  /**
   * Toggle an individual accordion section open/closed.
   */
  const toggleSection = (id: string) => {
    setOpenSections((prev) => ({
      ...prev,
      [id]: !prev[id],
    }));
  };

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

  /**
   * Render the expanded accordion navigation list.
   */
  const renderExpandedContent = () => (
    <div className="flex flex-col h-full select-none">
      {/* Brand Header with Logo and Hamburger Collapse Button */}
      <div className="h-16 flex items-center justify-between px-5 border-b border-border flex-shrink-0">
        <Link
          href="/dashboard"
          onClick={handleLinkClick}
          className="flex items-center space-x-3 group min-w-0"
        >
          {/* Brand Mark */}
          <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-sky-500 to-blue-600 border border-sky-400/40 flex items-center justify-center shadow-md shadow-sky-500/20 transition-transform duration-150 group-hover:scale-105 flex-shrink-0">
            <span className="text-white font-black text-xs tracking-tighter select-none font-sans">
              Anan
            </span>
          </div>
          <span className="text-lg font-bold text-text-primary font-sans tracking-wide truncate">
            Anan HMS
          </span>
        </Link>

        {/* Hamburger Collapse Button (Modeled after console.azaonline.in) */}
        <button
          type="button"
          onClick={toggleCollapse}
          className="hidden md:flex p-1.5 rounded-lg text-text-secondary hover:text-text-primary hover:bg-surface-hover transition-colors cursor-pointer"
          title="Collapse sidebar"
          aria-label="Collapse sidebar"
        >
          <Menu className="w-5 h-5" />
        </button>
      </div>

      {/* Accordion Navigation Items */}
      <nav className="flex-1 px-3 py-3 space-y-1.5 overflow-y-auto">
        {MENU_CATEGORIES.map((category) => {
          const visibleItems = category.items.filter(filterItem);
          if (visibleItems.length === 0) return null;

          const CategoryIcon = category.icon;
          const isCategoryActive = visibleItems.some(
            (item) => pathname === item.path || pathname.startsWith(`${item.path}/`)
          );
          const isSectionOpen = !!openSections[category.id];

          return (
            <div key={category.id} className="space-y-1">
              {/* Accordion Category Header Button */}
              <button
                type="button"
                onClick={() => toggleSection(category.id)}
                className={`w-full flex items-center justify-between px-3.5 py-2.5 rounded-xl text-sm font-semibold transition-all duration-200 cursor-pointer ${
                  isCategoryActive
                    ? "bg-primary/10 text-primary border border-primary/20 shadow-sm"
                    : "text-text-secondary hover:text-text-primary hover:bg-surface-hover/70"
                }`}
              >
                <div className="flex items-center space-x-3 min-w-0">
                  <CategoryIcon
                    className={`w-4 h-4 flex-shrink-0 transition-colors ${
                      isCategoryActive ? "text-primary" : "text-text-muted"
                    }`}
                  />
                  <span className="truncate text-xs sm:text-sm font-bold tracking-tight">
                    {category.title}
                  </span>
                </div>
                <div className="flex items-center pl-2">
                  {isSectionOpen ? (
                    <ChevronDown className="w-4 h-4 text-text-muted transition-transform" />
                  ) : (
                    <ChevronRight className="w-4 h-4 text-text-muted transition-transform" />
                  )}
                </div>
              </button>

              {/* Indented Submenu Items */}
              {isSectionOpen && (
                <div className="pl-4 pr-1 py-1 space-y-0.5 border-l-2 border-border/60 ml-5 my-0.5 animate-in fade-in duration-150">
                  {visibleItems.map((item) => {
                    const ItemIcon = item.icon;
                    const isItemActive =
                      pathname === item.path || pathname.startsWith(`${item.path}/`);

                    return (
                      <div key={item.path} className="flex items-center group">
                        <Link
                          href={item.path}
                          prefetch={true}
                          onClick={handleLinkClick}
                          onMouseEnter={() => handleWarmLink(item.apiEndpoint)}
                          onFocus={() => handleWarmLink(item.apiEndpoint)}
                          className={`flex-1 flex items-center gap-2.5 min-w-0 px-3 py-1.5 rounded-lg text-xs font-medium transition-all duration-150 ${
                            isItemActive
                              ? "text-primary font-bold bg-primary/10 border-l-2 border-primary pl-2 shadow-sm"
                              : "text-text-secondary hover:text-text-primary hover:bg-surface-hover"
                          }`}
                        >
                          <ItemIcon
                            className={`w-3.5 h-3.5 flex-shrink-0 ${
                              isItemActive
                                ? "text-primary"
                                : "text-text-muted group-hover:text-text-primary"
                            }`}
                          />
                          <span className="truncate">{item.label}</span>
                        </Link>
                        {item.newTabUrl && (
                          <a
                            href={item.newTabUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="p-1 mr-1 opacity-0 group-hover:opacity-100 text-text-muted hover:text-primary hover:bg-surface-hover rounded transition-all"
                            title="Open in new tab"
                          >
                            <ExternalLink className="w-3 h-3" />
                          </a>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          );
        })}
      </nav>

      {/* Sidebar Footer with User Profile and Sign Out */}
      <div className="p-3 border-t border-border bg-surface/30 space-y-2 flex-shrink-0">
        {user && (
          <Link
            href="/dashboard/profile"
            onClick={handleLinkClick}
            className="block px-3 py-2 rounded-xl bg-surface/50 border border-border hover:border-primary/40 hover:bg-surface-hover transition-all space-y-0.5 group"
            title="Manage My Profile"
          >
            <div className="flex items-center justify-between">
              <p className="text-[10px] font-bold text-text-muted uppercase tracking-wider">
                Logged in as
              </p>
              <User className="w-3.5 h-3.5 text-text-muted group-hover:text-primary transition-colors" />
            </div>
            <p className="text-xs sm:text-sm font-bold text-text-primary group-hover:text-primary transition-colors truncate">
              {`${user.firstName} ${user.lastName}`}
            </p>
            <p className="text-[11px] text-primary font-semibold truncate flex items-center gap-1">
              <UserCheck className="w-3 h-3 flex-shrink-0" />
              <span className="truncate">{role?.replace("_", " ")}</span>
            </p>
          </Link>
        )}
        <button
          type="button"
          onClick={() => {
            handleLinkClick();
            logout();
          }}
          className="w-full flex items-center space-x-2.5 px-3 py-2 text-xs font-semibold text-error hover:bg-error/10 rounded-lg transition-all duration-150 cursor-pointer"
        >
          <LogOut className="w-4 h-4 flex-shrink-0" />
          <span>Sign Out</span>
        </button>
      </div>
    </div>
  );

  /**
   * Render the collapsed slim icon-rail navigation (Modeled after console.azaonline.in collapsed state).
   */
  const renderCollapsedContent = () => (
    <div className="flex flex-col h-full items-center select-none py-3">
      {/* Brand Mark with Expand Button */}
      <div className="h-12 flex items-center justify-center border-b border-border w-full flex-shrink-0 mb-3">
        <button
          type="button"
          onClick={toggleCollapse}
          className="p-2 rounded-xl hover:bg-surface-hover text-text-secondary hover:text-text-primary transition-colors cursor-pointer group"
          title="Expand sidebar"
          aria-label="Expand sidebar"
        >
          <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-sky-500 to-blue-600 border border-sky-400/40 flex items-center justify-center shadow-md shadow-sky-500/20 group-hover:scale-105 transition-transform">
            <span className="text-white font-black text-xs">Anan</span>
          </div>
        </button>
      </div>

      {/* Slim Column of Category Icons with Hover Flyout Popovers */}
      <nav className="flex-1 w-full space-y-3 px-2 overflow-y-auto flex flex-col items-center">
        {MENU_CATEGORIES.map((category) => {
          const visibleItems = category.items.filter(filterItem);
          if (visibleItems.length === 0) return null;

          const CategoryIcon = category.icon;
          const isCategoryActive = visibleItems.some(
            (item) => pathname === item.path || pathname.startsWith(`${item.path}/`)
          );

          return (
            <div key={category.id} className="relative group w-full flex justify-center">
              {/* Category Icon Trigger */}
              <button
                type="button"
                onClick={() => {
                  toggleCollapse();
                  toggleSection(category.id);
                }}
                className={`w-11 h-11 rounded-xl flex items-center justify-center transition-all duration-150 cursor-pointer ${
                  isCategoryActive
                    ? "bg-primary/20 text-primary border border-primary/30 shadow-sm shadow-primary/10"
                    : "text-text-secondary hover:text-text-primary hover:bg-surface-hover border border-transparent"
                }`}
                title={category.title}
                aria-label={category.title}
              >
                <CategoryIcon className="w-5 h-5 flex-shrink-0" />
              </button>

              {/* Hover Flyout Submenu Popover (Appears to right of slim rail) */}
              <div className="absolute left-full top-0 ml-3 hidden group-hover:flex flex-col z-50 w-56 bg-surface/95 backdrop-blur-md border border-border rounded-xl shadow-2xl p-2 animate-in fade-in zoom-in-95 duration-150 pointer-events-auto">
                <div className="px-3 py-1.5 text-xs font-bold text-text-primary border-b border-border/60 mb-1 flex items-center justify-between">
                  <span>{category.title}</span>
                  <span className="text-[10px] text-text-muted font-normal">
                    {visibleItems.length} items
                  </span>
                </div>
                <div className="space-y-0.5">
                  {visibleItems.map((item) => {
                    const ItemIcon = item.icon;
                    const isItemActive =
                      pathname === item.path || pathname.startsWith(`${item.path}/`);

                    return (
                      <Link
                        key={item.path}
                        href={item.path}
                        prefetch={true}
                        onMouseEnter={() => handleWarmLink(item.apiEndpoint)}
                        className={`flex items-center gap-2 min-w-0 px-2.5 py-1.5 rounded-lg text-xs font-medium transition-colors ${
                          isItemActive
                            ? "bg-primary/15 text-primary font-bold"
                            : "text-text-secondary hover:text-text-primary hover:bg-surface-hover"
                        }`}
                      >
                        <ItemIcon className="w-3.5 h-3.5 flex-shrink-0" />
                        <span className="truncate">{item.label}</span>
                      </Link>
                    );
                  })}
                </div>
              </div>
            </div>
          );
        })}
      </nav>

      {/* Slim Rail Footer */}
      <div className="w-full pt-3 border-t border-border flex flex-col items-center space-y-2 flex-shrink-0">
        <Link
          href="/dashboard/profile"
          className="w-10 h-10 rounded-xl flex items-center justify-center hover:bg-surface-hover text-text-muted hover:text-primary transition-colors"
          title={user ? `${user.firstName} ${user.lastName}` : "Profile"}
        >
          <User className="w-4 h-4" />
        </Link>
        <button
          type="button"
          onClick={logout}
          className="w-10 h-10 rounded-xl flex items-center justify-center hover:bg-error/15 text-error transition-colors cursor-pointer"
          title="Sign Out"
          aria-label="Sign Out"
        >
          <LogOut className="w-4 h-4" />
        </button>
      </div>
    </div>
  );

  return (
    <>
      {/* 1. Desktop Fixed Sidebar (Dynamic w-64 expanded vs w-20 collapsed) */}
      <aside
        className={`hidden md:flex glass border-r border-border flex-col h-screen fixed left-0 top-0 z-40 transition-all duration-300 ease-in-out ${
          isCollapsed ? "w-20" : "w-64"
        }`}
      >
        {isCollapsed ? renderCollapsedContent() : renderExpandedContent()}
      </aside>

      {/* 2. Mobile Drawer Backdrop Overlay */}
      <div
        className={`fixed inset-0 bg-black/70 backdrop-blur-sm z-40 transition-opacity duration-300 md:hidden ${
          isOpen ? "opacity-100 pointer-events-auto" : "opacity-0 pointer-events-none"
        }`}
        onClick={onClose}
        aria-hidden="true"
      />

      {/* 3. Mobile Sliding Drawer (Always full expanded view with close button) */}
      <aside
        className={`fixed inset-y-0 left-0 z-50 w-72 max-w-[85vw] bg-surface border-r border-border flex flex-col h-screen transform transition-transform duration-300 ease-in-out md:hidden shadow-2xl ${
          isOpen ? "translate-x-0" : "-translate-x-full"
        }`}
      >
        {/* Mobile Drawer Header with Close Button */}
        <div className="h-16 flex items-center justify-between px-5 border-b border-border flex-shrink-0">
          <Link
            href="/dashboard"
            onClick={handleLinkClick}
            className="flex items-center space-x-3"
          >
            <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-sky-500 to-blue-600 border border-sky-400/40 flex items-center justify-center shadow-md shadow-sky-500/20 flex-shrink-0">
              <span className="text-white font-black text-xs tracking-tighter select-none font-sans">
                Anan
              </span>
            </div>
            <span className="text-lg font-bold text-text-primary font-sans tracking-wide">
              Anan HMS
            </span>
          </Link>
          <button
            type="button"
            onClick={onClose}
            className="p-2 rounded-xl text-text-muted hover:text-text-primary hover:bg-surface-hover transition-colors cursor-pointer"
            aria-label="Close Navigation"
          >
            <X className="w-5 h-5" />
          </button>
        </div>
        {/* Accordion navigation content */}
        <div className="flex-1 overflow-y-auto">
          {renderExpandedContent()}
        </div>
      </aside>
    </>
  );
}
