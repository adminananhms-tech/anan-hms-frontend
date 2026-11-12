/**
 * File: patients/page.tsx
 *
 * Purpose:
 * Main directory and registry interface for managing clinic patients.
 * Allows receptionists and medical staff to search, register new patients,
 * and directly book initial appointments with real-time doctor availability checks.
 *
 * Why this file exists:
 * Patient intake is the primary entry point for all clinic clinical operations.
 * Integrating patient creation with instant slot selection prevents multi-step
 * friction during front-desk registration workflows.
 *
 * Important:
 * - Gated behind Permission.PATIENTS_VIEW and PATIENTS_CREATE.
 * - Slot availability polling occurs only when a doctor and valid appointment date are selected.
 *
 * Related features:
 * Appointments, Consultations, Invoices, Patient Detail (/patients/[id]).
 */
"use client";

import React, { useState, useEffect, useCallback } from "react";
import { useRouter } from "next/navigation";
import { api } from "@/services/api-client";
import {
  LoadingState,
  EmptyState,
  ErrorState,
} from "@/components/common/States";
import {
  Users,
  Search,
  Plus,
  X,
  Loader2,
  Check,
  AlertCircle,
  Calendar,
  Clock,
  Stethoscope,
  Phone,
  Mail,
  User,
  MapPin,
  HeartHandshake,
  CalendarCheck,
  CheckCircle2,
} from "lucide-react";
import { ProtectedRoute } from "@/components/common/ProtectedRoute";
import { Permission, AvailabilitySlotResponse } from "@clinic-management/types";

interface Patient {
  id: string;
  patientCode: string;
  firstName: string;
  lastName: string;
  phone: string;
  email: string | null;
  gender: string;
  dateOfBirth: string;
  address?: string;
}

interface DoctorOption {
  id: string;
  firstName: string;
  lastName: string;
}

