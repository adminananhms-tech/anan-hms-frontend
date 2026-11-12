export enum UserRole {
  SUPER_ADMIN = "SUPER_ADMIN",
  CLINIC_ADMIN = "CLINIC_ADMIN",
  DOCTOR = "DOCTOR",
  RECEPTIONIST = "RECEPTIONIST",
  LAB_STAFF = "LAB_STAFF",
  PATIENT = "PATIENT",
}

export enum VisitType {
  NEW_CONSULTATION = "NEW_CONSULTATION",
  FOLLOW_UP = "FOLLOW_UP",
  ROUTINE_CHECKUP = "ROUTINE_CHECKUP",
  DIAGNOSTIC_REVIEW = "DIAGNOSTIC_REVIEW",
  PROCEDURE_SERVICE = "PROCEDURE_SERVICE",
  EMERGENCY_TRIAGE = "EMERGENCY_TRIAGE",
}

export enum VisitReasonCode {
  CHECKUP_GENERAL = "CHECKUP_GENERAL",
  CHECKUP_WELLNESS = "CHECKUP_WELLNESS",
  FOLLOW_UP_POST_TX = "FOLLOW_UP_POST_TX",
  FOLLOW_UP_CHRONIC = "FOLLOW_UP_CHRONIC",
  LAB_REPORT_REVIEW = "LAB_REPORT_REVIEW",
  PROCEDURE_INJECTION = "PROCEDURE_INJECTION",
  EMERGENCY_TRIAGE = "EMERGENCY_TRIAGE",
  SECOND_OPINION = "SECOND_OPINION",
  OTHER = "OTHER",
}

export enum Permission {
  // Dashboard
  DASHBOARD_VIEW = "DASHBOARD_VIEW",
  DASHBOARD_KPIS_VIEW = "DASHBOARD_KPIS_VIEW",

  // Patients
  PATIENT_VIEW = "PATIENT_VIEW",
  PATIENT_CREATE = "PATIENT_CREATE",
  PATIENT_UPDATE = "PATIENT_UPDATE",
  PATIENT_DELETE = "PATIENT_DELETE",
  PATIENT_EXPORT = "PATIENT_EXPORT",
  PATIENT_DOCUMENTS_VIEW = "PATIENT_DOCUMENTS_VIEW",
  PATIENT_DOCUMENTS_UPLOAD = "PATIENT_DOCUMENTS_UPLOAD",

  // Appointments
  APPOINTMENT_VIEW = "APPOINTMENT_VIEW",
  APPOINTMENT_CREATE = "APPOINTMENT_CREATE",
  APPOINTMENT_UPDATE = "APPOINTMENT_UPDATE",
  APPOINTMENT_CANCEL = "APPOINTMENT_CANCEL",
  APPOINTMENT_CHECKIN = "APPOINTMENT_CHECKIN",

  // Queue
  QUEUE_VIEW = "QUEUE_VIEW",
  QUEUE_CALL_TOKEN = "QUEUE_CALL_TOKEN",
  QUEUE_SKIP_TOKEN = "QUEUE_SKIP_TOKEN",
  QUEUE_STATUS_UPDATE = "QUEUE_STATUS_UPDATE",

  // Consultations & EHR
  CONSULTATION_VIEW = "CONSULTATION_VIEW",
  CONSULTATION_CREATE = "CONSULTATION_CREATE",
  CONSULTATION_UPDATE = "CONSULTATION_UPDATE",
  CONSULTATION_FINALIZE = "CONSULTATION_FINALIZE",

  // Prescriptions
  PRESCRIPTION_VIEW = "PRESCRIPTION_VIEW",
  PRESCRIPTION_CREATE = "PRESCRIPTION_CREATE",
  PRESCRIPTION_PRINT = "PRESCRIPTION_PRINT",
  PRESCRIPTION_CANCEL = "PRESCRIPTION_CANCEL",

  // Laboratory
  LAB_VIEW = "LAB_VIEW",
  LAB_CREATE = "LAB_CREATE",
  LAB_UPDATE = "LAB_UPDATE",
  LAB_ORDER_CREATE = "LAB_ORDER_CREATE",
  LAB_COLLECT_SAMPLE = "LAB_COLLECT_SAMPLE",
  LAB_ENTER_RESULTS = "LAB_ENTER_RESULTS",
  LAB_PUBLISH_REPORT = "LAB_PUBLISH_REPORT",
  LAB_CATALOG_MANAGE = "LAB_CATALOG_MANAGE",

  // Invoices & Billing
  INVOICE_VIEW = "INVOICE_VIEW",
  INVOICE_CREATE = "INVOICE_CREATE",
  INVOICE_UPDATE = "INVOICE_UPDATE",
  INVOICE_DISCOUNT_APPLY = "INVOICE_DISCOUNT_APPLY",
  INVOICE_CANCEL = "INVOICE_CANCEL",
  INVOICE_PRINT = "INVOICE_PRINT",

  // Payments
  PAYMENT_VIEW = "PAYMENT_VIEW",
  PAYMENT_CREATE = "PAYMENT_CREATE",
  PAYMENT_COLLECT = "PAYMENT_COLLECT",
  PAYMENT_REFUND = "PAYMENT_REFUND",
  PAYMENT_CANCEL = "PAYMENT_CANCEL",

  // Follow-ups
  FOLLOWUP_VIEW = "FOLLOWUP_VIEW",
  FOLLOWUP_UPDATE = "FOLLOWUP_UPDATE",

  // Inpatient (IPD)
  IPD_VIEW = "IPD_VIEW",
  IPD_CREATE = "IPD_CREATE",
  IPD_UPDATE = "IPD_UPDATE",
  IPD_ADMIT = "IPD_ADMIT",
  IPD_BED_ASSIGN = "IPD_BED_ASSIGN",
  IPD_DAILY_LOG = "IPD_DAILY_LOG",
  IPD_DISCHARGE = "IPD_DISCHARGE",

  // Reports
  REPORT_VIEW = "REPORT_VIEW",
  REPORT_EXPORT = "REPORT_EXPORT",

  // Revenue Leakage & Fraud Control
  REVENUE_AUDIT_VIEW = "REVENUE_AUDIT_VIEW",
  REVENUE_AUDIT_MANAGE = "REVENUE_AUDIT_MANAGE",
  REVENUE_AUDIT_RESOLVE = "REVENUE_AUDIT_RESOLVE",

  // Notifications
  NOTIFICATION_VIEW = "NOTIFICATION_VIEW",
  NOTIFICATION_MANAGE = "NOTIFICATION_MANAGE",

  // Clinic Settings
  CLINIC_SETTINGS = "CLINIC_SETTINGS",
  CLINIC_SETTINGS_VIEW = "CLINIC_SETTINGS_VIEW",
  CLINIC_SETTINGS_UPDATE = "CLINIC_SETTINGS_UPDATE",

  // Staff & User Management
  USER_MANAGE = "USER_MANAGE",
  STAFF_VIEW = "STAFF_VIEW",
  STAFF_INVITE = "STAFF_INVITE",
  STAFF_UPDATE = "STAFF_UPDATE",
  STAFF_DEACTIVATE = "STAFF_DEACTIVATE",

  // Roles & Permissions Management
  ROLES_PERMISSIONS_VIEW = "ROLES_PERMISSIONS_VIEW",
  ROLES_PERMISSIONS_MANAGE = "ROLES_PERMISSIONS_MANAGE",

  // Audit Logs & Security
  AUDIT_LOG_VIEW = "AUDIT_LOG_VIEW",
  AUDIT_LOG_EXPORT = "AUDIT_LOG_EXPORT",
  SECURITY_MANAGE = "SECURITY_MANAGE",

  // Patient Portal
  PORTAL_ACCESS_MANAGE = "PORTAL_ACCESS_MANAGE",

