/**
 * File: frontend/src/components/settings/RolesPermissionsManager.tsx
 *
 * Purpose:
 * Renders the clinical "Menu Access" matrix interface allowing clinic administrators
 * to configure fine-grained role-based access control across all modules, submenus,
 * and individual action verbs (Edit, Add, View, Delete, Export, Select All).
 *
 * Why this file exists:
 * Healthcare SaaS platforms require strict separation of duties (SoD) to safeguard patient
 * confidentiality (HIPAA / DISHA / ABDM). This component provides a clean, standardized
 * 6-column matrix layout ("Edit | Add | View | Delete | Export | Select All") matching the exact
 * enterprise access control table specification, with accordion grouping and master checkboxes.
 *
 * Important:
 * - Essential governance permissions (e.g. CLINIC_SETTINGS, ROLES_PERMISSIONS_MANAGE) are locked
 *   for Clinic Administrators to prevent accidental self-lockout.
 * - Updates are persisted via `PUT /permissions/roles/:role` and immediately sync with the active session.
 *
 * Related features:
 * - User Role Governance & Staff Onboarding (/users, /dashboard/settings)
 * - Navigation menu filtering based on user session permissions
 * - ABDM, Inpatient (IPD), Laboratory, Pharmacy, and Financial Billing screens
 */

"use client";

import React, { useState, useEffect, useCallback, useMemo } from "react";
import { api } from "@/services/api-client";
import { useAuth } from "@/context/AuthContext";
import {
  UserRole,
  Permission,
  PermissionScope,
  RolePermissionsResponse,
} from "@clinic-management/types";
import {
  Search,
  RotateCcw,
  CheckCircle2,
  AlertTriangle,
  Loader2,
  ChevronDown,
  ChevronUp,
  Lock,
  SlidersHorizontal,
} from "lucide-react";

/**
 * Interface representing a submenu / feature row in the Menu Access Matrix.
 */
interface MenuFeatureRow {
  id: string;
  name: string;
  description?: string;
  actions: {
    edit?: Permission | string;
    add?: Permission | string;
    view?: Permission | string;
    delete?: Permission | string;
    export?: Permission | string;
  };
  supportsScope?: boolean;
}

/**
 * Interface representing a parent module/accordion grouping.
 */
interface MenuModuleGroup {
  id: string;
  name: string;
  defaultExpanded?: boolean;
  features: MenuFeatureRow[];
}

/**
 * Comprehensive Menu Access Hierarchy definition mapping enterprise clinical modules
 * to the 5 standardized action columns: Edit, Add, View, Delete, Export.
 */
