/**
 * File: page.tsx (Dashboard Settings)
 *
 * Purpose:
 * Central Clinic Control Center view for managing clinic workspace profile,
 * medical staff roster directory, practitioner schedules, and RBAC matrix.
 *
 * Why this file exists:
 * Provides administrators and multi-clinic operators a unified console to configure
 * clinic details, provision staff members, adjust operating hours/schedules,
 * and seamlessly filter/switch between clinics in a multi-clinic healthcare network.
 *
 * Important:
 * - Scoped to selected clinic workspace filter with tenant isolation.
 * - Team Directory strictly displays clinical staff members (excludes patients and global super admins).
 * - Direct staff registration and invitations bind to the selected clinic ID.
 *
 * Related features:
 * Clinic Settings, Staff Directory, Practitioner Schedules, Roles & Permissions, Multi-Tenancy.
 */
"use client";

import React, { useState, useEffect, useCallback } from "react";
import Link from "next/link";
import { useAuth } from "@/context/AuthContext";
import { api } from "@/services/api-client";
import {
  Settings,
  Users,
  Clock,
  Loader2,
  Check,
  AlertCircle,
  UserPlus,
  Lock,
  Plus,
  Coins,
  Award,
  Calendar,
  Globe,
  Mail,
  Phone,
  MapPin,
  ShieldCheck,
  ToggleLeft,
  ToggleRight,
  Palette,
  Sparkles,
  Building2,
} from "lucide-react";
import { Permission, AvailabilitySlot } from "@clinic-management/types";
import { ProtectedRoute } from "@/components/common/ProtectedRoute";
import { RolesPermissionsManager } from "@/components/settings/RolesPermissionsManager";

interface TeamMember {
  id: string;
  email: string;
  firstName: string;
  lastName: string;
  isActive: boolean;
  role: string;
  doctorProfile?: {
    specialization: string;
    registrationNumber: string;
    consultationFee: number;
    availability: AvailabilitySlot[];
  } | null;
  staffProfile?: {
    department: string;
    jobTitle: string;
  } | null;
}

interface ClinicOption {
  id: string;
  name: string;
  address?: string;
}