  // Hospital Pharmacy & Stock
  PHARMACY_VIEW = "PHARMACY_VIEW",
  PHARMACY_INVENTORY_MANAGE = "PHARMACY_INVENTORY_MANAGE",
  PHARMACY_DISPENSE = "PHARMACY_DISPENSE",
  PHARMACY_PURCHASE_ORDER = "PHARMACY_PURCHASE_ORDER",

  // Nursing Station & MAR
  NURSE_MAR_VIEW = "NURSE_MAR_VIEW",
  NURSE_MAR_ADMINISTER = "NURSE_MAR_ADMINISTER",
  NURSE_HANDOVER = "NURSE_HANDOVER",

  // TPA & Cashless Insurance Desk
  INSURANCE_VIEW = "INSURANCE_VIEW",
  INSURANCE_CLAIM_MANAGE = "INSURANCE_CLAIM_MANAGE",
  INSURANCE_SETTLEMENT = "INSURANCE_SETTLEMENT",

  // Operation Theatre (OT) & Anaesthesia
  OT_VIEW = "OT_VIEW",
  OT_SCHEDULE_MANAGE = "OT_SCHEDULE_MANAGE",
  OT_SURGERY_RECORD = "OT_SURGERY_RECORD",

  // Emergency & Trauma Care (ESI & MLC)
  EMERGENCY_VIEW = "EMERGENCY_VIEW",
  EMERGENCY_TRIAGE_CREATE = "EMERGENCY_TRIAGE_CREATE",
  EMERGENCY_MLC_MANAGE = "EMERGENCY_MLC_MANAGE",

  // ABDM (Ayushman Bharat Digital Mission) & HL7 FHIR Interoperability
  ABDM_PROFILE_VIEW = "ABDM_PROFILE_VIEW",
  ABDM_LINK_MANAGE = "ABDM_LINK_MANAGE",
  FHIR_BUNDLE_EXPORT = "FHIR_BUNDLE_EXPORT",
}

export type PermissionType = "MENU" | "SCREEN" | "ACTION" | "DATA_SCOPE";
export type PermissionScope = "OWN" | "ALL";

export interface PermissionDefinition {
  key: Permission;
  name: string;
  module: string;
  description: string;
  type: PermissionType;
  supportsScope?: boolean;
}