export default function PatientsPage() {
  const router = useRouter();
  const [patients, setPatients] = useState<Patient[]>([]);
  const [doctors, setDoctors] = useState<DoctorOption[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [hasError, setHasError] = useState(false);
  const [search, setSearch] = useState("");

  // Registration modal states
  const [showModal, setShowModal] = useState(false);
  const [firstName, setFirstName] = useState("");
  const [lastName, setLastName] = useState("");
  const [phone, setPhone] = useState("");
  const [email, setEmail] = useState("");
  const [dob, setDob] = useState("");
  const [gender, setGender] = useState("Male");
  const [address, setAddress] = useState("");
  const [emergencyName, setEmergencyName] = useState("");
  const [emergencyPhone, setEmergencyPhone] = useState("");

  // Slot booking during patient creation
  const [bookSlotEnabled, setBookSlotEnabled] = useState(false);
  const [selectedDoctorId, setSelectedDoctorId] = useState("");
  const [appointmentDate, setAppointmentDate] = useState("");
  const [selectedTime, setSelectedTime] = useState("");
  const [availableSlots, setAvailableSlots] = useState<AvailabilitySlotResponse[]>([]);
  const [isLoadingSlots, setIsLoadingSlots] = useState(false);
  const [apptType, setApptType] = useState("NEW_PATIENT");
  const [duration, setDuration] = useState(15);
  const [visitNotes, setVisitNotes] = useState("");

  const [successMsg, setSuccessMsg] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  // Dedicated Visit Creation Modal for any patient
  const [visitModalPatient, setVisitModalPatient] = useState<Patient | null>(null);
  const [visitDoctorId, setVisitDoctorId] = useState("");
  const [visitDate, setVisitDate] = useState("");
  const [visitTime, setVisitTime] = useState("");
  const [visitType, setVisitType] = useState<"NEW" | "FOLLOW_UP">("NEW");
  const [visitReason, setVisitReason] = useState("General Consultation");
  const [customVisitReason, setCustomVisitReason] = useState("");
  const [issueTokenNow, setIssueTokenNow] = useState(true);
  const [visitPriority, setVisitPriority] = useState<"STANDARD" | "URGENT" | "EMERGENCY">("STANDARD");
  const [isSubmittingVisit, setIsSubmittingVisit] = useState(false);

  const fetchPatients = useCallback(async (searchQuery?: string) => {
    setIsLoading(true);
    setHasError(false);
    try {
      const response = await api.get<Patient[]>("patients", {
        params: searchQuery ? { search: searchQuery } : {},
      });
      setPatients(response.data || []);
    } catch (err: unknown) {
      console.error("Error fetching patients:", err);
      setHasError(true);
    } finally {
      setIsLoading(false);
    }
  }, []);

  const fetchDoctors = useCallback(async () => {
    try {
      const userRes = await api.get<{ id: string; firstName: string; lastName: string; role: string }[]>("users");
      const docs = userRes.data?.filter((u) => u.role === "DOCTOR") || [];
      setDoctors(docs);
      if (docs.length > 0 && !selectedDoctorId) {
        setSelectedDoctorId(docs[0].id);
      }
    } catch (err: unknown) {
      console.error("Error fetching doctors for slot booking:", err);
    }
  }, [selectedDoctorId]);

  // Fetch patients and doctors on component load
  useEffect(() => {
    fetchPatients();
    fetchDoctors();

    // Auto-open modal if triggered via Quick Actions (?register=true or ?action=new)
    if (typeof window !== "undefined") {
      const searchParams = new URLSearchParams(window.location.search);
      if (
        searchParams.get("register") === "true" ||
        searchParams.get("action") === "new"
      ) {
        setShowModal(true);
        const todayStr = new Date().toISOString().split("T")[0];
        setAppointmentDate(todayStr);
      }
    }
  }, [fetchPatients, fetchDoctors]);

  // Debounced search trigger
  useEffect(() => {
    const handler = setTimeout(() => {
      fetchPatients(search);
    }, 300);
    return () => clearTimeout(handler);
  }, [search, fetchPatients]);

  // Query slots when slot booking is active and doctor or date changes
  const fetchAvailableSlots = useCallback(async () => {
    if (!bookSlotEnabled || !selectedDoctorId || !appointmentDate) {
      setAvailableSlots([]);
      return;
    }
    setIsLoadingSlots(true);
    setSelectedTime("");
    try {
      const response = await api.get<AvailabilitySlotResponse[]>("appointments/availability", {
        params: {
          doctorId: selectedDoctorId,
          date: appointmentDate,
        },
      });
      setAvailableSlots(response.data || []);
    } catch (err: unknown) {
      console.error("Error fetching slot grid:", err);
      setAvailableSlots([]);
    } finally {
      setIsLoadingSlots(false);
    }
  }, [bookSlotEnabled, selectedDoctorId, appointmentDate]);

  useEffect(() => {
    fetchAvailableSlots();
  }, [fetchAvailableSlots]);

  const resetForm = () => {
    setFirstName("");
    setLastName("");
    setPhone("");
    setEmail("");
    setDob("");
    setGender("Male");
    setAddress("");
    setEmergencyName("");
    setEmergencyPhone("");
    setBookSlotEnabled(false);
    setSelectedTime("");
    setVisitNotes("");
  };

  const handleRegisterPatient = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setSuccessMsg(null);

    if (bookSlotEnabled && (!selectedDoctorId || !appointmentDate || !selectedTime)) {
      setErrorMsg("Please select a practitioner, appointment date, and available time slot.");
      return;
    }

    setIsSubmitting(true);

    try {
      // 1. Create Patient Record
      const patientResponse = await api.post<Patient>("patients", {
        firstName,
        lastName,
        phone,
        email: email || undefined,
        dateOfBirth: dob,
        gender,
        address: address || undefined,
        emergencyContact:
          emergencyName || emergencyPhone
            ? {
                name: emergencyName,
                phone: emergencyPhone,
              }
            : undefined,
      });

      const newPatient = patientResponse.data;

      // 2. If slot booking enabled, schedule the appointment immediately
      if (bookSlotEnabled && newPatient?.id && selectedTime) {
        const fullAppointmentDate = new Date(`${appointmentDate}T${selectedTime}:00.000Z`).toISOString();
        await api.post("appointments", {
          patientId: newPatient.id,
          doctorId: selectedDoctorId,
          appointmentDate: fullAppointmentDate,
          type: apptType,
          duration,
          notes: visitNotes || undefined,
        });

        setSuccessMsg(
          `Patient ${firstName} ${lastName} (${newPatient.patientCode || "Registered"}) created and appointment scheduled for ${appointmentDate} at ${selectedTime}!`
        );
      } else {
        setSuccessMsg(
          `Patient ${firstName} ${lastName} successfully registered with code ${newPatient?.patientCode || "PAT-XXXX"}.`
        );
      }

      resetForm();
      setShowModal(false);
      fetchPatients();
    } catch (err: unknown) {
      const errorMsgText =
        err instanceof Error ? err.message : "Patient registration failed.";
      setErrorMsg(errorMsgText);
    } finally {
      setIsSubmitting(false);
    }
  };

  /**
   * Function: handleOpenVisitModal
   *
   * Why:
   * Enables receptionists to log a separate clinic visit for any existing registered patient.
   *
   * Business rule:
   * Patient master record is preserved; each encounter creates a new Visit record.
   */
  const handleOpenVisitModal = (patient: Patient) => {
    setVisitModalPatient(patient);
    const now = new Date();
    setVisitDate(now.toISOString().split("T")[0]);
    setVisitTime(now.toTimeString().substring(0, 5));
    if (doctors.length > 0 && !visitDoctorId) {
      setVisitDoctorId(doctors[0].id);
    }
  };

  /**
   * Function: handleCreateVisit
   *
   * Why:
   * Creates an independent Patient Visit Record (Appointment) linked by clinicId, patientId, and doctorId.
   */
  const handleCreateVisit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!visitModalPatient || !visitDoctorId) return;

    setIsSubmittingVisit(true);
    setErrorMsg(null);
    setSuccessMsg(null);

    try {
      const finalReason =
        visitReason === "Other" && customVisitReason.trim()
          ? customVisitReason.trim()
          : visitReason;

      const apptIso = new Date(`${visitDate}T${visitTime || "09:00"}:00.000Z`).toISOString();

      const apptRes = await api.post<{ id: string; tokenNumber?: string }>("appointments", {
        patientId: visitModalPatient.id,
        doctorId: visitDoctorId,
        appointmentDate: apptIso,
        type: visitType,
        visitType,
        visitReason: finalReason,
        notes: `Encounter logged by reception. Reason: ${finalReason}`,
      });

      if (issueTokenNow && apptRes.data?.id) {
        await api
          .patch(`appointments/queue/${apptRes.data.id}/status`, {
            queueStatus: "WAITING",
            priority: visitPriority === "EMERGENCY" ? 2 : visitPriority === "URGENT" ? 1 : 0,
          })
          .catch(() => {});
      }

      const assignedDoc = doctors.find((d) => d.id === visitDoctorId);
      const docName = assignedDoc ? `Dr. ${assignedDoc.firstName} ${assignedDoc.lastName}` : "Assigned Practitioner";

      setSuccessMsg(
        `Visit record successfully logged for ${visitModalPatient.firstName} ${visitModalPatient.lastName} (${visitModalPatient.patientCode}) with ${docName}.`
      );

      setVisitModalPatient(null);
      fetchPatients(search);
    } catch (err: unknown) {
      setErrorMsg(err instanceof Error ? err.message : "Failed to create visit record.");
    } finally {
      setIsSubmittingVisit(false);
    }
  };

  return (
    <ProtectedRoute permission={Permission.PATIENT_VIEW}>
      <div className="space-y-6">
        {/* Top header action block */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h2 className="text-2xl font-bold text-text-primary tracking-tight font-sans">
              Patient Registry
            </h2>
            <p className="text-text-secondary text-sm">
              Manage comprehensive clinical records, histories, and patient registrations.
            </p>
          </div>

          <button
            onClick={() => {
              setShowModal(true);
              if (!appointmentDate) {
                setAppointmentDate(new Date().toISOString().split("T")[0]);
              }
            }}
            className="flex items-center space-x-2 px-4 py-2.5 bg-primary text-background hover:bg-primary-hover rounded-lg text-sm font-semibold transition-all duration-200 shadow-md shadow-primary/10 active:scale-[0.99] self-start sm:self-center cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>Register Patient</span>
          </button>
        </div>

        {/* Success/Error Alerts */}
        {successMsg && (
          <div className="flex items-start space-x-3 p-4 bg-success/15 border border-success/30 rounded-lg text-success text-sm animate-fade-in shadow-sm">
            <CheckCircle2 className="w-5 h-5 flex-shrink-0 mt-0.5" />
            <span className="font-medium">{successMsg}</span>
          </div>
        )}
        {errorMsg && (
          <div className="flex items-start space-x-3 p-4 bg-error/10 border border-error/30 rounded-lg text-error text-sm animate-fade-in shadow-sm">
            <AlertCircle className="w-5 h-5 flex-shrink-0 mt-0.5" />
            <span className="font-medium">{errorMsg}</span>
          </div>
        )}

        {/* Dynamic State Rendering */}
        {isLoading && !search && (
          <LoadingState message="Fetching active patient records from central register..." />
        )}

        {hasError && (
          <ErrorState
            title="Clinical API Connection Failed"
            message="We could not establish connection to the backend patient microservice database. Please verify your connection status."
            onRetry={() => fetchPatients(search)}
          />
        )}

        {!isLoading && !hasError && patients.length === 0 && !search && (
          <EmptyState
            title="No Patients Registered"
            message="No records found in this clinic workspace. Register your first patient to start logging clinical files."
            icon={<Users className="w-8 h-8 text-primary" />}
            action={
              <button
                onClick={() => {
                  setShowModal(true);
                  setAppointmentDate(new Date().toISOString().split("T")[0]);
                }}
                className="flex items-center space-x-2 px-4 py-2.5 bg-primary text-background hover:bg-primary-hover rounded-md font-semibold text-sm transition-all duration-200 shadow-md"
              >
                <Plus className="w-4 h-4" />
                <span>Add First Patient</span>
              </button>
            }
          />
        )}

        {/* Directory Listing Table */}
        {(!isLoading || search) &&
          !hasError &&
          (patients.length > 0 || search) && (
            <div className="space-y-4">
              {/* Filters card with search-first duplicate prevention */}
              <div className="glass-card p-4 flex flex-col md:flex-row gap-4 items-center justify-between">
                <div className="relative w-full md:w-96">
                  <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-text-muted pointer-events-none" />
                  <input
                    type="text"
                    placeholder="Search phone number, patient name, or UHID..."
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                    className="w-full bg-surface border border-border focus:border-primary !pl-11 pr-4 py-2 text-sm rounded-lg text-text-primary outline-none transition-colors duration-150"
                  />
                </div>
                <div className="text-xs text-text-muted flex items-center gap-2">
                  <span className="hidden sm:inline bg-primary/10 text-primary px-3 py-1 rounded-full font-medium border border-primary/20">
                    💡 Front Desk: Search phone before creating new record
                  </span>
                  {isLoading && (
                    <div className="text-xs text-text-secondary flex items-center space-x-1">
                      <Loader2 className="w-3.5 h-3.5 animate-spin text-primary" />
                      <span>Searching...</span>
                    </div>
                  )}
                </div>
              </div>

              {/* Patients List Table */}
              <div className="glass-card overflow-hidden">
                {patients.length === 0 ? (
                  <div className="p-12 text-center text-text-secondary text-sm">
                    No matching patients found in this workspace.
                  </div>
                ) : (
                  <div className="overflow-x-auto table-responsive-container">
                    <table className="w-full min-w-[650px] text-left text-sm border-collapse">
                      <thead>
                        <tr className="border-b border-border text-text-secondary bg-surface/30">
                          <th className="p-4 font-semibold">Patient ID</th>
                          <th className="p-4 font-semibold">Full Name</th>
                          <th className="p-4 font-semibold">Phone Number</th>
                          <th className="p-4 font-semibold">Gender</th>
                          <th className="p-4 font-semibold">Date of Birth</th>
                          <th className="p-4 font-semibold text-right">
                            Actions
                          </th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-border">
                        {patients.map((patient) => (
                          <tr
                            key={patient.id}
                            className="hover:bg-surface/20 transition-colors duration-150"
                          >
                            <td className="p-4 font-bold text-primary font-mono">
                              {patient.patientCode}
                            </td>
                            <td className="p-4 font-medium text-text-primary">
                              {`${patient.firstName} ${patient.lastName}`}
                            </td>
                            <td className="p-4 text-text-secondary">
                              {patient.phone}
                            </td>
                            <td className="p-4 text-text-secondary capitalize">
                              {patient.gender}
                            </td>
                            <td className="p-4 text-text-secondary">
                              {patient.dateOfBirth
                                ? new Date(patient.dateOfBirth).toLocaleDateString()
                                : "N/A"}
                            </td>
                            <td className="p-4 text-right">
                              <div className="flex items-center justify-end gap-2">
                                <button
                                  onClick={() => handleOpenVisitModal(patient)}
                                  className="flex items-center gap-1.5 text-xs font-bold text-background bg-primary hover:bg-primary-hover px-3 py-1.5 rounded-lg shadow-sm shadow-primary/20 transition-all cursor-pointer"
                                  title="Log a new visit record for this patient"
                                >
                                  <Plus className="w-3.5 h-3.5" />
                                  <span>Create Visit</span>
                                </button>
                                <button
                                  onClick={() =>
                                    router.push(`/patients/${patient.id}`)
                                  }
                                  className="text-xs font-semibold text-text-secondary hover:text-text-primary px-2.5 py-1.5 rounded-lg border border-border hover:bg-surface transition-colors cursor-pointer"
                                >
                                  View File
                                </button>
                              </div>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            </div>
          )}

        {/* Register Patient Slide-Over / Modal Drawer */}
        {showModal && (
          <div className="fixed inset-0 z-50 flex items-center justify-end bg-background/80 backdrop-blur-sm animate-fade-in">
            <div className="w-full max-w-xl h-full bg-surface border-l border-border shadow-2xl flex flex-col justify-between overflow-hidden">
              
              {/* Modal Header */}
              <div className="p-6 border-b border-border bg-surface flex justify-between items-center flex-shrink-0">
                <div className="flex items-center space-x-3">
                  <div className="p-2.5 bg-primary/10 border border-primary/20 rounded-xl text-primary">
                    <User className="w-5 h-5" />
                  </div>
                  <div>
                    <h3 className="text-lg font-bold text-text-primary">
                      Register New Patient
                    </h3>
                    <p className="text-xs text-text-secondary">
                      Create patient profile and optionally schedule an appointment slot.
                    </p>
                  </div>
                </div>
                <button
                  onClick={() => setShowModal(false)}
                  className="p-2 rounded-lg hover:bg-surface-hover text-text-secondary hover:text-text-primary transition-colors cursor-pointer"
                  title="Close"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              {/* Form Body - Scrollable */}
              <form
                id="patient-register-form"
                onSubmit={handleRegisterPatient}
                className="flex-1 overflow-y-auto p-6 space-y-6"
              >
                {/* 1. Basic Information Section */}
                <div className="space-y-3">
                  <h4 className="text-xs font-bold text-primary uppercase tracking-wider flex items-center space-x-1.5">
                    <User className="w-3.5 h-3.5" />
                    <span>Personal Details</span>
                  </h4>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div className="space-y-1.5">
                      <label className="text-xs font-semibold text-text-secondary uppercase">
                        First Name <span className="text-error">*</span>
                      </label>
                      <input
                        type="text"
                        placeholder="John"
                        value={firstName}
                        onChange={(e) => setFirstName(e.target.value)}
                        className="w-full bg-background border border-border focus:border-primary px-3.5 py-2 text-sm rounded-lg outline-none text-text-primary transition-colors"
                        required
                      />
                    </div>

                    <div className="space-y-1.5">
                      <label className="text-xs font-semibold text-text-secondary uppercase">
                        Last Name <span className="text-error">*</span>
                      </label>
                      <input
                        type="text"
                        placeholder="Doe"
                        value={lastName}
                        onChange={(e) => setLastName(e.target.value)}
                        className="w-full bg-background border border-border focus:border-primary px-3.5 py-2 text-sm rounded-lg outline-none text-text-primary transition-colors"
                        required
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div className="space-y-1.5">
                      <label className="text-xs font-semibold text-text-secondary uppercase flex items-center space-x-1">
                        <Phone className="w-3.5 h-3.5 text-text-muted" />
                        <span>Phone Number <span className="text-error">*</span></span>
                      </label>
                      <input
                        type="tel"
                        value={phone}
                        onChange={(e) => setPhone(e.target.value)}
                        placeholder="+91 98765 43210"
                        className="w-full bg-background border border-border focus:border-primary px-3.5 py-2 text-sm rounded-lg outline-none text-text-primary transition-colors"
                        required
                      />
                    </div>

                    {/* Instant Duplicate Check Banner */}
                    {phone.trim().length >= 7 &&
                      (() => {
                        const dup = patients.find(
                          (p) =>
                            p.phone.replace(/\D/g, "") ===
                            phone.replace(/\D/g, "")
                        );
                        if (!dup) return null;
                        return (
                          <div className="col-span-1 sm:col-span-2 p-3 bg-amber-500/10 border border-amber-500/30 rounded-xl flex items-start justify-between gap-3 text-xs text-amber-500 animate-fade-in">
                            <div className="space-y-0.5">
                              <p className="font-bold flex items-center gap-1.5">
                                <AlertCircle className="w-4 h-4 text-amber-500 flex-shrink-0" />
                                <span>Patient Already Registered in this Clinic!</span>
                              </p>
                              <p className="text-text-secondary text-xs">
                                {dup.firstName} {dup.lastName} (ID: {dup.patientCode}) is already on file with this phone.
                              </p>
                            </div>
                            <button
                              type="button"
                              onClick={() => {
                                setShowModal(false);
                                resetForm();
                                handleOpenVisitModal(dup);
                              }}
                              className="px-2.5 py-1.5 bg-amber-500 hover:bg-amber-600 text-background font-bold rounded-lg transition-colors whitespace-nowrap cursor-pointer text-xs flex-shrink-0"
                            >
                              Create Visit Instead
                            </button>
                          </div>
                        );
                      })()}

                    <div className="space-y-1.5">
                      <label className="text-xs font-semibold text-text-secondary uppercase flex items-center space-x-1">
                        <Mail className="w-3.5 h-3.5 text-text-muted" />
                        <span>Email (Optional)</span>
                      </label>
                      <input
                        type="email"
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        placeholder="john.doe@example.com"
                        className="w-full bg-background border border-border focus:border-primary px-3.5 py-2 text-sm rounded-lg outline-none text-text-primary transition-colors"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div className="space-y-1.5">
                      <label className="text-xs font-semibold text-text-secondary uppercase">
                        Date of Birth <span className="text-error">*</span>
                      </label>
                      <input
                        type="date"
                        value={dob}
                        onChange={(e) => setDob(e.target.value)}
                        className="w-full bg-background border border-border focus:border-primary px-3.5 py-2 text-sm rounded-lg outline-none text-text-primary transition-colors"
                        required
                      />
                    </div>

                    <div className="space-y-1.5">
                      <label className="text-xs font-semibold text-text-secondary uppercase">
                        Gender <span className="text-error">*</span>
                      </label>
                      <select
                        value={gender}
                        onChange={(e) => setGender(e.target.value)}
                        className="w-full bg-background border border-border focus:border-primary px-3.5 py-2 text-sm rounded-lg outline-none text-text-primary transition-colors"
                      >
                        <option value="Male">Male</option>
                        <option value="Female">Female</option>
                        <option value="Other">Other</option>
                      </select>
                    </div>
                  </div>

                  <div className="space-y-1.5">
                    <label className="text-xs font-semibold text-text-secondary uppercase flex items-center space-x-1">
                      <MapPin className="w-3.5 h-3.5 text-text-muted" />
                      <span>Residential Address</span>
                    </label>
                    <input
                      type="text"
                      value={address}
                      onChange={(e) => setAddress(e.target.value)}
                      placeholder="Street address, city, state"
                      className="w-full bg-background border border-border focus:border-primary px-3.5 py-2 text-sm rounded-lg outline-none text-text-primary transition-colors"
                    />
                  </div>
                </div>

                {/* 2. Emergency Contact Section */}
                <div className="border-t border-border pt-4 space-y-3">
                  <h4 className="text-xs font-bold text-primary uppercase tracking-wider flex items-center space-x-1.5">
                    <HeartHandshake className="w-3.5 h-3.5" />
                    <span>Emergency Contact (Optional)</span>
                  </h4>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div className="space-y-1.5">
                      <label className="text-xs font-semibold text-text-secondary uppercase">
                        Contact Name
                      </label>
                      <input
                        type="text"
                        value={emergencyName}
                        onChange={(e) => setEmergencyName(e.target.value)}
                        placeholder="Spouse, Parent, Relative"
                        className="w-full bg-background border border-border focus:border-primary px-3.5 py-2 text-sm rounded-lg outline-none text-text-primary transition-colors"
                      />
                    </div>

                    <div className="space-y-1.5">
                      <label className="text-xs font-semibold text-text-secondary uppercase">
                        Contact Phone
                      </label>
                      <input
                        type="tel"
                        value={emergencyPhone}
                        onChange={(e) => setEmergencyPhone(e.target.value)}
                        placeholder="+91 XXXXX XXXXX"
                        className="w-full bg-background border border-border focus:border-primary px-3.5 py-2 text-sm rounded-lg outline-none text-text-primary transition-colors"
                      />
                    </div>
                  </div>
                </div>

                {/* 3. Slot Booking Toggle & Options */}
                <div className="border-t border-border pt-4 space-y-4">
                  <div className="p-4 bg-primary/5 border border-primary/20 rounded-xl space-y-3">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center space-x-2.5">
                        <CalendarCheck className="w-5 h-5 text-primary" />
                        <div>
                          <span className="text-sm font-bold text-text-primary">
                            Book Appointment Slot Now
                          </span>
                          <p className="text-xs text-text-secondary">
                            Instantly schedule a visit for this patient upon registration.
                          </p>
                        </div>
                      </div>
                      <label className="relative inline-flex items-center cursor-pointer">
                        <input
                          type="checkbox"
                          checked={bookSlotEnabled}
                          onChange={(e) => {
                            setBookSlotEnabled(e.target.checked);
                            if (e.target.checked && !appointmentDate) {
                              setAppointmentDate(new Date().toISOString().split("T")[0]);
                            }
                          }}
                          className="sr-only peer"
                        />
                        <div className="w-11 h-6 bg-surface peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-border after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-primary border border-border"></div>
                      </label>
                    </div>

                    {/* Slot Booking Fields (Shown when toggle is ON) */}
                    {bookSlotEnabled && (
                      <div className="pt-3 border-t border-primary/10 space-y-4 animate-fade-in">
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                          {/* Practitioner Selection */}
                          <div className="space-y-1.5">
                            <label className="text-xs font-semibold text-text-secondary uppercase flex items-center space-x-1">
                              <Stethoscope className="w-3.5 h-3.5 text-primary" />
                              <span>Doctor <span className="text-error">*</span></span>
                            </label>
                            <select
                              value={selectedDoctorId}
                              onChange={(e) => setSelectedDoctorId(e.target.value)}
                              className="w-full bg-background border border-border focus:border-primary px-3 py-2 text-sm rounded-lg outline-none text-text-primary"
                              required={bookSlotEnabled}
                            >
                              {doctors.map((d) => (
                                <option key={d.id} value={d.id}>
                                  {`Dr. ${d.firstName} ${d.lastName}`}
                                </option>
                              ))}
                            </select>
                          </div>

                          {/* Appointment Date */}
                          <div className="space-y-1.5">
                            <label className="text-xs font-semibold text-text-secondary uppercase flex items-center space-x-1">
                              <Calendar className="w-3.5 h-3.5 text-primary" />
                              <span>Visit Date <span className="text-error">*</span></span>
                            </label>
                            <input
                              type="date"
                              value={appointmentDate}
                              onChange={(e) => setAppointmentDate(e.target.value)}
                              min={new Date().toISOString().split("T")[0]}
                              className="w-full bg-background border border-border focus:border-primary px-3 py-2 text-sm rounded-lg outline-none text-text-primary"
                              required={bookSlotEnabled}
                            />
                          </div>
                        </div>

                        {/* Available Slots Grid */}
                        <div className="space-y-2">
                          <label className="text-xs font-semibold text-text-secondary uppercase flex items-center space-x-1">
                            <Clock className="w-3.5 h-3.5 text-primary" />
                            <span>Select Time Slot <span className="text-error">*</span></span>
                          </label>

                          {isLoadingSlots && (
                            <div className="flex items-center space-x-2 text-xs text-text-secondary py-2">
                              <Loader2 className="w-4 h-4 animate-spin text-primary" />
                              <span>Fetching available slots...</span>
                            </div>
                          )}

                          {!isLoadingSlots && availableSlots.length === 0 && appointmentDate && (
                            <p className="text-xs text-error bg-error/10 border border-error/20 p-2.5 rounded-lg">
                              No slots available for this doctor on the selected date.
                            </p>
                          )}

                          {!isLoadingSlots && availableSlots.length > 0 && (
                            <div className="grid grid-cols-4 gap-2 max-h-[140px] overflow-y-auto p-1.5 border border-border rounded-lg bg-background/50">
                              {availableSlots.map((slot) => (
                                <button
                                  key={slot.time}
                                  type="button"
                                  disabled={!slot.available}
                                  onClick={() => setSelectedTime(slot.time)}
                                  className={`py-1.5 text-xs font-medium rounded border transition-all cursor-pointer ${
                                    selectedTime === slot.time
                                      ? "bg-primary border-primary text-background font-bold shadow"
                                      : slot.available
                                      ? "bg-surface hover:bg-surface-hover border-border text-text-primary"
                                      : "bg-surface/30 border-border/20 text-text-muted cursor-not-allowed line-through"
                                  }`}
                                >
                                  {slot.time}
                                </button>
                              ))}
                            </div>
                          )}
                        </div>

                        {/* Treatment Type & Duration */}
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                          <div className="space-y-1.5">
                            <label className="text-xs font-semibold text-text-secondary uppercase">
                              Treatment Type
                            </label>
                            <select
                              value={apptType}
                              onChange={(e) => setApptType(e.target.value)}
                              className="w-full bg-background border border-border focus:border-primary px-3 py-2 text-sm rounded-lg outline-none text-text-primary"
                            >
                              <option value="NEW_PATIENT">New Patient Visit</option>
                              <option value="FOLLOW_UP">Follow-Up Consultation</option>
                              <option value="WALK_IN">Walk-In Checkup</option>
                              <option value="EMERGENCY">Emergency Service</option>
                            </select>
                          </div>

                          <div className="space-y-1.5">
                            <label className="text-xs font-semibold text-text-secondary uppercase">
                              Duration (mins)
                            </label>
                            <input
                              type="number"
                              value={duration}
                              onChange={(e) => setDuration(Number(e.target.value))}
                              min={5}
                              step={5}
                              className="w-full bg-background border border-border focus:border-primary px-3 py-2 text-sm rounded-lg outline-none text-text-primary"
                            />
                          </div>
                        </div>

                        {/* Visit Notes */}
                        <div className="space-y-1.5">
                          <label className="text-xs font-semibold text-text-secondary uppercase">
                            Reason for Visit / Clinical Notes
                          </label>
                          <textarea
                            value={visitNotes}
                            onChange={(e) => setVisitNotes(e.target.value)}
                            placeholder="Symptoms or reason for appointment..."
                            className="w-full bg-background border border-border focus:border-primary px-3 py-2 text-sm rounded-lg outline-none text-text-primary h-16 resize-none"
                          />
                        </div>
                      </div>
                    )}
                  </div>
                </div>
              </form>

              {/* Modal Footer - Fixed at bottom */}
              <div className="p-4 border-t border-border bg-surface flex items-center justify-between flex-shrink-0">
                <button
                  type="button"
                  onClick={() => {
                    setShowModal(false);
                    resetForm();
                  }}
                  className="px-4 py-2 border border-border hover:bg-surface-hover text-sm rounded-lg font-semibold text-text-secondary transition-colors cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  form="patient-register-form"
                  disabled={isSubmitting}
                  className="px-6 py-2.5 bg-primary text-background hover:bg-primary-hover disabled:bg-primary/50 text-sm rounded-lg font-bold transition-all shadow-md shadow-primary/10 flex items-center space-x-2 cursor-pointer"
                >
                  {isSubmitting ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin" />
                      <span>Processing...</span>
                    </>
                  ) : (
                    <>
                      <Check className="w-4 h-4" />
                      <span>
                        {bookSlotEnabled ? "Register & Book Slot" : "Save Patient Record"}
                      </span>
                    </>
                  )}
                </button>
              </div>

            </div>
          </div>
        )}

        {/* Create Visit Modal for Existing Patient */}
        {visitModalPatient && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-background/80 backdrop-blur-sm animate-fade-in">
            <div className="w-full max-w-lg bg-surface border border-border rounded-2xl shadow-2xl overflow-hidden flex flex-col">
              <div className="p-5 border-b border-border flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <div className="p-2.5 bg-primary/10 border border-primary/20 rounded-xl text-primary">
                    <Calendar className="w-5 h-5" />
                  </div>
                  <div>
                    <h3 className="text-base font-bold text-text-primary">
                      Log Clinic Visit
                    </h3>
                    <p className="text-xs text-text-secondary">
                      Creating separate visit record for{" "}
                      <span className="font-bold text-text-primary">
                        {visitModalPatient.firstName} {visitModalPatient.lastName}
                      </span>{" "}
                      ({visitModalPatient.patientCode})
                    </p>
                  </div>
                </div>
                <button
                  onClick={() => setVisitModalPatient(null)}
                  className="p-1.5 rounded-lg hover:bg-surface-hover text-text-secondary hover:text-text-primary transition-colors cursor-pointer"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              <form onSubmit={handleCreateVisit} className="p-6 space-y-4">
                <div className="space-y-1.5">
                  <label className="text-xs font-semibold text-text-secondary uppercase">
                    Attending Practitioner <span className="text-error">*</span>
                  </label>
                  <select
                    value={visitDoctorId}
                    onChange={(e) => setVisitDoctorId(e.target.value)}
                    className="w-full bg-background border border-border focus:border-primary px-3.5 py-2.5 text-sm rounded-lg text-text-primary outline-none"
                    required
                  >
                    {doctors.map((doc) => (
                      <option key={doc.id} value={doc.id}>
                        Dr. {doc.firstName} {doc.lastName}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div className="space-y-1.5">
                    <label className="text-xs font-semibold text-text-secondary uppercase">
                      Visit Date
                    </label>
                    <input
                      type="date"
                      value={visitDate}
                      onChange={(e) => setVisitDate(e.target.value)}
                      className="w-full bg-background border border-border focus:border-primary px-3 py-2 text-sm rounded-lg text-text-primary outline-none"
                      required
                    />
                  </div>
                  <div className="space-y-1.5">
                    <label className="text-xs font-semibold text-text-secondary uppercase">
                      Visit Time
                    </label>
                    <input
                      type="time"
                      value={visitTime}
                      onChange={(e) => setVisitTime(e.target.value)}
                      className="w-full bg-background border border-border focus:border-primary px-3 py-2 text-sm rounded-lg text-text-primary outline-none"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div className="space-y-1.5">
                    <label className="text-xs font-semibold text-text-secondary uppercase">
                      Visit Type
                    </label>
                    <select
                      value={visitType}
                      onChange={(e) => setVisitType(e.target.value as "NEW" | "FOLLOW_UP")}
                      className="w-full bg-background border border-border focus:border-primary px-3 py-2 text-sm rounded-lg text-text-primary outline-none"
                    >
                      <option value="NEW">New Visit / Initial Consultation</option>
                      <option value="FOLLOW_UP">Follow-up Visit</option>
                    </select>
                  </div>
                  <div className="space-y-1.5">
                    <label className="text-xs font-semibold text-text-secondary uppercase">
                      Reason for Visit
                    </label>
                    <select
                      value={visitReason}
                      onChange={(e) => setVisitReason(e.target.value)}
                      className="w-full bg-background border border-border focus:border-primary px-3 py-2 text-sm rounded-lg text-text-primary outline-none"
                    >
                      <option value="General Consultation">General Consultation</option>
                      <option value="Fever & Flu Symptoms">Fever & Flu Symptoms</option>
                      <option value="Hypertension / BP Check">Hypertension / BP Check</option>
                      <option value="Diabetes Glucose Review">Diabetes Glucose Review</option>
                      <option value="Post-Treatment Follow-up">Post-Treatment Follow-up</option>
                      <option value="Prescription Refill">Prescription Refill</option>
                      <option value="Routine Health Checkup">Routine Health Checkup</option>
                      <option value="Other">Other Reason</option>
                    </select>
                  </div>
                </div>

                {visitReason === "Other" && (
                  <div className="space-y-1.5">
                    <label className="text-xs font-semibold text-text-secondary uppercase">
                      Specify Chief Complaint
                    </label>
                    <input
                      type="text"
                      placeholder="e.g. Chest tightness, Migraine..."
                      value={customVisitReason}
                      onChange={(e) => setCustomVisitReason(e.target.value)}
                      className="w-full bg-background border border-border focus:border-primary px-3 py-2 text-sm rounded-lg text-text-primary outline-none"
                      required
                    />
                  </div>
                )}

                {/* Queue Check-in & Priority */}
                <div className="p-3.5 bg-surface rounded-xl border border-border space-y-3">
                  <label className="flex items-center gap-2 cursor-pointer select-none">
                    <input
                      type="checkbox"
                      checked={issueTokenNow}
                      onChange={(e) => setIssueTokenNow(e.target.checked)}
                      className="w-4 h-4 text-primary rounded"
                    />
                    <span className="text-xs font-bold text-text-primary">
                      Check-in patient to Live OPD Queue now (Issue Token)
                    </span>
                  </label>

                  {issueTokenNow && (
                    <div className="space-y-1.5 pl-6">
                      <label className="text-[11px] font-semibold text-text-secondary uppercase">
                        Triage Priority
                      </label>
                      <div className="grid grid-cols-3 gap-2 text-xs">
                        {(["STANDARD", "URGENT", "EMERGENCY"] as const).map((p) => (
                          <button
                            key={p}
                            type="button"
                            onClick={() => setVisitPriority(p)}
                            className={`py-1.5 px-2 rounded-lg font-bold border transition-all text-center cursor-pointer ${
                              visitPriority === p
                                ? p === "EMERGENCY"
                                  ? "bg-rose-500 text-white border-rose-600"
                                  : p === "URGENT"
                                  ? "bg-amber-500 text-white border-amber-600"
                                  : "bg-primary text-background border-primary"
                                : "bg-background border-border text-text-secondary hover:text-text-primary"
                            }`}
                          >
                            {p === "STANDARD" ? "Standard" : p === "URGENT" ? "Priority" : "Emergency"}
                          </button>
                        ))}
                      </div>
                    </div>
                  )}
                </div>

                <div className="flex items-center justify-end gap-2.5 pt-2">
                  <button
                    type="button"
                    onClick={() => setVisitModalPatient(null)}
                    className="px-4 py-2 border border-border hover:bg-surface-hover text-xs font-semibold rounded-lg text-text-secondary transition-colors cursor-pointer"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={isSubmittingVisit}
                    className="px-5 py-2 bg-primary text-background hover:bg-primary-hover disabled:bg-primary/50 text-xs font-bold rounded-lg transition-all flex items-center gap-1.5 shadow-sm shadow-primary/20 cursor-pointer"
                  >
                    {isSubmittingVisit ? (
                      <>
                        <Loader2 className="w-3.5 h-3.5 animate-spin" />
                        <span>Logging Visit...</span>
                      </>
                    ) : (
                      <>
                        <Check className="w-3.5 h-3.5" />
                        <span>Confirm Visit Record</span>
                      </>
                    )}
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}
      </div>
    </ProtectedRoute>
  );
}
