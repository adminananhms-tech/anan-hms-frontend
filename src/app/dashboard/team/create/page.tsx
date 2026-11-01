/**
 * File: page.tsx (dashboard/team/create)
 *
 * Purpose:
 * Dedicated Staff & Practitioner Creation Page for Clinic Administrators.
 *
 * Why this file exists:
 * Delivers on the requirement: "Clinic admin can create everything else".
 * Provides a dedicated, distraction-free workflow for Clinic Administrators to directly register
 * or invite Doctors, Receptionists, and Lab Staff to their clinic workspace.
 *
 * Important:
 * - Automatically locks association to the active clinic context (`user.clinicId`).
 * - Clinic Admin cannot provision or elevate users to CLINIC_ADMIN; option is omitted and strictly guarded.
 *
 * Related features:
 * Team Directory, Settings Roster, Doctor Management, Roles & Permissions.
 */
"use client";

import React, { useState } from "react";
import Link from "next/link";
import { AppLayout } from "@/components/layout/AppLayout";
import { useAuth } from "@/context/AuthContext";
import { api } from "@/services/api-client";
import {
  UserPlus,
  Users,
  ArrowLeft,
  CheckCircle2,
  Building,
  Loader2,
  Coins,
  Award,
  Link as LinkIcon,
  Copy,
  Info,
} from "lucide-react";