export const MASTER_PERMISSION_CATALOG: PermissionDefinition[] = [
  // Dashboard
  { key: Permission.DASHBOARD_VIEW, name: "View Dashboard Menu", module: "Dashboard", description: "Access main clinic overview dashboard", type: "MENU" },
  { key: Permission.DASHBOARD_KPIS_VIEW, name: "View Analytics KPIs", module: "Dashboard", description: "View financial stats and patient count metrics", type: "ACTION" },

  // Patients
  { key: Permission.PATIENT_VIEW, name: "View Patient Directory", module: "Patients", description: "Search, view, and read patient directory and charts", type: "SCREEN", supportsScope: true },
  { key: Permission.PATIENT_CREATE, name: "Create / Register Patients", module: "Patients", description: "Register new patient demographic profiles", type: "ACTION" },
  { key: Permission.PATIENT_UPDATE, name: "Edit Patient Records", module: "Patients", description: "Modify patient contact, insurance, and emergency info", type: "ACTION" },
  { key: Permission.PATIENT_DELETE, name: "Delete Patient Profiles", module: "Patients", description: "Archive or delete patient records", type: "ACTION" },
  { key: Permission.PATIENT_EXPORT, name: "Export Patient Directory", module: "Patients", description: "Download patient list to CSV/Excel", type: "ACTION" },
  { key: Permission.PATIENT_DOCUMENTS_VIEW, name: "View Patient Documents", module: "Patients", description: "View uploaded clinical files, IDs, and scans", type: "ACTION" },
  { key: Permission.PATIENT_DOCUMENTS_UPLOAD, name: "Upload Patient Documents", module: "Patients", description: "Attach lab results, identity proofs, and scans", type: "ACTION" },

  // Appointments
  { key: Permission.APPOINTMENT_VIEW, name: "View Appointments Calendar", module: "Appointments", description: "View doctor schedules and appointment roster", type: "SCREEN", supportsScope: true },
  { key: Permission.APPOINTMENT_CREATE, name: "Book Appointments", module: "Appointments", description: "Schedule new consultations and slots", type: "ACTION" },
  { key: Permission.APPOINTMENT_UPDATE, name: "Reschedule Appointments", module: "Appointments", description: "Update time, notes, and doctor assignments", type: "ACTION" },
  { key: Permission.APPOINTMENT_CANCEL, name: "Cancel Appointments", module: "Appointments", description: "Cancel booked patient visits", type: "ACTION" },
  { key: Permission.APPOINTMENT_CHECKIN, name: "Walk-in & Check-in Intake", module: "Appointments", description: "Mark arrivals and issue live queue tokens", type: "ACTION" },

  // Queue
  { key: Permission.QUEUE_VIEW, name: "View Live OPD Queue", module: "Queue", description: "Access live clinic waiting room screen and queue list", type: "SCREEN" },
  { key: Permission.QUEUE_CALL_TOKEN, name: "Call Tokens", module: "Queue", description: "Call next waiting patient to examination room", type: "ACTION" },
  { key: Permission.QUEUE_SKIP_TOKEN, name: "Skip Tokens", module: "Queue", description: "Mark absent or skipped queue tokens", type: "ACTION" },
  { key: Permission.QUEUE_STATUS_UPDATE, name: "Manage Queue Flow", module: "Queue", description: "Reorder, hold, or expedite patient arrivals", type: "ACTION" },

  // Consultations & EHR
  { key: Permission.CONSULTATION_VIEW, name: "View Clinical Consultations", module: "Consultations", description: "Open electronic health record examination charts", type: "SCREEN", supportsScope: true },
  { key: Permission.CONSULTATION_CREATE, name: "Initiate Consultations", module: "Consultations", description: "Start new medical consultation sessions", type: "ACTION" },
  { key: Permission.CONSULTATION_UPDATE, name: "Update Clinical Notes & Vitals", module: "Consultations", description: "Record vitals, symptoms, ICD diagnoses, and notes", type: "ACTION" },
  { key: Permission.CONSULTATION_FINALIZE, name: "Finalize & Sign Consultations", module: "Consultations", description: "Complete and lock consultation records", type: "ACTION" },

  // Prescriptions
  { key: Permission.PRESCRIPTION_VIEW, name: "View Prescriptions", module: "Prescriptions", description: "View digital prescriptions and medication lists", type: "ACTION" },
  { key: Permission.PRESCRIPTION_CREATE, name: "Generate E-Prescriptions", module: "Prescriptions", description: "Prescribe medications, dosage, and food instructions", type: "ACTION" },
  { key: Permission.PRESCRIPTION_PRINT, name: "Print Prescriptions", module: "Prescriptions", description: "Print physical prescription slips with letterhead", type: "ACTION" },
  { key: Permission.PRESCRIPTION_CANCEL, name: "Void Prescriptions", module: "Prescriptions", description: "Cancel or revoke prescribed medication regimens", type: "ACTION" },

  // Laboratory
  { key: Permission.LAB_VIEW, name: "View Laboratory Hub", module: "Laboratory", description: "Access diagnostic test orders and results repository", type: "SCREEN" },
  { key: Permission.LAB_CREATE, name: "Order Lab Tests", module: "Laboratory", description: "Order pathology, biochemistry, or radiology investigations", type: "ACTION" },
  { key: Permission.LAB_COLLECT_SAMPLE, name: "Record Specimen Collection", module: "Laboratory", description: "Log sample collection times and tube barcodes", type: "ACTION" },
  { key: Permission.LAB_ENTER_RESULTS, name: "Enter Test Results", module: "Laboratory", description: "Input parameter values, flags, and technician observations", type: "ACTION" },
  { key: Permission.LAB_PUBLISH_REPORT, name: "Authorize & Publish Lab Reports", module: "Laboratory", description: "Sign off diagnostic reports to patient charts", type: "ACTION" },
  { key: Permission.LAB_CATALOG_MANAGE, name: "Manage Lab Test Catalog", module: "Laboratory", description: "Add or edit test tariffs, sample requirements, and ranges", type: "ACTION" },

  // Billing & Invoices
  { key: Permission.INVOICE_VIEW, name: "View Billing & Invoices", module: "Billing", description: "Access financial invoices and receipts ledger", type: "SCREEN" },
  { key: Permission.INVOICE_CREATE, name: "Generate Invoices", module: "Billing", description: "Create itemized GST tax invoices for services", type: "ACTION" },
  { key: Permission.INVOICE_UPDATE, name: "Modify Invoice Line Items", module: "Billing", description: "Edit items and prices before settlement", type: "ACTION" },
  { key: Permission.INVOICE_DISCOUNT_APPLY, name: "Apply Billing Discounts", module: "Billing", description: "Grant promotional or clinical discount percentages", type: "ACTION" },
  { key: Permission.INVOICE_CANCEL, name: "Void / Cancel Invoices", module: "Billing", description: "Cancel issued invoices and reverse receivables", type: "ACTION" },
  { key: Permission.INVOICE_PRINT, name: "Print Official Invoices", module: "Billing", description: "Print compliant thermal/A4 medical bills with QR", type: "ACTION" },

  // Payments
  { key: Permission.PAYMENT_VIEW, name: "View Payment Transactions", module: "Payments", description: "View transaction log across cash, card, and UPI", type: "ACTION" },
  { key: Permission.PAYMENT_CREATE, name: "Collect Payments", module: "Payments", description: "Record cash, UPI, card, or insurance settlements", type: "ACTION" },
  { key: Permission.PAYMENT_REFUND, name: "Process Refunds", module: "Payments", description: "Issue authorized monetary refunds to patients", type: "ACTION" },
  { key: Permission.PAYMENT_CANCEL, name: "Void Payments", module: "Payments", description: "Revoke erroneous payment receipts", type: "ACTION" },

  // Inpatient (IPD)
  { key: Permission.IPD_VIEW, name: "View Inpatient (IPD) Ward", module: "Inpatient (IPD)", description: "View bed occupancy map and admitted patient rosters", type: "SCREEN" },
  { key: Permission.IPD_ADMIT, name: "Admit Inpatients", module: "Inpatient (IPD)", description: "Process new inpatient admissions and room allocations", type: "ACTION" },
  { key: Permission.IPD_BED_ASSIGN, name: "Manage Beds & Transfers", module: "Inpatient (IPD)", description: "Reassign beds and transfer between wards", type: "ACTION" },
  { key: Permission.IPD_DAILY_LOG, name: "Record Daily Ward Logs", module: "Inpatient (IPD)", description: "Document nurse vitals, rounds, and medication charts", type: "ACTION" },
  { key: Permission.IPD_DISCHARGE, name: "Discharge & Summaries", module: "Inpatient (IPD)", description: "Process patient discharge and create discharge summary", type: "ACTION" },

  // Follow-ups
  { key: Permission.FOLLOWUP_VIEW, name: "View Follow-up Tracker", module: "Follow-ups", description: "Access scheduled recall dates and reminders", type: "ACTION" },
  { key: Permission.FOLLOWUP_UPDATE, name: "Manage Patient Follow-ups", module: "Follow-ups", description: "Reschedule or mark follow-up visits completed", type: "ACTION" },

  // Reports
  { key: Permission.REPORT_VIEW, name: "View Reports & Analytics", module: "Reports", description: "View revenue graphs, doctor productivity, and footfall", type: "SCREEN" },
  { key: Permission.REPORT_EXPORT, name: "Export Analytics Reports", module: "Reports", description: "Export PDF/Excel financial and clinical summaries", type: "ACTION" },

  // Revenue Leakage & Fraud Control
  { key: Permission.REVENUE_AUDIT_VIEW, name: "View Revenue Control Hub", module: "Revenue Control", description: "Access unbilled consults, discount anomalies, and audit flags", type: "SCREEN" },
  { key: Permission.REVENUE_AUDIT_MANAGE, name: "Manage Revenue Audits", module: "Revenue Control", description: "Configure fraud thresholds and audit trigger rules", type: "ACTION" },
  { key: Permission.REVENUE_AUDIT_RESOLVE, name: "Resolve Leakage Issues", module: "Revenue Control", description: "Approve or dismiss flagged billing discrepancies", type: "ACTION" },

  // Notifications
  { key: Permission.NOTIFICATION_VIEW, name: "View System Notifications", module: "Notifications", description: "Read staff and clinical alerts", type: "ACTION" },
  { key: Permission.NOTIFICATION_MANAGE, name: "Manage Notifications & Broadcasts", module: "Notifications", description: "Create clinic announcements and broadcast notices", type: "ACTION" },

  // Clinic Settings
  { key: Permission.CLINIC_SETTINGS, name: "View Clinic Profile & Settings", module: "Clinic Settings", description: "View clinic operating hours, letterhead, and tax info", type: "SCREEN" },
  { key: Permission.CLINIC_SETTINGS_UPDATE, name: "Update Clinic Configuration", module: "Clinic Settings", description: "Modify GSTIN, consultation rules, and branding", type: "ACTION" },

  // Staff & User Management
  { key: Permission.STAFF_VIEW, name: "View Staff Directory", module: "Staff Management", description: "View staff profiles, roles, and duty rosters", type: "SCREEN" },
  { key: Permission.STAFF_INVITE, name: "Invite New Staff", module: "Staff Management", description: "Send secure registration invites for new employees", type: "ACTION" },
  { key: Permission.STAFF_UPDATE, name: "Edit Staff Profiles", module: "Staff Management", description: "Modify staff roles, designations, and fees", type: "ACTION" },
  { key: Permission.STAFF_DEACTIVATE, name: "Deactivate Staff Accounts", module: "Staff Management", description: "Suspend or revoke staff credentials", type: "ACTION" },

  // Roles & Permissions Management
  { key: Permission.ROLES_PERMISSIONS_VIEW, name: "View Roles & Permissions", module: "Roles & Permissions", description: "View assigned permissions and access matrix", type: "SCREEN" },
  { key: Permission.ROLES_PERMISSIONS_MANAGE, name: "Configure Roles & Permissions", module: "Roles & Permissions", description: "Modify, grant, or revoke role permissions per clinic", type: "ACTION" },

  // Audit Logs & Security
  { key: Permission.AUDIT_LOG_VIEW, name: "View Immutable Audit Logs", module: "Audit Logs", description: "Track all administrative and clinical user activities", type: "SCREEN" },
  { key: Permission.AUDIT_LOG_EXPORT, name: "Export Audit Logs", module: "Audit Logs", description: "Download tamper-proof security trails for compliance", type: "ACTION" },
  { key: Permission.SECURITY_MANAGE, name: "Manage Security & Sessions", module: "Security", description: "Terminate sessions and configure auth rules", type: "ACTION" },

  // Hospital Pharmacy & Stock
  { key: Permission.PHARMACY_VIEW, name: "View Pharmacy & Stock", module: "Pharmacy", description: "Access medicine catalog, batch inventory, and dispense logs", type: "MENU" },
  { key: Permission.PHARMACY_INVENTORY_MANAGE, name: "Manage Pharmacy Stock", module: "Pharmacy", description: "Add medications, inward batches, and track reorder levels", type: "ACTION" },
  { key: Permission.PHARMACY_DISPENSE, name: "Dispense Medications", module: "Pharmacy", description: "Dispense medications against prescriptions with FEFO deductions", type: "ACTION" },
  { key: Permission.PHARMACY_PURCHASE_ORDER, name: "Manage Pharmacy Vendors", module: "Pharmacy", description: "Register wholesale suppliers and log inward purchases", type: "ACTION" },

  // Nursing Station & MAR
  { key: Permission.NURSE_MAR_VIEW, name: "View Nursing MAR & Vitals", module: "Nursing", description: "Access patient medication schedules, TPR vitals curves, and ward shift rosters", type: "MENU" },
  { key: Permission.NURSE_MAR_ADMINISTER, name: "Administer Scheduled Medication", module: "Nursing", description: "Sign off medication doses as administered, held, or refused with clinical remarks", type: "ACTION" },
  { key: Permission.NURSE_HANDOVER, name: "Nurse Shift Handover", module: "Nursing", description: "Submit and acknowledge structured SBAR ward shift handover notes", type: "ACTION" },
  { key: Permission.ABDM_PROFILE_VIEW, name: "View ABDM Profiles & Records", module: "ABDM & FHIR Gateway", description: "Access patient ABHA health identifiers, KYC status, and linked records", type: "MENU" },
  { key: Permission.ABDM_LINK_MANAGE, name: "Generate / Link ABHA & Consent", module: "ABDM & FHIR Gateway", description: "Enroll citizens, generate 14-digit ABHA ID, verify OTP, and manage patient consent", type: "ACTION" },
  { key: Permission.FHIR_BUNDLE_EXPORT, name: "Generate & Export HL7 FHIR Bundles", module: "ABDM & FHIR Gateway", description: "Convert clinical consultations, prescriptions, and summaries into compliant HL7 FHIR R4 JSON bundles", type: "ACTION" },
];

