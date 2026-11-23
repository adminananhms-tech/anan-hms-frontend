"use client";

import React, { useState, useEffect } from "react";
import Link from "next/link";
import { AppLayout } from "@/components/layout/AppLayout";
import { api } from "@/services/api-client";
import {
  Building2,
  Users,
  UserCheck,
  PlusCircle,
  Search,
  Lock,
  RefreshCw,
  Server,
  Globe,
  TrendingUp,
} from "lucide-react";

interface ClinicSummary {
  id: string;
  name: string;
  subdomain: string;
  phone?: string;
  email?: string;
  address?: string;
  isActive: boolean;
  createdAt: string;
  doctorsCount: number;
  patientsCount: number;
  appointmentsCount: number;
  invoicesCount: number;
  usersCount: number;
}

interface PlatformSummary {
  totalClinics: number;
  activeClinics: number;
  suspendedClinics: number;
  totalDoctors: number;
  totalPatients: number;
  totalAppointments: number;
  totalInvoices: number;
  totalPlatformRevenue: number;
}

export default function SuperAdminConsolePage() {
  const [clinics, setClinics] = useState<ClinicSummary[]>([]);
  const [summary, setSummary] = useState<PlatformSummary | null>(null);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<"ALL" | "ACTIVE" | "SUSPENDED">("ALL");

  // Create Clinic Modal
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [creating, setCreating] = useState(false);
  const [createError, setCreateError] = useState<string | null>(null);
  const [createForm, setCreateForm] = useState({
    name: "",
    subdomain: "",
    phone: "",
    email: "",
    address: "",
    adminFirstName: "",
    adminLastName: "",
    adminEmail: "",
    adminPassword: "",
  });

  // Provision Staff/Doctor Modal
  const [showStaffModal, setShowStaffModal] = useState(false);
  const [staffCreating, setStaffCreating] = useState(false);
  const [staffSuccess, setStaffSuccess] = useState<string | null>(null);
  const [staffError, setStaffError] = useState<string | null>(null);
  const [staffForm, setStaffForm] = useState({
    clinicId: "",
    firstName: "",
    lastName: "",
    email: "",
    password: "",
    role: "DOCTOR" as "DOCTOR" | "CLINIC_ADMIN" | "RECEPTIONIST" | "LAB_STAFF",
    specialization: "General Practice",
    consultationFee: 500,
    department: "Front Desk",
    jobTitle: "Receptionist",
  });

  const handleCreateStaff = async (e: React.FormEvent) => {
    e.preventDefault();
    setStaffCreating(true);
    setStaffError(null);
    setStaffSuccess(null);
    try {
      const targetClinicId = staffForm.clinicId || (clinics.length > 0 ? clinics[0].id : "");
      if (!targetClinicId) {
        throw new Error("Please select a clinic to associate the user.");
      }

      await api.post("users", {
        clinicId: targetClinicId,
        firstName: staffForm.firstName,
        lastName: staffForm.lastName,
        email: staffForm.email,
        password: staffForm.password,
        role: staffForm.role,
        specialization: staffForm.role === "DOCTOR" ? staffForm.specialization : undefined,
        consultationFee: staffForm.role === "DOCTOR" ? Number(staffForm.consultationFee) : undefined,
        department:
          staffForm.role === "RECEPTIONIST" || staffForm.role === "LAB_STAFF"
            ? staffForm.department
            : undefined,
        jobTitle:
          staffForm.role === "RECEPTIONIST" || staffForm.role === "LAB_STAFF"
            ? staffForm.jobTitle
            : undefined,
      });

      setStaffSuccess(
        `Staff member "${staffForm.firstName} ${staffForm.lastName}" (${staffForm.role}) successfully created!`
      );
      setStaffForm({
        clinicId: clinics.length > 0 ? clinics[0].id : "",
        firstName: "",
        lastName: "",
        email: "",
        password: "",
        role: "DOCTOR",
        specialization: "General Practice",
        consultationFee: 500,
        department: "Front Desk",
        jobTitle: "Receptionist",
      });
      fetchData();
      setTimeout(() => {
        setShowStaffModal(false);
        setStaffSuccess(null);
      }, 1500);
    } catch (err: unknown) {
      const errorMsgText =
        err instanceof Error ? err.message : "Failed to create staff account.";
      setStaffError(errorMsgText);
    } finally {
      setStaffCreating(false);
    }
  };

  const fetchData = async () => {
    setLoading(true);
    try {
      const [clinicsRes, summaryRes] = await Promise.all([
        api.get<ClinicSummary[]>("clinics"),
        api.get<PlatformSummary>("clinics/platform/summary"),
      ]);
      setClinics(clinicsRes.data);
      setSummary(summaryRes.data);
    } catch (err) {
      console.error("Failed to load platform data", err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  const handleToggleClinic = async (clinicId: string, currentStatus: boolean) => {
    try {
      await api.patch(`clinics/${clinicId}/status`, {
        isActive: !currentStatus,
      });
      fetchData();
    } catch (err) {
      console.error("Failed to update clinic status", err);
    }
  };

  const handleCreateClinic = async (e: React.FormEvent) => {
    e.preventDefault();
    setCreating(true);
    setCreateError(null);
    try {
      await api.post("clinics", createForm);
      setShowCreateModal(false);
      setCreateForm({
        name: "",
        subdomain: "",
        phone: "",
        email: "",
        address: "",
        adminFirstName: "",
        adminLastName: "",
        adminEmail: "",
        adminPassword: "",
      });
      fetchData();
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "Failed to create clinic.";
      setCreateError(msg);
      console.error("Failed to create clinic", err);
    } finally {
      setCreating(false);
    }
  };

  const filteredClinics = clinics.filter((c) => {
    const matchesSearch =
      c.name.toLowerCase().includes(search.toLowerCase()) ||
      c.subdomain.toLowerCase().includes(search.toLowerCase()) ||
      (c.email && c.email.toLowerCase().includes(search.toLowerCase()));

    const matchesStatus =
      statusFilter === "ALL"
        ? true
        : statusFilter === "ACTIVE"
        ? c.isActive
        : !c.isActive;

    return matchesSearch && matchesStatus;
  });

  return (
    <AppLayout>
      <div className="space-y-8 animate-fade-in">
        {/* Header Banner */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 bg-gradient-to-r from-blue-900/40 via-indigo-900/30 to-purple-900/40 p-6 rounded-2xl border border-blue-500/20 backdrop-blur-md">
          <div>
            <div className="flex items-center gap-2 text-blue-400 font-semibold text-xs tracking-wider uppercase mb-1">
              <Server className="w-4 h-4" />
              <span>SaaS Platform Governance</span>
              <span className="bg-blue-500/20 text-blue-300 text-[10px] px-2 py-0.5 rounded-full border border-blue-500/30">
                Multi-Tenant HQ
              </span>
            </div>
            <h1 className="text-2xl md:text-3xl font-bold text-text-primary tracking-tight">
              Super Admin Console
            </h1>
            <p className="text-sm text-text-secondary mt-1">
              Platform-wide clinic management, tenant health monitoring, and system metrics.
            </p>
          </div>
          <div className="flex items-center gap-3">
            <button
              onClick={fetchData}
              className="p-2.5 rounded-xl border border-border bg-surface/50 hover:bg-surface text-text-secondary hover:text-text-primary transition-all flex items-center gap-2 text-xs font-medium"
              title="Refresh Metrics"
            >
              <RefreshCw className={`w-4 h-4 ${loading ? "animate-spin" : ""}`} />
              <span>Refresh</span>
            </button>
            <button
              onClick={() => {
                setStaffForm({
                  clinicId: clinics.length > 0 ? clinics[0].id : "",
                  firstName: "",
                  lastName: "",
                  email: "",
                  password: "",
                  role: "DOCTOR",
                  specialization: "General Practice",
                  consultationFee: 500,
                  department: "Front Desk",
                  jobTitle: "Receptionist",
                });
                setStaffError(null);
                setStaffSuccess(null);
                setShowStaffModal(true);
              }}
              className="btn btn-secondary flex items-center gap-2 text-xs"
            >
              <Users className="w-4 h-4 text-primary" />
              <span>Provision Staff / Doctor</span>
            </button>
            <button
              onClick={() => {
                setCreateError(null);
                setShowCreateModal(true);
              }}
              className="btn btn-secondary flex items-center gap-2 text-xs"
            >
              <PlusCircle className="w-4 h-4" />
              <span>Quick Modal</span>
            </button>
            <Link
              href="/admin/create"
              className="btn btn-primary flex items-center gap-2 shadow-lg shadow-blue-500/20 text-xs"
            >
              <PlusCircle className="w-4 h-4" />
              <span>Creation Center (Clinic & Admin)</span>
            </Link>
          </div>
        </div>

        {/* Tenant Privacy Compliance Notice */}
        <div className="p-4 rounded-xl bg-surface/40 border border-border flex items-start gap-3 text-xs text-text-secondary">
          <Lock className="w-5 h-5 text-emerald-400 shrink-0 mt-0.5" />
          <div>
            <span className="font-semibold text-text-primary">HIPAA & Tenant Isolation Protocol: </span>
            Super Admins manage tenant lifecycles, billing limits, and system availability. Under privacy compliance (PRD Section 5A), detailed confidential medical notes and diagnostic charts remain encrypted and strictly isolated within each tenant&#39;s designated clinic boundaries.
          </div>
        </div>

        {/* Global SaaS Stats Grid */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          <div className="p-5 rounded-xl bg-surface border border-border flex flex-col justify-between">
            <div className="flex items-center justify-between text-text-secondary">
              <span className="text-xs font-medium uppercase tracking-wider">Total Clinics</span>
              <Building2 className="w-5 h-5 text-blue-400" />
            </div>
            <div className="mt-4">
              <div className="text-2xl font-bold text-text-primary">
                {summary?.totalClinics ?? (loading ? "..." : 0)}
              </div>
              <div className="text-xs text-emerald-400 mt-1 flex items-center gap-1">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-400"></span>
                {summary?.activeClinics ?? 0} active, {summary?.suspendedClinics ?? 0} suspended
              </div>
            </div>
          </div>

          <div className="p-5 rounded-xl bg-surface border border-border flex flex-col justify-between">
            <div className="flex items-center justify-between text-text-secondary">
              <span className="text-xs font-medium uppercase tracking-wider">Doctors Enrolled</span>
              <UserCheck className="w-5 h-5 text-indigo-400" />
            </div>
            <div className="mt-4">
              <div className="text-2xl font-bold text-text-primary">
                {summary?.totalDoctors ?? (loading ? "..." : 0)}
              </div>
              <div className="text-xs text-text-muted mt-1">Across all registered clinics</div>
            </div>
          </div>

          <div className="p-5 rounded-xl bg-surface border border-border flex flex-col justify-between">
            <div className="flex items-center justify-between text-text-secondary">
              <span className="text-xs font-medium uppercase tracking-wider">Patients Registered</span>
              <Users className="w-5 h-5 text-emerald-400" />
            </div>
            <div className="mt-4">
              <div className="text-2xl font-bold text-text-primary">
                {summary?.totalPatients ?? (loading ? "..." : 0)}
              </div>
              <div className="text-xs text-text-muted mt-1">
                {summary?.totalAppointments ?? 0} total encounters booked
              </div>
            </div>
          </div>

          <div className="p-5 rounded-xl bg-surface border border-border flex flex-col justify-between">
            <div className="flex items-center justify-between text-text-secondary">
              <span className="text-xs font-medium uppercase tracking-wider">Platform GMV</span>
              <TrendingUp className="w-5 h-5 text-purple-400" />
            </div>
            <div className="mt-4">
              <div className="text-2xl font-bold text-emerald-400">
                ₹{(summary?.totalPlatformRevenue ?? 0).toLocaleString()}
              </div>
              <div className="text-xs text-text-muted mt-1">
                {summary?.totalInvoices ?? 0} total invoices processed
              </div>
            </div>
          </div>
        </div>

        {/* Clinics Table and Filters */}
        <div className="bg-surface rounded-2xl border border-border overflow-hidden shadow-sm">
          <div className="p-5 border-b border-border flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <Building2 className="w-5 h-5 text-primary" />
              <h2 className="font-bold text-text-primary">Registered Clinics Directory</h2>
              <span className="text-xs bg-surface-hover px-2.5 py-1 rounded-full text-text-muted font-medium border border-border">
                {filteredClinics.length} total
              </span>
            </div>

            <div className="flex flex-wrap items-center gap-3">
              <div className="relative">
                <Search className="w-4 h-4 text-text-muted absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="text"
                  placeholder="Search clinic name or domain..."
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  className="input !pl-11 text-xs py-2 w-64 bg-background/50 has-icon-left"
                />
              </div>

              <div className="flex rounded-lg border border-border bg-background/40 p-0.5 text-xs">
                {(["ALL", "ACTIVE", "SUSPENDED"] as const).map((filter) => (
                  <button
                    key={filter}
                    onClick={() => setStatusFilter(filter)}
                    className={`px-3 py-1.5 rounded-md font-medium transition-all ${
                      statusFilter === filter
                        ? "bg-primary text-white shadow-sm"
                        : "text-text-muted hover:text-text-primary"
                    }`}
                  >
                    {filter === "ALL" ? "All" : filter === "ACTIVE" ? "Active" : "Suspended"}
                  </button>
                ))}
              </div>
            </div>
          </div>

          <div className="overflow-x-auto table-responsive-container">
            <table className="w-full text-left text-sm min-w-[800px]">
              <thead className="bg-surface-hover/50 text-text-muted text-xs uppercase tracking-wider border-b border-border">
                <tr>
                  <th className="py-3 px-4">Clinic & Subdomain</th>
                  <th className="py-3 px-4">Contact Info</th>
                  <th className="py-3 px-4 text-center">Doctors</th>
                  <th className="py-3 px-4 text-center">Patients</th>
                  <th className="py-3 px-4 text-center">Appointments</th>
                  <th className="py-3 px-4 text-center">Invoices</th>
                  <th className="py-3 px-4 text-center">Status</th>
                  <th className="py-3 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border text-xs">
                {loading ? (
                  <tr>
                    <td colSpan={8} className="py-12 text-center text-text-muted">
                      <RefreshCw className="w-6 h-6 animate-spin mx-auto text-primary mb-2" />
                      Loading clinic directory...
                    </td>
                  </tr>
                ) : filteredClinics.length === 0 ? (
                  <tr>
                    <td colSpan={8} className="py-12 text-center text-text-muted">
                      No clinics found matching criteria.
                    </td>
                  </tr>
                ) : (
                  filteredClinics.map((clinic) => {
                    const isClinicActive = clinic.isActive !== false;
                    const slug =
                      clinic.subdomain ||
                      clinic.name.toLowerCase().replace(/[^a-z0-9]/g, "").slice(0, 15) ||
                      "clinic";

                    return (
                      <tr key={clinic.id} className="hover:bg-surface-hover/30 transition-colors">
                        <td className="py-3.5 px-4">
                          <div className="font-semibold text-text-primary text-sm flex items-center gap-2">
                            <Building2 className="w-4 h-4 text-primary shrink-0" />
                            {clinic.name}
                          </div>
                          <div className="text-[11px] text-text-muted font-mono flex items-center gap-1 mt-0.5">
                            <Globe className="w-3 h-3 text-text-muted" />
                            {slug}.ananhms.com
                          </div>
                        </td>
                        <td className="py-3.5 px-4 text-text-secondary">
                          <div>{clinic.email || "No email provided"}</div>
                          <div className="text-[11px] text-text-muted">{clinic.phone || "-"}</div>
                        </td>
                        <td className="py-3.5 px-4 text-center font-medium text-text-primary">
                          {clinic.doctorsCount}
                        </td>
                        <td className="py-3.5 px-4 text-center font-medium text-text-primary">
                          {clinic.patientsCount}
                        </td>
                        <td className="py-3.5 px-4 text-center font-medium text-text-primary">
                          {clinic.appointmentsCount}
                        </td>
                        <td className="py-3.5 px-4 text-center font-medium text-text-primary">
                          {clinic.invoicesCount}
                        </td>
                        <td className="py-3.5 px-4 text-center">
                          <span
                            className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[10px] font-semibold border ${
                              isClinicActive
                                ? "bg-emerald-500/10 text-emerald-600 border-emerald-500/20"
                                : "bg-rose-500/10 text-rose-500 border-rose-500/20"
                            }`}
                          >
                            <span
                              className={`w-1.5 h-1.5 rounded-full ${
                                isClinicActive ? "bg-emerald-500" : "bg-rose-500"
                              }`}
                            ></span>
                            {isClinicActive ? "ACTIVE" : "SUSPENDED"}
                          </span>
                        </td>
                        <td className="py-3.5 px-4 text-right">
                          <button
                            onClick={() => handleToggleClinic(clinic.id, isClinicActive)}
                            className={`px-3 py-1.5 rounded-lg text-xs font-medium border transition-all ${
                              isClinicActive
                                ? "border-rose-500/30 text-rose-500 hover:bg-rose-500/10"
                                : "border-emerald-500/30 text-emerald-600 hover:bg-emerald-500/10"
                            }`}
                          >
                            {isClinicActive ? "Suspend" : "Activate"}
                          </button>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </div>

        {/* Modal: Onboard New Clinic */}
        {showCreateModal && (
          <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4">
            <div className="bg-surface border border-border rounded-2xl max-w-lg w-full p-6 shadow-2xl space-y-5 animate-scale-in max-h-[90vh] overflow-y-auto">
              <div className="flex items-center justify-between pb-3 border-b border-border">
                <div className="flex items-center gap-2">
                  <Building2 className="w-5 h-5 text-primary" />
                  <h3 className="font-bold text-text-primary text-base">Onboard New Clinic</h3>
                </div>
                <button
                  onClick={() => setShowCreateModal(false)}
                  className="text-text-muted hover:text-text-primary text-sm"
                >
                  ✕
                </button>
              </div>

              {createError && (
                <div className="p-3 rounded-lg bg-rose-500/10 border border-rose-500/20 text-rose-400 text-xs">
                  {createError}
                </div>
              )}

              <form onSubmit={handleCreateClinic} className="space-y-4">
                <div className="space-y-3">
                  <h4 className="text-xs font-semibold uppercase text-primary tracking-wider">
                    Clinic Details
                  </h4>
                  <div>
                    <label className="block text-xs font-medium text-text-secondary mb-1">
                      Clinic Name *
                    </label>
                    <input
                      required
                      type="text"
                      value={createForm.name}
                      onChange={(e) =>
                        setCreateForm({
                          ...createForm,
                          name: e.target.value,
                          subdomain: e.target.value.toLowerCase().replace(/[^a-z0-9]/g, "-"),
                        })
                      }
                      placeholder="e.g. Apex Health Center"
                      className="input w-full text-xs"
                    />
                  </div>

                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-medium text-text-secondary mb-1">
                        Subdomain *
                      </label>
                      <input
                        required
                        type="text"
                        value={createForm.subdomain}
                        onChange={(e) => setCreateForm({ ...createForm, subdomain: e.target.value })}
                        placeholder="apex-health"
                        className="input w-full text-xs font-mono"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-text-secondary mb-1">
                        Phone Number
                      </label>
                      <input
                        type="text"
                        value={createForm.phone}
                        onChange={(e) => setCreateForm({ ...createForm, phone: e.target.value })}
                        placeholder="+91 9876543210"
                        className="input w-full text-xs"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-medium text-text-secondary mb-1">
                      Contact Email
                    </label>
                    <input
                      type="email"
                      value={createForm.email}
                      onChange={(e) => setCreateForm({ ...createForm, email: e.target.value })}
                      placeholder="admin@apexhealth.com"
                      className="input w-full text-xs"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-medium text-text-secondary mb-1">
                      Physical Address
                    </label>
                    <textarea
                      rows={2}
                      value={createForm.address}
                      onChange={(e) => setCreateForm({ ...createForm, address: e.target.value })}
                      placeholder="42 Medical Enclave, Sector 5..."
                      className="input w-full text-xs resize-none"
                    />
                  </div>
                </div>

                <div className="space-y-3 pt-3 border-t border-border">
                  <h4 className="text-xs font-semibold uppercase text-primary tracking-wider">
                    Primary Clinic Administrator Account
                  </h4>
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-medium text-text-secondary mb-1">
                        First Name *
                      </label>
                      <input
                        required
                        type="text"
                        value={createForm.adminFirstName}
                        onChange={(e) =>
                          setCreateForm({ ...createForm, adminFirstName: e.target.value })
                        }
                        placeholder="Dr. John"
                        className="input w-full text-xs"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-text-secondary mb-1">
                        Last Name *
                      </label>
                      <input
                        required
                        type="text"
                        value={createForm.adminLastName}
                        onChange={(e) =>
                          setCreateForm({ ...createForm, adminLastName: e.target.value })
                        }
                        placeholder="Doe"
                        className="input w-full text-xs"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-medium text-text-secondary mb-1">
                      Admin Email (Login ID) *
                    </label>
                    <input
                      required
                      type="email"
                      value={createForm.adminEmail}
                      onChange={(e) =>
                        setCreateForm({ ...createForm, adminEmail: e.target.value })
                      }
                      placeholder="admin@clinic.com"
                      className="input w-full text-xs"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-medium text-text-secondary mb-1">
                      Initial Password *
                    </label>
                    <input
                      required
                      type="password"
                      value={createForm.adminPassword}
                      onChange={(e) =>
                        setCreateForm({ ...createForm, adminPassword: e.target.value })
                      }
                      placeholder="••••••••••••"
                      className="input w-full text-xs"
                    />
                  </div>
                </div>

                <div className="flex items-center justify-end gap-3 pt-4 border-t border-border">
                  <button
                    type="button"
                    onClick={() => setShowCreateModal(false)}
                    className="btn btn-secondary text-xs"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={creating}
                    className="btn btn-primary text-xs flex items-center gap-2"
                  >
                    {creating && <RefreshCw className="w-3.5 h-3.5 animate-spin" />}
                    <span>{creating ? "Deploying Clinic..." : "Deploy Clinic"}</span>
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}
        {/* Modal: Provision Staff / Doctor */}
        {showStaffModal && (
          <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4">
            <div className="bg-surface border border-border rounded-2xl max-w-lg w-full p-6 shadow-2xl space-y-5 animate-scale-in max-h-[90vh] overflow-y-auto">
              <div className="flex items-center justify-between pb-3 border-b border-border">
                <div className="flex items-center gap-2">
                  <Users className="w-5 h-5 text-primary" />
                  <h3 className="font-bold text-text-primary text-base">Provision Staff / Doctor</h3>
                </div>
                <button
                  onClick={() => setShowStaffModal(false)}
                  className="text-text-muted hover:text-text-primary text-sm"
                >
                  ✕
                </button>
              </div>

              {staffError && (
                <div className="p-3 rounded-lg bg-rose-500/10 border border-rose-500/20 text-rose-400 text-xs">
                  {staffError}
                </div>
              )}
              {staffSuccess && (
                <div className="p-3 rounded-lg bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 text-xs">
                  {staffSuccess}
                </div>
              )}

              <form onSubmit={handleCreateStaff} className="space-y-4">
                <div>
                  <label className="block text-xs font-medium text-text-secondary mb-1">
                    Assign to Clinic *
                  </label>
                  <select
                    required
                    value={staffForm.clinicId || (clinics[0]?.id || "")}
                    onChange={(e) => setStaffForm({ ...staffForm, clinicId: e.target.value })}
                    className="input w-full text-xs"
                  >
                    {clinics.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.name} ({c.subdomain})
                      </option>
                    ))}
                  </select>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-medium text-text-secondary mb-1">
                      First Name *
                    </label>
                    <input
                      required
                      type="text"
                      value={staffForm.firstName}
                      onChange={(e) => setStaffForm({ ...staffForm, firstName: e.target.value })}
                      placeholder="Dr. Emily"
                      className="input w-full text-xs"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-text-secondary mb-1">
                      Last Name *
                    </label>
                    <input
                      required
                      type="text"
                      value={staffForm.lastName}
                      onChange={(e) => setStaffForm({ ...staffForm, lastName: e.target.value })}
                      placeholder="Watson"
                      className="input w-full text-xs"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-medium text-text-secondary mb-1">
                    Email Address (Login ID) *
                  </label>
                  <input
                    required
                    type="email"
                    value={staffForm.email}
                    onChange={(e) => setStaffForm({ ...staffForm, email: e.target.value })}
                    placeholder="emily.watson@clinic.com"
                    className="input w-full text-xs"
                  />
                </div>

                <div>
                  <label className="block text-xs font-medium text-text-secondary mb-1">
                    Initial Password *
                  </label>
                  <input
                    required
                    type="password"
                    value={staffForm.password}
                    onChange={(e) => setStaffForm({ ...staffForm, password: e.target.value })}
                    placeholder="Min 6 characters"
                    className="input w-full text-xs"
                  />
                </div>

                <div>
                  <label className="block text-xs font-medium text-text-secondary mb-1">
                    Assigned Role *
                  </label>
                  <select
                    value={staffForm.role}
                    onChange={(e) =>
                      setStaffForm({
                        ...staffForm,
                        role: e.target.value as "DOCTOR" | "CLINIC_ADMIN" | "RECEPTIONIST" | "LAB_STAFF",
                      })
                    }
                    className="input w-full text-xs"
                  >
                    <option value="DOCTOR">Doctor / Practitioner</option>
                    <option value="CLINIC_ADMIN">Clinic Admin</option>
                    <option value="RECEPTIONIST">Receptionist / Front Desk</option>
                    <option value="LAB_STAFF">Lab Staff / Technician</option>
                  </select>
                </div>

                {staffForm.role === "DOCTOR" && (
                  <div className="grid grid-cols-2 gap-3 p-3 rounded-lg bg-primary/5 border border-primary/10">
                    <div>
                      <label className="block text-[10px] font-semibold text-text-secondary uppercase mb-1">
                        Specialization
                      </label>
                      <input
                        type="text"
                        value={staffForm.specialization}
                        onChange={(e) =>
                          setStaffForm({ ...staffForm, specialization: e.target.value })
                        }
                        placeholder="Pediatrics"
                        className="input w-full text-xs"
                      />
                    </div>
                    <div>
                      <label className="block text-[10px] font-semibold text-text-secondary uppercase mb-1">
                        Consultation Fee (₹)
                      </label>
                      <input
                        type="number"
                        value={staffForm.consultationFee}
                        onChange={(e) =>
                          setStaffForm({ ...staffForm, consultationFee: Number(e.target.value) })
                        }
                        className="input w-full text-xs"
                      />
                    </div>
                  </div>
                )}

                {(staffForm.role === "RECEPTIONIST" || staffForm.role === "LAB_STAFF") && (
                  <div className="grid grid-cols-2 gap-3 p-3 rounded-lg bg-surface/50 border border-border">
                    <div>
                      <label className="block text-[10px] font-semibold text-text-secondary uppercase mb-1">
                        Department
                      </label>
                      <input
                        type="text"
                        value={staffForm.department}
                        onChange={(e) =>
                          setStaffForm({ ...staffForm, department: e.target.value })
                        }
                        placeholder={staffForm.role === "LAB_STAFF" ? "Biochemistry" : "Front Desk"}
                        className="input w-full text-xs"
                      />
                    </div>
                    <div>
                      <label className="block text-[10px] font-semibold text-text-secondary uppercase mb-1">
                        Job Title
                      </label>
                      <input
                        type="text"
                        value={staffForm.jobTitle}
                        onChange={(e) =>
                          setStaffForm({ ...staffForm, jobTitle: e.target.value })
                        }
                        placeholder={staffForm.role === "LAB_STAFF" ? "Lab Technician" : "Receptionist"}
                        className="input w-full text-xs"
                      />
                    </div>
                  </div>
                )}

                <div className="flex items-center justify-end gap-3 pt-4 border-t border-border">
                  <button
                    type="button"
                    onClick={() => setShowStaffModal(false)}
                    className="btn btn-secondary text-xs"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={staffCreating}
                    className="btn btn-primary text-xs flex items-center gap-2"
                  >
                    {staffCreating && <RefreshCw className="w-3.5 h-3.5 animate-spin" />}
                    <span>{staffCreating ? "Creating..." : "Create User"}</span>
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}
      </div>
    </AppLayout>
  );
}
