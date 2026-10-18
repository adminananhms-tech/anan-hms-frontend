/**
 * File: page.tsx (admin/create)
 *
 * Purpose:
 * Dedicated Super Administrator Creation Page for provisioning new Clinic tenants
 * and assigning Clinic Administrators.
 *
 * Why this file exists:
 * Enforces the strict governance rule: Only Super Administrators can create Clinic Administrators
 * and deploy new clinics. Provides a dedicated, high-productivity interface with atomic provisioning,
 * credential management, and multi-tenant scoping.
 *
 * Important:
 * - Restricted exclusively to Super Administrators via ProtectedRoute and backend RBAC.
 * - Transactions in backend ensure no orphaned clinics or admin credentials occur.
 * - Generated login credentials are displayed with copy-to-clipboard functionality.
 *
 * Related features:
 * Super Admin Console, Multi-Tenancy, User Provisioning, Role Hierarchy.
 */
"use client";

import React, { useState, useEffect } from "react";
import Link from "next/link";
import { AppLayout } from "@/components/layout/AppLayout";
import { api } from "@/services/api-client";
import {
  Building2,
  ShieldAlert,
  ShieldCheck,
  UserCheck,
  ArrowLeft,
  CheckCircle2,
  Copy,
  Eye,
  EyeOff,
  RefreshCw,
  PlusCircle,
  KeyRound,
  Mail,
  Phone,
  MapPin,
  Clock,
} from "lucide-react";

interface ClinicOption {
  id: string;
  name: string;
  email?: string;
  timezone?: string;
}