export const ROLE_PERMISSIONS: Record<UserRole, Permission[]> = {
  [UserRole.SUPER_ADMIN]: Object.values(Permission),
  [UserRole.CLINIC_ADMIN]: Object.values(Permission),
  [UserRole.DOCTOR]: [
    Permission.DASHBOARD_VIEW,
    Permission.DASHBOARD_KPIS_VIEW,
    Permission.PATIENT_VIEW,
    Permission.PATIENT_CREATE,
    Permission.PATIENT_UPDATE,
    Permission.PATIENT_DOCUMENTS_VIEW,
    Permission.PATIENT_DOCUMENTS_UPLOAD,
    Permission.APPOINTMENT_VIEW,
    Permission.APPOINTMENT_CREATE,
    Permission.APPOINTMENT_UPDATE,
    Permission.APPOINTMENT_CANCEL,
    Permission.QUEUE_VIEW,
    Permission.QUEUE_CALL_TOKEN,
    Permission.QUEUE_SKIP_TOKEN,
    Permission.CONSULTATION_VIEW,
    Permission.CONSULTATION_CREATE,
    Permission.CONSULTATION_UPDATE,
    Permission.CONSULTATION_FINALIZE,
    Permission.PRESCRIPTION_VIEW,
    Permission.PRESCRIPTION_CREATE,
    Permission.PRESCRIPTION_PRINT,
    Permission.LAB_VIEW,
    Permission.LAB_CREATE,
    Permission.REPORT_VIEW,
    Permission.FOLLOWUP_VIEW,
    Permission.FOLLOWUP_UPDATE,
    Permission.IPD_VIEW,
    Permission.IPD_CREATE,
    Permission.IPD_UPDATE,
    Permission.IPD_DAILY_LOG,
    Permission.IPD_DISCHARGE,
    Permission.NOTIFICATION_VIEW,
    Permission.PHARMACY_VIEW,
    Permission.NURSE_MAR_VIEW,
    Permission.NURSE_MAR_ADMINISTER,
    Permission.NURSE_HANDOVER,
    Permission.OT_VIEW,
    Permission.OT_SCHEDULE_MANAGE,
    Permission.OT_SURGERY_RECORD,
    Permission.EMERGENCY_VIEW,
    Permission.EMERGENCY_TRIAGE_CREATE,
    Permission.EMERGENCY_MLC_MANAGE,
    Permission.ABDM_PROFILE_VIEW,
    Permission.ABDM_LINK_MANAGE,
    Permission.FHIR_BUNDLE_EXPORT,
  ],
  [UserRole.RECEPTIONIST]: [
    Permission.DASHBOARD_VIEW,
    Permission.PATIENT_VIEW,
    Permission.PATIENT_CREATE,
    Permission.PATIENT_UPDATE,
    Permission.PATIENT_DOCUMENTS_VIEW,
    Permission.PATIENT_DOCUMENTS_UPLOAD,
    Permission.APPOINTMENT_VIEW,
    Permission.APPOINTMENT_CREATE,
    Permission.APPOINTMENT_UPDATE,
    Permission.APPOINTMENT_CANCEL,
    Permission.APPOINTMENT_CHECKIN,
    Permission.QUEUE_VIEW,
    Permission.QUEUE_CALL_TOKEN,
    Permission.QUEUE_STATUS_UPDATE,
    Permission.INVOICE_VIEW,
    Permission.INVOICE_CREATE,
    Permission.INVOICE_UPDATE,
    Permission.INVOICE_DISCOUNT_APPLY,
    Permission.INVOICE_PRINT,
    Permission.PAYMENT_VIEW,
    Permission.PAYMENT_CREATE,
    Permission.PAYMENT_COLLECT,
    Permission.FOLLOWUP_VIEW,
    Permission.FOLLOWUP_UPDATE,
    Permission.IPD_VIEW,
    Permission.IPD_ADMIT,
    Permission.IPD_BED_ASSIGN,
    Permission.NOTIFICATION_VIEW,
    Permission.PHARMACY_VIEW,
    Permission.PHARMACY_DISPENSE,
    Permission.NURSE_MAR_VIEW,
    Permission.NURSE_HANDOVER,
    Permission.INSURANCE_VIEW,
    Permission.INSURANCE_CLAIM_MANAGE,
    Permission.INSURANCE_SETTLEMENT,
    Permission.OT_VIEW,
    Permission.OT_SCHEDULE_MANAGE,
    Permission.EMERGENCY_VIEW,
    Permission.EMERGENCY_TRIAGE_CREATE,
    Permission.ABDM_PROFILE_VIEW,
    Permission.ABDM_LINK_MANAGE,
  ],
  [UserRole.LAB_STAFF]: [
    Permission.DASHBOARD_VIEW,
    Permission.PATIENT_VIEW,
    Permission.LAB_VIEW,
    Permission.LAB_CREATE,
    Permission.LAB_UPDATE,
    Permission.LAB_COLLECT_SAMPLE,
    Permission.LAB_ENTER_RESULTS,
    Permission.LAB_PUBLISH_REPORT,
    Permission.IPD_VIEW,
    Permission.NOTIFICATION_VIEW,
  ],
  [UserRole.PATIENT]: [
    Permission.PATIENT_VIEW,
    Permission.APPOINTMENT_VIEW,
    Permission.APPOINTMENT_CREATE,
    Permission.PRESCRIPTION_VIEW,
    Permission.PRESCRIPTION_PRINT,
    Permission.LAB_VIEW,
    Permission.INVOICE_VIEW,
    Permission.PAYMENT_VIEW,
    Permission.FOLLOWUP_VIEW,
    Permission.IPD_VIEW,
    Permission.ABDM_PROFILE_VIEW,
  ],
};

// WHY: Normalized classification tags for staff and user management.
// Business rule: Tags are classifications ONLY and must NOT automatically grant permissions.
// Actual permissions are governed exclusively by centralized RBAC.
export const PREDEFINED_TAGS = [
  "Clinic Head",
  "Doctor",
  "Nurse",
  "Receptionist",
  "Lab Technician",
  "Billing Staff",
] as const;

export type PredefinedTag = (typeof PREDEFINED_TAGS)[number];

export interface TagDto {
  id: string;
  name: string;
  color?: string | null;
  isPredefined: boolean;
  clinicId?: string | null;
}