export default function CreateTeamMemberPage() {
  const { clinic } = useAuth();

  const [mode, setMode] = useState<"direct" | "invite">("direct");

  // Direct registration fields
  const [firstName, setFirstName] = useState("");
  const [lastName, setLastName] = useState("");
  const [username, setUsername] = useState("");
  const [dateOfBirth, setDateOfBirth] = useState("");
  const [age, setAge] = useState("");
  const [gender, setGender] = useState("MALE");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [selectedRole, setSelectedRole] = useState<"DOCTOR" | "RECEPTIONIST" | "LAB_STAFF">("DOCTOR");
  const [specialization, setSpecialization] = useState("General Medicine");
  const [consultationFee, setConsultationFee] = useState(500);
  const [department, setDepartment] = useState("Front Desk");
  const [jobTitle, setJobTitle] = useState("Receptionist");

  // Synchronize Date of Birth and Age automatically
  const handleDobChange = (val: string) => {
    setDateOfBirth(val);
    if (val) {
      const dobDate = new Date(val);
      if (!isNaN(dobDate.getTime())) {
        const diffMs = Date.now() - dobDate.getTime();
        const calculated = Math.floor(diffMs / (1000 * 60 * 60 * 24 * 365.25));
        if (calculated >= 0 && calculated <= 130) {
          setAge(calculated.toString());
        }
      }
    }
  };

  const handleAgeChange = (val: string) => {
    setAge(val);
    const num = parseInt(val, 10);
    if (!isNaN(num) && num >= 0 && num <= 130) {
      const currentYear = new Date().getFullYear();
      const approxYear = currentYear - num;
      setDateOfBirth(`${approxYear}-01-01`);
    }
  };

  // Invite link fields
  const [inviteEmail, setInviteEmail] = useState("");
  const [inviteRole, setInviteRole] = useState<"DOCTOR" | "RECEPTIONIST" | "LAB_STAFF">("DOCTOR");
  const [generatedInviteToken, setGeneratedInviteToken] = useState<string | null>(null);

  // Status
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);
  const [copiedToken, setCopiedToken] = useState(false);

  /**
   * Function: handleDirectRegister
   *
   * Why:
   * Directly provisions a staff member (Doctor, Receptionist, Lab Staff) in the current clinic.
   *
   * Business rule:
   * Clinic Admin can create operational staff only.
   */
  const handleDirectRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setSuccessMsg(null);
    setIsSubmitting(true);

    try {
      await api.post("users", {
        firstName: firstName.trim(),
        lastName: lastName.trim(),
        username: username.trim() || undefined,
        dateOfBirth: dateOfBirth || undefined,
        age: age ? Number(age) : undefined,
        gender: gender || undefined,
        email: email.trim(),
        password,
        role: selectedRole,
        specialization: selectedRole === "DOCTOR" ? specialization : undefined,
        consultationFee: selectedRole === "DOCTOR" ? Number(consultationFee) : undefined,
        department: selectedRole !== "DOCTOR" ? department : undefined,
        jobTitle: selectedRole !== "DOCTOR" ? jobTitle : undefined,
      });

      setSuccessMsg(`Staff member "${firstName} ${lastName}" (${selectedRole}) registered successfully!`);
      // Reset
      setFirstName("");
      setLastName("");
      setUsername("");
      setDateOfBirth("");
      setAge("");
      setGender("MALE");
      setEmail("");
      setPassword("");
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "Failed to register staff account.";
      setErrorMsg(msg);
    } finally {
      setIsSubmitting(false);
    }
  };

  /**
   * Function: handleSendInvite
   *
   * Why:
   * Generates a registration invite link for a Doctor, Receptionist, or Lab Staff.
   */
  const handleSendInvite = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setSuccessMsg(null);
    setGeneratedInviteToken(null);
    setIsSubmitting(true);

    try {
      const res = await api.post<{ token: string }>("users/invite", {
        email: inviteEmail,
        role: inviteRole,
      });

      setGeneratedInviteToken(res.data?.token || "");
      setSuccessMsg(`Invitation generated successfully for ${inviteEmail}!`);
      setInviteEmail("");
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "Failed to generate invitation.";
      setErrorMsg(msg);
    } finally {
      setIsSubmitting(false);
    }
  };

  const copyToken = () => {
    if (!generatedInviteToken) return;
    const url = `${window.location.origin}/register?token=${generatedInviteToken}`;
    navigator.clipboard.writeText(url);
    setCopiedToken(true);
    setTimeout(() => setCopiedToken(false), 2000);
  };

  return (
    <AppLayout>
      <div className="max-w-3xl mx-auto space-y-6 animate-fade-in pb-12">
        {/* Navigation & Header */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <Link
              href="/dashboard/settings?tab=team"
              className="inline-flex items-center gap-1.5 text-xs text-text-muted hover:text-primary transition-colors mb-2"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>Back to Team Directory</span>
            </Link>
            <h1 className="text-2xl md:text-3xl font-extrabold text-text-primary tracking-tight flex items-center gap-2.5">
              <UserPlus className="w-7 h-7 text-primary" />
              <span>Provision Clinic Staff</span>
            </h1>
            <p className="text-xs md:text-sm text-text-secondary mt-1">
              Add Doctors, Practitioners, Receptionists, and Laboratory Technicians to <strong>{clinic?.name || "your clinic"}</strong>.
            </p>
          </div>

          <div className="flex items-center gap-2">
            <span className="inline-flex items-center gap-1 px-3 py-1 rounded-full text-[11px] font-bold bg-primary/10 border border-primary/20 text-primary">
              <Building className="w-3.5 h-3.5" />
              Clinic Admin Authority
            </span>
          </div>
        </div>

        {/* Informative Governance Banner */}
        <div className="p-4 rounded-xl bg-surface/80 border border-border text-xs flex items-start gap-3">
          <Info className="w-5 h-5 text-primary shrink-0 mt-0.5" />
          <div className="space-y-1">
            <p className="font-semibold text-text-primary">
              Clinic Administrator Operational Scope
            </p>
            <p className="text-text-secondary leading-relaxed">
              As Clinic Administrator, you have complete authority to provision and manage all operational roles for your facility: 
              <strong> Doctors</strong>, <strong>Receptionists</strong>, <strong>Lab Staff</strong>, and <strong>Patients</strong>. 
              (Clinic Administrator credentials are strictly provisioned by Super Administrators to maintain platform security).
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

        {successMsg && (
          <div className="p-4 rounded-xl bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 text-xs flex items-center justify-between">
            <div className="flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 shrink-0" />
              <span>{successMsg}</span>
            </div>
            <button onClick={() => setSuccessMsg(null)} className="text-emerald-400 font-bold hover:underline">
              Dismiss
            </button>
          </div>
        )}

        {generatedInviteToken && (
          <div className="p-4 rounded-xl bg-primary/10 border border-primary/30 text-xs space-y-2 animate-scale-in">
            <p className="font-bold text-text-primary">Generated Invite Registration Link:</p>
            <div className="flex items-center gap-2">
              <input
                readOnly
                type="text"
                value={`${typeof window !== "undefined" ? window.location.origin : ""}/register?token=${generatedInviteToken}`}
                className="input flex-1 text-xs font-mono"
              />
              <button
                type="button"
                onClick={copyToken}
                className="btn btn-primary text-xs flex items-center gap-1.5"
              >
                <Copy className="w-3.5 h-3.5" />
                <span>{copiedToken ? "Copied!" : "Copy Link"}</span>
              </button>
            </div>
          </div>
        )}

        {/* Mode Selector Tabs */}
        <div className="flex rounded-xl border border-border bg-surface/70 p-1 text-xs">
          <button
            type="button"
            onClick={() => {
              setMode("direct");
              setErrorMsg(null);
            }}
            className={`flex-1 py-2.5 rounded-lg font-bold flex items-center justify-center gap-2 transition-all ${
              mode === "direct"
                ? "bg-primary text-white shadow-md shadow-primary/20"
                : "text-text-secondary hover:text-text-primary"
            }`}
          >
            <UserPlus className="w-4 h-4" />
            <span>Direct Account Registration (Immediate Credentials)</span>
          </button>
          <button
            type="button"
            onClick={() => {
              setMode("invite");
              setErrorMsg(null);
            }}
            className={`flex-1 py-2.5 rounded-lg font-bold flex items-center justify-center gap-2 transition-all ${
              mode === "invite"
                ? "bg-primary text-white shadow-md shadow-primary/20"
                : "text-text-secondary hover:text-text-primary"
            }`}
          >
            <LinkIcon className="w-4 h-4" />
            <span>Send Invite Token Link</span>
          </button>
        </div>

        {/* FORM: Direct Account Registration */}
        {mode === "direct" && (
          <form onSubmit={handleDirectRegister} className="glass-card p-6 md:p-8 space-y-6">
            <div>
              <h2 className="text-base font-bold text-text-primary flex items-center gap-2">
                <Users className="w-5 h-5 text-primary" />
                <span>Account Profile Details</span>
              </h2>
              <p className="text-xs text-text-secondary mt-0.5">
                Set credentials and role permissions for the new staff member.
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-text-secondary uppercase">
                  First Name *
                </label>
                <input
                  required
                  type="text"
                  value={firstName}
                  onChange={(e) => setFirstName(e.target.value)}
                  placeholder="e.g. Dr. Emily"
                  className="input w-full text-xs"
                />
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-text-secondary uppercase">
                  Last Name *
                </label>
                <input
                  required
                  type="text"
                  value={lastName}
                  onChange={(e) => setLastName(e.target.value)}
                  placeholder="e.g. Watson"
                  className="input w-full text-xs"
                />
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-text-secondary uppercase">
                  Custom Username (Handle)
                </label>
                <div className="flex items-center">
                  <span className="px-2.5 py-2 text-xs bg-surface border border-r-0 border-border rounded-l-xl text-primary font-bold">
                    @
                  </span>
                  <input
                    type="text"
                    value={username}
                    onChange={(e) => setUsername(e.target.value.toLowerCase().replace(/[^a-z0-9._-]/g, ""))}
                    placeholder="e.g. dr_watson"
                    className="input w-full text-xs rounded-l-none"
                  />
                </div>
                <p className="text-[10px] text-text-muted">Unique login handle for instant username authentication.</p>
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-text-secondary uppercase">
                  Gender
                </label>
                <select
                  value={gender}
                  onChange={(e) => setGender(e.target.value)}
                  className="input w-full text-xs"
                >
                  <option value="MALE">Male</option>
                  <option value="FEMALE">Female</option>
                  <option value="OTHER">Other</option>
                </select>
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-text-secondary uppercase">
                  Date of Birth
                </label>
                <input
                  type="date"
                  value={dateOfBirth}
                  onChange={(e) => handleDobChange(e.target.value)}
                  className="input w-full text-xs"
                />
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-text-secondary uppercase">
                  Age (Years)
                </label>
                <input
                  type="number"
                  min={0}
                  max={130}
                  value={age}
                  onChange={(e) => handleAgeChange(e.target.value)}
                  placeholder="Auto-calculated from DOB"
                  className="input w-full text-xs"
                />
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-text-secondary uppercase">
                  Login ID (Email) *
                </label>
                <input
                  required
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="emily.watson@clinic.com"
                  className="input w-full text-xs"
                />
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-text-secondary uppercase">
                  Initial Password *
                </label>
                <input
                  required
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Min 6 characters"
                  className="input w-full text-xs"
                />
              </div>
            </div>

            <div className="space-y-1.5 pt-4 border-t border-border">
              <label className="text-xs font-semibold text-text-secondary uppercase">
                Assigned Operational Role *
              </label>
              <select
                value={selectedRole}
                onChange={(e) =>
                  setSelectedRole(e.target.value as "DOCTOR" | "RECEPTIONIST" | "LAB_STAFF")
                }
                className="input w-full text-xs"
              >
                <option value="DOCTOR">Doctor / Medical Practitioner</option>
                <option value="RECEPTIONIST">Receptionist / Front Desk Officer</option>
                <option value="LAB_STAFF">Laboratory Staff / Diagnostics Technician</option>
              </select>
              <p className="text-[11px] text-text-muted mt-1">
                🔒 Clinic Administrators can provision Doctors, Receptionists, and Lab Staff.
              </p>
            </div>

            {/* Doctor Specific Details */}
            {selectedRole === "DOCTOR" && (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 p-4 rounded-xl bg-primary/5 border border-primary/20">
                <div className="space-y-1.5">
                  <label className="text-xs font-semibold text-text-secondary uppercase flex items-center gap-1.5">
                    <Award className="w-3.5 h-3.5 text-primary" />
                    <span>Specialization</span>
                  </label>
                  <input
                    type="text"
                    value={specialization}
                    onChange={(e) => setSpecialization(e.target.value)}
                    placeholder="e.g. Cardiology, Pediatrics"
                    className="input w-full text-xs"
                  />
                </div>
                <div className="space-y-1.5">
                  <label className="text-xs font-semibold text-text-secondary uppercase flex items-center gap-1.5">
                    <Coins className="w-3.5 h-3.5 text-primary" />
                    <span>Consultation Fee (₹)</span>
                  </label>
                  <input
                    type="number"
                    value={consultationFee}
                    onChange={(e) => setConsultationFee(Number(e.target.value))}
                    className="input w-full text-xs"
                  />
                </div>
              </div>
            )}

            {/* Staff / Lab Specific Details */}
            {selectedRole !== "DOCTOR" && (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 p-4 rounded-xl bg-surface/50 border border-border">
                <div className="space-y-1.5">
                  <label className="text-xs font-semibold text-text-secondary uppercase">
                    Department
                  </label>
                  <input
                    type="text"
                    value={department}
                    onChange={(e) => setDepartment(e.target.value)}
                    placeholder={selectedRole === "LAB_STAFF" ? "Pathology & Biochemistry" : "Front Desk & Triage"}
                    className="input w-full text-xs"
                  />
                </div>
                <div className="space-y-1.5">
                  <label className="text-xs font-semibold text-text-secondary uppercase">
                    Designation / Job Title
                  </label>
                  <input
                    type="text"
                    value={jobTitle}
                    onChange={(e) => setJobTitle(e.target.value)}
                    placeholder={selectedRole === "LAB_STAFF" ? "Senior Technician" : "Lead Receptionist"}
                    className="input w-full text-xs"
                  />
                </div>
              </div>
            )}

            <div className="flex items-center justify-end gap-3 pt-4 border-t border-border">
              <Link href="/dashboard/settings?tab=team" className="btn btn-secondary text-xs">
                Cancel
              </Link>
              <button
                type="submit"
                disabled={isSubmitting}
                className="btn btn-primary text-xs flex items-center gap-2"
              >
                {isSubmitting && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                <span>Provision Team Member</span>
              </button>
            </div>
          </form>
        )}

        {/* FORM: Invite Link */}
        {mode === "invite" && (
          <form onSubmit={handleSendInvite} className="glass-card p-6 md:p-8 space-y-6">
            <div>
              <h2 className="text-base font-bold text-text-primary flex items-center gap-2">
                <LinkIcon className="w-5 h-5 text-primary" />
                <span>Send Registration Invite Link</span>
              </h2>
              <p className="text-xs text-text-secondary mt-0.5">
                Generate a secure one-time invite token for the candidate to set their own password.
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-text-secondary uppercase">
                  Candidate Email *
                </label>
                <input
                  required
                  type="email"
                  value={inviteEmail}
                  onChange={(e) => setInviteEmail(e.target.value)}
                  placeholder="candidate@clinic.com"
                  className="input w-full text-xs"
                />
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-text-secondary uppercase">
                  Assigned Role *
                </label>
                <select
                  value={inviteRole}
                  onChange={(e) =>
                    setInviteRole(e.target.value as "DOCTOR" | "RECEPTIONIST" | "LAB_STAFF")
                  }
                  className="input w-full text-xs"
                >
                  <option value="DOCTOR">Doctor / Medical Practitioner</option>
                  <option value="RECEPTIONIST">Receptionist / Front Desk Officer</option>
                  <option value="LAB_STAFF">Laboratory Staff / Diagnostics Technician</option>
                </select>
              </div>
            </div>

            <div className="flex items-center justify-end gap-3 pt-4 border-t border-border">
              <Link href="/dashboard/settings?tab=team" className="btn btn-secondary text-xs">
                Cancel
              </Link>
              <button
                type="submit"
                disabled={isSubmitting}
                className="btn btn-primary text-xs flex items-center gap-2"
              >
                {isSubmitting && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                <span>Generate Invitation Token</span>
              </button>
            </div>
          </form>
        )}
      </div>
    </AppLayout>
  );
}