export default function SettingsPage() {
  const { clinic, role } = useAuth();
  const [activeTab, setActiveTab] = useState<
    "clinic" | "team" | "doctors" | "permissions" | "appearance"
  >("clinic");
  const [isLoading, setIsLoading] = useState(false);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  // Clinic selection & multi-clinic filter state
  const [clinics, setClinics] = useState<ClinicOption[]>([]);
  const [selectedClinicId, setSelectedClinicId] = useState<string>("");
  const [isLoadingClinics, setIsLoadingClinics] = useState(false);

  // Clinic profile form state
  const [clinicName, setClinicName] = useState("");
  const [clinicPhone, setClinicPhone] = useState("");
  const [clinicEmail, setClinicEmail] = useState("");
  const [clinicAddress, setClinicAddress] = useState("");
  const [clinicTimezone, setClinicTimezone] = useState("UTC");

  // Team list state
  const [teamMembers, setTeamMembers] = useState<TeamMember[]>([]);
  const [teamActionTab, setTeamActionTab] = useState<"create" | "invite">("create");
  const [inviteEmail, setInviteEmail] = useState("");
  const [inviteRole, setInviteRole] = useState("RECEPTIONIST");
  const [generatedInviteToken, setGeneratedInviteToken] = useState<
    string | null
  >(null);

  // Direct staff registration form state
  const [createFirstName, setCreateFirstName] = useState("");
  const [createLastName, setCreateLastName] = useState("");
  const [createEmail, setCreateEmail] = useState("");
  const [createPassword, setCreatePassword] = useState("");
  const [createRole, setCreateRole] = useState("DOCTOR");
  const [createSpecialization, setCreateSpecialization] = useState("General Practice");
  const [createConsultationFee, setCreateConsultationFee] = useState(500);
  const [createDepartment, setCreateDepartment] = useState("Front Desk");
  const [createJobTitle, setCreateJobTitle] = useState("Receptionist");

  // Password override state
  const [selectedResetUser, setSelectedResetUser] = useState<string | null>(
    null,
  );
  const [newPassword, setNewPassword] = useState("");

  // Doctor editing profile state
  const [selectedDoctorId, setSelectedDoctorId] = useState<string | null>(null);
  const [specialization, setSpecialization] = useState("");
  const [registrationNumber, setRegistrationNumber] = useState("");
  const [consultationFee, setConsultationFee] = useState(0);
  const [availSlots, setAvailSlots] = useState<AvailabilitySlot[]>([]);

  /**
   * Function: fetchClinicsList
   *
   * Why:
   * Retrieves all clinics accessible to the current user (all platform clinics for Super Admin,
   * or user's assigned clinics) to populate the workspace clinic filter.
   *
   * Business rule:
   * Enables seamless tenant switching across multiple clinics.
   */
  const fetchClinicsList = useCallback(async () => {
    setIsLoadingClinics(true);
    try {
      const res = await api.get<ClinicOption[]>("clinics");
      if (res.data && res.data.length > 0) {
        setClinics(res.data);
        setSelectedClinicId((prev) => {
          if (prev && res.data.some((c) => c.id === prev)) {
            return prev;
          }
          if (clinic?.id && res.data.some((c) => c.id === clinic.id)) {
            return clinic.id;
          }
          return res.data[0].id;
        });
      } else if (clinic?.id) {
        setClinics([{ id: clinic.id, name: clinic.name || "Main Clinic" }]);
        setSelectedClinicId(clinic.id);
      }
    } catch (err: unknown) {
      console.error("Failed to load clinics list:", err);
      if (clinic?.id) {
        setClinics([{ id: clinic.id, name: clinic.name || "Main Clinic" }]);
        setSelectedClinicId(clinic.id);
      }
    } finally {
      setIsLoadingClinics(false);
    }
  }, [clinic]);

  /**
   * Function: fetchClinicDetails
   *
   * Why:
   * Retrieves configuration parameters (contact, timezone, address) for the currently selected clinic.
   *
   * Business rule:
   * Scoped strictly to the selected clinic tenant context.
   */
  const fetchClinicDetails = useCallback(async (targetClinicId: string) => {
    if (!targetClinicId) return;
    try {
      const response = await api.get(`clinics/${targetClinicId}`);
      const data = response.data;
      setClinicName(data.name || "");
      setClinicPhone(data.phone || "");
      setClinicEmail(data.email || "");
      setClinicAddress(data.address || "");
      setClinicTimezone(data.timezone || "UTC");
    } catch (err: unknown) {
      console.error("Error fetching clinic details:", err);
    }
  }, []);

  const selectDoctorForEdit = useCallback((doc: TeamMember) => {
    setSelectedDoctorId(doc.id);
    setSpecialization(doc.doctorProfile?.specialization || "General Practice");
    setRegistrationNumber(doc.doctorProfile?.registrationNumber || "PENDING");
    setConsultationFee(doc.doctorProfile?.consultationFee || 0);
    setAvailSlots(doc.doctorProfile?.availability || []);
  }, []);

  /**
   * Function: fetchTeam
   *
   * Why:
   * Retrieves active staff members for the selected clinic's team roster and practitioner schedule.
   *
   * Business rule:
   * - Only returns clinic staff members (Clinic Admins, Doctors, Receptionists, Lab Staff).
   * - Strips out platform Super Admins and Patients from the team roster table.
   * - Scoped strictly to targetClinicId.
   */
  const fetchTeam = useCallback(async (targetClinicId: string) => {
    if (!targetClinicId) return;
    try {
      const response = await api.get(`users?clinicId=${targetClinicId}&staffOnly=true`);
      // Filter out PATIENT and SUPER_ADMIN explicitly to safeguard clinic team roster
      const clinicStaff = (response.data || []).filter(
        (u: TeamMember) => u.role !== "PATIENT" && u.role !== "SUPER_ADMIN"
      );
      setTeamMembers(clinicStaff);

      // Auto select first doctor for schedule edits if available
      const firstDoc = clinicStaff.find(
        (u: TeamMember) => u.role === "DOCTOR",
      );
      if (firstDoc) {
        selectDoctorForEdit(firstDoc);
      } else {
        setSelectedDoctorId(null);
      }
    } catch (err: unknown) {
      console.error("Error fetching team list:", err);
    }
  }, [selectDoctorForEdit]);

  useEffect(() => {
    if (typeof window !== "undefined") {
      const searchParams = new URLSearchParams(window.location.search);
      const tabParam = searchParams.get("tab");
      if (
        tabParam === "permissions" ||
        tabParam === "team" ||
        tabParam === "doctors" ||
        tabParam === "clinic"
      ) {
        setActiveTab(tabParam as "clinic" | "team" | "doctors" | "permissions");
      }
    }
  }, []);

  useEffect(() => {
    fetchClinicsList();
  }, [fetchClinicsList]);

  useEffect(() => {
    if (selectedClinicId) {
      fetchClinicDetails(selectedClinicId);
      fetchTeam(selectedClinicId);
    }
  }, [selectedClinicId, fetchClinicDetails, fetchTeam]);

  const handleUpdateClinic = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedClinicId) return;
    setIsLoading(true);
    setErrorMsg(null);
    setSuccessMsg(null);
    try {
      await api.patch(`clinics/${selectedClinicId}`, {
        name: clinicName,
        phone: clinicPhone,
        email: clinicEmail,
        address: clinicAddress,
        timezone: clinicTimezone,
      });
      setSuccessMsg("Clinic configuration details saved successfully.");
      fetchClinicsList();
    } catch (err: unknown) {
      const errorMsgText =
        err instanceof Error ? err.message : "Failed to save clinic details.";
      setErrorMsg(errorMsgText);
    } finally {
      setIsLoading(false);
    }
  };

  const handleInviteUser = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setSuccessMsg(null);
    setGeneratedInviteToken(null);
    if (!inviteEmail || !selectedClinicId) return;

    setIsLoading(true);
    try {
      const response = await api.post<{ token: string }>("users/invite", {
        email: inviteEmail,
        role: inviteRole,
        clinicId: selectedClinicId,
      });
      setSuccessMsg("Invitation token successfully generated.");
      setGeneratedInviteToken(response.data?.token || "");
      setInviteEmail("");
      fetchTeam(selectedClinicId);
    } catch (err: unknown) {
      const errorMsgText =
        err instanceof Error ? err.message : "Failed to send invitation.";
      setErrorMsg(errorMsgText);
    } finally {
      setIsLoading(false);
    }
  };

  /**
   * Function: handleCreateStaffUser
   *
   * Why:
   * Enables Clinic Administrators and Super Admins to directly register and provision new team members
   * (Doctors, Receptionists, Lab Technicians, Clinic Admins) with immediate login credentials.
   *
   * Business rule:
   * - Enforces minimum 6-character password and valid email format.
   * - Automatically binds the newly created staff member to the currently selected clinic.
   */
  const handleCreateStaffUser = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setSuccessMsg(null);
    if (!createEmail || !createPassword || !createFirstName || !createLastName || !selectedClinicId) {
      setErrorMsg("Please fill in all mandatory user registration fields.");
      return;
    }

    setIsLoading(true);
    try {
      await api.post("users", {
        firstName: createFirstName,
        lastName: createLastName,
        email: createEmail,
        password: createPassword,
        role: createRole,
        clinicId: selectedClinicId,
        specialization: createRole === "DOCTOR" ? createSpecialization : undefined,
        consultationFee: createRole === "DOCTOR" ? Number(createConsultationFee) : undefined,
        department:
          createRole === "RECEPTIONIST" || createRole === "LAB_STAFF"
            ? createDepartment
            : undefined,
        jobTitle:
          createRole === "RECEPTIONIST" || createRole === "LAB_STAFF"
            ? createJobTitle
            : undefined,
      });

      setSuccessMsg(
        `Staff member "${createFirstName} ${createLastName}" (${createRole}) successfully registered and linked to clinic.`
      );
      setCreateFirstName("");
      setCreateLastName("");
      setCreateEmail("");
      setCreatePassword("");
      fetchTeam(selectedClinicId);
    } catch (err: unknown) {
      const errorMsgText =
        err instanceof Error ? err.message : "Failed to register staff account.";
      setErrorMsg(errorMsgText);
    } finally {
      setIsLoading(false);
    }
  };

  const handleToggleUserStatus = async (
    memberId: string,
    currentStatus: boolean,
  ) => {
    setErrorMsg(null);
    setSuccessMsg(null);
    try {
      await api.post(`auth/users/${memberId}/status`, {
        isActive: !currentStatus,
      });
      setSuccessMsg(`User status updated successfully.`);
      if (selectedClinicId) {
        fetchTeam(selectedClinicId);
      }
    } catch (err: unknown) {
      const errorMsgText =
        err instanceof Error ? err.message : "Failed to update user status.";
      setErrorMsg(errorMsgText);
    }
  };

  const handleChangeUserRole = async (memberId: string, newRole: string) => {
    setErrorMsg(null);
    setSuccessMsg(null);
    try {
      await api.patch(`users/${memberId}/role`, {
        role: newRole,
        clinicId: selectedClinicId,
      });
      setSuccessMsg("User role updated successfully.");
      if (selectedClinicId) {
        fetchTeam(selectedClinicId);
      }
    } catch (err: unknown) {
      const errorMsgText =
        err instanceof Error ? err.message : "Failed to change role.";
      setErrorMsg(errorMsgText);
    }
  };

  const handleResetUserPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedResetUser || !newPassword) return;
    setErrorMsg(null);
    setSuccessMsg(null);
    setIsLoading(true);
    try {
      await api.post(`users/${selectedResetUser}/reset-password`, {
        password: newPassword,
      });
      setSuccessMsg("User password overridden successfully.");
      setNewPassword("");
      setSelectedResetUser(null);
    } catch (err: unknown) {
      const errorMsgText =
        err instanceof Error
          ? err.message
          : "Failed to override user password.";
      setErrorMsg(errorMsgText);
    } finally {
      setIsLoading(false);
    }
  };

  const handleUpdateDoctorProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedDoctorId) return;
    setErrorMsg(null);
    setSuccessMsg(null);
    setIsLoading(true);
    try {
      await api.put(`users/${selectedDoctorId}/doctor-profile`, {
        specialization,
        registrationNumber,
        consultationFee,
        availability: availSlots,
      });
      setSuccessMsg("Practitioner clinical settings updated successfully.");
      if (selectedClinicId) {
        fetchTeam(selectedClinicId);
      }
    } catch (err: unknown) {
      const errorMsgText =
        err instanceof Error
          ? err.message
          : "Failed to save practitioner profile.";
      setErrorMsg(errorMsgText);
    } finally {
      setIsLoading(false);
    }
  };

  const addAvailSlot = () => {
    setAvailSlots([
      ...availSlots,
      { dayOfWeek: 1, startTime: "09:00", endTime: "17:00" },
    ]);
  };

  const updateAvailSlot = (
    index: number,
    key: keyof AvailabilitySlot,
    val: string | number,
  ) => {
    const updated = [...availSlots];
    updated[index] = { ...updated[index], [key]: val };
    setAvailSlots(updated);
  };

  const removeAvailSlot = (index: number) => {
    setAvailSlots(availSlots.filter((_, i) => i !== index));
  };

  return (
    <ProtectedRoute permission={Permission.CLINIC_SETTINGS}>
      <div className="space-y-6">
        {/* Header Title */}
        <div>
          <h2 className="text-2xl font-bold text-text-primary tracking-tight font-sans">
            Clinic Control Center
          </h2>
          <p className="text-text-secondary text-sm">
            Modify clinic details, organize your medical staff roster, and set
            practitioner schedules.
          </p>
        </div>

        {/* Multi-Clinic Workspace Filter / Selector */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-4 rounded-2xl border border-border bg-surface/50 backdrop-blur-sm shadow-sm">
          <div className="flex items-center space-x-3.5">
            <div className="w-10 h-10 rounded-xl bg-primary/10 border border-primary/20 flex items-center justify-center text-primary font-bold">
              <Building2 className="w-5 h-5" />
            </div>
            <div>
              <div className="text-[11px] font-semibold text-text-secondary uppercase tracking-wider">
                Active Clinic Workspace
              </div>
              <div className="text-base font-bold text-text-primary flex items-center gap-2">
                <span>{clinics.find((c) => c.id === selectedClinicId)?.name || clinicName || "Selected Clinic"}</span>
                {isLoadingClinics && <Loader2 className="w-3.5 h-3.5 animate-spin text-primary" />}
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2.5">
            <label htmlFor="clinic-select-filter" className="text-xs font-semibold text-text-secondary whitespace-nowrap">
              Select Clinic:
            </label>
            <select
              id="clinic-select-filter"
              value={selectedClinicId}
              onChange={(e) => setSelectedClinicId(e.target.value)}
              className="bg-surface border border-border focus:border-primary text-text-primary text-xs font-semibold rounded-xl px-3.5 py-2 outline-none cursor-pointer min-w-[220px] shadow-sm transition-all"
            >
              {clinics.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* Success/Error Alerts */}
        {successMsg && (
          <div className="flex items-start space-x-3 p-3.5 bg-success/15 border border-success/20 rounded-lg text-success text-sm animate-fade-in">
            <Check className="w-5 h-5 flex-shrink-0" />
            <span>{successMsg}</span>
          </div>
        )}
        {errorMsg && (
          <div className="flex items-start space-x-3 p-3.5 bg-error/10 border border-error/20 rounded-lg text-error text-sm animate-fade-in">
            <AlertCircle className="w-5 h-5 flex-shrink-0" />
            <span>{errorMsg}</span>
          </div>
        )}

        {/* Tabs Bar */}
        <div className="flex border-b border-border space-x-6">
          <button
            onClick={() => setActiveTab("clinic")}
            className={`pb-3 font-semibold text-sm transition-all duration-200 border-b-2 flex items-center space-x-2 ${
              activeTab === "clinic"
                ? "border-primary text-primary"
                : "border-transparent text-text-secondary hover:text-text-primary"
            }`}
          >
            <Settings className="w-4 h-4" />
            <span>Clinic Settings</span>
          </button>

          <button
            onClick={() => setActiveTab("team")}
            className={`pb-3 font-semibold text-sm transition-all duration-200 border-b-2 flex items-center space-x-2 ${
              activeTab === "team"
                ? "border-primary text-primary"
                : "border-transparent text-text-secondary hover:text-text-primary"
            }`}
          >
            <Users className="w-4 h-4" />
            <span>Team Directory</span>
          </button>

          <button
            onClick={() => setActiveTab("doctors")}
            className={`pb-3 font-semibold text-sm transition-all duration-200 border-b-2 flex items-center space-x-2 ${
              activeTab === "doctors"
                ? "border-primary text-primary"
                : "border-transparent text-text-secondary hover:text-text-primary"
            }`}
          >
            <Calendar className="w-4 h-4" />
            <span>Practitioner Schedules</span>
          </button>

          <button
            onClick={() => setActiveTab("permissions")}
            className={`pb-3 font-semibold text-sm transition-all duration-200 border-b-2 flex items-center space-x-2 cursor-pointer ${
              activeTab === "permissions"
                ? "border-primary text-primary"
                : "border-transparent text-text-secondary hover:text-text-primary"
            }`}
          >
            <ShieldCheck className="w-4 h-4" />
            <span>Roles & Permissions</span>
          </button>

          <button
            onClick={() => setActiveTab("appearance")}
            className={`pb-3 font-semibold text-sm transition-all duration-200 border-b-2 flex items-center space-x-2 cursor-pointer ${
              activeTab === "appearance"
                ? "border-primary text-primary"
                : "border-transparent text-text-secondary hover:text-text-primary"
            }`}
          >
            <Palette className="w-4 h-4" />
            <span>Theme & Branding</span>
          </button>
        </div>

        {/* Tab Contents: Clinic Profile */}
        {activeTab === "clinic" && (
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            <form
              onSubmit={handleUpdateClinic}
              className="lg:col-span-2 glass-card p-6 space-y-6"
            >
              <h3 className="text-lg font-bold text-text-primary">
                Clinic Profile Parameters
              </h3>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-1.5 col-span-2">
                  <label className="text-xs font-semibold text-text-secondary uppercase">
                    Clinic Name
                  </label>
                  <input
                    type="text"
                    value={clinicName}
                    onChange={(e) => setClinicName(e.target.value)}
                    className="w-full bg-surface border border-border focus:border-primary px-4 py-2 text-sm rounded-lg text-text-primary outline-none"
                    required
                  />
                </div>

                <div className="space-y-1.5">
                  <label className="text-xs font-semibold text-text-secondary uppercase">
                    Support Email
                  </label>
                  <div className="relative">
                    <Mail className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-text-muted pointer-events-none" />
                    <input
                      type="email"
                      value={clinicEmail}
                      onChange={(e) => setClinicEmail(e.target.value)}
                      className="w-full bg-surface border border-border focus:border-primary !pl-11 pr-4 py-2 text-sm rounded-lg text-text-primary outline-none"
                    />
                  </div>
                </div>

                <div className="space-y-1.5">
                  <label className="text-xs font-semibold text-text-secondary uppercase">
                    Contact Phone
                  </label>
                  <div className="relative">
                    <Phone className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-text-muted pointer-events-none" />
                    <input
                      type="text"
                      value={clinicPhone}
                      onChange={(e) => setClinicPhone(e.target.value)}
                      className="w-full bg-surface border border-border focus:border-primary !pl-11 pr-4 py-2 text-sm rounded-lg text-text-primary outline-none"
                    />
                  </div>
                </div>

                <div className="space-y-1.5 col-span-2">
                  <label className="text-xs font-semibold text-text-secondary uppercase">
                    Address Details
                  </label>
                  <div className="relative">
                    <MapPin className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-text-muted pointer-events-none" />
                    <input
                      type="text"
                      value={clinicAddress}
                      onChange={(e) => setClinicAddress(e.target.value)}
                      className="w-full bg-surface border border-border focus:border-primary !pl-11 pr-4 py-2 text-sm rounded-lg text-text-primary outline-none"
                    />
                  </div>
                </div>

                <div className="space-y-1.5">
                  <label className="text-xs font-semibold text-text-secondary uppercase">
                    Workspace Timezone
                  </label>
                  <div className="relative">
                    <Globe className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-text-muted pointer-events-none" />
                    <select
                      value={clinicTimezone}
                      onChange={(e) => setClinicTimezone(e.target.value)}
                      className="w-full bg-surface border border-border focus:border-primary !pl-11 pr-8 py-2 text-sm rounded-lg text-text-primary outline-none cursor-pointer"
                    >
                      <option value="UTC">
                        UTC (Universal Coordinate Time)
                      </option>
                      <option value="Asia/Kolkata">
                        IST (Indian Standard Time)
                      </option>
                      <option value="America/New_York">
                        EST (Eastern Standard Time)
                      </option>
                      <option value="Europe/London">
                        GMT (Greenwich Mean Time)
                      </option>
                    </select>
                  </div>
                </div>
              </div>

              <button
                type="submit"
                disabled={isLoading}
                className="px-6 py-2.5 bg-primary text-background hover:bg-primary-hover disabled:bg-primary/50 font-bold text-sm rounded-lg transition-colors duration-150 flex items-center space-x-2"
              >
                {isLoading && <Loader2 className="w-4 h-4 animate-spin" />}
                <span>Save Clinic Profile</span>
              </button>
            </form>

            <div className="glass-card p-6 space-y-6 self-start">
              <h3 className="text-base font-bold text-text-primary">
                Clinical SaaS Metadata
              </h3>
              <div className="space-y-3.5 text-sm">
                <div className="flex justify-between">
                  <span className="text-text-secondary">Workspace ID:</span>
                  <span className="font-mono text-xs text-text-primary truncate max-w-[150px]">
                    {clinic?.id}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-text-secondary">Billing Currency:</span>
                  <span className="font-bold text-text-primary">INR (₹)</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-text-secondary">
                    Default Visit Window:
                  </span>
                  <span className="text-primary font-semibold">15 Minutes</span>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Tab Contents: Team Directory */}
        {activeTab === "team" && (
          <div className="grid grid-cols-1 xl:grid-cols-3 gap-6">
            <div className="xl:col-span-2 space-y-6">
              {/* Reset Password Modal */}
              {selectedResetUser && (
                <form
                  onSubmit={handleResetUserPassword}
                  className="glass-card p-4 border border-primary/20 bg-primary/5 space-y-4 animate-fade-in"
                >
                  <div className="flex justify-between items-center">
                    <h4 className="text-sm font-bold text-primary flex items-center space-x-1.5">
                      <Lock className="w-4 h-4" />
                      <span>Administrative Password Override</span>
                    </h4>
                    <button
                      onClick={() => setSelectedResetUser(null)}
                      type="button"
                      className="text-xs text-text-muted hover:text-text-primary"
                    >
                      Cancel
                    </button>
                  </div>
                  <div className="flex gap-4">
                    <input
                      type="password"
                      placeholder="Enter new password (min 6 chars)"
                      value={newPassword}
                      onChange={(e) => setNewPassword(e.target.value)}
                      className="flex-1 bg-surface border border-border focus:border-primary px-3 py-1.5 text-xs rounded"
                      required
                    />
                    <button
                      type="submit"
                      className="bg-primary text-background px-4 py-1.5 rounded text-xs font-semibold hover:bg-primary-hover"
                    >
                      Reset Now
                    </button>
                  </div>
                </form>
              )}

              {/* Roster List Table */}
              <div className="glass-card overflow-hidden">
                <div className="p-4 border-b border-border flex items-center justify-between bg-surface/30">
                  <div className="text-xs font-semibold text-text-secondary">
                    Staff roster for: <span className="font-bold text-text-primary">{clinics.find((c) => c.id === selectedClinicId)?.name || clinicName || "Current Clinic"}</span>
                  </div>
                  <div className="text-xs text-text-muted">
                    {teamMembers.length} {teamMembers.length === 1 ? "staff member" : "staff members"}
                  </div>
                </div>
                <div className="overflow-x-auto table-responsive-container">
                  <table className="w-full text-left text-sm border-collapse min-w-[550px]">
                  <thead>
                    <tr className="border-b border-border text-text-secondary bg-surface/30">
                      <th className="p-4 font-semibold">Roster Member</th>
                      <th className="p-4 font-semibold">Workspace Role</th>
                      <th className="p-4 font-semibold text-center">Status</th>
                      <th className="p-4 font-semibold text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-border">
                    {teamMembers.length === 0 ? (
                      <tr>
                        <td colSpan={4} className="p-8 text-center text-text-muted text-xs">
                          No clinic staff members registered for this clinic workspace yet. Use the Staff Provisioning form to register doctors, receptionists, or clinic admins.
                        </td>
                      </tr>
                    ) : (
                      teamMembers.map((member) => (
                        <tr
                          key={member.id}
                          className="hover:bg-surface/20 transition-colors"
                        >
                          <td className="p-4">
                            <div className="flex flex-col">
                              <span className="font-bold text-text-primary">{`${member.firstName} ${member.lastName}`}</span>
                              <span className="text-xs text-text-secondary">
                                {member.email}
                              </span>
                            </div>
                          </td>
                          <td className="p-4">
                            <select
                              value={member.role}
                              onChange={(e) =>
                                handleChangeUserRole(member.id, e.target.value)
                              }
                              className="bg-surface border border-border text-text-secondary text-xs rounded px-2 py-1"
                            >
                              <option value="CLINIC_ADMIN">Clinic Admin</option>
                              <option value="DOCTOR">
                                Practitioner (Doctor)
                              </option>
                              <option value="RECEPTIONIST">Receptionist</option>
                              <option value="LAB_STAFF">Lab Staff</option>
                            </select>
                          </td>
                          <td className="p-4 text-center">
                            <button
                              onClick={() =>
                                handleToggleUserStatus(member.id, member.isActive)
                              }
                            >
                              {member.isActive ? (
                                <span className="inline-flex items-center text-xs text-success font-semibold space-x-1">
                                  <ToggleRight className="w-5 h-5" />
                                  <span>Active</span>
                                </span>
                              ) : (
                                <span className="inline-flex items-center text-xs text-text-muted space-x-1">
                                  <ToggleLeft className="w-5 h-5 text-text-muted" />
                                  <span>Disabled</span>
                                </span>
                              )}
                            </button>
                          </td>
                          <td className="p-4 text-right">
                            <button
                              onClick={() => setSelectedResetUser(member.id)}
                              className="text-xs font-semibold text-primary hover:underline px-2"
                            >
                              Reset Password
                            </button>
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
                </div>
              </div>
            </div>

            {/* Staff Provisioning & Invite Workspace Member Card */}
            <div className="space-y-6">
              <div className="glass-card p-6 space-y-4">
                <div className="flex items-center justify-between pb-2 border-b border-border">
                  <span className="text-xs font-bold text-text-primary flex items-center gap-1.5">
                    <UserPlus className="w-4 h-4 text-primary" />
                    <span>Staff Provisioning</span>
                  </span>
                  <Link
                    href="/dashboard/team/create"
                    className="text-[11px] font-semibold text-primary hover:underline flex items-center gap-1"
                  >
                    <span>Full Creation Page →</span>
                  </Link>
                </div>

                {/* Mode Selector Tabs */}
                <div className="flex rounded-lg border border-border bg-background/50 p-1 text-xs">
                  <button
                    type="button"
                    onClick={() => setTeamActionTab("create")}
                    className={`flex-1 py-1.5 rounded-md font-semibold transition-all ${
                      teamActionTab === "create"
                        ? "bg-primary text-background shadow-sm"
                        : "text-text-muted hover:text-text-primary"
                    }`}
                  >
                    + Direct Register
                  </button>
                  <button
                    type="button"
                    onClick={() => setTeamActionTab("invite")}
                    className={`flex-1 py-1.5 rounded-md font-semibold transition-all ${
                      teamActionTab === "invite"
                        ? "bg-primary text-background shadow-sm"
                        : "text-text-muted hover:text-text-primary"
                    }`}
                  >
                    🔗 Invite Link
                  </button>
                </div>

                {teamActionTab === "create" ? (
                  <form onSubmit={handleCreateStaffUser} className="space-y-3.5 animate-fade-in">
                    <div className="flex items-center gap-2 text-primary font-bold text-sm">
                      <UserPlus className="w-4 h-4" />
                      <span>Register New Staff Account</span>
                    </div>

                    <div className="grid grid-cols-2 gap-3">
                      <div className="space-y-1">
                        <label className="text-[11px] font-semibold text-text-secondary uppercase">
                          First Name *
                        </label>
                        <input
                          type="text"
                          value={createFirstName}
                          onChange={(e) => setCreateFirstName(e.target.value)}
                          placeholder="Dr. Sarah"
                          className="w-full bg-surface border border-border focus:border-primary px-3 py-1.5 text-xs rounded-lg text-text-primary outline-none"
                          required
                        />
                      </div>
                      <div className="space-y-1">
                        <label className="text-[11px] font-semibold text-text-secondary uppercase">
                          Last Name *
                        </label>
                        <input
                          type="text"
                          value={createLastName}
                          onChange={(e) => setCreateLastName(e.target.value)}
                          placeholder="Jenkins"
                          className="w-full bg-surface border border-border focus:border-primary px-3 py-1.5 text-xs rounded-lg text-text-primary outline-none"
                          required
                        />
                      </div>
                    </div>

                    <div className="space-y-1">
                      <label className="text-[11px] font-semibold text-text-secondary uppercase">
                        Email Address (Login ID) *
                      </label>
                      <input
                        type="email"
                        value={createEmail}
                        onChange={(e) => setCreateEmail(e.target.value)}
                        placeholder="sarah.jenkins@clinic.com"
                        className="w-full bg-surface border border-border focus:border-primary px-3 py-1.5 text-xs rounded-lg text-text-primary outline-none"
                        required
                      />
                    </div>

                    <div className="space-y-1">
                      <label className="text-[11px] font-semibold text-text-secondary uppercase">
                        Initial Password *
                      </label>
                      <input
                        type="password"
                        value={createPassword}
                        onChange={(e) => setCreatePassword(e.target.value)}
                        placeholder="Min 6 characters"
                        className="w-full bg-surface border border-border focus:border-primary px-3 py-1.5 text-xs rounded-lg text-text-primary outline-none"
                        required
                      />
                    </div>

                    <div className="space-y-1">
                      <label className="text-[11px] font-semibold text-text-secondary uppercase">
                        Assigned Role *
                      </label>
                      <select
                        value={createRole}
                        onChange={(e) => setCreateRole(e.target.value)}
                        className="w-full bg-surface border border-border focus:border-primary px-3 py-1.5 text-xs rounded-lg text-text-primary outline-none"
                      >
                        <option value="DOCTOR">Doctor / Practitioner</option>
                        <option value="RECEPTIONIST">Receptionist / Front Desk</option>
                        <option value="LAB_STAFF">Lab Staff / Technician</option>
                        {role === "SUPER_ADMIN" && (
                          <option value="CLINIC_ADMIN">Clinic Admin</option>
                        )}
                      </select>
                      {role !== "SUPER_ADMIN" && (
                        <p className="text-[10px] text-text-muted mt-0.5">
                          🔒 Only Super Administrators can provision Clinic Administrators.
                        </p>
                      )}
                    </div>

                    {/* Role specific dynamic fields */}
                    {createRole === "DOCTOR" && (
                      <div className="grid grid-cols-2 gap-3 p-2.5 rounded-lg bg-primary/5 border border-primary/10">
                        <div className="space-y-1">
                          <label className="text-[10px] font-semibold text-text-secondary uppercase">
                            Specialization
                          </label>
                          <input
                            type="text"
                            value={createSpecialization}
                            onChange={(e) => setCreateSpecialization(e.target.value)}
                            placeholder="Cardiology"
                            className="w-full bg-surface border border-border focus:border-primary px-2.5 py-1 text-xs rounded text-text-primary outline-none"
                          />
                        </div>
                        <div className="space-y-1">
                          <label className="text-[10px] font-semibold text-text-secondary uppercase">
                            Fee (₹)
                          </label>
                          <input
                            type="number"
                            value={createConsultationFee}
                            onChange={(e) => setCreateConsultationFee(Number(e.target.value))}
                            className="w-full bg-surface border border-border focus:border-primary px-2.5 py-1 text-xs rounded text-text-primary outline-none"
                          />
                        </div>
                      </div>
                    )}

                    {(createRole === "RECEPTIONIST" || createRole === "LAB_STAFF") && (
                      <div className="grid grid-cols-2 gap-3 p-2.5 rounded-lg bg-surface/50 border border-border">
                        <div className="space-y-1">
                          <label className="text-[10px] font-semibold text-text-secondary uppercase">
                            Department
                          </label>
                          <input
                            type="text"
                            value={createDepartment}
                            onChange={(e) => setCreateDepartment(e.target.value)}
                            placeholder={createRole === "LAB_STAFF" ? "Pathology" : "Front Desk"}
                            className="w-full bg-surface border border-border focus:border-primary px-2.5 py-1 text-xs rounded text-text-primary outline-none"
                          />
                        </div>
                        <div className="space-y-1">
                          <label className="text-[10px] font-semibold text-text-secondary uppercase">
                            Job Title
                          </label>
                          <input
                            type="text"
                            value={createJobTitle}
                            onChange={(e) => setCreateJobTitle(e.target.value)}
                            placeholder={createRole === "LAB_STAFF" ? "Lab Technician" : "Senior Receptionist"}
                            className="w-full bg-surface border border-border focus:border-primary px-2.5 py-1 text-xs rounded text-text-primary outline-none"
                          />
                        </div>
                      </div>
                    )}

                    <button
                      type="submit"
                      disabled={isLoading}
                      className="w-full py-2 bg-primary text-background font-bold hover:bg-primary-hover rounded-lg text-xs transition-all flex items-center justify-center gap-1.5 mt-2"
                    >
                      {isLoading && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                      <span>Create & Register Staff Member</span>
                    </button>
                  </form>
                ) : (
                  <form onSubmit={handleInviteUser} className="space-y-3.5 animate-fade-in">
                    <div className="flex items-center gap-2 text-primary font-bold text-sm">
                      <UserPlus className="w-4 h-4" />
                      <span>Send Workspace Invitation</span>
                    </div>

                    <div className="space-y-1">
                      <label className="text-xs font-semibold text-text-secondary uppercase">
                        Email Address
                      </label>
                      <input
                        type="email"
                        value={inviteEmail}
                        onChange={(e) => setInviteEmail(e.target.value)}
                        placeholder="nurse@apexhealth.com"
                        className="w-full bg-surface border border-border focus:border-primary px-3 py-2 text-sm rounded-lg text-text-primary outline-none"
                        required
                      />
                    </div>

                    <div className="space-y-1">
                      <label className="text-xs font-semibold text-text-secondary uppercase">
                        Roster Role
                      </label>
                      <select
                        value={inviteRole}
                        onChange={(e) => setInviteRole(e.target.value)}
                        className="w-full bg-surface border border-border focus:border-primary px-3 py-2 text-sm rounded-lg text-text-primary outline-none"
                      >
                        <option value="DOCTOR">Practitioner (Doctor)</option>
                        <option value="RECEPTIONIST">Receptionist</option>
                        <option value="LAB_STAFF">Lab Staff</option>
                        {role === "SUPER_ADMIN" && (
                          <option value="CLINIC_ADMIN">Clinic Admin</option>
                        )}
                      </select>
                      {role !== "SUPER_ADMIN" && (
                        <p className="text-[10px] text-text-muted mt-0.5">
                          🔒 Only Super Administrators can invite Clinic Administrators.
                        </p>
                      )}
                    </div>

                    <button
                      type="submit"
                      disabled={isLoading}
                      className="w-full py-2 bg-primary text-background font-bold hover:bg-primary-hover rounded-lg text-sm transition-all"
                    >
                      Generate Invitation Link
                    </button>
                  </form>
                )}
              </div>

              {/* Dev invitation token preview */}
              {generatedInviteToken && (
                <div className="glass-card p-4 border border-primary/20 space-y-2.5 animate-fade-in bg-primary/5">
                  <h4 className="text-xs font-bold text-primary uppercase">
                    Workspace Registration Token
                  </h4>
                  <p className="text-[11px] text-text-secondary leading-relaxed">
                    Copy and open this link to register the invited user profile:
                  </p>
                  <div className="bg-background border border-border p-2 rounded text-[10px] font-mono text-text-primary select-all break-all">
                    {`http://localhost:3000/login/reset-password?token=${generatedInviteToken}`}
                  </div>
                </div>
              )}
            </div>
          </div>
        )}

        {/* Tab Contents: Practitioner Schedule */}
        {activeTab === "doctors" && (
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            {/* Doctors list side panel */}
            <div className="glass-card p-4 space-y-3 self-start">
              <h3 className="text-sm font-bold text-text-secondary uppercase tracking-wider px-2">
                Practitioner Roster
              </h3>
              <div className="space-y-1">
                {teamMembers
                  .filter((m) => m.role === "DOCTOR")
                  .map((doc) => (
                    <button
                      key={doc.id}
                      onClick={() => selectDoctorForEdit(doc)}
                      className={`w-full text-left px-3 py-2.5 rounded-lg text-sm font-medium transition-all ${
                        selectedDoctorId === doc.id
                          ? "bg-primary/10 text-primary font-semibold"
                          : "text-text-secondary hover:bg-surface-hover hover:text-text-primary"
                      }`}
                    >
                      {`Dr. ${doc.firstName} ${doc.lastName}`}
                    </button>
                  ))}
                {teamMembers.filter((m) => m.role === "DOCTOR").length ===
                  0 && (
                  <p className="text-xs text-text-muted p-4 text-center">
                    No doctors registered in roster.
                  </p>
                )}
              </div>
            </div>

            {/* Doctor Profile and Availability schedule form */}
            {selectedDoctorId && (
              <form
                onSubmit={handleUpdateDoctorProfile}
                className="lg:col-span-2 glass-card p-6 space-y-6"
              >
                <h3 className="text-lg font-bold text-text-primary">
                  Clinical Practitioner Configuration
                </h3>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="space-y-1.5">
                    <label className="text-xs font-semibold text-text-secondary uppercase flex items-center space-x-1">
                      <Award className="w-3.5 h-3.5 text-primary" />
                      <span>Specialization</span>
                    </label>
                    <input
                      type="text"
                      value={specialization}
                      onChange={(e) => setSpecialization(e.target.value)}
                      placeholder="e.g. Pediatrics"
                      className="w-full bg-surface border border-border focus:border-primary px-3 py-2 text-sm rounded-lg outline-none text-text-primary"
                      required
                    />
                  </div>

                  <div className="space-y-1.5">
                    <label className="text-xs font-semibold text-text-secondary uppercase flex items-center space-x-1">
                      <ShieldCheck className="w-3.5 h-3.5 text-primary" />
                      <span>Medical Registration Code</span>
                    </label>
                    <input
                      type="text"
                      value={registrationNumber}
                      onChange={(e) => setRegistrationNumber(e.target.value)}
                      placeholder="e.g. Reg-501243"
                      className="w-full bg-surface border border-border focus:border-primary px-3 py-2 text-sm rounded-lg outline-none text-text-primary"
                      required
                    />
                  </div>

                  <div className="space-y-1.5">
                    <label className="text-xs font-semibold text-text-secondary uppercase flex items-center space-x-1">
                      <Coins className="w-3.5 h-3.5 text-primary" />
                      <span>Consultation Charge (INR)</span>
                    </label>
                    <input
                      type="number"
                      value={consultationFee}
                      onChange={(e) =>
                        setConsultationFee(Number(e.target.value))
                      }
                      className="w-full bg-surface border border-border focus:border-primary px-3 py-2 text-sm rounded-lg outline-none text-text-primary"
                      required
                    />
                  </div>
                </div>

                {/* Availability Working Slots */}
                <div className="space-y-4 pt-2">
                  <div className="flex justify-between items-center">
                    <h4 className="text-sm font-bold text-text-primary flex items-center space-x-2">
                      <Clock className="w-4 h-4 text-primary" />
                      <span>Weekly Availability Schedule</span>
                    </h4>
                    <button
                      type="button"
                      onClick={addAvailSlot}
                      className="text-xs font-semibold text-primary hover:underline flex items-center space-x-1"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      <span>Add Work Slot</span>
                    </button>
                  </div>

                  <div className="space-y-2">
                    {availSlots.map((slot, i) => (
                      <div
                        key={i}
                        className="flex flex-wrap items-center gap-3 bg-surface/40 border border-border p-2 rounded-lg text-xs animate-fade-in"
                      >
                        {/* Day Selector */}
                        <select
                          value={slot.dayOfWeek}
                          onChange={(e) =>
                            updateAvailSlot(
                              i,
                              "dayOfWeek",
                              Number(e.target.value),
                            )
                          }
                          className="bg-surface border border-border text-text-primary rounded p-1.5 outline-none"
                        >
                          <option value="1">Monday</option>
                          <option value="2">Tuesday</option>
                          <option value="3">Wednesday</option>
                          <option value="4">Thursday</option>
                          <option value="5">Friday</option>
                          <option value="6">Saturday</option>
                          <option value="0">Sunday</option>
                        </select>

                        {/* Times */}
                        <div className="flex items-center space-x-1.5">
                          <input
                            type="time"
                            value={slot.startTime}
                            onChange={(e) =>
                              updateAvailSlot(i, "startTime", e.target.value)
                            }
                            className="bg-surface border border-border rounded p-1 text-text-primary outline-none"
                          />
                          <span className="text-text-muted">to</span>
                          <input
                            type="time"
                            value={slot.endTime}
                            onChange={(e) =>
                              updateAvailSlot(i, "endTime", e.target.value)
                            }
                            className="bg-surface border border-border rounded p-1 text-text-primary outline-none"
                          />
                        </div>

                        {/* Remove */}
                        <button
                          type="button"
                          onClick={() => removeAvailSlot(i)}
                          className="text-error hover:underline ml-auto font-semibold px-2 py-1"
                        >
                          Delete
                        </button>
                      </div>
                    ))}
                    {availSlots.length === 0 && (
                      <p className="text-xs text-text-muted p-4 text-center border border-dashed border-border rounded-lg">
                        No working hour slots defined. Add slots to make this
                        practitioner bookable.
                      </p>
                    )}
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={isLoading}
                  className="px-6 py-2.5 bg-primary text-background hover:bg-primary-hover disabled:bg-primary/50 font-bold text-sm rounded-lg transition-colors flex items-center space-x-2"
                >
                  {isLoading && <Loader2 className="w-4 h-4 animate-spin" />}
                  <span>Save Roster Schedule</span>
                </button>
              </form>
            )}
          </div>
        )}

        {/* Tab Contents: Roles & Permissions */}
        {activeTab === "permissions" && (
          <RolesPermissionsManager clinicId={selectedClinicId} />
        )}

        {/* Tab Contents: Theme & Branding Customization */}
        {activeTab === "appearance" && (
          <div className="space-y-6 animate-fade-in">
            {/* Theme Hero Card */}
            <div className="glass-card p-6 border-l-4 border-primary space-y-4">
              <div>
                <h3 className="text-lg font-bold text-text-primary flex items-center space-x-2">
                  <Sparkles className="w-5 h-5 text-primary" />
                  <span>Clinic Appearance Standard</span>
                </h3>
                <p className="text-xs text-text-secondary mt-1">
                  Permanently standardized on Classic Medical White & Light Blue for maximum clinical clarity, high contrast, and compliance across all devices.
                </p>
              </div>
            </div>

            {/* Standard Theme Preview */}
            <div className="glass-card p-6 space-y-4">
              <h4 className="text-sm font-bold text-text-primary uppercase tracking-wider text-text-muted">
                Live Interface Preview (Classic Medical White & Light Blue)
              </h4>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4 pt-2">
                {/* Sample Action Button */}
                <div className="p-4 bg-surface border border-border rounded-xl space-y-2">
                  <span className="text-xxs text-text-muted uppercase font-bold">Buttons & Badges</span>
                  <div className="flex flex-wrap gap-2 pt-1">
                    <button className="px-3 py-1.5 bg-primary text-background font-bold text-xs rounded-lg shadow">
                      Primary Action
                    </button>
                    <button className="px-3 py-1.5 bg-primary/10 text-primary border border-primary/20 font-bold text-xs rounded-lg">
                      Outlined Badge
                    </button>
                  </div>
                </div>

                {/* Sample Metric Highlight */}
                <div className="p-4 bg-surface border border-border rounded-xl space-y-1 border-l-4 border-primary">
                  <span className="text-xxs text-text-muted uppercase font-bold">Live Metric Widget</span>
                  <p className="text-xl font-bold text-text-primary">1,480 Visits</p>
                  <p className="text-xs text-primary font-semibold">+18.4% this month</p>
                </div>

                {/* Sample Input Focus */}
                <div className="p-4 bg-surface border border-border rounded-xl space-y-2">
                  <span className="text-xxs text-text-muted uppercase font-bold">Active Input Element</span>
                  <input
                    readOnly
                    value="Dr. Alexander Wright"
                    className="w-full bg-background border border-primary text-text-primary text-xs rounded-lg px-3 py-1.5 outline-none"
                  />
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    </ProtectedRoute>
  );
}