export interface ManagedUser {
  id: string;
  email: string;
  username?: string | null;
  firstName: string;
  lastName: string;
  phone?: string | null;
  dateOfBirth?: string | Date | null;
  age?: number | null;
  gender?: string | null;
  avatarUrl?: string | null;
  isActive: boolean;
  role: UserRole;
  clinicId?: string | null;
  clinicName?: string | null;
  tags: TagDto[];
  doctorProfile?: {
    id?: string;
    specialization?: string;
    qualification?: string | null;
    registrationNumber?: string;
    consultationFee?: number;
    duration?: number;
    availability?: unknown;
  } | null;
  staffProfile?: {
    id?: string;
    department?: string;
    jobTitle?: string;
  } | null;
  createdAt: string | Date;
  updatedAt?: string | Date;
}

export interface ClinicRolePermissionDetails {
  id: string;
  clinicId: string;
  role: UserRole;
  permission: string;
  scope: PermissionScope;
  assignedBy?: string;
  assignedAt: Date;
  updatedAt: Date;
}

export interface RolePermissionsResponse {
  role: UserRole;
  permissions: string[];
  scopes: Record<string, PermissionScope>;
  isCustomized: boolean;
}

export interface UpdateRolePermissionsDto {
  permissions: string[];
  scopes?: Record<string, PermissionScope>;
}

export interface JwtPayload {
  sub: string;
  email: string;
  clinicId?: string;
  role?: UserRole;
}

export interface UserContext {
  id: string;
  email: string;
  clinicId?: string;
  role?: UserRole;
}

export interface AuthResponse {
  accessToken: string;
  refreshToken: string;
  user: {
    id: string;
    email: string;
    firstName: string;
    lastName: string;
  };
  clinic?: {
    id: string;
    name: string;
  };
  role?: UserRole;
  permissions?: string[];
  scopes?: Record<string, string>;
}

export interface UserProfileDetails {
  id: string;
  email: string;
  username?: string | null;
  firstName: string;
  lastName: string;
  phone?: string | null;
  avatarUrl?: string | null;
  dateOfBirth?: string | null;
  age?: number | null;
  gender?: string | null;
  address?: string | null;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
  role: UserRole;
  clinic?: {
    id: string;
    name: string;
    phone?: string | null;
    email?: string | null;
    address?: string | null;
  } | null;
  doctorProfile?: {
    id: string;
    specialization: string;
    qualification?: string | null;
    registrationNumber: string;
    consultationFee: number;
    duration: number;
    availability: unknown;
  } | null;
  staffProfile?: {
    id: string;
    department?: string | null;
    jobTitle?: string | null;
  } | null;
}

export interface UpdateUserProfileDto {
  firstName?: string;
  lastName?: string;
  phone?: string;
  avatarUrl?: string;
  dateOfBirth?: string;
  gender?: string;
  address?: string;
}

export interface AvailabilitySlot {
  dayOfWeek: number;
  startTime: string;
  endTime: string;
}

export interface ClinicConfig {
  logoUrl?: string;
  address?: string;
  phone?: string;
  email?: string;
  workingHours?: Record<string, { open: string; close: string }>;
  holidays?: string[];
  timezone?: string;
  consultationSettings?: {
    defaultDurationMinutes?: number;
  };
  invoiceSettings?: {
    taxRate?: number;
    currency?: string;
  };
  prescriptionSettings?: {
    printHeader?: boolean;
    printFooter?: boolean;
  };
}

export interface PatientDocumentMetadata {
  id: string;
  patientId: string;
  name: string;
  fileUrl: string;
  fileSize: number;
  mimeType: string;
  metadata?: Record<string, unknown>;
  createdAt: string;
}

export interface TimelineEvent {
  id: string;
  eventDate: string;
  category:
    | "consultation"
    | "prescription"
    | "invoice"
    | "payment"
    | "appointment"
    | "document"
    | "lab"
    | "other";
  description: string;
  details?: Record<string, unknown> | null;
}

export interface PatientDetails {
  id: string;
  clinicId: string;
  patientCode: string;
  firstName: string;
  lastName: string;
  phone: string;
  email?: string | null;
  dateOfBirth: string;
  gender: string;
  address?: string | null;
  emergencyContact?: {
    name?: string;
    phone?: string;
    relationship?: string;
    [key: string]: unknown;
  } | null;
  demographics?: Record<string, unknown> | null;
  createdAt: string;
  updatedAt: string;
  patientDocuments?: PatientDocumentMetadata[];
}

export interface AvailabilitySlotResponse {
  time: string;
  available: boolean;
}

export interface AppointmentDetails {
  id: string;
  clinicId: string;
  patientId: string;
  doctorId: string;
  appointmentDate: string;
  duration: number;
  status: string;
  type: string;
  visitType?: string | null;
  visitReason?: string | null;
  chiefComplaint?: string | null;
  isFreeFollowUp?: boolean;
  notes?: string | null;
  
  // Queue fields
  queueStatus?: string | null;
  tokenNumber?: string | null;
  checkInTime?: string | null;
  calledTime?: string | null;
  priority?: number;

  createdAt: string;
  updatedAt: string;
  patient?: {
    id: string;
    patientCode: string;
    firstName: string;
    lastName: string;
    phone: string;
  };
  doctor?: {
    id: string;
    firstName: string;
    lastName: string;
  };
  consultation?: {
    id: string;
    status?: string;
  } | null;
}

export interface ConsultationDetails {
  id: string;
  clinicId: string;
  patientId: string;
  doctorId: string;
  appointmentId?: string | null;
  chiefComplaint?: string | null;
  symptoms?: string | null;
  history?: string | null;
  vitals?: {
    temperature?: string;
    bp?: string;
    pulse?: string;
    weight?: string;
    height?: string;
    spo2?: string;
  } | null;
  examination?: string | null;
  diagnosis?: {
    primary?: string;
    secondary?: string[];
  } | null;
  treatmentPlan?: string | null;
  prescription?: Array<{
    medicineName: string;
    strength?: string;
    dosage: string;
    frequency: string;
    duration: string;
    instructions?: string;
    beforeAfterFood?: string;
    quantity?: number;
  }> | null;
  labOrders?: Array<{
    testName: string;
    instructions?: string;
  }> | null;
  followUp?: {
    date?: string;
    notes?: string;
  } | null;
  notes?: string | null;
  status: string;
  createdAt: string;
  updatedAt: string;
  patient?: {
    id: string;
    patientCode: string;
    firstName: string;
    lastName: string;
    dateOfBirth?: string;
    gender?: string;
  };
  doctor?: {
    id: string;
    firstName: string;
    lastName: string;
  };
  consultation?: {
    id: string;
    status?: string;
  } | null;
}

export interface FollowUpDetails {
  id: string;
  clinicId: string;
  patientId: string;
  doctorId: string;
  consultationId?: string | null;
  date: string;
  reason?: string | null;
  notes?: string | null;
  status: string;
  createdAt: string;
  updatedAt: string;
  patient?: {
    id: string;
    patientCode: string;
    firstName: string;
    lastName: string;
    phone: string;
  };
  doctor?: {
    id: string;
    firstName: string;
    lastName: string;
  };
  consultation?: {
    id: string;
    status?: string;
  } | null;
}

export interface InvoiceItem {
  name: string;
  quantity: number;
  price: number;
  type: string;
}

export interface InvoiceDetails {
  id: string;
  invoiceNumber: string;
  clinicId: string;
  patientId: string;
  appointmentId?: string | null;
  consultationId?: string | null;
  items: InvoiceItem[];
  subtotal: number;
  discount: number;
  tax: number;
  total: number;
  paid: number;
  outstanding: number;
  status: string;
  dueDate?: string | null;
  createdAt: string;
  updatedAt: string;
  patient?: {
    id: string;
    patientCode: string;
    firstName: string;
    lastName: string;
    phone: string;
  };
  appointment?: {
    id: string;
    appointmentDate: string;
  };
  payments?: PaymentDetails[];
}

