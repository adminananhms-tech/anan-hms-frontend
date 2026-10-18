"use client";

import React, { useState, useEffect, useCallback, useMemo } from "react";
import { api } from "@/services/api-client";
import { useAuth } from "@/context/AuthContext";
import {
  UserRole,
  Permission,
  PermissionDefinition,
  PermissionScope,
  RolePermissionsResponse,
} from "@clinic-management/types";
import {
  ShieldCheck,
  Search,
  RotateCcw,
  Save,
  CheckCircle2,
  AlertTriangle,
  Loader2,
  Layers,
  ChevronDown,
  ChevronRight,
  CheckSquare,
  Square,
  Lock,
  Sliders,
} from "lucide-react";

const ROLE_OPTIONS = [
  { role: UserRole.DOCTOR, label: "Doctor", icon: "👨‍⚕️", description: "Clinical practitioners, consultation workflows, prescriptions & IPD" },
  { role: UserRole.RECEPTIONIST, label: "Receptionist", icon: "🛎️", description: "Front desk intake, appointment booking, queue management & billing" },
  { role: UserRole.LAB_STAFF, label: "Lab Staff", icon: "🧪", description: "Diagnostic technicians, sample collection & test reports" },
  { role: UserRole.CLINIC_ADMIN, label: "Clinic Admin", icon: "🏥", description: "Clinic owners & managers with full oversight and revenue control" },
  { role: UserRole.PATIENT, label: "Patient Portal", icon: "📱", description: "Self-service patient appointments, prescriptions & receipts" },
];

const ESSENTIAL_ADMIN_PERMS = [
  Permission.CLINIC_SETTINGS,
  Permission.CLINIC_SETTINGS_UPDATE,
  Permission.ROLES_PERMISSIONS_MANAGE,
  Permission.STAFF_VIEW,
  Permission.USER_MANAGE,
  Permission.DASHBOARD_VIEW,
];

