"use client";

import React, { useState, useEffect, useCallback } from "react";
import { useRouter, useParams } from "next/navigation";
import { api } from "@/services/api-client";
import { LoadingState, ErrorState } from "@/components/common/States";
import {
  Phone,
  Mail,
  MapPin,
  Clock,
  ArrowLeft,
  FileText,
  HeartHandshake,
  Upload,
  Trash2,
  Download,
  Loader2,
  Check,
  AlertCircle,
  FileCheck,
  Stethoscope,
  Pill,
  Activity,
  Receipt,
  CreditCard,
  Plus,
  Printer,
  FlaskConical,
  Calendar,
  X,
} from "lucide-react";
import { AppLayout } from "@/components/layout/AppLayout";
import {
  Permission,
  TimelineEvent,
  PatientDetails,
  AppointmentDetails,
  ConsultationDetails,
  FollowUpDetails,
  InvoiceDetails,
  LabOrderDetails,
  AdmissionDetails,
} from "@clinic-management/types";
import { Bed } from "lucide-react";

export default function PatientProfilePage() {
  const router = useRouter();
  const { id } = useParams() as { id: string };
  const [patient, setPatient] = useState<PatientDetails | null>(null);
  const [timeline, setTimeline] = useState<TimelineEvent[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [hasError, setHasError] = useState(false);
  const [activeTab, setActiveTab] = useState<
    "timeline" | "edit" | "vault" | "appointments" | "prescriptions" | "followups" | "billing" | "labs" | "ipd"
  >("timeline");
  const [consultations, setConsultations] = useState<ConsultationDetails[]>([]);
  const [followUps, setFollowUps] = useState<FollowUpDetails[]>([]);
  const [invoices, setInvoices] = useState<InvoiceDetails[]>([]);
  const [patientLabOrders, setPatientLabOrders] = useState<LabOrderDetails[]>([]);
  const [patientAdmissions, setPatientAdmissions] = useState<AdmissionDetails[]>([]);
  const [isUpdatingFollowUp, setIsUpdatingFollowUp] = useState<string | null>(null);

  // Dedicated Patient Visit Record States
  const [visits, setVisits] = useState<AppointmentDetails[]>([]);
  const [doctors, setDoctors] = useState<{ id: string; firstName: string; lastName: string; role: string }[]>([]);
  const [showVisitModal, setShowVisitModal] = useState(false);
  const [visitDoctorId, setVisitDoctorId] = useState("");
  const [visitDate, setVisitDate] = useState("");
  const [visitTime, setVisitTime] = useState("");
  const [visitType, setVisitType] = useState<"NEW" | "FOLLOW_UP">("NEW");
  const [visitReason, setVisitReason] = useState("General Consultation");
  const [customVisitReason, setCustomVisitReason] = useState("");
  const [issueTokenNow, setIssueTokenNow] = useState(true);
  const [visitPriority, setVisitPriority] = useState<"STANDARD" | "URGENT" | "EMERGENCY">("STANDARD");
  const [isSubmittingVisit, setIsSubmittingVisit] = useState(false);

  // Edit patient form state
  const [firstName, setFirstName] = useState("");
  const [lastName, setLastName] = useState("");
  const [phone, setPhone] = useState("");
  const [email, setEmail] = useState("");
  const [dob, setDob] = useState("");
  const [gender, setGender] = useState("Male");
  const [address, setAddress] = useState("");
  const [emergencyName, setEmergencyName] = useState("");
  const [emergencyPhone, setEmergencyPhone] = useState("");

  // Upload document form state
  const [docName, setDocName] = useState("");
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [fileBase64, setFileBase64] = useState<string | null>(null);

  const [successMsg, setSuccessMsg] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const fetchPatientProfile = useCallback(async () => {
    setIsLoading(true);
    setHasError(false);
    try {
      const patientResponse = await api.get<PatientDetails>(`patients/${id}`);
      const timelineResponse = await api.get<TimelineEvent[]>(
        `patients/${id}/timeline`,
      );
      const consultationsResponse = await api.get<ConsultationDetails[]>(
        `consultations?patientId=${id}`,
      );
      const followUpsResponse = await api.get<FollowUpDetails[]>(
        `follow-ups?patientId=${id}`,
      );
      const invoicesResponse = await api.get<InvoiceDetails[]>(
        `invoices?patientId=${id}`,
      );
      const labOrdersResponse = await api.get<LabOrderDetails[]>(
        `labs/orders?patientId=${id}`,
      );
      const admissionsResponse = await api.get<AdmissionDetails[]>(
        `ipd/admissions?patientId=${id}`,
      );
      const visitsResponse = await api.get<AppointmentDetails[]>(
        `appointments?patientId=${id}`,
      );
      const usersRes = await api.get<{ id: string; firstName: string; lastName: string; role: string }[]>("users").catch(() => ({ data: [] }));

      const pData = patientResponse.data;
      setPatient(pData);
      setTimeline(timelineResponse.data || []);
      setConsultations(consultationsResponse.data || []);
      setFollowUps(followUpsResponse.data || []);
      setInvoices(invoicesResponse.data || []);
      setPatientLabOrders(labOrdersResponse.data || []);
      setPatientAdmissions(admissionsResponse.data || []);
      setVisits(visitsResponse.data || []);

      const activeDocs = usersRes.data?.filter((u) => u.role === "DOCTOR") || [];
      setDoctors(activeDocs);
      if (activeDocs.length > 0 && !visitDoctorId) {
        setVisitDoctorId(activeDocs[0].id);
      }

      // Populate edit states
      setFirstName(pData.firstName || "");
      setLastName(pData.lastName || "");
      setPhone(pData.phone || "");
      setEmail(pData.email || "");
      setDob(pData.dateOfBirth ? pData.dateOfBirth.split("T")[0] : "");
      setGender(pData.gender || "Male");
      setAddress(pData.address || "");
      setEmergencyName(pData.emergencyContact?.name || "");
      setEmergencyPhone(pData.emergencyContact?.phone || "");
    } catch (err: unknown) {
      console.error("Error fetching patient details:", err);
      setHasError(true);
    } finally {
      setIsLoading(false);
    }
  }, [id, visitDoctorId]);

  /**
   * Function: handleCreateVisit
   *
   * Why:
   * Creates an independent visit record for this patient.
   *
   * Business rule:
   * Patient master record is preserved; each clinical encounter logs a distinct Visit record.
   */
  const handleCreateVisit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!patient || !visitDoctorId) return;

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
        patientId: patient.id,
        doctorId: visitDoctorId,
        appointmentDate: apptIso,
        type: visitType,
        visitType,
        visitReason: finalReason,
        notes: `Encounter logged from patient profile. Reason: ${finalReason}`,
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

      setSuccessMsg(`Visit record created successfully with ${docName}.`);
      setShowVisitModal(false);
      fetchPatientProfile();
    } catch (err: unknown) {
      setErrorMsg(err instanceof Error ? err.message : "Failed to create visit record.");
    } finally {
      setIsSubmittingVisit(false);
    }
  };

  const handleUpdateFollowUpStatus = async (followUpId: string, newStatus: string) => {
    setIsUpdatingFollowUp(followUpId);
    try {
      await api.patch(`follow-ups/${followUpId}`, { status: newStatus });
      // Refresh list
      const followUpsResponse = await api.get<FollowUpDetails[]>(
        `follow-ups?patientId=${id}`,
      );
      setFollowUps(followUpsResponse.data || []);
      
      // Refresh timeline
      const timelineResponse = await api.get<TimelineEvent[]>(
        `patients/${id}/timeline`,
      );
      setTimeline(timelineResponse.data || []);
    } catch (err) {
      console.error("Error updating follow-up status:", err);
    } finally {
      setIsUpdatingFollowUp(null);
    }
  };

  useEffect(() => {
    fetchPatientProfile();
  }, [fetchPatientProfile]);

  const handleUpdateProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setSuccessMsg(null);
    setIsSubmitting(true);
    try {
      await api.patch(`patients/${id}`, {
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
      setSuccessMsg("Patient profile updated successfully.");
      fetchPatientProfile();
    } catch (err: unknown) {
      const errorMsgText =
        err instanceof Error ? err.message : "Profile update failed.";
      setErrorMsg(errorMsgText);
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      const file = e.target.files[0];
      setSelectedFile(file);
      setDocName(file.name);

      const reader = new FileReader();
      reader.onloadend = () => {
        setFileBase64(reader.result as string);
      };
      reader.readAsDataURL(file);
    }
  };

  const handleUploadDocument = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedFile || !fileBase64) return;
    setErrorMsg(null);
    setSuccessMsg(null);
    setIsSubmitting(true);

    try {
      await api.post(`patients/${id}/documents`, {
        name: docName,
        mimeType: selectedFile.type || "application/octet-stream",
        fileSize: selectedFile.size,
        fileData: fileBase64,
      });

      setSuccessMsg("Document successfully uploaded to patient vault.");
      setDocName("");
      setSelectedFile(null);
      setFileBase64(null);

      // Reset input element
      const fileInput = document.getElementById(
        "patient-file-input",
      ) as HTMLInputElement;
      if (fileInput) fileInput.value = "";

      fetchPatientProfile();
    } catch (err: unknown) {
      const errorMsgText =
        err instanceof Error ? err.message : "Document upload failed.";
      setErrorMsg(errorMsgText);
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleDeleteDocument = async (docId: string) => {
    setErrorMsg(null);
    setSuccessMsg(null);
    try {
      await api.delete(`patients/${id}/documents/${docId}`);
      setSuccessMsg("Document successfully removed.");
      fetchPatientProfile();
    } catch (err: unknown) {
      const errorMsgText =
        err instanceof Error ? err.message : "Failed to delete document.";
      setErrorMsg(errorMsgText);
    }
  };

  const getTimelineIcon = (category: string) => {
    switch (category) {
      case "consultation":
        return <Stethoscope className="w-4 h-4 text-primary" />;
      case "prescription":
        return <Pill className="w-4 h-4 text-success" />;
      case "invoice":
        return <Receipt className="w-4 h-4 text-warning" />;
      case "payment":
        return <CreditCard className="w-4 h-4 text-info" />;
      case "document":
        return <FileCheck className="w-4 h-4 text-secondary" />;
      case "lab":
        return <FlaskConical className="w-4 h-4 text-primary" />;
      default:
        return <Activity className="w-4 h-4 text-text-secondary" />;
    }
  };

  const getAge = (dobString: string) => {
    const today = new Date();
    const birthDate = new Date(dobString);
    let age = today.getFullYear() - birthDate.getFullYear();
    const m = today.getMonth() - birthDate.getMonth();
    if (m < 0 || (m === 0 && today.getDate() < birthDate.getDate())) {
      age--;
    }
    return age;
  };

  if (isLoading && !patient) {
    return (
      <AppLayout permission={Permission.PATIENT_VIEW}>
        <div className="p-8">
          <LoadingState message="Retrieving patient file folder and timeline streams..." />
        </div>
      </AppLayout>
    );
  }

  if (hasError || !patient) {
    return (
      <AppLayout permission={Permission.PATIENT_VIEW}>
        <div className="p-8">
          <ErrorState
            title="Failed to Retrieve Patient File"
            message="The medical record folders could not be located. It may have been deleted, or the patient ID is invalid."
            onRetry={fetchPatientProfile}
            backHref="/patients"
            backLabel="Back to Patients Registry"
          />
        </div>
      </AppLayout>
    );
  }

  return (
    <AppLayout permission={Permission.PATIENT_VIEW}>
      <div className="space-y-6">
        {/* Navigation Breadcrumb */}
        <button
          onClick={() => router.push("/patients")}
          className="flex items-center space-x-2 text-sm text-text-secondary hover:text-text-primary transition-colors duration-150"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Back to Registry</span>
        </button>

        {/* Alerts Banner */}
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

        {/* Profile Card Header Banner */}
        <div className="glass-card p-6 flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
          <div className="flex items-center space-x-4">
            <div className="w-16 h-16 rounded-full bg-primary/10 flex items-center justify-center text-primary text-xl font-bold border border-primary/20">
              {patient.firstName[0]}
              {patient.lastName[0]}
            </div>
            <div>
              <div className="flex items-center space-x-2">
                <h3 className="text-xl font-bold text-text-primary">
                  {`${patient.firstName} ${patient.lastName}`}
                </h3>
                <span className="bg-primary/10 text-primary px-2.5 py-0.5 rounded-full text-xs font-bold font-mono">
                  {patient.patientCode}
                </span>
              </div>
              <p className="text-xs text-text-secondary mt-1">
                {`${patient.gender} • ${getAge(patient.dateOfBirth)} years old • DOB: ${new Date(
                  patient.dateOfBirth,
                ).toLocaleDateString()}`}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2.5 w-full md:w-auto">
            <button
              onClick={() => {
                setShowVisitModal(true);
                const now = new Date();
                setVisitDate(now.toISOString().split("T")[0]);
                setVisitTime(now.toTimeString().substring(0, 5));
                if (doctors.length > 0 && !visitDoctorId) {
                  setVisitDoctorId(doctors[0].id);
                }
              }}
              className="flex-1 md:flex-none flex items-center justify-center gap-1.5 px-4 py-2.5 bg-primary hover:bg-primary-hover text-background text-xs font-bold rounded-xl shadow-md shadow-primary/20 transition-all cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span>+ Create Visit</span>
            </button>
            <button
              onClick={() => setActiveTab("edit")}
              className="flex-1 md:flex-none flex items-center justify-center gap-1.5 px-3.5 py-2.5 bg-surface hover:bg-surface-hover border border-border text-text-primary text-xs font-semibold rounded-xl transition-all cursor-pointer"
            >
              <span>Edit Profile</span>
            </button>
          </div>
        </div>

        {/* Unified Layout Details Panels */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* 1. Left Sidebar Details */}
          <div className="space-y-6">
            <div className="glass-card p-5 space-y-4">
              <h4 className="text-xs font-bold text-text-secondary uppercase tracking-wider">
                Personal Information
              </h4>

              <div className="space-y-3.5 text-sm">
                <div className="flex items-center space-x-3">
                  <Phone className="w-4 h-4 text-text-muted flex-shrink-0" />
                  <span className="text-text-primary">{patient.phone}</span>
                </div>
                <div className="flex items-center space-x-3">
                  <Mail className="w-4 h-4 text-text-muted flex-shrink-0" />
                  <span className="text-text-primary truncate">
                    {patient.email || "No email provided"}
                  </span>
                </div>
                <div className="flex items-center space-x-3">
                  <MapPin className="w-4 h-4 text-text-muted flex-shrink-0" />
                  <span className="text-text-primary leading-tight">
                    {patient.address || "No residential address"}
                  </span>
                </div>
              </div>
            </div>

            {/* Emergency Contacts Card */}
            <div className="glass-card p-5 space-y-4">
              <h4 className="text-xs font-bold text-text-secondary uppercase tracking-wider flex items-center space-x-1.5">
                <HeartHandshake className="w-4 h-4 text-primary" />
                <span>Emergency contact</span>
              </h4>

              {patient.emergencyContact?.name ||
              patient.emergencyContact?.phone ? (
                <div className="space-y-2 text-sm">
                  <div className="font-bold text-text-primary">
                    {patient.emergencyContact?.name || "Name not provided"}
                  </div>
                  <div className="flex items-center space-x-2 text-text-secondary">
                    <Phone className="w-3.5 h-3.5" />
                    <span>{patient.emergencyContact?.phone || "No phone"}</span>
                  </div>
                </div>
              ) : (
                <p className="text-xs text-text-muted">
                  No emergency contacts set.
                </p>
              )}
            </div>
          </div>

          {/* 2. Main Tabbed Layout Container */}
          <div className="lg:col-span-2 space-y-6">
            {/* Tabs List */}
            <div className="flex border-b border-border space-x-6 overflow-x-auto pb-0.5">
              <button
                onClick={() => setActiveTab("timeline")}
                className={`pb-3 font-semibold text-sm transition-all duration-200 border-b-2 whitespace-nowrap ${
                  activeTab === "timeline"
                    ? "border-primary text-primary"
                    : "border-transparent text-text-secondary hover:text-text-primary"
                }`}
              >
                Timeline History
              </button>
              <button
                onClick={() => setActiveTab("edit")}
                className={`pb-3 font-semibold text-sm transition-all duration-200 border-b-2 whitespace-nowrap ${
                  activeTab === "edit"
                    ? "border-primary text-primary"
                    : "border-transparent text-text-secondary hover:text-text-primary"
                }`}
              >
                Edit Profile
              </button>
              <button
                onClick={() => setActiveTab("vault")}
                className={`pb-3 font-semibold text-sm transition-all duration-200 border-b-2 whitespace-nowrap ${
                  activeTab === "vault"
                    ? "border-primary text-primary"
                    : "border-transparent text-text-secondary hover:text-text-primary"
                }`}
              >
                Documents Vault ({patient.patientDocuments?.length || 0})
              </button>
              <button
                onClick={() => setActiveTab("appointments")}
                className={`pb-3 font-semibold text-sm transition-all duration-200 border-b-2 whitespace-nowrap ${
                  activeTab === "appointments"
                    ? "border-primary text-primary"
                    : "border-transparent text-text-secondary hover:text-text-primary"
                }`}
              >
                Visit History ({visits.length})
              </button>
              <button
                onClick={() => setActiveTab("prescriptions")}
                className={`pb-3 font-semibold text-sm transition-all duration-200 border-b-2 whitespace-nowrap ${
                  activeTab === "prescriptions"
                    ? "border-primary text-primary"
                    : "border-transparent text-text-secondary hover:text-text-primary"
                }`}
              >
                Prescriptions
              </button>
              <button
                onClick={() => setActiveTab("followups")}
                className={`pb-3 font-semibold text-sm transition-all duration-200 border-b-2 whitespace-nowrap ${
                  activeTab === "followups"
                    ? "border-primary text-primary"
                    : "border-transparent text-text-secondary hover:text-text-primary"
                }`}
              >
                Follow-ups ({followUps.length})
              </button>
              <button
                onClick={() => setActiveTab("billing")}
                className={`pb-3 font-semibold text-sm transition-all duration-200 border-b-2 whitespace-nowrap ${
                  activeTab === "billing"
                    ? "border-primary text-primary"
                    : "border-transparent text-text-secondary hover:text-text-primary"
                }`}
              >
                Billing & Bills
              </button>
              <button
                onClick={() => setActiveTab("labs")}
                className={`pb-3 font-semibold text-sm transition-all duration-200 border-b-2 whitespace-nowrap ${
                  activeTab === "labs"
                    ? "border-primary text-primary"
                    : "border-transparent text-text-secondary hover:text-text-primary"
                }`}
              >
                Lab Reports ({patientLabOrders.length})
              </button>
              <button
                onClick={() => setActiveTab("ipd")}
                className={`pb-3 font-semibold text-sm transition-all duration-200 border-b-2 whitespace-nowrap ${
                  activeTab === "ipd"
                    ? "border-primary text-primary"
                    : "border-transparent text-text-secondary hover:text-text-primary"
                }`}
              >
                Inpatient / IPD ({patientAdmissions.length})
              </button>
            </div>

            {/* Tab Body: Timeline */}
            {activeTab === "timeline" && (
              <div className="glass-card p-6 space-y-6">
                <h3 className="text-base font-bold text-text-primary">
                  Chronological Clinical Activity Log
                </h3>

                <div className="relative pl-6 border-l border-border space-y-6">
                  {timeline.map((event) => (
                    <div key={event.id} className="relative group">
                      {/* Timeline connection connector bullet */}
                      <span className="absolute -left-[33px] top-1.5 w-6 h-6 rounded-full bg-surface border border-border group-hover:border-primary flex items-center justify-center transition-colors">
                        {getTimelineIcon(event.category)}
                      </span>

                      {/* Timeline card details */}
                      <div className="space-y-1">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <span className="text-sm font-bold text-text-primary group-hover:text-primary transition-colors">
                            {event.description}
                          </span>
                          <span className="text-[11px] text-text-muted flex items-center space-x-1">
                            <Clock className="w-3.5 h-3.5" />
                            <span>
                              {new Date(event.eventDate).toLocaleDateString()}
                            </span>
                          </span>
                        </div>
                        {event.details && (
                          <div className="bg-surface/50 border border-border p-3 rounded-lg text-xs text-text-secondary space-y-1">
                            {Object.entries(event.details).map(([key, val]) => (
                              <div key={key} className="flex justify-between">
                                <span className="text-text-muted capitalize">
                                  {key}:
                                </span>
                                <span className="font-medium text-text-primary">
                                  {Array.isArray(val)
                                    ? val.join(", ")
                                    : String(val)}
                                </span>
                              </div>
                            ))}
                          </div>
                        )}
                      </div>
                    </div>
                  ))}
                  {timeline.length === 0 && (
                    <p className="text-xs text-text-muted p-4 text-center">
                      No activity history recorded.
                    </p>
                  )}
                </div>
              </div>
            )}

            {/* Tab Body: Edit Profile */}
            {activeTab === "edit" && (
              <form
                onSubmit={handleUpdateProfile}
                className="glass-card p-6 space-y-6"
              >
                <h3 className="text-base font-bold text-text-primary">
                  Modify Patient Demographics
                </h3>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="space-y-1">
                    <label className="text-xs font-semibold text-text-secondary uppercase">
                      First Name
                    </label>
                    <input
                      type="text"
                      value={firstName}
                      onChange={(e) => setFirstName(e.target.value)}
                      className="w-full bg-surface border border-border focus:border-primary px-3 py-2 text-sm rounded-lg outline-none text-text-primary"
                      required
                    />
                  </div>

                  <div className="space-y-1">
                    <label className="text-xs font-semibold text-text-secondary uppercase">
                      Last Name
                    </label>
                    <input
                      type="text"
                      value={lastName}
                      onChange={(e) => setLastName(e.target.value)}
                      className="w-full bg-surface border border-border focus:border-primary px-3 py-2 text-sm rounded-lg outline-none text-text-primary"
                      required
                    />
                  </div>

                  <div className="space-y-1 col-span-2">
                    <label className="text-xs font-semibold text-text-secondary uppercase">
                      Phone Number
                    </label>
                    <input
                      type="text"
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
                      className="w-full bg-surface border border-border focus:border-primary px-3 py-2 text-sm rounded-lg outline-none text-text-primary"
                      required
                    />
                  </div>

                  <div className="space-y-1 col-span-2">
                    <label className="text-xs font-semibold text-text-secondary uppercase">
                      Email Address
                    </label>
                    <input
                      type="email"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      className="w-full bg-surface border border-border focus:border-primary px-3 py-2 text-sm rounded-lg outline-none text-text-primary"
                    />
                  </div>

                  <div className="space-y-1">
                    <label className="text-xs font-semibold text-text-secondary uppercase">
                      Date of Birth
                    </label>
                    <input
                      type="date"
                      value={dob}
                      onChange={(e) => setDob(e.target.value)}
                      className="w-full bg-surface border border-border focus:border-primary px-3 py-2 text-sm rounded-lg outline-none text-text-primary"
                      required
                    />
                  </div>

                  <div className="space-y-1">
                    <label className="text-xs font-semibold text-text-secondary uppercase">
                      Gender
                    </label>
                    <select
                      value={gender}
                      onChange={(e) => setGender(e.target.value)}
                      className="w-full bg-surface border border-border focus:border-primary px-3 py-2 text-sm rounded-lg outline-none text-text-primary"
                    >
                      <option value="Male">Male</option>
                      <option value="Female">Female</option>
                      <option value="Other">Other</option>
                    </select>
                  </div>

                  <div className="space-y-1 col-span-2">
                    <label className="text-xs font-semibold text-text-secondary uppercase">
                      Residential Address
                    </label>
                    <input
                      type="text"
                      value={address}
                      onChange={(e) => setAddress(e.target.value)}
                      className="w-full bg-surface border border-border focus:border-primary px-3 py-2 text-sm rounded-lg outline-none text-text-primary"
                    />
                  </div>
                </div>

                {/* Emergency contact updates */}
                <div className="border-t border-border pt-4">
                  <h4 className="text-xs font-bold text-primary uppercase">
                    Emergency Contact Coordinates
                  </h4>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="space-y-1">
                    <label className="text-xs font-semibold text-text-secondary uppercase">
                      Contact Name
                    </label>
                    <input
                      type="text"
                      value={emergencyName}
                      onChange={(e) => setEmergencyName(e.target.value)}
                      className="w-full bg-surface border border-border focus:border-primary px-3 py-2 text-sm rounded-lg outline-none text-text-primary"
                    />
                  </div>

                  <div className="space-y-1">
                    <label className="text-xs font-semibold text-text-secondary uppercase">
                      Contact Phone
                    </label>
                    <input
                      type="text"
                      value={emergencyPhone}
                      onChange={(e) => setEmergencyPhone(e.target.value)}
                      className="w-full bg-surface border border-border focus:border-primary px-3 py-2 text-sm rounded-lg outline-none text-text-primary"
                    />
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="px-6 py-2.5 bg-primary text-background font-bold hover:bg-primary-hover disabled:bg-primary/50 text-sm rounded-lg transition-colors flex items-center space-x-1.5"
                >
                  {isSubmitting && <Loader2 className="w-4 h-4 animate-spin" />}
                  <span>Save Profile Updates</span>
                </button>
              </form>
            )}

            {/* Tab Body: Documents Vault */}
            {activeTab === "vault" && (
              <div className="space-y-6">
                {/* Upload Section */}
                <form
                  onSubmit={handleUploadDocument}
                  className="glass-card p-6 space-y-4"
                >
                  <h3 className="text-base font-bold text-text-primary flex items-center space-x-2">
                    <Upload className="w-5 h-5 text-primary" />
                    <span>Upload Document File</span>
                  </h3>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4 items-end">
                    <div className="space-y-1">
                      <label className="text-xs font-semibold text-text-secondary uppercase">
                        Select File
                      </label>
                      <input
                        id="patient-file-input"
                        type="file"
                        onChange={handleFileChange}
                        className="w-full bg-surface border border-border file:bg-primary file:text-background file:border-none file:px-3 file:py-1.5 file:rounded file:text-xs file:font-semibold text-xs text-text-secondary p-1 rounded-lg"
                        required
                      />
                    </div>

                    <div className="space-y-1">
                      <label className="text-xs font-semibold text-text-secondary uppercase">
                        File Label / Name
                      </label>
                      <input
                        type="text"
                        value={docName}
                        onChange={(e) => setDocName(e.target.value)}
                        placeholder="e.g. Lab Report 2026"
                        className="w-full bg-surface border border-border focus:border-primary px-3 py-2 text-sm rounded-lg outline-none text-text-primary"
                        required
                      />
                    </div>
                  </div>

                  <button
                    type="submit"
                    disabled={isSubmitting || !selectedFile}
                    className="px-6 py-2 bg-primary text-background font-bold hover:bg-primary-hover disabled:bg-primary/50 text-sm rounded-lg transition-all flex items-center space-x-1.5"
                  >
                    {isSubmitting && (
                      <Loader2 className="w-4 h-4 animate-spin" />
                    )}
                    <span>Upload Document</span>
                  </button>
                </form>

                {/* Documents Vault List Table */}
                <div className="glass-card overflow-hidden">
                  <div className="overflow-x-auto table-responsive-container">
                    <table className="w-full text-left text-sm border-collapse min-w-[650px]">
                    <thead>
                      <tr className="border-b border-border text-text-secondary bg-surface/30">
                        <th className="p-4 font-semibold">
                          Document Description
                        </th>
                        <th className="p-4 font-semibold">File Details</th>
                        <th className="p-4 font-semibold">Upload Date</th>
                        <th className="p-4 font-semibold text-right">
                          Actions
                        </th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-border">
                      {patient.patientDocuments?.map((doc) => (
                        <tr
                          key={doc.id}
                          className="hover:bg-surface/20 transition-colors"
                        >
                          <td className="p-4">
                            <div className="flex items-center space-x-2">
                              <FileText className="w-4 h-4 text-primary" />
                              <span className="font-medium text-text-primary">
                                {doc.name}
                              </span>
                            </div>
                          </td>
                          <td className="p-4">
                            <span className="text-xs text-text-secondary">{`${doc.mimeType} (${(
                              doc.fileSize / 1024
                            ).toFixed(1)} KB)`}</span>
                          </td>
                          <td className="p-4">
                            <span className="text-xs text-text-secondary">
                              {new Date(doc.createdAt).toLocaleDateString()}
                            </span>
                          </td>
                          <td className="p-4 text-right space-x-3">
                            <a
                              href={doc.fileUrl}
                              download
                              className="inline-flex items-center text-xs text-primary font-semibold hover:underline"
                            >
                              <Download className="w-4 h-4" />
                            </a>
                            <button
                              onClick={() => handleDeleteDocument(doc.id)}
                              className="text-xs text-error font-semibold hover:underline"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </td>
                        </tr>
                      ))}
                      {(!patient.patientDocuments ||
                        patient.patientDocuments.length === 0) && (
                        <tr>
                          <td
                            colSpan={4}
                            className="p-12 text-center text-text-secondary text-sm"
                          >
                            The document vault folder is currently empty.
                          </td>
                        </tr>
                      )}
                    </tbody>
                  </table>
                  </div>
                </div>
              </div>
            )}

            {/* Tab Body: Comprehensive Patient Visit Records */}
            {activeTab === "appointments" && (
              <div className="glass-card p-6 space-y-5">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-border">
                  <div>
                    <h3 className="text-base font-bold text-text-primary">
                      Clinic Visit History ({visits.length})
                    </h3>
                    <p className="text-xs text-text-secondary mt-0.5">
                      Chronological encounters for this patient. Each encounter is maintained as an independent record.
                    </p>
                  </div>
                  <button
                    onClick={() => {
                      setShowVisitModal(true);
                      const now = new Date();
                      setVisitDate(now.toISOString().split("T")[0]);
                      setVisitTime(now.toTimeString().substring(0, 5));
                      if (doctors.length > 0 && !visitDoctorId) {
                        setVisitDoctorId(doctors[0].id);
                      }
                    }}
                    className="flex items-center space-x-1.5 px-3 py-1.5 bg-primary hover:bg-primary-hover text-background text-xs font-bold rounded-lg transition-all shadow-sm cursor-pointer self-start sm:self-center"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>+ Log New Visit</span>
                  </button>
                </div>

                {visits.length === 0 ? (
                  <div className="p-8 text-center text-text-muted space-y-2">
                    <Calendar className="w-8 h-8 mx-auto text-text-muted/50" />
                    <p className="text-sm font-medium">No previous clinic visits recorded for this patient.</p>
                    <button
                      onClick={() => {
                        setShowVisitModal(true);
                        const now = new Date();
                        setVisitDate(now.toISOString().split("T")[0]);
                        setVisitTime(now.toTimeString().substring(0, 5));
                        if (doctors.length > 0 && !visitDoctorId) {
                          setVisitDoctorId(doctors[0].id);
                        }
                      }}
                      className="text-xs text-primary font-bold hover:underline cursor-pointer"
                    >
                      Log first visit today
                    </button>
                  </div>
                ) : (
                  <div className="space-y-3">
                    {visits.map((v) => {
                      const docName = v.doctor
                        ? `Dr. ${v.doctor.firstName} ${v.doctor.lastName}`
                        : "On-Duty Doctor";

                      const vType = v.type || v.visitType || "NEW";
                      const isFollowUp = vType === "FOLLOW_UP";
                      const vReason = v.visitReason || v.chiefComplaint || "General Consultation";

                      let statusBadge = "bg-primary/10 text-primary border-primary/20";
                      if (v.status === "COMPLETED") {
                        statusBadge = "bg-success/10 text-success border-success/20";
                      } else if (v.status === "PENDING" || v.status === "WAITING") {
                        statusBadge = "bg-amber-500/10 text-amber-500 border-amber-500/20";
                      } else if (v.status === "CANCELLED") {
                        statusBadge = "bg-error/10 text-error border-error/20";
                      }

                      return (
                        <div
                          key={v.id}
                          className="p-4 rounded-xl border border-border bg-surface/30 hover:bg-surface/50 transition-all flex flex-col md:flex-row items-start md:items-center justify-between gap-4"
                        >
                          <div className="space-y-1.5 flex-1 min-w-0">
                            <div className="flex flex-wrap items-center gap-2">
                              <span className="font-mono text-xs font-bold text-text-primary">
                                #VISIT-{v.id.slice(0, 8).toUpperCase()}
                              </span>
                              <span
                                className={`text-[10px] font-bold px-2 py-0.5 rounded-full border ${
                                  isFollowUp
                                    ? "bg-purple-500/10 text-purple-400 border-purple-500/20"
                                    : "bg-cyan-500/10 text-cyan-400 border-cyan-500/20"
                                }`}
                              >
                                {isFollowUp ? "Follow-up" : "New Visit"}
                              </span>
                              <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full border ${statusBadge}`}>
                                {v.status.replace("_", " ")}
                              </span>
                              {v.tokenNumber && (
                                <span className="bg-primary/15 text-primary text-[10px] font-black px-2 py-0.5 rounded-full border border-primary/25">
                                  Token #{v.tokenNumber}
                                </span>
                              )}
                            </div>

                            <div className="flex items-center gap-2 text-xs">
                              <span className="font-bold text-text-primary">{vReason}</span>
                              <span className="text-text-muted">•</span>
                              <span className="text-text-secondary">{docName}</span>
                            </div>

                            <div className="flex items-center gap-3 text-[11px] text-text-muted">
                              <span className="flex items-center gap-1">
                                <Clock className="w-3 h-3" />
                                {v.appointmentDate
                                  ? new Date(v.appointmentDate).toLocaleString([], {
                                      dateStyle: "medium",
                                      timeStyle: "short",
                                    })
                                  : "Date not recorded"}
                              </span>
                            </div>
                          </div>

                          <div className="flex items-center gap-2 flex-shrink-0 self-end md:self-center">
                            {v.consultation ? (
                              <button
                                onClick={() => router.push(`/consultations/${v.consultation?.id}/prescription`)}
                                className="px-3 py-1.5 bg-primary/10 hover:bg-primary/20 text-primary font-bold text-xs rounded-lg transition-colors border border-primary/20 cursor-pointer"
                              >
                                View Prescription
                              </button>
                            ) : (
                              <button
                                onClick={() => router.push("/consultations")}
                                className="px-3 py-1.5 bg-surface hover:bg-surface-hover text-text-primary font-semibold text-xs rounded-lg transition-colors border border-border cursor-pointer"
                              >
                                Clinical Notes
                              </button>
                            )}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            )}

            {/* Tab Body: Prescription History */}
            {activeTab === "prescriptions" && (
              <div className="glass-card p-6 space-y-6">
                <div className="flex justify-between items-center">
                  <h3 className="text-base font-bold text-text-primary">
                    Prescription History
                  </h3>
                </div>

                {consultations.filter(c => c.prescription && c.prescription.length > 0).length > 0 ? (
                  <div className="space-y-4">
                    {consultations
                      .filter(c => c.prescription && c.prescription.length > 0)
                      .map((c) => {
                        const doc = c.doctor ? `Dr. ${c.doctor.firstName} ${c.doctor.lastName}` : "Practitioner";
                        const meds = c.prescription || [];
                        return (
                          <div key={c.id} className="p-4 border border-border rounded-xl bg-surface/10 hover:bg-surface/20 transition-all flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
                            <div className="space-y-1">
                              <div className="flex items-center space-x-2">
                                <span className="text-xs font-bold text-primary">Rx Pad #{c.id.slice(0, 8)}</span>
                                <span className="text-xxs text-text-muted">| {new Date(c.createdAt).toLocaleDateString()}</span>
                              </div>
                              <p className="text-xxs text-text-secondary">Issued by {doc}</p>
                              <div className="flex flex-wrap gap-1.5 mt-2">
                                {meds.map((m, idx) => (
                                  <span key={idx} className="bg-surface/50 border border-border text-xxs px-2 py-0.5 rounded text-text-primary font-medium">
                                    {m.medicineName} {m.strength || ""}
                                  </span>
                                ))}
                              </div>
                            </div>
                            <button
                              onClick={() => router.push(`/consultations/${c.id}/prescription`)}
                              className="flex items-center space-x-1.5 text-xs bg-primary/10 hover:bg-primary/20 text-primary hover:text-primary-hover font-bold px-3 py-1.5 rounded-lg transition-colors border border-primary/20"
                            >
                              <Printer className="w-3.5 h-3.5" />
                              <span>View & Print Rx</span>
                            </button>
                          </div>
                        );
                      })}
                  </div>
                ) : (
                  <p className="text-xs text-text-secondary py-4 text-center">
                    No active or past medical prescriptions recorded in this patient file.
                  </p>
                )}
              </div>
            )}

            {/* Tab Body: Follow-ups Tracking */}
            {activeTab === "followups" && (
              <div className="glass-card p-6 space-y-6">
                <div className="flex justify-between items-center">
                  <h3 className="text-base font-bold text-text-primary">
                    Follow-up Schedules
                  </h3>
                </div>

                {followUps.length > 0 ? (
                  <div className="border border-border rounded-xl overflow-hidden bg-background">
                    <div className="overflow-x-auto table-responsive-container">
                      <table className="w-full text-left text-xs border-collapse min-w-[650px]">
                      <thead>
                        <tr className="border-b border-border bg-surface text-text-secondary font-bold">
                          <th className="p-3">Scheduled Date</th>
                          <th className="p-3">Practitioner</th>
                          <th className="p-3">Reason</th>
                          <th className="p-3">Notes</th>
                          <th className="p-3">Status</th>
                          <th className="p-3 text-right">Update Status</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-border">
                        {followUps.map((f) => {
                          const doc = f.doctor ? `Dr. ${f.doctor.firstName} ${f.doctor.lastName}` : "Practitioner";
                          const isUpdating = isUpdatingFollowUp === f.id;
                          return (
                            <tr key={f.id} className="text-text-primary hover:bg-surface/5">
                              <td className="p-3 font-bold">{new Date(f.date).toLocaleDateString()}</td>
                              <td className="p-3 font-medium text-primary">{doc}</td>
                              <td className="p-3">{f.reason || '-'}</td>
                              <td className="p-3 italic text-text-muted">{f.notes || '-'}</td>
                              <td className="p-3">
                                <span className={`px-2 py-0.5 rounded text-xxs font-bold uppercase tracking-wider ${
                                  f.status === 'SCHEDULED' ? 'bg-primary/10 text-primary' :
                                  f.status === 'REMINDER_SENT' ? 'bg-warning/10 text-warning' :
                                  f.status === 'COMPLETED' ? 'bg-success/10 text-success' :
                                  f.status === 'MISSED' ? 'bg-error/10 text-error' :
                                  'bg-text-secondary/10 text-text-secondary'
                                }`}>
                                  {f.status.replace('_', ' ')}
                                </span>
                              </td>
                              <td className="p-3 text-right">
                                {isUpdating ? (
                                  <Loader2 className="w-4 h-4 animate-spin text-primary inline" />
                                ) : (
                                  <select
                                    value={f.status}
                                    onChange={(e) => handleUpdateFollowUpStatus(f.id, e.target.value)}
                                    className="bg-background border border-border text-xxs px-2 py-1 rounded outline-none focus:border-primary text-text-primary"
                                  >
                                    <option value="SCHEDULED">SCHEDULED</option>
                                    <option value="REMINDER_SENT">REMINDER SENT</option>
                                    <option value="COMPLETED">COMPLETED</option>
                                    <option value="MISSED">MISSED</option>
                                    <option value="CANCELLED">CANCELLED</option>
                                  </select>
                                )}
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                    </div>
                  </div>
                ) : (
                  <p className="text-xs text-text-secondary py-4 text-center">
                    No follow-up visits currently scheduled for this patient.
                  </p>
                )}
              </div>
            )}

            {/* Tab Body: Billing Invoices */}
            {activeTab === "billing" && (
              <div className="glass-card p-6 space-y-6">
                <div className="flex justify-between items-center">
                  <div className="space-y-0.5">
                    <h3 className="text-base font-bold text-text-primary">
                      Invoices & Financial Settlements
                    </h3>
                    <p className="text-xxs text-text-secondary">Outstanding patient invoices and historical payment transactions.</p>
                  </div>
                  <button
                    onClick={() => router.push('/billing')}
                    className="flex items-center space-x-1 text-xs bg-primary/10 hover:bg-primary/20 text-primary hover:text-primary-hover font-bold px-3 py-1.5 rounded-lg border border-primary/20 transition-all"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>Manage Billing Center</span>
                  </button>
                </div>

                {invoices.length > 0 ? (
                  <div className="border border-border rounded-xl overflow-hidden bg-background">
                    <div className="overflow-x-auto table-responsive-container">
                      <table className="w-full text-left text-xs border-collapse min-w-[650px]">
                      <thead>
                        <tr className="border-b border-border bg-surface text-text-secondary font-bold">
                          <th className="p-3">Invoice No</th>
                          <th className="p-3">Created Date</th>
                          <th className="p-3">Total Due</th>
                          <th className="p-3">Outstanding</th>
                          <th className="p-3">Status</th>
                          <th className="p-3 text-right">Action</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-border">
                        {invoices.map((inv) => (
                          <tr key={inv.id} className="text-text-primary hover:bg-surface/5">
                            <td className="p-3 font-bold text-primary font-mono">{inv.invoiceNumber}</td>
                            <td className="p-3 text-text-secondary">{new Date(inv.createdAt).toLocaleDateString()}</td>
                            <td className="p-3 font-bold">${inv.total.toFixed(2)}</td>
                            <td className="p-3 font-bold text-error">${inv.outstanding.toFixed(2)}</td>
                            <td className="p-3">
                              <span className={`px-2 py-0.5 rounded text-xxs font-bold uppercase tracking-wider ${
                                inv.status === 'PAID' ? 'bg-success/15 text-success border border-success/30' :
                                inv.status === 'PENDING' ? 'bg-warning/15 text-warning border border-warning/30' :
                                inv.status === 'PARTIALLY_PAID' ? 'bg-info/15 text-info border border-info/30' :
                                inv.status === 'CANCELLED' ? 'bg-text-secondary/15 text-text-secondary border border-border' :
                                'bg-surface border border-border'
                              }`}>
                                {inv.status.replace('_', ' ')}
                              </span>
                            </td>
                            <td className="p-3 text-right">
                              <button
                                onClick={() => router.push(`/billing/${inv.id}`)}
                                className="text-xxs bg-primary text-background hover:bg-primary-hover font-bold px-2.5 py-1 rounded transition-colors"
                              >
                                View / Pay
                              </button>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                    </div>
                  </div>
                ) : (
                  <p className="text-xs text-text-secondary py-4 text-center">
                    No billing history or generated invoices found for this patient.
                  </p>
                )}
              </div>
            )}
            {/* Tab Body: Lab Reports */}
            {activeTab === "labs" && (
              <div className="glass-card p-6 space-y-6">
                <div className="flex justify-between items-center">
                  <div className="space-y-0.5">
                    <h3 className="text-base font-bold text-text-primary">
                      Laboratory Reports
                    </h3>
                    <p className="text-xxs text-text-secondary">Diagnostic evaluations ordered and completed by clinical labs.</p>
                  </div>
                </div>

                {patientLabOrders.length > 0 ? (
                  <div className="border border-border rounded-xl overflow-hidden bg-background">
                    <div className="overflow-x-auto table-responsive-container">
                      <table className="w-full text-left text-xs border-collapse min-w-[650px]">
                      <thead>
                        <tr className="border-b border-border bg-surface text-text-secondary font-bold">
                          <th className="p-3">Test Name</th>
                          <th className="p-3">Sample Type</th>
                          <th className="p-3">Normal Range</th>
                          <th className="p-3">Status</th>
                          <th className="p-3">Result Values</th>
                          <th className="p-3 text-right">Actions</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-border text-text-primary">
                        {patientLabOrders.map((order) => (
                          <tr key={order.id} className="hover:bg-surface/5">
                            <td className="p-3 font-bold text-primary">{order.testName}</td>
                            <td className="p-3">{order.sampleType}</td>
                            <td className="p-3 font-mono">{order.normalRange} {order.units}</td>
                            <td className="p-3">
                              <span className={`px-2 py-0.5 rounded text-xxs font-bold uppercase tracking-wider ${
                                order.status === 'COMPLETED' ? 'bg-success/15 text-success border border-success/30' :
                                order.status === 'PROCESSING' ? 'bg-primary/15 text-primary border border-primary/30' :
                                order.status === 'SAMPLE_COLLECTED' ? 'bg-info/15 text-info border border-info/30' :
                                'bg-warning/15 text-warning border border-warning/30'
                              }`}>
                                {order.status.replace('_', ' ')}
                              </span>
                            </td>
                            <td className="p-3 font-mono max-w-xs truncate font-semibold">
                              {order.status === 'COMPLETED' ? order.resultValue : <span className="text-text-muted italic">Pending Analysis</span>}
                            </td>
                            <td className="p-3 text-right space-x-2">
                              {order.reportFileUrl && (
                                <a
                                  href={order.reportFileUrl}
                                  target="_blank"
                                  rel="noreferrer"
                                  className="inline-flex items-center space-x-1 bg-primary/10 hover:bg-primary/20 text-primary hover:text-primary-hover font-bold px-2.5 py-1 rounded transition-colors text-xxs border border-primary/20"
                                >
                                  <Download className="w-3 h-3" />
                                  <span>PDF</span>
                                </a>
                              )}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                    </div>
                  </div>
                ) : (
                  <p className="text-xs text-text-secondary py-4 text-center">
                    No laboratory tests ordered or completed in this patient file.
                  </p>
                )}
              </div>
            )}

            {/* Tab Body: IPD Admissions */}
            {activeTab === "ipd" && (
              <div className="glass-card p-6 space-y-6">
                <div className="flex justify-between items-center">
                  <div className="space-y-0.5">
                    <h3 className="text-base font-bold text-text-primary flex items-center space-x-2">
                      <Bed className="w-5 h-5 text-primary" />
                      <span>Inpatient Admissions (IPD) History</span>
                    </h3>
                    <p className="text-xxs text-text-secondary">Hospitalizations, bed allocations, clinical rounds, and discharge summaries.</p>
                  </div>
                </div>

                {patientAdmissions.length > 0 ? (
                  <div className="border border-border rounded-xl overflow-hidden bg-background">
                    <div className="overflow-x-auto table-responsive-container">
                      <table className="w-full text-left text-xs border-collapse min-w-[650px]">
                      <thead>
                        <tr className="border-b border-border bg-surface text-text-secondary font-bold">
                          <th className="p-3">Admission #</th>
                          <th className="p-3">Ward / Bed</th>
                          <th className="p-3">Admitted Date</th>
                          <th className="p-3">Discharged Date</th>
                          <th className="p-3">Reason</th>
                          <th className="p-3">Status</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-border text-text-primary">
                        {patientAdmissions.map((adm) => (
                          <tr key={adm.id} className="hover:bg-surface/5">
                            <td className="p-3 font-bold text-primary">{adm.admissionNumber}</td>
                            <td className="p-3">
                              Bed {adm.bed?.bedNumber} ({adm.bed?.room?.roomNumber})
                            </td>
                            <td className="p-3 text-text-secondary">{new Date(adm.admissionDate).toLocaleDateString()}</td>
                            <td className="p-3 text-text-secondary">{adm.dischargeDate ? new Date(adm.dischargeDate).toLocaleDateString() : <span className="text-primary font-semibold">Active Stay</span>}</td>
                            <td className="p-3 max-w-xs truncate">{adm.reason}</td>
                            <td className="p-3">
                              <span className={`px-2 py-0.5 rounded text-xxs font-bold uppercase tracking-wider ${
                                adm.status === 'ADMITTED' ? 'bg-primary/15 text-primary border border-primary/30' : 'bg-success/15 text-success border border-success/30'
                              }`}>
                                {adm.status}
                              </span>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                    </div>
                  </div>
                ) : (
                  <p className="text-xs text-text-secondary py-4 text-center">
                    No hospital admission records found for this patient file.
                  </p>
                )}
              </div>
            )}
          </div>
        </div>

        {/* Create Visit Modal */}
        {showVisitModal && (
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
                        {patient.firstName} {patient.lastName}
                      </span>{" "}
                      ({patient.patientCode})
                    </p>
                  </div>
                </div>
                <button
                  onClick={() => setShowVisitModal(false)}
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
                    onClick={() => setShowVisitModal(false)}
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
    </AppLayout>
  );
}