export default function SuperAdminCreationPage() {
  const [activeTab, setActiveTab] = useState<"new_clinic" | "existing_clinic">("new_clinic");
  const [clinics, setClinics] = useState<ClinicOption[]>([]);
  const [isLoadingClinics, setIsLoadingClinics] = useState(true);

  // Flow 1: New Clinic + Initial Clinic Admin
  const [clinicName, setClinicName] = useState("");
  const [clinicEmail, setClinicEmail] = useState("");
  const [clinicPhone, setClinicPhone] = useState("");
  const [clinicAddress, setClinicAddress] = useState("");
  const [clinicTimezone, setClinicTimezone] = useState("Asia/Kolkata");
  const [adminFirstName, setAdminFirstName] = useState("");
  const [adminLastName, setAdminLastName] = useState("");
  const [adminEmail, setAdminEmail] = useState("");
  const [adminPassword, setAdminPassword] = useState("");

  // Flow 2: Provision Admin for Existing Clinic
  const [selectedClinicId, setSelectedClinicId] = useState("");
  const [existAdminFirstName, setExistAdminFirstName] = useState("");
  const [existAdminLastName, setExistAdminLastName] = useState("");
  const [existAdminEmail, setExistAdminEmail] = useState("");
  const [existAdminPassword, setExistAdminPassword] = useState("");

  // UI state
  const [showPassword, setShowPassword] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [successData, setSuccessData] = useState<{
    clinicName: string;
    adminEmail: string;
    passwordHint?: string;
    role: string;
    clinicId?: string;
  } | null>(null);
  const [copiedKey, setCopiedKey] = useState(false);

  /**
   * Function: fetchClinics
   *
   * Why:
   * Retrieves current clinic tenants for dropdown selection in existing clinic provisioning.
   */
  useEffect(() => {
    async function loadClinics() {
      try {
        setIsLoadingClinics(true);
        const res = await api.get<ClinicOption[]>("clinics");
        setClinics(res.data);
        if (res.data.length > 0) {
          setSelectedClinicId(res.data[0].id);
        }
      } catch (err) {
        console.error("Failed to load clinics list", err);
      } finally {
        setIsLoadingClinics(false);
      }
    }
    loadClinics();
  }, []);

  /**
   * Function: handleDeployNewClinicAndAdmin
   *
   * Why:
   * Submits the atomic clinic + clinic administrator creation request to the backend.
   *
   * Business rule:
   * Only Super Admin can invoke this. Creates clinic and initial CLINIC_ADMIN user.
   */
  const handleDeployNewClinicAndAdmin = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setSuccessData(null);
    setIsSubmitting(true);

    try {
      const res = await api.post<{ id: string; name: string }>("clinics", {
        name: clinicName,
        email: clinicEmail,
        phone: clinicPhone,
        address: clinicAddress,
        timezone: clinicTimezone,
        adminFirstName,
        adminLastName,
        adminEmail,
        adminPassword,
      });

      setSuccessData({
        clinicName: clinicName,
        adminEmail: adminEmail,
        passwordHint: adminPassword,
        role: "CLINIC_ADMIN",
        clinicId: res.data?.id,
      });

      // Clear fields
      setClinicName("");
      setClinicEmail("");
      setClinicPhone("");
      setClinicAddress("");
      setAdminFirstName("");
      setAdminLastName("");
      setAdminEmail("");
      setAdminPassword("");

      // Refresh clinics list
      const clinicsRes = await api.get<ClinicOption[]>("clinics");
      setClinics(clinicsRes.data);
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "Failed to deploy new clinic.";
      setErrorMsg(msg);
    } finally {
      setIsSubmitting(false);
    }
  };

  /**
   * Function: handleProvisionAdminToExistingClinic
   *
   * Why:
   * Directly provisions a new Clinic Administrator user associated with an existing clinic.
   *
   * Business rule:
   * Only Super Admin can assign the CLINIC_ADMIN role.
   */
  const handleProvisionAdminToExistingClinic = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedClinicId) {
      setErrorMsg("Please select an existing clinic.");
      return;
    }
    setErrorMsg(null);
    setSuccessData(null);
    setIsSubmitting(true);

    try {
      await api.post("users", {
        clinicId: selectedClinicId,
        firstName: existAdminFirstName,
        lastName: existAdminLastName,
        email: existAdminEmail,
        password: existAdminPassword,
        role: "CLINIC_ADMIN",
      });

      const targetClinic = clinics.find((c) => c.id === selectedClinicId);

      setSuccessData({
        clinicName: targetClinic ? targetClinic.name : "Assigned Clinic",
        adminEmail: existAdminEmail,
        passwordHint: existAdminPassword,
        role: "CLINIC_ADMIN",
        clinicId: selectedClinicId,
      });

      // Clear fields
      setExistAdminFirstName("");
      setExistAdminLastName("");
      setExistAdminEmail("");
      setExistAdminPassword("");
    } catch (err: unknown) {
      const msg =
        err instanceof Error ? err.message : "Failed to provision clinic administrator.";
      setErrorMsg(msg);
    } finally {
      setIsSubmitting(false);
    }
  };

  const copyCredentials = () => {
    if (!successData) return;
    const text = `Clinic: ${successData.clinicName}\nRole: ${successData.role}\nLogin Email: ${successData.adminEmail}\nPassword: ${successData.passwordHint || "[Protected]"}`;
    navigator.clipboard.writeText(text);
    setCopiedKey(true);
    setTimeout(() => setCopiedKey(false), 2000);
  };

  return (
    <AppLayout>
      <div className="max-w-4xl mx-auto space-y-6 animate-fade-in pb-12">
        {/* Navigation & Header */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <Link
              href="/admin"
              className="inline-flex items-center gap-1.5 text-xs text-text-muted hover:text-primary transition-colors mb-2"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>Back to Super Admin Console</span>
            </Link>
            <h1 className="text-2xl md:text-3xl font-extrabold text-text-primary tracking-tight flex items-center gap-2.5">
              <ShieldCheck className="w-7 h-7 text-primary" />
              <span>Clinic & Admin Creation Center</span>
            </h1>
            <p className="text-xs md:text-sm text-text-secondary mt-1">
              Authoritative provisioning engine. Only Super Administrators can create Clinic Administrators.
            </p>
          </div>

          <div className="flex items-center gap-2">
            <span className="inline-flex items-center gap-1 px-3 py-1 rounded-full text-[11px] font-bold bg-primary/10 border border-primary/20 text-primary">
              <ShieldCheck className="w-3.5 h-3.5" />
              Super Admin Privilege
            </span>
          </div>
        </div>

        {/* Security Rule Architecture Callout */}
        <div className="p-4 rounded-xl bg-primary/10 border border-primary/20 text-xs flex items-start gap-3">
          <ShieldAlert className="w-5 h-5 text-primary shrink-0 mt-0.5" />
          <div className="space-y-1 text-text-secondary">
            <p className="font-semibold text-text-primary">
              Strict Role Hierarchy Governance
            </p>
            <p className="leading-relaxed">
              <strong className="text-primary font-semibold">Super Administrator</strong> is the sole role authorized to create Clinic Administrators and deploy new clinics. 
              Once provisioned, the <strong className="text-text-primary font-semibold">Clinic Administrator</strong> has sovereign rights within their workspace to create everything else:
              Doctors, Receptionists, Lab Staff, and Patients. Clinic Admins cannot create or invite other Clinic Admins.
            </p>
          </div>
        </div>

        {/* Feedback Messages */}
        {errorMsg && (
          <div className="p-4 rounded-xl bg-rose-500/10 border border-rose-500/20 text-rose-400 text-xs flex items-center justify-between">
            <span>{errorMsg}</span>
            <button onClick={() => setErrorMsg(null)} className="text-rose-400 font-bold hover:underline">
              Dismiss
            </button>
          </div>
        )}

        {/* Success Modal / Banner */}
        {successData && (
          <div className="p-5 rounded-2xl bg-emerald-500/10 border border-emerald-500/30 text-text-primary space-y-3 animate-scale-in">
            <div className="flex items-center gap-2 text-emerald-400 font-bold text-sm">
              <CheckCircle2 className="w-5 h-5" />
              <span>Clinic Administrator Successfully Provisioned!</span>
            </div>
            <p className="text-xs text-text-secondary">
              The new administrator account has been bound to <strong>{successData.clinicName}</strong> with full operational privileges.
            </p>

            <div className="p-3.5 rounded-xl bg-background/80 border border-border space-y-2 text-xs">
              <div className="flex justify-between items-center py-1 border-b border-border/50">
                <span className="text-text-muted">Assigned Clinic:</span>
                <span className="font-semibold text-text-primary">{successData.clinicName}</span>
              </div>
              <div className="flex justify-between items-center py-1 border-b border-border/50">
                <span className="text-text-muted">Assigned Role:</span>
                <span className="font-bold text-primary">{successData.role}</span>
              </div>
              <div className="flex justify-between items-center py-1 border-b border-border/50">
                <span className="text-text-muted">Login ID (Email):</span>
                <span className="font-mono text-text-primary">{successData.adminEmail}</span>
              </div>
              {successData.passwordHint && (
                <div className="flex justify-between items-center py-1">
                  <span className="text-text-muted">Initial Password:</span>
                  <span className="font-mono text-emerald-400 font-bold">
                    {successData.passwordHint}
                  </span>
                </div>
              )}
            </div>

            <div className="flex items-center gap-3 pt-1">
              <button
                type="button"
                onClick={copyCredentials}
                className="btn btn-secondary text-xs flex items-center gap-1.5"
              >
                <Copy className="w-3.5 h-3.5" />
                <span>{copiedKey ? "Copied to Clipboard!" : "Copy Credentials"}</span>
              </button>
              <button
                type="button"
                onClick={() => setSuccessData(null)}
                className="btn btn-primary text-xs"
              >
                Done
              </button>
            </div>
          </div>
        )}

        {/* Tab Switcher */}
        <div className="flex rounded-xl border border-border bg-surface/70 p-1 text-xs">
          <button
            type="button"
            onClick={() => {
              setActiveTab("new_clinic");
              setErrorMsg(null);
            }}
            className={`flex-1 py-2.5 rounded-lg font-bold flex items-center justify-center gap-2 transition-all ${
              activeTab === "new_clinic"
                ? "bg-primary text-white shadow-md shadow-primary/20"
                : "text-text-secondary hover:text-text-primary"
            }`}
          >
            <Building2 className="w-4 h-4" />
            <span>Option 1: Deploy New Clinic & Clinic Admin</span>
          </button>
          <button
            type="button"
            onClick={() => {
              setActiveTab("existing_clinic");
              setErrorMsg(null);
            }}
            className={`flex-1 py-2.5 rounded-lg font-bold flex items-center justify-center gap-2 transition-all ${
              activeTab === "existing_clinic"
                ? "bg-primary text-white shadow-md shadow-primary/20"
                : "text-text-secondary hover:text-text-primary"
            }`}
          >
            <UserCheck className="w-4 h-4" />
            <span>Option 2: Add Clinic Admin to Existing Clinic</span>
          </button>
        </div>

        {/* FORM 1: Deploy New Clinic + Admin */}
        {activeTab === "new_clinic" && (
          <form
            onSubmit={handleDeployNewClinicAndAdmin}
            className="glass-card p-6 md:p-8 space-y-6"
          >
            <div>
              <h2 className="text-base font-bold text-text-primary flex items-center gap-2">
                <Building2 className="w-5 h-5 text-primary" />
                <span>Clinic Facility Information</span>
              </h2>
              <p className="text-xs text-text-secondary mt-0.5">
                Establish the physical or digital clinic workspace and operational parameters.
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="space-y-1.5 md:col-span-2">
                <label className="text-xs font-semibold text-text-secondary uppercase">
                  Clinic / Hospital Name *
                </label>
                <div className="relative">
                  <Building2 className="w-4 h-4 text-text-muted absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    required
                    type="text"
                    value={clinicName}
                    onChange={(e) => setClinicName(e.target.value)}
                    placeholder="e.g. Apollo Medical Center or Anan Health Clinic"
                    className="input w-full !pl-11 text-sm has-icon-left"
                  />
                </div>
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-text-secondary uppercase">
                  Official Contact Email
                </label>
                <div className="relative">
                  <Mail className="w-4 h-4 text-text-muted absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    type="email"
                    value={clinicEmail}
                    onChange={(e) => setClinicEmail(e.target.value)}
                    placeholder="contact@medicalcenter.com"
                    className="input w-full !pl-11 text-sm has-icon-left"
                  />
                </div>
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-text-secondary uppercase">
                  Official Phone / Helpdesk
                </label>
                <div className="relative">
                  <Phone className="w-4 h-4 text-text-muted absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    type="tel"
                    value={clinicPhone}
                    onChange={(e) => setClinicPhone(e.target.value)}
                    placeholder="+91 88280 56288"
                    className="input w-full !pl-11 text-sm has-icon-left"
                  />
                </div>
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-text-secondary uppercase">
                  Timezone
                </label>
                <div className="relative">
                  <Clock className="w-4 h-4 text-text-muted absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <select
                    value={clinicTimezone}
                    onChange={(e) => setClinicTimezone(e.target.value)}
                    className="input w-full !pl-11 pr-8 text-sm cursor-pointer has-icon-left"
                  >
                    <option value="Asia/Kolkata">IST (Asia/Kolkata - Indian Standard Time)</option>
                    <option value="UTC">UTC (Universal Coordinate Time)</option>
                    <option value="America/New_York">EST (America/New_York)</option>
                    <option value="Europe/London">GMT (Europe/London)</option>
                    <option value="Asia/Dubai">GST (Asia/Dubai)</option>
                  </select>
                </div>
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-text-secondary uppercase">
                  Physical Address
                </label>
                <div className="relative">
                  <MapPin className="w-4 h-4 text-text-muted absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    type="text"
                    value={clinicAddress}
                    onChange={(e) => setClinicAddress(e.target.value)}
                    placeholder="Floor 2, MediCare Complex, MG Road..."
                    className="input w-full !pl-11 text-sm has-icon-left"
                  />
                </div>
              </div>
            </div>

            {/* Administrator Account Details */}
            <div className="pt-6 border-t border-border space-y-4">
              <div>
                <h2 className="text-base font-bold text-text-primary flex items-center gap-2">
                  <KeyRound className="w-5 h-5 text-primary" />
                  <span>Primary Clinic Administrator Account</span>
                </h2>
                <p className="text-xs text-text-secondary mt-0.5">
                  The primary administrator who will manage roster staff (Doctors, Receptionists, Lab Staff) and patient billing.
                </p>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <label className="text-xs font-semibold text-text-secondary uppercase">
                    Admin First Name *
                  </label>
                  <input
                    required
                    type="text"
                    value={adminFirstName}
                    onChange={(e) => setAdminFirstName(e.target.value)}
                    placeholder="e.g. Dr. Rajesh"
                    className="input w-full text-sm"
                  />
                </div>

                <div className="space-y-1.5">
                  <label className="text-xs font-semibold text-text-secondary uppercase">
                    Admin Last Name *
                  </label>
                  <input
                    required
                    type="text"
                    value={adminLastName}
                    onChange={(e) => setAdminLastName(e.target.value)}
                    placeholder="e.g. Sharma"
                    className="input w-full text-sm"
                  />
                </div>

                <div className="space-y-1.5">
                  <label className="text-xs font-semibold text-text-secondary uppercase">
                    Admin Login Email *
                  </label>
                  <input
                    required
                    type="email"
                    value={adminEmail}
                    onChange={(e) => setAdminEmail(e.target.value)}
                    placeholder="rajesh.admin@clinic.com"
                    className="input w-full text-sm"
                  />
                </div>

                <div className="space-y-1.5">
                  <label className="text-xs font-semibold text-text-secondary uppercase">
                    Initial Password *
                  </label>
                  <div className="relative">
                    <input
                      required
                      type={showPassword ? "text" : "password"}
                      value={adminPassword}
                      onChange={(e) => setAdminPassword(e.target.value)}
                      placeholder="Min 6 characters"
                      className="input w-full !pr-11 text-sm has-icon-right"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword(!showPassword)}
                      className="absolute right-3.5 top-1/2 -translate-y-1/2 p-1 text-text-muted hover:text-text-primary rounded-lg transition-colors cursor-pointer"
                      title={showPassword ? "Hide password" : "Show password"}
                      aria-label={showPassword ? "Hide password" : "Show password"}
                    >
                      {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                  </div>
                </div>
              </div>
            </div>

            <div className="flex flex-col sm:flex-row items-center justify-between gap-4 pt-4 border-t border-border">
              <span className="text-[11px] text-text-muted">
                🛡️ Super Admin Authorization: Generates tenant schema & binds Clinic Administrator.
              </span>
              <button
                type="submit"
                disabled={isSubmitting}
                className="btn btn-primary w-full sm:w-auto text-sm px-6 py-2.5 font-bold flex items-center justify-center gap-2 shadow-lg shadow-primary/25"
              >
                {isSubmitting ? (
                  <>
                    <RefreshCw className="w-4 h-4 animate-spin" />
                    <span>Deploying Clinic & Admin...</span>
                  </>
                ) : (
                  <>
                    <PlusCircle className="w-4 h-4" />
                    <span>Deploy Clinic & Clinic Administrator</span>
                  </>
                )}
              </button>
            </div>
          </form>
        )}

        {/* FORM 2: Provision Admin to Existing Clinic */}
        {activeTab === "existing_clinic" && (
          <form
            onSubmit={handleProvisionAdminToExistingClinic}
            className="glass-card p-6 md:p-8 space-y-6"
          >
            <div>
              <h2 className="text-base font-bold text-text-primary flex items-center gap-2">
                <UserCheck className="w-5 h-5 text-primary" />
                <span>Assign Administrator to Existing Clinic</span>
              </h2>
              <p className="text-xs text-text-secondary mt-0.5">
                Assign an additional Clinic Administrator to a clinic workspace.
              </p>
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-text-secondary uppercase">
                Select Target Clinic Workspace *
              </label>
              <select
                required
                disabled={isLoadingClinics || clinics.length === 0}
                value={selectedClinicId}
                onChange={(e) => setSelectedClinicId(e.target.value)}
                className="input w-full text-sm cursor-pointer"
              >
                {isLoadingClinics ? (
                  <option>Loading clinics...</option>
                ) : clinics.length === 0 ? (
                  <option>No clinics available</option>
                ) : (
                  clinics.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name} ({c.id.substring(0, 8)}...)
                    </option>
                  ))
                )}
              </select>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-text-secondary uppercase">
                  Admin First Name *
                </label>
                <input
                  required
                  type="text"
                  value={existAdminFirstName}
                  onChange={(e) => setExistAdminFirstName(e.target.value)}
                  placeholder="e.g. Dr. Priya"
                  className="input w-full text-sm"
                />
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-text-secondary uppercase">
                  Admin Last Name *
                </label>
                <input
                  required
                  type="text"
                  value={existAdminLastName}
                  onChange={(e) => setExistAdminLastName(e.target.value)}
                  placeholder="e.g. Verma"
                  className="input w-full text-sm"
                />
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-text-secondary uppercase">
                  Admin Login Email *
                </label>
                <input
                  required
                  type="email"
                  value={existAdminEmail}
                  onChange={(e) => setExistAdminEmail(e.target.value)}
                  placeholder="priya.admin@clinic.com"
                  className="input w-full text-sm"
                />
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-text-secondary uppercase">
                  Initial Password *
                </label>
                <div className="relative">
                  <input
                    required
                    type={showPassword ? "text" : "password"}
                    value={existAdminPassword}
                    onChange={(e) => setExistAdminPassword(e.target.value)}
                    placeholder="Min 6 characters"
                    className="input w-full !pr-11 text-sm has-icon-right"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute right-3.5 top-1/2 -translate-y-1/2 p-1 text-text-muted hover:text-text-primary rounded-lg transition-colors cursor-pointer"
                    title={showPassword ? "Hide password" : "Show password"}
                    aria-label={showPassword ? "Hide password" : "Show password"}
                  >
                    {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>
            </div>

            <div className="flex flex-col sm:flex-row items-center justify-between gap-4 pt-4 border-t border-border">
              <span className="text-[11px] text-text-muted">
                🛡️ Assigned Role: CLINIC_ADMIN (Can manage all staff, doctors, and operations).
              </span>
              <button
                type="submit"
                disabled={isSubmitting}
                className="btn btn-primary w-full sm:w-auto text-sm px-6 py-2.5 font-bold flex items-center justify-center gap-2 shadow-lg shadow-primary/25"
              >
                {isSubmitting ? (
                  <>
                    <RefreshCw className="w-4 h-4 animate-spin" />
                    <span>Provisioning Admin...</span>
                  </>
                ) : (
                  <>
                    <UserCheck className="w-4 h-4" />
                    <span>Provision Clinic Administrator</span>
                  </>
                )}
              </button>
            </div>
          </form>
        )}
      </div>
    </AppLayout>
  );
}