export interface PaymentDetails {
  id: string;
  invoiceId: string;
  clinicId: string;
  amount: number;
  method: string;
  status: string;
  transactionId?: string | null;
  gatewayMetadata?: Record<string, unknown>;
  createdAt: string;
  updatedAt: string;
}

export interface LabTestDetails {
  id: string;
  clinicId: string;
  name: string;
  price: number;
  sampleType: string;
  normalRange: string;
  units: string;
  createdAt: string;
  updatedAt: string;
}

export interface LabOrderDetails {
  id: string;
  clinicId: string;
  patientId: string;
  doctorId: string;
  consultationId?: string | null;
  testName: string;
  price: number;
  sampleType: string;
  normalRange: string;
  units: string;
  status: string;
  resultValue?: string | null;
  reportFileUrl?: string | null;
  notes?: string | null;
  collectedAt?: string | null;
  completedAt?: string | null;
  createdAt: string;
  updatedAt: string;
  patient?: {
    id: string;
    patientCode: string;
    firstName: string;
    lastName: string;
    phone: string;
  };
  doctor?: {
    id: string;
    firstName: string;
    lastName: string;
  };
  consultation?: {
    id: string;
    status?: string;
  } | null;
}

export interface RoomDetails {
  id: string;
  clinicId: string;
  roomNumber: string;
  roomType: string;
  pricePerDay: number;
  floor?: string | null;
  capacity: number;
  createdAt: string;
  updatedAt: string;
  beds?: BedDetails[];
}

export interface BedDetails {
  id: string;
  clinicId: string;
  roomId: string;
  bedNumber: string;
  status: 'AVAILABLE' | 'OCCUPIED' | 'MAINTENANCE';
  createdAt: string;
  updatedAt: string;
  room?: RoomDetails;
  currentAdmission?: AdmissionDetails | null;
  admissions?: AdmissionDetails[];
}

export interface IpdDailyLogDetails {
  id: string;
  clinicId: string;
  admissionId: string;
  logType: 'DOCTOR_ROUND' | 'NURSING_NOTE' | 'MEDICATION' | 'PROCEDURE';
  notes: string;
  vitals?: Record<string, unknown>;
  charges: number;
  doctorId?: string | null;
  recordedAt: string;
  createdAt: string;
  doctor?: {
    id: string;
    firstName: string;
    lastName: string;
  };
  consultation?: {
    id: string;
    status?: string;
  } | null;
}

export interface DischargeSummaryDetails {
  id: string;
  clinicId: string;
  admissionId: string;
  finalDiagnosis: string;
  treatmentSummary: string;
  dischargeMedications?: unknown;
  followUpAdvice?: string | null;
  invoiceId?: string | null;
  dischargedAt: string;
  createdAt: string;
}

export interface AdmissionDetails {
  id: string;
  clinicId: string;
  admissionNumber: string;
  patientId: string;
  doctorId: string;
  bedId: string;
  admissionDate: string;
  dischargeDate?: string | null;
  reason: string;
  initialAssessment?: unknown;
  status: 'ADMITTED' | 'DISCHARGED' | 'CANCELLED';
  invoiceId?: string | null;
  createdAt: string;
  updatedAt: string;
  patient?: {
    id: string;
    patientCode: string;
    firstName: string;
    lastName: string;
    phone: string;
  };
  doctor?: {
    id: string;
    firstName: string;
    lastName: string;
  };
  bed?: BedDetails;
  dailyLogs?: IpdDailyLogDetails[];
  dischargeSummary?: DischargeSummaryDetails | null;
}

export type RevenueIssueType =
  | 'UNBILLED_CONSULTATION'
  | 'UNBILLED_LAB'
  | 'OUTSTANDING_PAYMENT'
  | 'PAYMENT_MISMATCH'
  | 'DISCOUNT_ANOMALY'
  | 'STATUS_MISMATCH';

export type RevenueIssueStatus =
  | 'OPEN'
  | 'UNDER_REVIEW'
  | 'RESOLVED'
  | 'DISMISSED';

export interface RevenueIssueDetails {
  id: string;
  clinicId: string;
  issueType: RevenueIssueType;
  amount: number;
  patientId?: string | null;
  invoiceId?: string | null;
  consultationId?: string | null;
  labOrderId?: string | null;
  appointmentId?: string | null;
  userId?: string | null;
  status: RevenueIssueStatus;
  reason?: string | null;
  resolution?: string | null;
  resolvedById?: string | null;
  resolvedDate?: string | null;
  createdAt: string;
  updatedAt: string;
  patient?: {
    id: string;
    patientCode: string;
    firstName: string;
    lastName: string;
    phone: string;
  } | null;
  invoice?: {
    id: string;
    invoiceNumber: string;
    total: number;
    paid: number;
    outstanding: number;
    status: string;
  } | null;
  resolvedByUser?: {
    id: string;
    firstName: string;
    lastName: string;
  } | null;
}

export interface RevenueAuditSummary {
  expectedRevenue: number;
  billedRevenue: number;
  collectedRevenue: number;
  outstandingRevenue: number;
  potentialLeakage: number;
  unbilledConsultationsCount: number;
  unbilledLabsCount: number;
  unpaidInvoicesCount: number;
  discountExceptionsCount: number;
  paymentMismatchesCount: number;
  statusMismatchesCount: number;
  totalOpenIssuesCount: number;
}

export type NotificationChannel = 'IN_APP' | 'EMAIL' | 'SMS' | 'WHATSAPP';

export type NotificationEventType =
  // Patient Events
  | 'APPOINTMENT_CONFIRMATION'
  | 'APPOINTMENT_REMINDER'
  | 'APPOINTMENT_CANCELLED'
  | 'APPOINTMENT_RESCHEDULED'
  | 'PRESCRIPTION_AVAILABLE'
  | 'LAB_REPORT_AVAILABLE'
  | 'PAYMENT_CONFIRMATION'
  | 'FOLLOWUP_REMINDER'
  | 'OUTSTANDING_PAYMENT_REMINDER'
  // Staff Events
  | 'STAFF_NEW_APPOINTMENT'
  | 'STAFF_LAB_ORDER'
  | 'STAFF_LAB_COMPLETED'
  | 'STAFF_FOLLOWUP_DUE'
  | 'STAFF_LEAKAGE_DETECTED';

export type NotificationStatus = 'QUEUED' | 'SENT' | 'DELIVERED' | 'FAILED';

export interface NotificationDetails {
  id: string;
  clinicId: string;
  recipientUserId?: string | null;
  recipientPatientId?: string | null;
  channel: NotificationChannel;
  eventType: NotificationEventType;
  title: string;
  message: string;
  metadata?: Record<string, unknown>;
  isRead: boolean;
  status: NotificationStatus;
  errorDetails?: string | null;
  sentAt?: string | null;
  createdAt: string;
  updatedAt: string;
  recipientUser?: {
    id: string;
    firstName: string;
    lastName: string;
    email: string;
  } | null;
  recipientPatient?: {
    id: string;
    patientCode: string;
    firstName: string;
    lastName: string;
    phone: string;
    email?: string | null;
  } | null;
}

export interface QueueStatusDetails {
  activeJobs: number;
  waitingJobs: number;
  completedJobs: number;
  failedJobs: number;
  delayedJobs: number;
  workersOnline: number;
  schedulerStatus: 'ACTIVE' | 'IDLE';
}

export type AnalyticsPeriod = 'TODAY' | 'WEEK' | 'MONTH' | 'YEAR' | 'ALL' | 'CUSTOM';

export interface PatientAnalyticsSummary {
  totalPatients: number;
  newPatients: number;
  returningPatients: number;
  opdPatients: number;
  ipdPatients: number;
  growthRatePercentage: number;
}