const MENU_ACCESS_SCHEMA: MenuModuleGroup[] = [
  {
    id: "admin",
    name: "Admin",
    defaultExpanded: false,
    features: [
      {
        id: "clinic_settings",
        name: "Clinic Profile & General Settings",
        description: "Clinic operating hours, letterhead, OPD consultation fees and clinic branding",
        actions: {
          edit: Permission.CLINIC_SETTINGS_UPDATE,
          add: Permission.CLINIC_SETTINGS_UPDATE,
          view: Permission.CLINIC_SETTINGS,
          delete: Permission.CLINIC_SETTINGS_UPDATE,
          export: Permission.REPORT_EXPORT,
        },
      },
      {
        id: "staff_management",
        name: "Staff & User Directory",
        description: "Employee onboarding, provider credentials, and system user accounts",
        actions: {
          edit: Permission.STAFF_UPDATE,
          add: Permission.STAFF_INVITE,
          view: Permission.STAFF_VIEW,
          delete: Permission.STAFF_DEACTIVATE,
          export: Permission.REPORT_EXPORT,
        },
      },
      {
        id: "roles_permissions",
        name: "Roles & Permission Access Control",
        description: "Configuring fine-grained role privileges and screen authorization matrices",
        actions: {
          edit: Permission.ROLES_PERMISSIONS_MANAGE,
          add: Permission.ROLES_PERMISSIONS_MANAGE,
          view: Permission.ROLES_PERMISSIONS_VIEW,
          delete: Permission.ROLES_PERMISSIONS_MANAGE,
          export: Permission.REPORT_EXPORT,
        },
      },
      {
        id: "audit_compliance",
        name: "Audit Trail & Compliance Logs",
        description: "Immutable activity tracking, data modification history, and security events",
        actions: {
          edit: Permission.SECURITY_MANAGE,
          add: Permission.SECURITY_MANAGE,
          view: Permission.AUDIT_LOG_VIEW,
          delete: Permission.SECURITY_MANAGE,
          export: Permission.AUDIT_LOG_EXPORT,
        },
      },
      {
        id: "revenue_control",
        name: "Revenue Leakage & Audit Rules",
        description: "Unbilled consultations, unauthorized discounts, and billing discrepancy resolution",
        actions: {
          edit: Permission.REVENUE_AUDIT_RESOLVE,
          add: Permission.REVENUE_AUDIT_MANAGE,
          view: Permission.REVENUE_AUDIT_VIEW,
          delete: Permission.REVENUE_AUDIT_MANAGE,
          export: Permission.REPORT_EXPORT,
        },
      },
    ],
  },
  {
    id: "menu_navigation",
    name: "Menu",
    defaultExpanded: false,
    features: [
      {
        id: "dashboard_overview",
        name: "Executive Clinical Dashboard",
        description: "Real-time clinic overview, footfall trends, and departmental metrics",
        actions: {
          edit: Permission.DASHBOARD_KPIS_VIEW,
          add: Permission.DASHBOARD_KPIS_VIEW,
          view: Permission.DASHBOARD_VIEW,
          delete: Permission.DASHBOARD_VIEW,
          export: Permission.REPORT_EXPORT,
        },
      },
      {
        id: "live_queue_monitor",
        name: "Live OPD Queue Monitor",
        description: "Waiting room patient token display, token announcement, and priority calling",
        actions: {
          edit: Permission.QUEUE_STATUS_UPDATE,
          add: Permission.QUEUE_CALL_TOKEN,
          view: Permission.QUEUE_VIEW,
          delete: Permission.QUEUE_SKIP_TOKEN,
          export: Permission.REPORT_EXPORT,
        },
      },
      {
        id: "broadcast_notifications",
        name: "Broadcast Alerts & Notifications",
        description: "Emergency announcements, clinical updates, and staff roster alerts",
        actions: {
          edit: Permission.NOTIFICATION_MANAGE,
          add: Permission.NOTIFICATION_MANAGE,
          view: Permission.NOTIFICATION_VIEW,
          delete: Permission.NOTIFICATION_MANAGE,
          export: Permission.REPORT_EXPORT,
        },
      },
    ],
  },
  {
    id: "patient_care",
    name: "Patient Care & Appointments",
    defaultExpanded: true,
    features: [
      {
        id: "patient_registry",
        name: "Patient Directory & Demographics",
        description: "Patient registration, demographic records, emergency contacts, and insurance tags",
        actions: {
          edit: Permission.PATIENT_UPDATE,
          add: Permission.PATIENT_CREATE,
          view: Permission.PATIENT_VIEW,
          delete: Permission.PATIENT_DELETE,
          export: Permission.PATIENT_EXPORT,
        },
        supportsScope: true,
      },
      {
        id: "patient_documents",
        name: "Patient Clinical Documents & Uploads",
        description: "Past medical histories, scanned lab slips, ID proofs, and clinical attachments",
        actions: {
          edit: Permission.PATIENT_UPDATE,
          add: Permission.PATIENT_DOCUMENTS_UPLOAD,
          view: Permission.PATIENT_DOCUMENTS_VIEW,
          delete: Permission.PATIENT_DELETE,
          export: Permission.PATIENT_EXPORT,
        },
      },
      {
        id: "appointment_calendar",
        name: "Appointments Calendar & Slot Booking",
        description: "Doctor schedules, slot allocation, reschedule requests, and cancellations",
        actions: {
          edit: Permission.APPOINTMENT_UPDATE,
          add: Permission.APPOINTMENT_CREATE,
          view: Permission.APPOINTMENT_VIEW,
          delete: Permission.APPOINTMENT_CANCEL,
          export: Permission.REPORT_EXPORT,
        },
        supportsScope: true,
      },
      {
        id: "opd_checkin_intake",
        name: "Walk-in Arrival & Queue Check-in",
        description: "Front-desk check-in, token generation, and triage arrival marking",
        actions: {
          edit: Permission.QUEUE_STATUS_UPDATE,
          add: Permission.APPOINTMENT_CHECKIN,
          view: Permission.QUEUE_VIEW,
          delete: Permission.QUEUE_SKIP_TOKEN,
          export: Permission.REPORT_EXPORT,
        },
      },
    ],
  },
  {
    id: "clinical_ehr",
    name: "Clinical Consultations & EHR",
    defaultExpanded: true,
    features: [
      {
        id: "medical_consultations",
        name: "Consultations & EHR Examination Charts",
        description: "Doctor consultation desk, chief complaints, ICD-10 diagnosis codes, and vitals",
        actions: {
          edit: Permission.CONSULTATION_UPDATE,
          add: Permission.CONSULTATION_CREATE,
          view: Permission.CONSULTATION_VIEW,
          delete: Permission.CONSULTATION_FINALIZE,
          export: Permission.FHIR_BUNDLE_EXPORT,
        },
        supportsScope: true,
      },
      {
        id: "eprescriptions",
        name: "E-Prescriptions & Medication Orders",
        description: "Digital prescription writing, dosage calculation, and Rx slip printing",
        actions: {
          edit: Permission.PRESCRIPTION_CREATE,
          add: Permission.PRESCRIPTION_CREATE,
          view: Permission.PRESCRIPTION_VIEW,
          delete: Permission.PRESCRIPTION_CANCEL,
          export: Permission.PRESCRIPTION_PRINT,
        },
      },
      {
        id: "followup_recall",
        name: "Follow-up Recall & Care Tracker",
        description: "Automated recall date scheduling, chronic care follow-ups, and SMS reminders",
        actions: {
          edit: Permission.FOLLOWUP_UPDATE,
          add: Permission.FOLLOWUP_UPDATE,
          view: Permission.FOLLOWUP_VIEW,
          delete: Permission.FOLLOWUP_UPDATE,
          export: Permission.REPORT_EXPORT,
        },
      },
      {
        id: "abdm_gateway",
        name: "ABDM Health Records & ABHA Exchange",
        description: "ABHA creation, OTP verification, consent management, and FHIR export",
        actions: {
          edit: Permission.ABDM_LINK_MANAGE,
          add: Permission.ABDM_LINK_MANAGE,
          view: Permission.ABDM_PROFILE_VIEW,
          delete: Permission.ABDM_LINK_MANAGE,
          export: Permission.FHIR_BUNDLE_EXPORT,
        },
      },
    ],
  },
  {
    id: "diagnostics_lab",
    name: "Diagnostic Laboratory",
    defaultExpanded: false,
    features: [
      {
        id: "lab_orders",
        name: "Lab Investigations & Test Orders",
        description: "Doctor lab requisitions, test requisition slips, and order status tracking",
        actions: {
          edit: Permission.LAB_UPDATE,
          add: Permission.LAB_CREATE,
          view: Permission.LAB_VIEW,
          delete: Permission.LAB_CATALOG_MANAGE,
          export: Permission.LAB_PUBLISH_REPORT,
        },
      },
      {
        id: "specimen_collection",
        name: "Specimen & Sample Collection Barcodes",
        description: "Phlebotomy desk, blood/urine sample collection logs, and vial barcodes",
        actions: {
          edit: Permission.LAB_COLLECT_SAMPLE,
          add: Permission.LAB_COLLECT_SAMPLE,
          view: Permission.LAB_VIEW,
          delete: Permission.LAB_CATALOG_MANAGE,
          export: Permission.LAB_PUBLISH_REPORT,
        },
      },
      {
        id: "lab_results_entry",
        name: "Test Parameter Results & Authorization",
        description: "Entering quantitative lab observations, biological reference ranges, and doctor sign-off",
        actions: {
          edit: Permission.LAB_ENTER_RESULTS,
          add: Permission.LAB_ENTER_RESULTS,
          view: Permission.LAB_VIEW,
          delete: Permission.LAB_CATALOG_MANAGE,
          export: Permission.LAB_PUBLISH_REPORT,
        },
      },
      {
        id: "lab_tariff_catalog",
        name: "Diagnostic Tariff Catalog & Rates",
        description: "Configuring pathology and radiology test tariffs, turnaround times, and sample types",
        actions: {
          edit: Permission.LAB_CATALOG_MANAGE,
          add: Permission.LAB_CATALOG_MANAGE,
          view: Permission.LAB_VIEW,
          delete: Permission.LAB_CATALOG_MANAGE,
          export: Permission.REPORT_EXPORT,
        },
      },
    ],
  },
  {
    id: "billing_finance",
    name: "Billing & Finance",
    defaultExpanded: false,
    features: [
      {
        id: "invoices_billing",
        name: "Billing & GST Tax Invoices",
        description: "Generating itemized clinic invoices, service tariffs, and print thermal slips",
        actions: {
          edit: Permission.INVOICE_UPDATE,
          add: Permission.INVOICE_CREATE,
          view: Permission.INVOICE_VIEW,
          delete: Permission.INVOICE_CANCEL,
          export: Permission.INVOICE_PRINT,
        },
      },
      {
        id: "payment_receipts",
        name: "Payment Collections & Cash Desk",
        description: "Recording cash, card, UPI, and split payment settlements with receipts",
        actions: {
          edit: Permission.PAYMENT_REFUND,
          add: Permission.PAYMENT_CREATE,
          view: Permission.PAYMENT_VIEW,
          delete: Permission.PAYMENT_CANCEL,
          export: Permission.INVOICE_PRINT,
        },
      },
      {
        id: "discounts_concessions",
        name: "Discounts & Fee Waivers",
        description: "Applying authorized percentage or fixed clinical fee concessions",
        actions: {
          edit: Permission.INVOICE_DISCOUNT_APPLY,
          add: Permission.INVOICE_DISCOUNT_APPLY,
          view: Permission.INVOICE_VIEW,
          delete: Permission.INVOICE_CANCEL,
          export: Permission.INVOICE_PRINT,
        },
      },
      {
        id: "refunds_reversals",
        name: "Refunds & Ledger Reversals",
        description: "Processing customer refunds, credit notes, and voiding erroneous receipts",
        actions: {
          edit: Permission.PAYMENT_REFUND,
          add: Permission.PAYMENT_REFUND,
          view: Permission.PAYMENT_VIEW,
          delete: Permission.PAYMENT_CANCEL,
          export: Permission.REPORT_EXPORT,
        },
      },
      {
        id: "insurance_tpa",
        name: "Insurance Claims & TPA Settlements",
        description: "Health insurance pre-authorization, claim filing, and reimbursement reconciliation",
        actions: {
          edit: Permission.INSURANCE_CLAIM_MANAGE,
          add: Permission.INSURANCE_CLAIM_MANAGE,
          view: Permission.INSURANCE_VIEW,
          delete: Permission.INSURANCE_SETTLEMENT,
          export: Permission.REPORT_EXPORT,
        },
      },
    ],
  },
  {
    id: "pharmacy_stock",
    name: "Hospital Pharmacy & Stock",
    defaultExpanded: false,
    features: [
      {
        id: "pharmacy_inventory",
        name: "Medication Stock & Batch Inventory",
        description: "Tracking batch numbers, expiry alerts, reorder thresholds, and stock transfers",
        actions: {
          edit: Permission.PHARMACY_INVENTORY_MANAGE,
          add: Permission.PHARMACY_INVENTORY_MANAGE,
          view: Permission.PHARMACY_VIEW,
          delete: Permission.PHARMACY_INVENTORY_MANAGE,
          export: Permission.REPORT_EXPORT,
        },
      },
      {
        id: "pharmacy_dispense",
        name: "FEFO Medication Dispensing",
        description: "Dispensing medicines against electronic prescriptions with automatic batch deductions",
        actions: {
          edit: Permission.PHARMACY_DISPENSE,
          add: Permission.PHARMACY_DISPENSE,
          view: Permission.PHARMACY_VIEW,
          delete: Permission.PHARMACY_DISPENSE,
          export: Permission.INVOICE_PRINT,
        },
      },
      {
        id: "pharmacy_vendors",
        name: "Suppliers & Inward Purchase Orders",
        description: "Managing pharmaceutical distributor ledgers, purchase orders, and goods receipts",
        actions: {
          edit: Permission.PHARMACY_PURCHASE_ORDER,
          add: Permission.PHARMACY_PURCHASE_ORDER,
          view: Permission.PHARMACY_VIEW,
          delete: Permission.PHARMACY_PURCHASE_ORDER,
          export: Permission.REPORT_EXPORT,
        },
      },
    ],
  },
  {
    id: "ipd_nursing_ot",
    name: "Inpatient (IPD), Nursing & OT",
    defaultExpanded: false,
    features: [
      {
        id: "ipd_admissions",
        name: "Inpatient (IPD) Admissions & Bed Map",
        description: "Managing ward bed occupancy, patient admissions, and room transfers",
        actions: {
          edit: Permission.IPD_BED_ASSIGN,
          add: Permission.IPD_ADMIT,
          view: Permission.IPD_VIEW,
          delete: Permission.IPD_DISCHARGE,
          export: Permission.REPORT_EXPORT,
        },
      },
      {
        id: "nursing_mar",
        name: "Nursing MAR & Clinical Vitals Curves",
        description: "Bedside medication administration record (MAR) sign-offs and TPR charting",
        actions: {
          edit: Permission.NURSE_MAR_ADMINISTER,
          add: Permission.IPD_DAILY_LOG,
          view: Permission.NURSE_MAR_VIEW,
          delete: Permission.NURSE_HANDOVER,
          export: Permission.REPORT_EXPORT,
        },
      },
      {
        id: "nurse_handover",
        name: "Nurse Shift Handover Notes (SBAR)",
        description: "Structured Situation-Background-Assessment-Recommendation shift notes",
        actions: {
          edit: Permission.NURSE_HANDOVER,
          add: Permission.NURSE_HANDOVER,
          view: Permission.NURSE_MAR_VIEW,
          delete: Permission.NURSE_HANDOVER,
          export: Permission.REPORT_EXPORT,
        },
      },
      {
        id: "ot_surgeries",
        name: "Operation Theatre (OT) Surgeries",
        description: "Surgical case scheduling, surgical safety checklists, and post-op notes",
        actions: {
          edit: Permission.OT_SURGERY_RECORD,
          add: Permission.OT_SCHEDULE_MANAGE,
          view: Permission.OT_VIEW,
          delete: Permission.OT_SCHEDULE_MANAGE,
          export: Permission.REPORT_EXPORT,
        },
      },
      {
        id: "emergency_triage",
        name: "Emergency Triage & MLC Cases",
        description: "Red/Yellow/Green trauma triage sorting and medico-legal case documentation",
        actions: {
          edit: Permission.EMERGENCY_MLC_MANAGE,
          add: Permission.EMERGENCY_TRIAGE_CREATE,
          view: Permission.EMERGENCY_VIEW,
          delete: Permission.EMERGENCY_MLC_MANAGE,
          export: Permission.REPORT_EXPORT,
        },
      },
    ],
  },
  {
    id: "reports_analytics",
    name: "Reports & Analytics",
    defaultExpanded: false,
    features: [
      {
        id: "financial_reports",
        name: "Revenue Curves & Financial Summaries",
        description: "Daily collections, doctor payout splits, departmental revenue, and tax reports",
        actions: {
          edit: Permission.REPORT_VIEW,
          add: Permission.DASHBOARD_KPIS_VIEW,
          view: Permission.REPORT_VIEW,
          delete: Permission.REPORT_VIEW,
          export: Permission.REPORT_EXPORT,
        },
      },
      {
        id: "clinical_footfall_reports",
        name: "OPD Footfall & Doctor Productivity",
        description: "Patient turnaround times, consultation counts, and appointment cancellation ratios",
        actions: {
          edit: Permission.REPORT_VIEW,
          add: Permission.REPORT_VIEW,
          view: Permission.REPORT_VIEW,
          delete: Permission.REPORT_VIEW,
          export: Permission.REPORT_EXPORT,
        },
      },
    ],
  },
];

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