export function RolesPermissionsManager() {
  const { role: currentSessionRole, refreshPermissions } = useAuth();
  const [selectedRole, setSelectedRole] = useState<UserRole>(UserRole.DOCTOR);
  
  // Catalog & Permissions State
  const [catalog, setCatalog] = useState<PermissionDefinition[]>([]);
  const [activePermissions, setActivePermissions] = useState<string[]>([]);
  const [activeScopes, setActiveScopes] = useState<Record<string, PermissionScope>>({});
  const [isCustomized, setIsCustomized] = useState(false);

  // UI State
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [isResetting, setIsResetting] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [filterType, setFilterType] = useState<string>("ALL");
  const [collapsedModules, setCollapsedModules] = useState<Record<string, boolean>>({});
  const [hasUnsavedChanges, setHasUnsavedChanges] = useState(false);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  // Fetch catalog once
  useEffect(() => {
    async function loadCatalog() {
      try {
        const res = await api.get<{ catalog: PermissionDefinition[]; modules: string[] }>("permissions/catalog");
        setCatalog(res.data.catalog || []);
      } catch (err) {
        console.error("Failed to load permissions catalog:", err);
      }
    }
    loadCatalog();
  }, []);

  // Fetch role permissions whenever selectedRole changes
  const loadRolePermissions = useCallback(async (role: UserRole) => {
    setIsLoading(true);
    setSuccessMsg(null);
    setErrorMsg(null);
    try {
      const res = await api.get<RolePermissionsResponse>(`permissions/roles/${role}`);
      setActivePermissions(res.data.permissions || []);
      setActiveScopes(res.data.scopes || {});
      setIsCustomized(res.data.isCustomized || false);
      setHasUnsavedChanges(false);
    } catch (err: unknown) {
      console.error("Failed to load role permissions:", err);
      setErrorMsg("Could not load permissions for this role.");
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    loadRolePermissions(selectedRole);
  }, [selectedRole, loadRolePermissions]);

  // Group catalog by module
  const groupedModules = useMemo(() => {
    const map = new Map<string, PermissionDefinition[]>();
    for (const item of catalog) {
      // Filter by search query
      const matchesSearch =
        !searchQuery ||
        item.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
        item.key.toLowerCase().includes(searchQuery.toLowerCase()) ||
        item.module.toLowerCase().includes(searchQuery.toLowerCase()) ||
        item.description.toLowerCase().includes(searchQuery.toLowerCase());

      // Filter by type
      const matchesType = filterType === "ALL" || item.type === filterType;

      if (matchesSearch && matchesType) {
        if (!map.has(item.module)) {
          map.set(item.module, []);
        }
        map.get(item.module)!.push(item);
      }
    }
    return map;
  }, [catalog, searchQuery, filterType]);

  // Toggle single permission
  const handleTogglePermission = (key: string) => {
    // Safety check for Clinic Admin essential permissions
    if (selectedRole === UserRole.CLINIC_ADMIN && ESSENTIAL_ADMIN_PERMS.includes(key as Permission)) {
      setErrorMsg("This essential governance permission cannot be disabled for Clinic Administrators.");
      return;
    }

    setHasUnsavedChanges(true);
    setActivePermissions((prev) => {
      if (prev.includes(key)) {
        return prev.filter((p) => p !== key);
      } else {
        return [...prev, key];
      }
    });
  };

  // Set permission scope (OWN vs ALL)
  const handleSetScope = (key: string, scope: PermissionScope) => {
    setHasUnsavedChanges(true);
    setActiveScopes((prev) => ({
      ...prev,
      [key]: scope,
    }));
  };

  // Toggle all permissions in a module
  const handleToggleModule = (moduleName: string, enable: boolean) => {
    const modulePerms = (catalog.filter((p) => p.module === moduleName) || []).map((p) => p.key as string);
    setHasUnsavedChanges(true);

    setActivePermissions((prev) => {
      if (enable) {
        const set = new Set([...prev, ...modulePerms]);
        return Array.from(set);
      } else {
        // Exclude essential permissions if editing clinic admin
        return prev.filter((p) => {
          if (selectedRole === UserRole.CLINIC_ADMIN && ESSENTIAL_ADMIN_PERMS.includes(p as Permission)) {
            return true;
          }
          return !modulePerms.includes(p);
        });
      }
    });
  };

  // Toggle accordion collapse
  const toggleCollapse = (moduleName: string) => {
    setCollapsedModules((prev) => ({
      ...prev,
      [moduleName]: !prev[moduleName],
    }));
  };

  // Save changes
  const handleSave = async () => {
    setIsSaving(true);
    setErrorMsg(null);
    setSuccessMsg(null);

    try {
      await api.put(`permissions/roles/${selectedRole}`, {
        permissions: activePermissions,
        scopes: activeScopes,
      });

      setSuccessMsg(`Permissions for role "${selectedRole}" saved successfully!`);
      setHasUnsavedChanges(false);
      setIsCustomized(true);

      // Refresh current session permissions if the acting user is on that role
      if (currentSessionRole === selectedRole) {
        await refreshPermissions();
      }
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "Failed to update role permissions.";
      setErrorMsg(msg);
    } finally {
      setIsSaving(false);
    }
  };

  // Reset to default
  const handleReset = async () => {
    if (!window.confirm(`Reset permissions for ${selectedRole} back to system defaults?`)) {
      return;
    }

    setIsResetting(true);
    setErrorMsg(null);
    setSuccessMsg(null);

    try {
      await api.post(`permissions/roles/${selectedRole}/reset`, {});
      await loadRolePermissions(selectedRole);
      setSuccessMsg(`Permissions for "${selectedRole}" restored to system defaults.`);
      setHasUnsavedChanges(false);

      if (currentSessionRole === selectedRole) {
        await refreshPermissions();
      }
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "Failed to reset permissions.";
      setErrorMsg(msg);
    } finally {
      setIsResetting(false);
    }
  };

  const enabledCount = activePermissions.length;
  const totalCount = catalog.length;

  return (
    <div className="space-y-6">
      {/* HEADER SECTION */}
      <div className="glass-card p-6 border border-border space-y-4">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="space-y-1">
            <h2 className="text-xl font-bold text-text-primary flex items-center gap-2">
              <ShieldCheck className="w-6 h-6 text-primary" />
              Centralized Roles & Permissions Matrix
            </h2>
            <p className="text-xs text-text-secondary">
              Configure fine-grained access control across screens, workflows, and clinical actions per role.
            </p>
          </div>

          <div className="flex items-center gap-3">
            <button
              onClick={handleReset}
              disabled={isResetting || isLoading}
              className="px-3 py-2 bg-surface hover:bg-surface-hover border border-border text-text-secondary rounded-lg text-xs font-semibold flex items-center gap-1.5 transition-colors disabled:opacity-50"
              title="Restore standard system default permissions for this role"
            >
              {isResetting ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <RotateCcw className="w-3.5 h-3.5" />}
              <span>Restore Defaults</span>
            </button>

            <button
              onClick={handleSave}
              disabled={isSaving || isLoading || !hasUnsavedChanges}
              className={`px-4 py-2 rounded-lg text-xs font-bold flex items-center gap-2 transition-all shadow-sm ${
                hasUnsavedChanges
                  ? "bg-primary text-white hover:bg-primary/90 ring-2 ring-primary/30"
                  : "bg-surface text-text-muted border border-border opacity-60 cursor-not-allowed"
              }`}
            >
              {isSaving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
              <span>Save Changes</span>
            </button>
          </div>
        </div>

        {/* ALERTS */}
        {successMsg && (
          <div className="p-3 bg-success/15 border border-success/30 rounded-lg text-xs text-success flex items-center gap-2 animate-fadeIn">
            <CheckCircle2 className="w-4 h-4 shrink-0" />
            <span>{successMsg}</span>
          </div>
        )}
        {errorMsg && (
          <div className="p-3 bg-error/15 border border-error/30 rounded-lg text-xs text-error flex items-center gap-2 animate-fadeIn">
            <AlertTriangle className="w-4 h-4 shrink-0" />
            <span>{errorMsg}</span>
          </div>
        )}

        {/* ROLE SELECTION TABS */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3 pt-2">
          {ROLE_OPTIONS.map((opt) => {
            const isSelected = selectedRole === opt.role;
            return (
              <button
                key={opt.role}
                onClick={() => {
                  if (hasUnsavedChanges) {
                    if (!window.confirm("You have unsaved changes. Discard and switch role?")) {
                      return;
                    }
                  }
                  setSelectedRole(opt.role);
                }}
                className={`p-3.5 rounded-xl border text-left transition-all duration-200 flex flex-col justify-between ${
                  isSelected
                    ? "bg-primary/15 border-primary shadow-sm ring-1 ring-primary/30"
                    : "bg-surface/50 border-border hover:bg-surface-hover hover:border-border-hover"
                }`}
              >
                <div className="flex items-center justify-between w-full">
                  <div className="flex items-center gap-2">
                    <span className="text-xl">{opt.icon}</span>
                    <span className={`text-sm font-bold ${isSelected ? "text-primary" : "text-text-primary"}`}>
                      {opt.label}
                    </span>
                  </div>
                  {isSelected && (
                    <span className="w-2 h-2 rounded-full bg-primary animate-pulse" />
                  )}
                </div>
                <p className="text-[11px] text-text-muted mt-2 line-clamp-2 leading-relaxed">
                  {opt.description}
                </p>
              </button>
            );
          })}
        </div>
      </div>

      {/* FILTER & STATS TOOLBAR */}
      <div className="glass-card p-4 border border-border flex flex-col md:flex-row items-center justify-between gap-4">
        {/* Search Input */}
        <div className="relative w-full md:w-80">
          <Search className="w-4 h-4 text-text-muted absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            placeholder="Search permissions or modules..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full !pl-11 pr-3 py-1.5 bg-background border border-border rounded-lg text-xs text-text-primary placeholder:text-text-muted focus:outline-none focus:border-primary"
          />
        </div>

        {/* Type Filter Pills */}
        <div className="flex items-center gap-1.5 flex-wrap w-full md:w-auto">
          <span className="text-[11px] font-semibold text-text-muted mr-1">Type:</span>
          {["ALL", "SCREEN", "ACTION", "MENU"].map((t) => (
            <button
              key={t}
              onClick={() => setFilterType(t)}
              className={`px-2.5 py-1 rounded-md text-[11px] font-medium transition-colors ${
                filterType === t
                  ? "bg-primary text-white"
                  : "bg-surface hover:bg-surface-hover text-text-secondary border border-border"
              }`}
            >
              {t}
            </button>
          ))}
        </div>

        {/* Status Counter */}
        <div className="flex items-center gap-2 text-xs text-text-secondary self-start md:self-center">
          <span className="px-2.5 py-1 bg-surface border border-border rounded-full font-mono text-[11px]">
            <strong className="text-primary">{enabledCount}</strong> / {totalCount} Enabled
          </span>
          {isCustomized ? (
            <span className="px-2 py-0.5 bg-secondary/15 text-secondary border border-secondary/30 rounded text-[10px] font-semibold">
              Clinic Custom
            </span>
          ) : (
            <span className="px-2 py-0.5 bg-surface text-text-muted border border-border rounded text-[10px] font-semibold">
              System Default
            </span>
          )}
        </div>
      </div>

      {/* LOADING STATE */}
      {isLoading && (
        <div className="p-12 glass-card border border-border flex flex-col items-center justify-center space-y-3">
          <Loader2 className="w-7 h-7 animate-spin text-primary" />
          <p className="text-xs text-text-secondary">Loading role permission matrix...</p>
        </div>
      )}

      {/* MODULE ACCORDIONS */}
      {!isLoading && (
        <div className="space-y-4">
          {Array.from(groupedModules.entries()).map(([moduleName, perms]) => {
            const isCollapsed = collapsedModules[moduleName];
            const moduleActiveCount = perms.filter((p) => activePermissions.includes(p.key as string)).length;

            return (
              <div
                key={moduleName}
                className="glass-card border border-border overflow-hidden transition-all duration-200 rounded-xl"
              >
                {/* Module Header Bar */}
                <div className="p-4 bg-surface/40 flex items-center justify-between border-b border-border/60">
                  <div
                    onClick={() => toggleCollapse(moduleName)}
                    className="flex items-center gap-3 cursor-pointer select-none flex-1"
                  >
                    <button className="text-text-muted hover:text-text-primary p-0.5">
                      {isCollapsed ? <ChevronRight className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
                    </button>
                    <div className="flex items-center gap-2">
                      <Layers className="w-4 h-4 text-primary" />
                      <h3 className="text-sm font-bold text-text-primary">{moduleName}</h3>
                      <span className="text-[11px] font-mono px-2 py-0.5 bg-surface border border-border rounded-full text-text-secondary">
                        {moduleActiveCount} / {perms.length}
                      </span>
                    </div>
                  </div>

                  {/* Module Bulk Actions */}
                  <div className="flex items-center gap-2">
                    <button
                      onClick={() => handleToggleModule(moduleName, true)}
                      className="px-2 py-1 bg-surface hover:bg-surface-hover border border-border rounded text-[10px] font-semibold text-text-secondary hover:text-text-primary transition-colors"
                    >
                      Enable All
                    </button>
                    <button
                      onClick={() => handleToggleModule(moduleName, false)}
                      className="px-2 py-1 bg-surface hover:bg-surface-hover border border-border rounded text-[10px] font-semibold text-text-secondary hover:text-text-primary transition-colors"
                    >
                      Disable All
                    </button>
                  </div>
                </div>

                {/* Permissions Grid */}
                {!isCollapsed && (
                  <div className="p-4 grid grid-cols-1 md:grid-cols-2 gap-3 bg-background/50">
                    {perms.map((perm) => {
                      const isEnabled = activePermissions.includes(perm.key as string);
                      const isEssential =
                        selectedRole === UserRole.CLINIC_ADMIN &&
                        ESSENTIAL_ADMIN_PERMS.includes(perm.key as Permission);
                      const currentScope = activeScopes[perm.key as string] || "ALL";

                      let typeBadgeColor = "bg-primary/10 text-primary border-primary/20";
                      if (perm.type === "SCREEN") typeBadgeColor = "bg-blue-500/10 text-blue-400 border-blue-500/20";
                      if (perm.type === "ACTION") typeBadgeColor = "bg-emerald-500/10 text-emerald-400 border-emerald-500/20";
                      if (perm.type === "MENU") typeBadgeColor = "bg-purple-500/10 text-purple-400 border-purple-500/20";

                      return (
                        <div
                          key={perm.key}
                          onClick={() => !isEssential && handleTogglePermission(perm.key as string)}
                          className={`p-3.5 rounded-lg border transition-all duration-150 flex flex-col justify-between select-none ${
                            isEssential
                              ? "bg-surface/60 border-border cursor-default opacity-85"
                              : isEnabled
                              ? "bg-primary/5 border-primary/40 hover:border-primary cursor-pointer"
                              : "bg-surface/30 border-border/70 hover:border-border hover:bg-surface/50 cursor-pointer opacity-70"
                          }`}
                        >
                          <div className="flex items-start justify-between gap-3">
                            <div className="space-y-1">
                              <div className="flex items-center gap-2 flex-wrap">
                                <span className={`text-xs font-bold ${isEnabled ? "text-text-primary" : "text-text-secondary"}`}>
                                  {perm.name}
                                </span>
                                <span className={`text-[9px] uppercase px-1.5 py-0.5 rounded border font-semibold ${typeBadgeColor}`}>
                                  {perm.type}
                                </span>
                                {isEssential && (
                                  <span className="text-[9px] bg-amber-500/10 text-amber-400 border border-amber-500/20 px-1.5 py-0.5 rounded flex items-center gap-1 font-semibold">
                                    <Lock className="w-2.5 h-2.5" /> Essential Admin
                                  </span>
                                )}
                              </div>
                              <p className="text-[11px] text-text-muted leading-relaxed">
                                {perm.description}
                              </p>
                              <div className="text-[9px] font-mono text-text-muted/70">
                                {perm.key}
                              </div>
                            </div>

                            {/* Checkbox Switch */}
                            <div className="shrink-0 mt-0.5">
                              {isEnabled ? (
                                <CheckSquare className="w-5 h-5 text-primary" />
                              ) : (
                                <Square className="w-5 h-5 text-text-muted" />
                              )}
                            </div>
                          </div>

                          {/* Data Scope Config (if supported and enabled) */}
                          {perm.supportsScope && isEnabled && (
                            <div
                              onClick={(e) => e.stopPropagation()}
                              className="mt-3 pt-2.5 border-t border-border/50 flex items-center justify-between text-[11px]"
                            >
                              <span className="text-text-muted font-medium flex items-center gap-1">
                                <Sliders className="w-3 h-3 text-secondary" /> Data Scope:
                              </span>
                              <select
                                value={currentScope}
                                onChange={(e) => handleSetScope(perm.key as string, e.target.value as PermissionScope)}
                                className="bg-background border border-border rounded px-2 py-0.5 text-xs text-text-primary focus:outline-none focus:border-primary cursor-pointer font-medium"
                              >
                                <option value="ALL">🏥 View All Clinic Records</option>
                                <option value="OWN">👤 View Own Assigned Only</option>
                              </select>
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