export interface AppointmentAnalyticsSummary {
  totalAppointments: number;
  completedAppointments: number;
  cancelledAppointments: number;
  noShowAppointments: number;
  walkInAppointments: number;
  completionRatePercentage: number;
}

export interface DoctorPerformanceSummary {
  doctorId: string;
  doctorName: string;
  specialty: string;
  totalPatients: number;
  consultationsCount: number;
  revenueGenerated: number;
  avgPatientsPerDay: number;
}

export interface FinancialAnalyticsSummary {
  dailyRevenue: number;
  weeklyRevenue: number;
  monthlyRevenue: number;
  expectedRevenue: number;
  billedRevenue: number;
  collectedRevenue: number;
  outstandingRevenue: number;
  refunds: number;
  discounts: number;
  collectionRatePercentage: number;
  paymentMethodBreakdown: {
    cash: number;
    card: number;
    upi: number;
    online: number;
  };
}

export interface LeakageAnalyticsSummary {
  unbilledServicesCount: number;
  unbilledServicesAmount: number;
  unpaidInvoicesCount: number;
  unpaidInvoicesAmount: number;
  paymentMismatchesCount: number;
  paymentMismatchesAmount: number;
  discountExceptionsCount: number;
  discountExceptionsAmount: number;
  statusMismatchesCount: number;
  statusMismatchesAmount: number;
  totalPotentialLeakage: number;
  resolvedLeakageAmount: number;
}

export interface ComprehensiveClinicReport {
  period: AnalyticsPeriod;
  dateRange: {
    startDate: string;
    endDate: string;
  };
  patients: PatientAnalyticsSummary;
  appointments: AppointmentAnalyticsSummary;
  doctors: DoctorPerformanceSummary[];
  financials: FinancialAnalyticsSummary;
  leakage: LeakageAnalyticsSummary;
  dailyRevenueTrends: Array<{
    date: string;
    billed: number;
    collected: number;
  }>;
}

export type AuditEventType =
  | 'LOGIN'
  | 'LOGOUT'
  | 'PASSWORD_RESET'
  | 'PATIENT_VIEW'
  | 'PATIENT_CREATE'
  | 'PATIENT_UPDATE'
  | 'CONSULTATION_CREATE'
  | 'CONSULTATION_UPDATE'
  | 'PRESCRIPTION_CREATE'
  | 'INVOICE_CREATE'
  | 'PAYMENT_CREATE'
  | 'PAYMENT_UPDATE'
  | 'LAB_ORDER_CREATE'
  | 'LAB_RESULT_UPDATE'
  | 'IPD_ADMISSION_CREATE'
  | 'IPD_DISCHARGE_CREATE'
  | 'USER_CREATE'
  | 'USER_UPDATE'
  | 'ROLE_CHANGE'
  | 'SECURITY_CONFIG_UPDATE'
  | 'BACKUP_GENERATED';

export interface AuditLogDetails {
  id: string;
  clinicId: string;
  userId?: string | null;
  action: AuditEventType | string;
  entity: string;
  entityId?: string | null;
  oldValue?: unknown;
  newValue?: unknown;
  ipAddress?: string | null;
  userAgent?: string | null;
  status: 'SUCCESS' | 'FAILED' | 'BLOCKED';
  createdAt: string;
  user?: {
    id: string;
    firstName: string;
    lastName: string;
    email: string;
  } | null;
}

export interface SecurityPostureDetails {
  overallScore: number;
  rateLimitingActive: boolean;
  tenantIsolationActive: boolean;
  sqlInjectionProtection: string;
  helmetHeadersActive: boolean;
  passwordHashing: string;
  jwtRotation: string;
  lastBackupDate: string | null;
  activeThreatsBlocked: number;
  recentAuditCount: number;
}

// ==========================================
// HOSPITAL PHARMACY & INVENTORY TYPES
// ==========================================

export interface PharmacyItemDetails {
  id: string;
  clinicId: string;
  name: string;
  genericName: string;
  category: string;
  hsnCode?: string | null;
  scheduleType?: string | null;
  unit: string;
  unitsPerPack: number;
  reorderLevel: number;
  taxRatePercent: number;
  isActive: boolean;
  totalStock?: number;
  isLowStock?: boolean;
  batches?: PharmacyBatchDetails[];
  createdAt: string;
  updatedAt: string;
}

export interface PharmacyBatchDetails {
  id: string;
  clinicId: string;
  itemId: string;
  supplierId?: string | null;
  batchNumber: string;
  expiryDate: string;
  purchaseRate: number;
  mrp: number;
  salePrice: number;
  currentStock: number;
  barcode?: string | null;
  isExpired?: boolean;
  isExpiringSoon?: boolean;
  item?: {
    id: string;
    name: string;
    genericName: string;
    unit: string;
    scheduleType?: string | null;
  };
  supplier?: {
    id: string;
    name: string;
  } | null;
  createdAt: string;
}

export interface PharmacySupplierDetails {
  id: string;
  clinicId: string;
  name: string;
  contactName?: string | null;
  dlNumber?: string | null;
  gstin?: string | null;
  phone: string;
  email?: string | null;
  address?: string | null;
  creditDays: number;
  isActive: boolean;
  createdAt: string;
}

export interface PharmacyDispenseItemDetails {
  id: string;
  dispenseId: string;
  itemId: string;
  batchId: string;
  quantity: number;
  unitPrice: number;
  taxPercent: number;
  totalPrice: number;
  item?: {
    id: string;
    name: string;
    genericName: string;
    unit: string;
  };
  batch?: {
    id: string;
    batchNumber: string;
    expiryDate: string;
  };
}

export interface PharmacyDispenseDetails {
  id: string;
  clinicId: string;
  dispenseNumber: string;
  patientId?: string | null;
  consultationId?: string | null;
  admissionId?: string | null;
  dispensedById: string;
  totalAmount: number;
  discountAmount: number;
  netAmount: number;
  status: string;
  notes?: string | null;
  items: PharmacyDispenseItemDetails[];
  patient?: {
    id: string;
    patientCode: string;
    firstName: string;
    lastName: string;
    phone: string;
  } | null;
  dispensedByUser?: {
    id: string;
    firstName: string;
    lastName: string;
    email?: string;
  };
  createdAt: string;
}

// ==========================================
// NURSING STATION & MAR TYPES
// ==========================================

export interface MedicationScheduleDetails {
  id: string;
  clinicId: string;
  admissionId: string;
  medicineName: string;
  dosage: string;
  route: string;
  frequency: string;
  scheduledTime: string;
  status: 'PENDING' | 'GIVEN' | 'MISSED' | 'REFUSED' | 'HELD';
  administeredAt?: string | null;
  administeredBy?: string | null;
  remarks?: string | null;
  isOverdue?: boolean;
  admission?: {
    id: string;
    admissionNumber: string;
    patient?: {
      id: string;
      patientCode: string;
      firstName: string;
      lastName: string;
      gender: string;
    };
    bed?: {
      id: string;
      bedNumber: string;
      room?: {
        roomNumber: string;
        roomType: string;
      };
    };
  };
  nurse?: {
    id: string;
    firstName: string;
    lastName: string;
  } | null;
  createdAt: string;
}

export interface TprVitalsDetails {
  id: string;
  recordedAt: string;
  temperatureF: number;
  pulseBpm: number;
  respirationRate: number;
  systolicBp: number;
  diastolicBp: number;
  spo2Percent: number;
  notes?: string;
}

export interface ShiftHandoverDetails {
  id: string;
  clinicId: string;
  wardName: string;
  shiftName: 'MORNING' | 'EVENING' | 'NIGHT';
  handoverDate: string;
  outgoingNurseId: string;
  incomingNurseId?: string | null;
  criticalAlerts?: string | null;
  notes: string;
  status: 'SUBMITTED' | 'ACKNOWLEDGED';
  acknowledgedAt?: string | null;
  outgoingNurse?: {
    id: string;
    firstName: string;
    lastName: string;
  };
  incomingNurse?: {
    id: string;
    firstName: string;
    lastName: string;
  } | null;
  createdAt: string;
}