/**
 * Component: RolesPermissionsManager
 *
 * Why:
 * Implements the centralized Menu Access matrix requested by clinic administrators,
 * rendering the exact 6-column matrix layout ("Edit | Add | View | Delete | Export | Select All")
 * with collapsible module accordions and top-right "Update" action.
 */
export function RolesPermissionsManager() {
  const { role: currentSessionRole, refreshPermissions } = useAuth();
  const [selectedRole, setSelectedRole] = useState<UserRole>(UserRole.DOCTOR);

  // Permissions state
  const [activePermissions, setActivePermissions] = useState<string[]>([]);
  const [activeScopes, setActiveScopes] = useState<Record<string, PermissionScope>>({});
  const [isCustomized, setIsCustomized] = useState(false);

  // UI state
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [isResetting, setIsResetting] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [collapsedModules, setCollapsedModules] = useState<Record<string, boolean>>(() => {
    // Initial collapse state based on schema
    const initial: Record<string, boolean> = {};
    for (const group of MENU_ACCESS_SCHEMA) {
      initial[group.id] = !group.defaultExpanded;
    }
    return initial;
  });
  const [hasUnsavedChanges, setHasUnsavedChanges] = useState(false);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  /**
   * Function: loadRolePermissions
   *
   * Why:
   * Retrieves active permissions and data scopes for the selected role from the backend API.
   *
   * Business rule:
   * Loads custom clinic overrides if present; falls back to default role permission catalog.
   */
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

  /**
   * Function: handleTogglePermission
   *
   * Why:
   * Toggles an individual permission key on or off in the role's active permission set.
   *
   * Constraints:
   * Essential governance permissions cannot be removed from CLINIC_ADMIN to prevent lockouts.
   */
  const handleTogglePermission = (permissionKey?: string) => {
    if (!permissionKey) return;

    // Safety guard against disabling essential governance permissions for Clinic Admin
    if (selectedRole === UserRole.CLINIC_ADMIN && ESSENTIAL_ADMIN_PERMS.includes(permissionKey as Permission)) {
      setErrorMsg("This essential governance permission cannot be disabled for Clinic Administrators.");
      return;
    }

    setHasUnsavedChanges(true);
    setActivePermissions((prev) => {
      if (prev.includes(permissionKey)) {
        return prev.filter((p) => p !== permissionKey);
      } else {
        return [...prev, permissionKey];
      }
    });
  };

  /**
   * Helper: isActionActive
   * Checks whether a specific permission key is active.
   */
  const isActionActive = (permissionKey?: string): boolean => {
    if (!permissionKey) return false;
    return activePermissions.includes(permissionKey);
  };

  /**
   * Helper: getRowPermissions
   * Returns all non-empty permission keys defined for a given feature row.
   */
  const getRowPermissions = useCallback((feature: MenuFeatureRow): string[] => {
    const list: string[] = [];
    if (feature.actions.edit) list.push(feature.actions.edit);
    if (feature.actions.add) list.push(feature.actions.add);
    if (feature.actions.view) list.push(feature.actions.view);
    if (feature.actions.delete) list.push(feature.actions.delete);
    if (feature.actions.export) list.push(feature.actions.export);
    return list;
  }, []);

  /**
   * Helper: isRowFullyChecked
   * Checks whether all available action permissions in a feature row are active.
   */
  const isRowFullyChecked = useCallback(
    (feature: MenuFeatureRow): boolean => {
      const perms = getRowPermissions(feature);
      if (perms.length === 0) return false;
      return perms.every((p) => activePermissions.includes(p));
    },
    [activePermissions, getRowPermissions]
  );

  /**
   * Function: handleToggleRow
   *
   * Why:
   * Enables or disables all action permissions for a specific submenu / feature row ("Select All" column).
   */
  const handleToggleRow = (feature: MenuFeatureRow) => {
    const perms = getRowPermissions(feature);
    if (perms.length === 0) return;

    const allChecked = isRowFullyChecked(feature);
    setHasUnsavedChanges(true);

    setActivePermissions((prev) => {
      if (allChecked) {
        // Uncheck all row permissions (except essential admin perms)
        return prev.filter((p) => {
          if (selectedRole === UserRole.CLINIC_ADMIN && ESSENTIAL_ADMIN_PERMS.includes(p as Permission)) {
            return true;
          }
          return !perms.includes(p);
        });
      } else {
        // Check all row permissions
        const next = new Set([...prev, ...perms]);
        return Array.from(next);
      }
    });
  };

  /**
   * Helper: getModulePermissions
   * Returns all permission keys across all features within a module group.
   */
  const getModulePermissions = useCallback(
    (group: MenuModuleGroup): string[] => {
      const set = new Set<string>();
      for (const feat of group.features) {
        for (const p of getRowPermissions(feat)) {
          set.add(p);
        }
      }
      return Array.from(set);
    },
    [getRowPermissions]
  );

  /**
   * Helper: isModuleFullyChecked
   * Checks whether all permissions within a module group are currently active.
   */
  const isModuleFullyChecked = useCallback(
    (group: MenuModuleGroup): boolean => {
      const perms = getModulePermissions(group);
      if (perms.length === 0) return false;
      return perms.every((p) => activePermissions.includes(p));
    },
    [activePermissions, getModulePermissions]
  );

  /**
   * Function: handleToggleModule
   *
   * Why:
   * Enables or disables all permissions for all features within a module group at once.
   */
  const handleToggleModule = (group: MenuModuleGroup) => {
    const perms = getModulePermissions(group);
    if (perms.length === 0) return;

    const allChecked = isModuleFullyChecked(group);
    setHasUnsavedChanges(true);

    setActivePermissions((prev) => {
      if (allChecked) {
        // Uncheck all permissions in this module
        return prev.filter((p) => {
          if (selectedRole === UserRole.CLINIC_ADMIN && ESSENTIAL_ADMIN_PERMS.includes(p as Permission)) {
            return true;
          }
          return !perms.includes(p);
        });
      } else {
        // Check all permissions in this module
        const next = new Set([...prev, ...perms]);
        return Array.from(next);
      }
    });
  };

  /**
   * Function: toggleCollapse
   * Expands or collapses a module accordion section.
   */
  const toggleCollapse = (groupId: string) => {
    setCollapsedModules((prev) => ({
      ...prev,
      [groupId]: !prev[groupId],
    }));
  };

  /**
   * Function: handleSetScope
   * Updates clinical data scope (OWN vs ALL) for permissions that support scoping.
   */
  const handleSetScope = (permissionKey: string, scope: PermissionScope) => {
    setHasUnsavedChanges(true);
    setActiveScopes((prev) => ({
      ...prev,
      [permissionKey]: scope,
    }));
  };

  /**
   * Function: handleSave
   *
   * Why:
   * Persists all configured menu access permissions and scopes to the backend database.
   *
   * Business rule:
   * Updates current session immediately if editing the logged-in administrator's active role.
   */
  const handleSave = async () => {
    setIsSaving(true);
    setErrorMsg(null);
    setSuccessMsg(null);

    try {
      await api.put(`permissions/roles/${selectedRole}`, {
        permissions: activePermissions,
        scopes: activeScopes,
      });

      setSuccessMsg(`Menu Access permissions for "${selectedRole}" updated successfully!`);
      setHasUnsavedChanges(false);
      setIsCustomized(true);

      // Refresh current user permissions if editing self role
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

  /**
   * Function: handleReset
   *
   * Why:
   * Restores system default permissions for the selected role.
   *
   * WARNING: Destructive action. Replaces clinic custom overrides with factory defaults.
   */
  const handleReset = async () => {
    if (!window.confirm(`Reset Menu Access permissions for "${selectedRole}" back to system defaults?`)) {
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

  // Filter modules and features by search query
  const filteredSchema = useMemo(() => {
    if (!searchQuery.trim()) return MENU_ACCESS_SCHEMA;

    const q = searchQuery.toLowerCase();
    return MENU_ACCESS_SCHEMA.map((group) => {
      const groupMatches = group.name.toLowerCase().includes(q);
      const filteredFeatures = group.features.filter(
        (f) =>
          f.name.toLowerCase().includes(q) ||
          (f.description && f.description.toLowerCase().includes(q))
      );
      if (groupMatches || filteredFeatures.length > 0) {
        return {
          ...group,
          features: groupMatches ? group.features : filteredFeatures,
        };
      }
      return null;
    }).filter(Boolean) as MenuModuleGroup[];
  }, [searchQuery]);

  return (
    <div className="space-y-6">
      {/* TOP HEADER SECTION */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-2 border-b border-slate-200 dark:border-slate-800">
        <div className="space-y-1">
          <h1 className="text-2xl font-bold text-slate-800 dark:text-slate-100 tracking-tight">
            Menu Access
          </h1>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Define menu visibility and granular operation privileges (Edit, Add, View, Delete, Export) per user role.
          </p>
        </div>

        <div className="flex items-center gap-3">
          <button
            onClick={handleReset}
            disabled={isResetting || isLoading}
            className="px-3 py-2 bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-300 rounded-md text-xs font-semibold flex items-center gap-1.5 transition-colors disabled:opacity-50"
            title="Restore standard system default permissions for this role"
          >
            {isResetting ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <RotateCcw className="w-3.5 h-3.5" />}
            <span>Restore Defaults</span>
          </button>

          {/* Primary Update Button matching reference screenshot */}
          <button
            onClick={handleSave}
            disabled={isSaving || isLoading}
            className="px-7 py-2 bg-[#c2410c] hover:bg-[#ea580c] active:bg-[#9a3412] text-white rounded-md text-sm font-bold flex items-center gap-2 shadow-sm transition-all disabled:opacity-60 disabled:cursor-not-allowed"
          >
            {isSaving ? <Loader2 className="w-4 h-4 animate-spin" /> : null}
            <span>Update</span>
          </button>
        </div>
      </div>

      {/* ALERTS */}
      {successMsg && (
        <div className="p-3 bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800 rounded-lg text-xs text-emerald-700 dark:text-emerald-300 flex items-center gap-2 animate-fadeIn">
          <CheckCircle2 className="w-4 h-4 shrink-0" />
          <span>{successMsg}</span>
        </div>
      )}
      {errorMsg && (
        <div className="p-3 bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800 rounded-lg text-xs text-rose-700 dark:text-rose-300 flex items-center gap-2 animate-fadeIn">
          <AlertTriangle className="w-4 h-4 shrink-0" />
          <span>{errorMsg}</span>
        </div>
      )}

      {/* ROLE SWITCHER TABS */}
      <div className="bg-slate-50 dark:bg-slate-800/40 p-3 rounded-lg border border-slate-200 dark:border-slate-800">
        <div className="flex items-center justify-between mb-2">
          <span className="text-xs font-semibold text-slate-500 uppercase tracking-wider">
            Select Role to Configure:
          </span>
          <div className="flex items-center gap-2">
            {isCustomized ? (
              <span className="px-2 py-0.5 bg-orange-100 text-orange-800 dark:bg-orange-950/50 dark:text-orange-300 rounded text-[11px] font-medium border border-orange-200 dark:border-orange-900">
                Clinic Custom Overrides Active
              </span>
            ) : (
              <span className="px-2 py-0.5 bg-slate-200 dark:bg-slate-700 text-slate-700 dark:text-slate-300 rounded text-[11px] font-medium">
                System Defaults
              </span>
            )}
            {hasUnsavedChanges && (
              <span className="px-2 py-0.5 bg-amber-100 text-amber-800 dark:bg-amber-950/50 dark:text-amber-300 rounded text-[11px] font-bold animate-pulse">
                Unsaved Changes
              </span>
            )}
          </div>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 gap-2">
          {ROLE_OPTIONS.map((opt) => {
            const isSelected = selectedRole === opt.role;
            return (
              <button
                key={opt.role}
                onClick={() => {
                  if (hasUnsavedChanges) {
                    if (!window.confirm("You have unsaved changes. Switch role and discard changes?")) {
                      return;
                    }
                  }
                  setSelectedRole(opt.role);
                }}
                className={`px-3 py-2.5 rounded-md border text-left transition-all flex items-center gap-2 ${
                  isSelected
                    ? "bg-white dark:bg-slate-900 border-[#c2410c] text-slate-900 dark:text-slate-100 shadow-sm ring-1 ring-[#c2410c]"
                    : "bg-white/60 dark:bg-slate-900/40 border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-400 hover:bg-white hover:text-slate-900"
                }`}
              >
                <span className="text-lg">{opt.icon}</span>
                <div className="overflow-hidden">
                  <div className={`text-xs font-bold truncate ${isSelected ? "text-[#c2410c]" : ""}`}>
                    {opt.label}
                  </div>
                  <div className="text-[10px] text-slate-400 truncate">{opt.role}</div>
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {/* SEARCH TOOLBAR */}
      <div className="flex items-center justify-between gap-4">
        <div className="relative w-full max-w-sm">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            placeholder="Search feature or submenu..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full !pl-9 pr-3 py-2 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-md text-xs text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:border-[#c2410c]"
          />
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={() => {
              const allOpen: Record<string, boolean> = {};
              MENU_ACCESS_SCHEMA.forEach((g) => (allOpen[g.id] = false));
              setCollapsedModules(allOpen);
            }}
            className="text-xs text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100 underline decoration-slate-300"
          >
            Expand All
          </button>
          <span className="text-slate-300">|</span>
          <button
            onClick={() => {
              const allClosed: Record<string, boolean> = {};
              MENU_ACCESS_SCHEMA.forEach((g) => (allClosed[g.id] = true));
              setCollapsedModules(allClosed);
            }}
            className="text-xs text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100 underline decoration-slate-300"
          >
            Collapse All
          </button>
        </div>
      </div>

      {/* LOADING SPINNER */}
      {isLoading ? (
        <div className="p-16 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg flex flex-col items-center justify-center space-y-3">
          <Loader2 className="w-7 h-7 animate-spin text-[#c2410c]" />
          <p className="text-xs text-slate-500">Loading Menu Access matrix for {selectedRole}...</p>
        </div>
      ) : (
        /* MENU ACCESS MATRIX TABLE */
        <div className="w-full bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg shadow-sm overflow-hidden">
          {/* TABLE HEADER ROW */}
          <div className="grid grid-cols-12 bg-slate-50 dark:bg-slate-800/80 border-b border-slate-200 dark:border-slate-800 py-3.5 px-6 text-xs font-semibold text-slate-600 dark:text-slate-300">
            <div className="col-span-12 sm:col-span-5 md:col-span-6 font-bold text-slate-700 dark:text-slate-200">
              Feature / Submenu Name
            </div>
            <div className="col-span-2 sm:col-span-1 text-center">Edit</div>
            <div className="col-span-2 sm:col-span-1 text-center">Add</div>
            <div className="col-span-2 sm:col-span-1 text-center">View</div>
            <div className="col-span-2 sm:col-span-1 text-center">Delete</div>
            <div className="col-span-2 sm:col-span-1 text-center">Export</div>
            <div className="col-span-2 sm:col-span-2 md:col-span-1 text-center font-bold">Select All</div>
          </div>

          {/* ACCORDION MODULE GROUPS */}
          <div className="divide-y divide-slate-200 dark:divide-slate-800">
            {filteredSchema.map((group) => {
              const isCollapsed = Boolean(collapsedModules[group.id]);
              const groupFullyChecked = isModuleFullyChecked(group);

              return (
                <div key={group.id} className="transition-colors">
                  {/* MODULE HEADER ROW */}
                  <div
                    className="w-full bg-slate-100/70 hover:bg-slate-100 dark:bg-slate-800/40 dark:hover:bg-slate-800/70 py-3 px-6 flex items-center justify-between transition-colors cursor-pointer select-none"
                    onClick={() => toggleCollapse(group.id)}
                  >
                    <div className="flex items-center gap-3">
                      <span className="text-sm font-bold text-slate-800 dark:text-slate-100">
                        {group.name}
                      </span>
                      <div
                        onClick={(e) => {
                          e.stopPropagation();
                          handleToggleModule(group);
                        }}
                        className="flex items-center"
                        title={`Select / Deselect all in ${group.name}`}
                      >
                        <input
                          type="checkbox"
                          checked={groupFullyChecked}
                          onChange={() => handleToggleModule(group)}
                          className="w-4 h-4 rounded border-slate-300 text-[#c2410c] focus:ring-[#c2410c] cursor-pointer accent-[#c2410c]"
                        />
                      </div>
                    </div>

                    <button
                      type="button"
                      className="text-slate-500 hover:text-slate-800 dark:hover:text-slate-200 p-1 rounded"
                    >
                      {isCollapsed ? (
                        <ChevronDown className="w-4 h-4" />
                      ) : (
                        <ChevronUp className="w-4 h-4" />
                      )}
                    </button>
                  </div>

                  {/* SUBMENU FEATURE ROWS */}
                  {!isCollapsed && (
                    <div className="divide-y divide-slate-100 dark:divide-slate-800/60 bg-white dark:bg-slate-900">
                      {group.features.map((feature) => {
                        const rowFullyChecked = isRowFullyChecked(feature);
                        const isEssentialAdmin =
                          selectedRole === UserRole.CLINIC_ADMIN &&
                          (ESSENTIAL_ADMIN_PERMS.includes(feature.actions.view as Permission) ||
                            ESSENTIAL_ADMIN_PERMS.includes(feature.actions.edit as Permission));

                        return (
                          <div
                            key={feature.id}
                            className="grid grid-cols-12 items-center py-3 px-6 hover:bg-slate-50/70 dark:hover:bg-slate-800/20 transition-colors"
                          >
                            {/* Feature Title & Optional Scope Config */}
                            <div className="col-span-12 sm:col-span-5 md:col-span-6 pr-4 space-y-0.5">
                              <div className="flex items-center gap-2">
                                <span className="text-xs font-medium text-slate-800 dark:text-slate-200">
                                  {feature.name}
                                </span>
                                {isEssentialAdmin && (
                                  <span className="text-[10px] text-amber-600 dark:text-amber-400 bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-900 px-1.5 py-0.2 rounded flex items-center gap-0.5 font-semibold">
                                    <Lock className="w-2.5 h-2.5" /> Essential Admin
                                  </span>
                                )}
                              </div>
                              {feature.description && (
                                <p className="text-[11px] text-slate-400 dark:text-slate-500 line-clamp-1">
                                  {feature.description}
                                </p>
                              )}

                              {/* Data Scope dropdown if supported and active */}
                              {feature.supportsScope && isActionActive(feature.actions.view) && (
                                <div className="pt-1 flex items-center gap-1.5 text-[11px] text-slate-500">
                                  <SlidersHorizontal className="w-3 h-3 text-[#c2410c]" />
                                  <span>Data Scope:</span>
                                  <select
                                    value={activeScopes[feature.actions.view as string] || "ALL"}
                                    onChange={(e) =>
                                      handleSetScope(
                                        feature.actions.view as string,
                                        e.target.value as PermissionScope
                                      )
                                    }
                                    className="bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded px-1.5 py-0.5 text-[10px] text-slate-800 dark:text-slate-200 focus:outline-none focus:border-[#c2410c]"
                                  >
                                    <option value="ALL">All Clinic Records</option>
                                    <option value="OWN">Own Records Only</option>
                                  </select>
                                </div>
                              )}
                            </div>

                            {/* Action: Edit */}
                            <div className="col-span-2 sm:col-span-1 flex justify-center py-1">
                              {feature.actions.edit ? (
                                <input
                                  type="checkbox"
                                  checked={isActionActive(feature.actions.edit)}
                                  onChange={() => handleTogglePermission(feature.actions.edit)}
                                  className="w-4 h-4 rounded border-slate-300 text-[#c2410c] focus:ring-[#c2410c] cursor-pointer accent-[#c2410c]"
                                  title={`Toggle Edit permission for ${feature.name}`}
                                />
                              ) : (
                                <span className="w-4 h-4 rounded border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/40 opacity-30 cursor-not-allowed" />
                              )}
                            </div>

                            {/* Action: Add */}
                            <div className="col-span-2 sm:col-span-1 flex justify-center py-1">
                              {feature.actions.add ? (
                                <input
                                  type="checkbox"
                                  checked={isActionActive(feature.actions.add)}
                                  onChange={() => handleTogglePermission(feature.actions.add)}
                                  className="w-4 h-4 rounded border-slate-300 text-[#c2410c] focus:ring-[#c2410c] cursor-pointer accent-[#c2410c]"
                                  title={`Toggle Add permission for ${feature.name}`}
                                />
                              ) : (
                                <span className="w-4 h-4 rounded border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/40 opacity-30 cursor-not-allowed" />
                              )}
                            </div>

                            {/* Action: View */}
                            <div className="col-span-2 sm:col-span-1 flex justify-center py-1">
                              {feature.actions.view ? (
                                <input
                                  type="checkbox"
                                  checked={isActionActive(feature.actions.view)}
                                  onChange={() => handleTogglePermission(feature.actions.view)}
                                  className="w-4 h-4 rounded border-slate-300 text-[#c2410c] focus:ring-[#c2410c] cursor-pointer accent-[#c2410c]"
                                  title={`Toggle View permission for ${feature.name}`}
                                />
                              ) : (
                                <span className="w-4 h-4 rounded border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/40 opacity-30 cursor-not-allowed" />
                              )}
                            </div>

                            {/* Action: Delete */}
                            <div className="col-span-2 sm:col-span-1 flex justify-center py-1">
                              {feature.actions.delete ? (
                                <input
                                  type="checkbox"
                                  checked={isActionActive(feature.actions.delete)}
                                  onChange={() => handleTogglePermission(feature.actions.delete)}
                                  className="w-4 h-4 rounded border-slate-300 text-[#c2410c] focus:ring-[#c2410c] cursor-pointer accent-[#c2410c]"
                                  title={`Toggle Delete permission for ${feature.name}`}
                                />
                              ) : (
                                <span className="w-4 h-4 rounded border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/40 opacity-30 cursor-not-allowed" />
                              )}
                            </div>

                            {/* Action: Export */}
                            <div className="col-span-2 sm:col-span-1 flex justify-center py-1">
                              {feature.actions.export ? (
                                <input
                                  type="checkbox"
                                  checked={isActionActive(feature.actions.export)}
                                  onChange={() => handleTogglePermission(feature.actions.export)}
                                  className="w-4 h-4 rounded border-slate-300 text-[#c2410c] focus:ring-[#c2410c] cursor-pointer accent-[#c2410c]"
                                  title={`Toggle Export permission for ${feature.name}`}
                                />
                              ) : (
                                <span className="w-4 h-4 rounded border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/40 opacity-30 cursor-not-allowed" />
                              )}
                            </div>

                            {/* Action: Select All Row Actions */}
                            <div className="col-span-2 sm:col-span-2 md:col-span-1 flex justify-center py-1">
                              <input
                                type="checkbox"
                                checked={rowFullyChecked}
                                onChange={() => handleToggleRow(feature)}
                                className="w-4 h-4 rounded border-slate-300 text-[#c2410c] focus:ring-[#c2410c] cursor-pointer accent-[#c2410c]"
                                title={`Select / Deselect all actions for ${feature.name}`}
                              />
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