// WHY: Master directory types for cashless health insurers and TPAs
export interface InsuranceProviderDetails {
  id: string;
  clinicId: string;
  name: string;
  code?: string | null;
  tpaEmail?: string | null;
  tpaPortalUrl?: string | null;
  tollFreeNumber?: string | null;
  isActive: boolean;
  createdAt: string;
  _count?: {
    claims: number;
  };
}

// WHY: Cashless insurance pre-auth and claim life-cycle tracking interface
export interface InsuranceClaimDetails {
  id: string;
  clinicId: string;
  claimNumber: string;
  admissionId: string;
  patientId: string;
  providerId: string;
  policyNumber: string;
  tpaCardId?: string | null;
  corporateName?: string | null;
  preAuthAmountReq: number;
  preAuthAmountAppr: number;
  finalClaimAmount: number;
  approvedAmount: number;
  coPayAmount: number;
  deductionAmount: number;
  deductionReason?: string | null;
  status: 'PRE_AUTH_PENDING' | 'PRE_AUTH_APPROVED' | 'PRE_AUTH_QUERY' | 'ENHANCEMENT_REQUESTED' | 'SETTLED' | 'REJECTED';
  documentsBundleUrl?: string | null;
  submittedAt?: string | null;
  settledAt?: string | null;
  createdAt: string;
  patient?: {
    id: string;
    firstName: string;
    lastName: string;
    patientCode: string;
    phone: string;
    gender?: string;
    dateOfBirth?: string;
  };
  provider?: {
    id: string;
    name: string;
    code?: string | null;
    tpaEmail?: string | null;
    tollFreeNumber?: string | null;
  };
  admission?: {
    id: string;
    admissionNumber: string;
    status: string;
    admissionDate?: string;
    bed?: {
      bedNumber: string;
      room?: {
        roomNumber: string;
        roomType: string;
      };
    };
  };
}

export interface InsuranceSummaryDetails {
  totalClaims: number;
  preAuthPending: number;
  preAuthApproved: number;
  enhancementRequested: number;
  settledClaims: number;
  rejectedClaims: number;
  totalPreAuthRequested: number;
  totalApprovedValue: number;
  totalCoPayValue: number;
  totalDeductions: number;
}

// WHY: Operation Theatre room & equipment status interface
export interface OtRoomDetails {
  id: string;
  clinicId: string;
  name: string;
  roomType: 'MAJOR' | 'MINOR' | 'CARDIAC' | 'ORTHO' | 'OPHTHALMIC';
  hasVentilator: boolean;
  hasCArm: boolean;
  isActive: boolean;
  createdAt: string;
  _count?: {
    bookings: number;
  };
}

// WHY: WHO Surgical Safety Checklist (Sign-in, Time-out, Sign-out)
export interface OtChecklistDetails {
  id: string;
  bookingId: string;
  signInCompleted: boolean;
  timeOutCompleted: boolean;
  signOutCompleted: boolean;
  notes?: string | null;
  verifiedBy?: string | null;
  verifiedAt?: string | null;
}

// WHY: Surgical appointment booking dossier
export interface OtBookingDetails {
  id: string;
  clinicId: string;
  bookingNumber: string;
  otRoomId: string;
  patientId: string;
  admissionId?: string | null;
  leadSurgeonId: string;
  anaesthetistId?: string | null;
  procedureName: string;
  surgeryType: 'ELECTIVE' | 'EMERGENCY';
  scheduledDate: string;
  startTime: string;
  endTime: string;
  status: 'SCHEDULED' | 'IN_SURGERY' | 'RECOVERY' | 'COMPLETED' | 'CANCELLED';
  anaesthesiaType?: string | null;
  preOpNotes?: string | null;
  postOpNotes?: string | null;
  createdAt: string;
  otRoom?: {
    id: string;
    name: string;
    roomType: string;
    hasVentilator?: boolean;
    hasCArm?: boolean;
  };
  patient?: {
    id: string;
    firstName: string;
    lastName: string;
    patientCode: string;
    phone?: string;
    gender?: string;
    dateOfBirth?: string;
  };
  leadSurgeon?: {
    id: string;
    firstName: string;
    lastName: string;
  };
  anaesthetist?: {
    id: string;
    firstName: string;
    lastName: string;
  } | null;
  admission?: {
    id: string;
    admissionNumber: string;
    status: string;
  } | null;
  checklist?: OtChecklistDetails | null;
}

export interface OtSummaryDetails {
  totalRooms: number;
  activeRooms: number;
  inSurgeryNow: number;
  scheduledCount: number;
  inRecoveryCount: number;
  completedCount: number;
  emergencyCases: number;
  electiveCases: number;
  totalBookings: number;
}

// WHY: Emergency Department triage encounter & Medico-Legal Case interface
export interface EmergencyEncounterDetails {
  id: string;
  clinicId: string;
  encounterNumber: string;
  patientId: string;
  doctorId?: string | null;
  nurseId?: string | null;
  bedNumber?: string | null;
  esiLevel: number; // 1 to 5
  chiefComplaint: string;
  arrivalMode: 'WALK_IN' | 'AMBULANCE' | 'POLICE' | 'TRANSFER';
  arrivalVitals?: {
    temperatureF?: number;
    pulseBpm?: number;
    bpSystolic?: number;
    bpDiastolic?: number;
    spo2?: number;
    gcs?: number;
    painScore?: number;
  } | null;
  isMlc: boolean;
  mlcNumber?: string | null;
  policeStationName?: string | null;
  constableBadgeNumber?: string | null;
  mlcDetails?: string | null;
  disposition: 'UNDER_TREATMENT' | 'ADMITTED_IPD' | 'TRANSFERRED' | 'DISCHARGED_AMA' | 'DISCHARGED_HOME' | 'DECEASED';
  dispositionNotes?: string | null;
  dispositionTime?: string | null;
  triageTime: string;
  createdAt: string;
  patient?: {
    id: string;
    firstName: string;
    lastName: string;
    patientCode: string;
    phone?: string;
    gender?: string;
    dateOfBirth?: string;
  };
  doctor?: {
    id: string;
    firstName: string;
    lastName: string;
  } | null;
  nurse?: {
    id: string;
    firstName: string;
    lastName: string;
  } | null;
}

export interface EmergencySummaryDetails {
  totalEncounters: number;
  activeUnderTreatment: number;
  esi1Resuscitation: number;
  esi2Emergent: number;
  esi3Urgent: number;
  totalMlcCases: number;
  admittedCount: number;
}

export interface AbhaProfileDetails {
  id: string;
  clinicId: string;
  patientId: string;
  abhaNumber?: string | null;
  abhaAddress?: string | null;
  healthIdNumber?: string | null;
  kycVerified: boolean;
  verificationMethod?: string | null;
  consentStatus: string;
  linkToken?: string | null;
  hipId?: string | null;
  createdAt: string;
  updatedAt: string;
  patient?: {
    id: string;
    firstName: string;
    lastName: string;
    patientCode: string;
    phone?: string;
    gender?: string;
    dateOfBirth?: string;
  };
}

export interface FhirBundleDetails {
  id: string;
  clinicId: string;
  patientId: string;
  bundleType: string;
  fhirVersion: string;
  bundleJson: Record<string, unknown>;
  status: string;
  exportUrl?: string | null;
  createdAt: string;
  updatedAt: string;
  patient?: {
    id: string;
    firstName: string;
    lastName: string;
    patientCode: string;
  };
}

export interface AbdmSummaryDetails {
  totalLinkedAbha: number;
  kycVerifiedCount: number;
  totalFhirBundles: number;
  activeConsents: number;
  bundleBreakdown: Array<{
    type: string;
    count: number;
  }>;
}





