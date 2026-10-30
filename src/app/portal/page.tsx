"use client";

import React, { useState, useEffect, useCallback, Suspense } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { api } from "@/services/api-client";
import {
  Calendar,
  FileText,
  FlaskConical,
  Receipt,
  Clock,
  User,
  Plus,
  X,
  Loader2,
  AlertCircle,
  CreditCard,
  Download,
  CheckCircle2,
  ShieldCheck,
  ExternalLink,
  ArrowLeft,
} from "lucide-react";
import {
  AppointmentDetails,
  ConsultationDetails,
  InvoiceDetails,
  LabOrderDetails,
  PatientDetails,
  AvailabilitySlotResponse,
} from "@clinic-management/types";
import { AppLayout } from "@/components/layout/AppLayout";

function PatientPortalContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const isFullScreenMode = searchParams.get("fullscreen") === "true";
  const [activeTab, setActiveTab] = useState<
    "overview" | "appointments" | "prescriptions" | "labs" | "billing"
  >("overview");

  // Patient lookup / active profile in portal
  const [patients, setPatients] = useState<PatientDetails[]>([]);
  const [selectedPatientId, setSelectedPatientId] = useState<string>("");
  const [patient, setPatient] = useState<PatientDetails | null>(null);

  // Patient records
  const [appointments, setAppointments] = useState<AppointmentDetails[]>([]);
  const [consultations, setConsultations] = useState<ConsultationDetails[]>([]);
  const [invoices, setInvoices] = useState<InvoiceDetails[]>([]);
  const [labOrders, setLabOrders] = useState<LabOrderDetails[]>([]);
  const [isLoading, setIsLoading] = useState(false);

  // Book appointment modal state
  const [showBookModal, setShowBookModal] = useState(false);
  const [doctors, setDoctors] = useState<{ id: string; firstName: string; lastName: string }[]>([]);
  const [bookDoctorId, setBookDoctorId] = useState("");
  const [bookDate, setBookDate] = useState("");
  const [bookTime, setBookTime] = useState("");
  const [availableSlots, setAvailableSlots] = useState<AvailabilitySlotResponse[]>([]);
  const [isLoadingSlots, setIsLoadingSlots] = useState(false);
  const [bookNotes, setBookNotes] = useState("");
  const [isBooking, setIsBooking] = useState(false);

  // Online payment modal state
  const [payingInvoice, setPayingInvoice] = useState<InvoiceDetails | null>(null);
  const [payMethod, setPayMethod] = useState("UPI");
  const [isPaying, setIsPaying] = useState(false);

  const [successMsg, setSuccessMsg] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  // Initial fetch: list patients so user can view portal for any demo patient
  useEffect(() => {
    async function loadPatients() {
      try {
        const res = await api.get<PatientDetails[]>("patients");
        const list = res.data || [];
        setPatients(list);
        if (list.length > 0) {
          setSelectedPatientId(list[0].id);
        }
      } catch (err) {
        console.error("Error loading patients for portal:", err);
      }
    }
    loadPatients();
  }, []);

  // Fetch doctors for booking
  useEffect(() => {
    async function loadDoctors() {
      try {
        const res = await api.get<{ id: string; firstName: string; lastName: string; role: string }[]>("users");
        const docs = res.data?.filter((u) => u.role === "DOCTOR") || [];
        setDoctors(docs);
        if (docs.length > 0) {
          setBookDoctorId(docs[0].id);
        }
      } catch (err) {
        console.error("Error loading doctors:", err);
      }
    }
    loadDoctors();
  }, []);

  // Fetch patient profile and related history
  const fetchPatientData = useCallback(async (patId: string) => {
    if (!patId) return;
    setIsLoading(true);
    try {
      const [patRes, apptRes, consRes, invRes, labRes] = await Promise.allSettled([
        api.get<PatientDetails>(`patients/${patId}`),
        api.get<AppointmentDetails[]>("appointments", { params: { patientId: patId } }),
        api.get<ConsultationDetails[]>("consultations", { params: { patientId: patId } }),
        api.get<InvoiceDetails[]>("invoices", { params: { patientId: patId } }),
        api.get<LabOrderDetails[]>("labs/orders", { params: { patientId: patId } }),
      ]);

      if (patRes.status === "fulfilled" && patRes.value.data) {
        setPatient(patRes.value.data);
      }
      if (apptRes.status === "fulfilled" && Array.isArray(apptRes.value.data)) {
        setAppointments(apptRes.value.data);
      }
      if (consRes.status === "fulfilled" && Array.isArray(consRes.value.data)) {
        setConsultations(consRes.value.data);
      }
      if (invRes.status === "fulfilled" && Array.isArray(invRes.value.data)) {
        setInvoices(invRes.value.data);
      }
      if (labRes.status === "fulfilled" && Array.isArray(labRes.value.data)) {
        setLabOrders(labRes.value.data);
      }
    } catch (err) {
      console.error("Error loading patient portal data:", err);
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    if (selectedPatientId) {
      fetchPatientData(selectedPatientId);
    }
  }, [selectedPatientId, fetchPatientData]);

  // Fetch available slots when doctor or date changes
  useEffect(() => {
    async function loadSlots() {
      if (!bookDoctorId || !bookDate) {
        setAvailableSlots([]);
        return;
      }
      setIsLoadingSlots(true);
      setBookTime("");
      try {
        const res = await api.get<AvailabilitySlotResponse[]>("appointments/availability", {
          params: { doctorId: bookDoctorId, date: bookDate },
        });
        setAvailableSlots(res.data || []);
      } catch (err) {
        console.error("Error loading slots:", err);
        setAvailableSlots([]);
      } finally {
        setIsLoadingSlots(false);
      }
    }
    loadSlots();
  }, [bookDoctorId, bookDate]);

  const handleBookAppointment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedPatientId || !bookDoctorId || !bookDate || !bookTime) {
      setErrorMsg("Please choose a practitioner, date, and available time slot.");
      return;
    }

    setIsBooking(true);
    setErrorMsg(null);
    setSuccessMsg(null);
    try {
      const fullDate = new Date(`${bookDate}T${bookTime}:00.000Z`).toISOString();
      await api.post("appointments", {
        patientId: selectedPatientId,
        doctorId: bookDoctorId,
        appointmentDate: fullDate,
        type: "FOLLOW_UP",
        duration: 15,
        notes: bookNotes || undefined,
      });

      setSuccessMsg(`Appointment booked successfully for ${bookDate} at ${bookTime}!`);
      setShowBookModal(false);
      setBookNotes("");
      fetchPatientData(selectedPatientId);
    } catch (err) {
      const msg = err instanceof Error ? err.message : "Booking failed.";
      setErrorMsg(msg);
    } finally {
      setIsBooking(false);
    }
  };

  const handlePayInvoice = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!payingInvoice) return;

    setIsPaying(true);
    setErrorMsg(null);
    setSuccessMsg(null);
    try {
      await api.post(`payments/${payingInvoice.id}`, {
        amount: payingInvoice.outstanding || payingInvoice.total,
        method: payMethod,
      });

      setSuccessMsg(`Payment of ₹${payingInvoice.outstanding || payingInvoice.total} processed successfully! Receipt generated.`);
      setPayingInvoice(null);
      fetchPatientData(selectedPatientId);
    } catch (err) {
      const msg = err instanceof Error ? err.message : "Payment processing failed.";
      setErrorMsg(msg);
    } finally {
      setIsPaying(false);
    }
  };

  const upcomingAppointments = appointments.filter(
    (a) => a.status === "SCHEDULED" || a.status === "CONFIRMED" || a.status === "PENDING"
  );
  const outstandingBalance = invoices
    .filter((inv) => inv.status !== "PAID" && inv.status !== "CANCELLED" && inv.status !== "REFUNDED")
    .reduce((sum, inv) => sum + (inv.outstanding || 0), 0);

  const portalBody = (
    <div className={`space-y-6 animate-fade-in ${isFullScreenMode ? "p-6 max-w-7xl mx-auto min-h-screen" : "pb-12"}`}>
      {/* If FullScreen Kiosk Mode, show Top Kiosk Header Bar */}
      {isFullScreenMode && (
        <div className="glass-card p-4 flex items-center justify-between border-b border-border">
          <div className="flex items-center space-x-3">
            <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-sky-500 to-blue-600 border border-sky-400/40 flex items-center justify-center shadow-md shadow-sky-500/20">
              <span className="text-white font-extrabold text-xs tracking-tight">Anan</span>
            </div>
            <div>
              <h1 className="text-lg font-bold text-text-primary">Anan HMS — Patient Kiosk Portal</h1>
              <p className="text-xs text-text-secondary">Self-Service Medical Records, Appointments & Invoices</p>
            </div>
          </div>
          <button
            onClick={() => {
              if (window.opener) {
                window.close();
              } else {
                router.push("/portal");
              }
            }}
            className="flex items-center space-x-1.5 px-3 py-1.5 bg-surface hover:bg-surface-hover border border-border text-text-primary rounded-lg text-xs font-semibold transition-all cursor-pointer"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Return to Dashboard</span>
          </button>
        </div>
      )}

      {/* Patient Switcher Header (For demonstration and multi-patient management) */}
      <div className="glass-card p-4 flex flex-col md:flex-row md:items-center justify-between gap-4 border-l-4 border-primary">
        <div className="flex items-center space-x-3">
          <div className="p-2.5 bg-primary/10 border border-primary/20 rounded-xl text-primary">
            <User className="w-5 h-5" />
          </div>
          <div>
            <span className="text-xs font-semibold text-text-muted uppercase tracking-wider">
              Patient Portal Self-Service
            </span>
            <h2 className="text-xl font-bold text-text-primary tracking-tight">
              {patient ? `Welcome back, ${patient.firstName} ${patient.lastName}` : "Patient Portal"}
            </h2>
          </div>
        </div>

        {/* Patient Selection Dropdown and Action Buttons */}
        <div className="flex flex-wrap items-center gap-2.5">
          <span className="text-xs text-text-secondary whitespace-nowrap">Viewing Profile:</span>
          <select
            value={selectedPatientId}
            onChange={(e) => setSelectedPatientId(e.target.value)}
            className="bg-surface border border-border focus:border-primary text-text-primary text-xs rounded-lg px-3 py-2 outline-none"
          >
            {patients.map((p) => (
              <option key={p.id} value={p.id}>
                {`${p.firstName} ${p.lastName} (${p.patientCode})`}
              </option>
            ))}
          </select>

          {!isFullScreenMode && (
            <a
              href="/portal?fullscreen=true"
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-center space-x-1.5 px-3 py-2 bg-surface hover:bg-surface-hover border border-border hover:border-primary text-text-primary rounded-lg text-xs font-semibold transition-all shadow-sm cursor-pointer whitespace-nowrap"
              title="Open full screen in a new tab"
            >
              <ExternalLink className="w-3.5 h-3.5 text-primary" />
              <span>Open in New Tab</span>
            </a>
          )}

          <button
            onClick={() => {
              setShowBookModal(true);
              setBookDate(new Date().toISOString().split("T")[0]);
            }}
            className="flex items-center space-x-1.5 px-3.5 py-2 bg-primary text-background hover:bg-primary-hover rounded-lg text-xs font-bold transition-all shadow-sm cursor-pointer whitespace-nowrap"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Book Visit</span>
          </button>
        </div>
      </div>

      {/* Success / Error Alerts */}
      {successMsg && (
        <div className="p-4 bg-success/15 border border-success/30 rounded-lg text-success text-sm flex items-center space-x-2 animate-fade-in">
          <CheckCircle2 className="w-5 h-5 flex-shrink-0" />
          <span className="font-medium">{successMsg}</span>
        </div>
      )}
      {errorMsg && (
        <div className="p-4 bg-error/10 border border-error/30 rounded-lg text-error text-sm flex items-center space-x-2 animate-fade-in">
          <AlertCircle className="w-5 h-5 flex-shrink-0" />
          <span className="font-medium">{errorMsg}</span>
        </div>
      )}

      {/* Quick Navigation Tabs */}
      <div className="flex border-b border-border space-x-6 overflow-x-auto">
        <button
          onClick={() => setActiveTab("overview")}
          className={`pb-3 font-semibold text-sm transition-all duration-200 border-b-2 flex items-center space-x-2 whitespace-nowrap cursor-pointer ${
            activeTab === "overview"
              ? "border-primary text-primary"
              : "border-transparent text-text-secondary hover:text-text-primary"
          }`}
        >
          <User className="w-4 h-4" />
          <span>My Overview</span>
        </button>

        <button
          onClick={() => setActiveTab("appointments")}
          className={`pb-3 font-semibold text-sm transition-all duration-200 border-b-2 flex items-center space-x-2 whitespace-nowrap cursor-pointer ${
            activeTab === "appointments"
              ? "border-primary text-primary"
              : "border-transparent text-text-secondary hover:text-text-primary"
          }`}
        >
          <Calendar className="w-4 h-4" />
          <span>Appointments ({appointments.length})</span>
        </button>

        <button
          onClick={() => setActiveTab("prescriptions")}
          className={`pb-3 font-semibold text-sm transition-all duration-200 border-b-2 flex items-center space-x-2 whitespace-nowrap cursor-pointer ${
            activeTab === "prescriptions"
              ? "border-primary text-primary"
              : "border-transparent text-text-secondary hover:text-text-primary"
          }`}
        >
          <FileText className="w-4 h-4" />
          <span>Prescriptions ({consultations.length})</span>
        </button>

        <button
          onClick={() => setActiveTab("labs")}
          className={`pb-3 font-semibold text-sm transition-all duration-200 border-b-2 flex items-center space-x-2 whitespace-nowrap cursor-pointer ${
            activeTab === "labs"
              ? "border-primary text-primary"
              : "border-transparent text-text-secondary hover:text-text-primary"
          }`}
        >
          <FlaskConical className="w-4 h-4" />
          <span>Lab Reports ({labOrders.length})</span>
        </button>

        <button
          onClick={() => setActiveTab("billing")}
          className={`pb-3 font-semibold text-sm transition-all duration-200 border-b-2 flex items-center space-x-2 whitespace-nowrap cursor-pointer ${
            activeTab === "billing"
              ? "border-primary text-primary"
              : "border-transparent text-text-secondary hover:text-text-primary"
          }`}
        >
          <Receipt className="w-4 h-4" />
          <span>Invoices & Payments ({invoices.length})</span>
        </button>
      </div>

      {isLoading && (
        <div className="py-6 flex items-center justify-center space-x-2 text-text-secondary text-xs">
          <Loader2 className="w-4 h-4 animate-spin text-primary" />
          <span>Refreshing your medical records...</span>
        </div>
      )}

      {/* Tab 1: Overview */}
      {activeTab === "overview" && (
        <div className="space-y-6 animate-fade-in">
          {/* Quick Metrics Cards */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="glass-card p-5 space-y-2 border-l-4 border-primary">
              <span className="text-xs font-semibold text-text-secondary uppercase">Next Appointment</span>
              <p className="text-lg font-bold text-text-primary">
                {upcomingAppointments.length > 0
                  ? new Date(upcomingAppointments[0].appointmentDate).toLocaleDateString()
                  : "None Scheduled"}
              </p>
              <p className="text-xs text-primary font-medium">
                {upcomingAppointments.length > 0
                  ? `Dr. ${upcomingAppointments[0].doctor?.lastName || "Specialist"}`
                  : "Book a consultation anytime"}
              </p>
            </div>

            <div className="glass-card p-5 space-y-2 border-l-4 border-accent">
              <span className="text-xs font-semibold text-text-secondary uppercase">Active Prescriptions</span>
              <p className="text-lg font-bold text-text-primary">{consultations.length} Consultations</p>
              <p className="text-xs text-text-secondary">Digital clinical chart records</p>
            </div>

            <div className="glass-card p-5 space-y-2 border-l-4 border-success">
              <span className="text-xs font-semibold text-text-secondary uppercase">Diagnostic Reports</span>
              <p className="text-lg font-bold text-text-primary">{labOrders.length} Lab Tests</p>
              <p className="text-xs text-success font-medium">
                {labOrders.filter((l) => l.status === "COMPLETED").length} Results Ready
              </p>
            </div>

            <div className="glass-card p-5 space-y-2 border-l-4 border-amber-500">
              <span className="text-xs font-semibold text-text-secondary uppercase">Outstanding Balance</span>
              <p className="text-lg font-bold text-text-primary">₹{outstandingBalance.toLocaleString("en-IN")}</p>
              <p className="text-xs text-text-secondary">
                {outstandingBalance === 0 ? "All bills cleared" : "Action required"}
              </p>
            </div>
          </div>

          {/* Patient Details & Upcoming Card */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            {/* Upcoming Appointment Highlight */}
            <div className="lg:col-span-2 glass-card p-6 space-y-4">
              <div className="flex items-center justify-between border-b border-border pb-3">
                <h3 className="text-base font-bold text-text-primary flex items-center space-x-2">
                  <Calendar className="w-5 h-5 text-primary" />
                  <span>Upcoming Appointment</span>
                </h3>
                <button
                  onClick={() => {
                    setShowBookModal(true);
                    setBookDate(new Date().toISOString().split("T")[0]);
                  }}
                  className="text-xs text-primary font-semibold hover:underline flex items-center space-x-1"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Schedule New</span>
                </button>
              </div>

              {upcomingAppointments.length === 0 ? (
                <div className="p-8 text-center text-text-secondary text-sm space-y-3">
                  <p>You have no upcoming appointments scheduled.</p>
                  <button
                    onClick={() => {
                      setShowBookModal(true);
                      setBookDate(new Date().toISOString().split("T")[0]);
                    }}
                    className="px-4 py-2 bg-primary text-background font-bold text-xs rounded-lg hover:bg-primary-hover shadow"
                  >
                    Book Doctor Visit
                  </button>
                </div>
              ) : (
                <div className="p-4 bg-surface border border-border rounded-xl space-y-3">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                    <div>
                      <span className="text-xs font-mono text-primary font-bold">
                        Token #{upcomingAppointments[0].tokenNumber || "T-001"}
                      </span>
                      <h4 className="text-base font-bold text-text-primary">
                        {upcomingAppointments[0].doctor
                          ? `Dr. ${upcomingAppointments[0].doctor.firstName} ${upcomingAppointments[0].doctor.lastName}`
                          : "Assigned Practitioner"}
                      </h4>
                      <p className="text-xs text-text-secondary capitalize">
                        {upcomingAppointments[0].type.replace("_", " ")} Consultation
                      </p>
                    </div>

                    <div className="text-right">
                      <span className="text-sm font-bold text-text-primary block">
                        {new Date(upcomingAppointments[0].appointmentDate).toLocaleDateString()}
                      </span>
                      <span className="text-xs text-primary font-semibold flex items-center justify-end space-x-1 mt-0.5">
                        <Clock className="w-3.5 h-3.5" />
                        <span>
                          {new Date(upcomingAppointments[0].appointmentDate)
                            .toISOString()
                            .split("T")[1]
                            .substring(0, 5)}
                        </span>
                      </span>
                    </div>
                  </div>

                  <div className="pt-2 border-t border-border flex justify-end space-x-2">
                    <button
                      onClick={() => setActiveTab("appointments")}
                      className="text-xs text-primary hover:underline font-semibold"
                    >
                      View All Appointments &rarr;
                    </button>
                  </div>
                </div>
              )}
            </div>

            {/* Patient Profile Card */}
            <div className="glass-card p-6 space-y-4 self-start">
              <h3 className="text-base font-bold text-text-primary flex items-center space-x-2 border-b border-border pb-3">
                <ShieldCheck className="w-5 h-5 text-primary" />
                <span>My Medical Profile</span>
              </h3>

              {patient && (
                <div className="space-y-3 text-xs">
                  <div className="flex justify-between">
                    <span className="text-text-secondary">Patient Code:</span>
                    <span className="font-mono font-bold text-primary">{patient.patientCode}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-text-secondary">Phone Number:</span>
                    <span className="font-medium text-text-primary">{patient.phone}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-text-secondary">Email:</span>
                    <span className="font-medium text-text-primary">{patient.email || "N/A"}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-text-secondary">Date of Birth:</span>
                    <span className="font-medium text-text-primary">
                      {new Date(patient.dateOfBirth).toLocaleDateString()}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-text-secondary">Gender:</span>
                    <span className="font-medium text-text-primary capitalize">{patient.gender}</span>
                  </div>
                  {patient.address && (
                    <div className="flex justify-between">
                      <span className="text-text-secondary">Address:</span>
                      <span className="font-medium text-text-primary text-right max-w-[150px] truncate">
                        {patient.address}
                      </span>
                    </div>
                  )}
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Tab 2: Appointments */}
      {activeTab === "appointments" && (
        <div className="glass-card p-6 space-y-6 animate-fade-in">
          <div className="flex justify-between items-center border-b border-border pb-4">
            <div>
              <h3 className="text-lg font-bold text-text-primary">My Appointments</h3>
              <p className="text-xs text-text-secondary">Track upcoming visits and past consultation histories.</p>
            </div>
            <button
              onClick={() => {
                setShowBookModal(true);
                setBookDate(new Date().toISOString().split("T")[0]);
              }}
              className="px-4 py-2 bg-primary text-background hover:bg-primary-hover font-bold text-xs rounded-lg flex items-center space-x-1.5 shadow cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span>Book Appointment</span>
            </button>
          </div>

          {appointments.length === 0 ? (
            <div className="p-12 text-center text-text-secondary text-sm">No appointment records found.</div>
          ) : (
            <div className="overflow-x-auto table-responsive-container">
              <table className="w-full text-left text-sm border-collapse min-w-[600px]">
                <thead>
                  <tr className="border-b border-border text-text-secondary bg-surface/30">
                    <th className="p-4 font-semibold">Date & Time</th>
                    <th className="p-4 font-semibold">Doctor</th>
                    <th className="p-4 font-semibold">Type</th>
                    <th className="p-4 font-semibold">Token</th>
                    <th className="p-4 font-semibold text-center">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {appointments.map((app) => (
                    <tr key={app.id} className="hover:bg-surface/20 transition-colors">
                      <td className="p-4">
                        <div className="flex flex-col">
                          <span className="font-bold text-text-primary">
                            {new Date(app.appointmentDate).toLocaleDateString()}
                          </span>
                          <span className="text-xs text-primary font-semibold flex items-center space-x-1 mt-0.5">
                            <Clock className="w-3.5 h-3.5" />
                            <span>
                              {new Date(app.appointmentDate).toISOString().split("T")[1].substring(0, 5)}
                            </span>
                          </span>
                        </div>
                      </td>
                      <td className="p-4 font-medium text-text-primary">
                        {app.doctor ? `Dr. ${app.doctor.firstName} ${app.doctor.lastName}` : "Specialist"}
                      </td>
                      <td className="p-4 text-text-secondary capitalize">{app.type.replace("_", " ")}</td>
                      <td className="p-4 font-mono font-bold text-primary">{app.tokenNumber || "T-001"}</td>
                      <td className="p-4 text-center">
                        <span className="inline-flex px-2.5 py-0.5 border text-xs font-semibold rounded-full bg-primary/10 text-primary border-primary/20 capitalize">
                          {app.status.toLowerCase().replace("_", " ")}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {/* Tab 3: Prescriptions (Rx) */}
      {activeTab === "prescriptions" && (
        <div className="glass-card p-6 space-y-6 animate-fade-in">
          <div className="border-b border-border pb-4">
            <h3 className="text-lg font-bold text-text-primary">Prescriptions & Clinical Summaries</h3>
            <p className="text-xs text-text-secondary">View doctor diagnostic notes and prescribed medications.</p>
          </div>

          {consultations.length === 0 ? (
            <div className="p-12 text-center text-text-secondary text-sm">No consultation records logged yet.</div>
          ) : (
            <div className="space-y-4">
              {consultations.map((c) => (
                <div key={c.id} className="p-5 bg-surface border border-border rounded-xl space-y-3">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between border-b border-border pb-3 gap-2">
                    <div>
                      <span className="text-xs font-bold text-primary">
                        {new Date(c.createdAt).toLocaleDateString()}
                      </span>
                      <h4 className="text-base font-bold text-text-primary">
                        {c.doctor ? `Dr. ${c.doctor.firstName} ${c.doctor.lastName}` : "Consulting Doctor"}
                      </h4>
                    </div>
                    <button
                      onClick={() => router.push(`/consultations/${c.id}/prescription`)}
                      className="flex items-center space-x-1.5 px-3 py-1.5 bg-primary/10 text-primary hover:bg-primary/20 rounded-lg text-xs font-bold transition-colors cursor-pointer self-start sm:self-center"
                    >
                      <Download className="w-3.5 h-3.5" />
                      <span>Print Rx Prescription</span>
                    </button>
                  </div>

                  {c.chiefComplaint && (
                    <div className="text-xs">
                      <span className="text-text-secondary font-semibold">Chief Complaint: </span>
                      <span className="text-text-primary">{c.chiefComplaint}</span>
                    </div>
                  )}

                  {Array.isArray(c.prescription) && c.prescription.length > 0 && (
                    <div className="space-y-2 pt-2">
                      <span className="text-xs font-bold text-text-secondary uppercase">Prescribed Medications:</span>
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
                        {c.prescription.map((rx: { medicineName?: string; strength?: string; dosage?: string; frequency?: string; instructions?: string }, idx: number) => (
                          <div key={idx} className="p-2.5 bg-background border border-border rounded-lg text-xs space-y-1">
                            <div className="flex justify-between font-bold text-text-primary">
                              <span>{rx.medicineName}</span>
                              <span className="text-primary">{rx.strength}</span>
                            </div>
                            <div className="text-text-secondary flex justify-between text-[11px]">
                              <span>Dosage: {rx.dosage}</span>
                              <span>Freq: {rx.frequency}</span>
                            </div>
                            {rx.instructions && (
                              <p className="text-[11px] text-text-muted italic">{rx.instructions}</p>
                            )}
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Tab 4: Lab Reports */}
      {activeTab === "labs" && (
        <div className="glass-card p-6 space-y-6 animate-fade-in">
          <div className="border-b border-border pb-4">
            <h3 className="text-lg font-bold text-text-primary">Diagnostic Laboratory Reports</h3>
            <p className="text-xs text-text-secondary">View results and findings from clinical pathology tests.</p>
          </div>

          {labOrders.length === 0 ? (
            <div className="p-12 text-center text-text-secondary text-sm">No diagnostic lab orders logged.</div>
          ) : (
            <div className="space-y-4">
              {labOrders.map((lab) => (
                <div key={lab.id} className="p-5 bg-surface border border-border rounded-xl space-y-3">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between border-b border-border pb-3 gap-2">
                    <div>
                      <h4 className="text-base font-bold text-text-primary">{lab.testName}</h4>
                      <p className="text-xs text-text-secondary">
                        Sample: {lab.sampleType || "Blood / Serum"} | Reference: {lab.normalRange} {lab.units}
                      </p>
                    </div>
                    <span
                      className={`inline-flex px-2.5 py-0.5 text-xs font-bold rounded-full capitalize border self-start sm:self-center ${
                        lab.status === "COMPLETED"
                          ? "bg-success/10 text-success border-success/20"
                          : "bg-amber-500/10 text-amber-500 border-amber-500/20"
                      }`}
                    >
                      {lab.status.toLowerCase().replace("_", " ")}
                    </span>
                  </div>

                  {lab.resultValue ? (
                    <div className="p-3 bg-background border border-border rounded-lg text-xs space-y-1">
                      <span className="font-semibold text-text-secondary">Verified Result Finding:</span>
                      <p className="text-text-primary font-medium">{lab.resultValue}</p>
                    </div>
                  ) : (
                    <p className="text-xs text-text-muted italic">
                      Sample is currently being processed by pathology laboratory. Results will update automatically.
                    </p>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Tab 5: Invoices & Online Payments */}
      {activeTab === "billing" && (
        <div className="glass-card p-6 space-y-6 animate-fade-in">
          <div className="flex justify-between items-center border-b border-border pb-4">
            <div>
              <h3 className="text-lg font-bold text-text-primary">Invoices & Online Payments</h3>
              <p className="text-xs text-text-secondary">View bill breakdowns, download receipts, and pay online.</p>
            </div>
            <div className="text-right">
              <span className="text-xs text-text-secondary">Outstanding Balance:</span>
              <p className="text-lg font-bold text-primary">₹{outstandingBalance.toLocaleString("en-IN")}</p>
            </div>
          </div>

          {invoices.length === 0 ? (
            <div className="p-12 text-center text-text-secondary text-sm">No billing invoices found.</div>
          ) : (
            <div className="space-y-4">
              {invoices.map((inv) => (
                <div key={inv.id} className="p-5 bg-surface border border-border rounded-xl space-y-3">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between border-b border-border pb-3 gap-2">
                    <div>
                      <span className="text-xs font-mono font-bold text-primary">{inv.invoiceNumber}</span>
                      <p className="text-xs text-text-secondary">
                        Issued: {new Date(inv.createdAt).toLocaleDateString()}
                      </p>
                    </div>
                    <div className="flex items-center space-x-3">
                      <span
                        className={`inline-flex px-2.5 py-0.5 text-xs font-bold rounded-full capitalize border ${
                          inv.status === "PAID"
                            ? "bg-success/10 text-success border-success/20"
                            : inv.status === "REFUNDED"
                            ? "bg-text-muted/20 text-text-muted border-border"
                            : "bg-error/10 text-error border-error/20"
                        }`}
                      >
                        {inv.status.toLowerCase().replace("_", " ")}
                      </span>
                      <span className="text-base font-bold text-text-primary">
                        ₹{inv.total.toLocaleString("en-IN")}
                      </span>
                    </div>
                  </div>

                  {/* Actions */}
                  <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                    <button
                      onClick={() => router.push(`/billing/${inv.id}`)}
                      className="text-xs font-semibold text-primary hover:underline flex items-center space-x-1"
                    >
                      <Receipt className="w-3.5 h-3.5" />
                      <span>View Invoice & Receipt</span>
                    </button>

                    {inv.status !== "PAID" && inv.status !== "CANCELLED" && inv.status !== "REFUNDED" && (
                      <button
                        onClick={() => setPayingInvoice(inv)}
                        className="px-4 py-2 bg-primary text-background font-bold text-xs rounded-lg hover:bg-primary-hover flex items-center space-x-1.5 shadow cursor-pointer"
                      >
                        <CreditCard className="w-3.5 h-3.5" />
                        <span>Pay Online (₹{inv.outstanding || inv.total})</span>
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Book Appointment Modal */}
      {showBookModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-background/80 backdrop-blur-sm p-4 animate-fade-in">
          <div className="w-full max-w-lg bg-surface border border-border rounded-2xl shadow-2xl p-6 space-y-6">
            <div className="flex justify-between items-center border-b border-border pb-4">
              <h3 className="text-lg font-bold text-text-primary flex items-center space-x-2">
                <Calendar className="w-5 h-5 text-primary" />
                <span>Book Doctor Appointment</span>
              </h3>
              <button
                onClick={() => setShowBookModal(false)}
                className="p-1 rounded-lg hover:bg-surface-hover text-text-secondary"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleBookAppointment} className="space-y-4">
              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-text-secondary uppercase">Select Doctor</label>
                <select
                  value={bookDoctorId}
                  onChange={(e) => setBookDoctorId(e.target.value)}
                  className="w-full bg-background border border-border focus:border-primary px-3 py-2 text-sm rounded-lg outline-none text-text-primary"
                  required
                >
                  {doctors.map((d) => (
                    <option key={d.id} value={d.id}>
                      {`Dr. ${d.firstName} ${d.lastName}`}
                    </option>
                  ))}
                </select>
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-text-secondary uppercase">Appointment Date</label>
                <input
                  type="date"
                  value={bookDate}
                  onChange={(e) => setBookDate(e.target.value)}
                  min={new Date().toISOString().split("T")[0]}
                  className="w-full bg-background border border-border focus:border-primary px-3 py-2 text-sm rounded-lg outline-none text-text-primary"
                  required
                />
              </div>

              {/* Slots Grid */}
              <div className="space-y-2">
                <label className="text-xs font-semibold text-text-secondary uppercase">Available Time Slot</label>
                {isLoadingSlots && (
                  <div className="flex items-center space-x-2 text-xs text-text-secondary py-2">
                    <Loader2 className="w-4 h-4 animate-spin text-primary" />
                    <span>Loading available slots...</span>
                  </div>
                )}
                {!isLoadingSlots && availableSlots.length === 0 && bookDate && (
                  <p className="text-xs text-error bg-error/10 border border-error/20 p-2.5 rounded-lg">
                    No open slots on this date. Please pick another date.
                  </p>
                )}
                {!isLoadingSlots && availableSlots.length > 0 && (
                  <div className="grid grid-cols-4 gap-2 max-h-[120px] overflow-y-auto p-1.5 border border-border rounded-lg bg-background/50">
                    {availableSlots.map((slot) => (
                      <button
                        key={slot.time}
                        type="button"
                        disabled={!slot.available}
                        onClick={() => setBookTime(slot.time)}
                        className={`py-1.5 text-xs font-medium rounded border transition-all cursor-pointer ${
                          bookTime === slot.time
                            ? "bg-primary border-primary text-background font-bold"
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

              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-text-secondary uppercase">Reason for Consultation</label>
                <textarea
                  value={bookNotes}
                  onChange={(e) => setBookNotes(e.target.value)}
                  placeholder="Describe any symptoms or reasons for visit..."
                  className="w-full bg-background border border-border focus:border-primary px-3 py-2 text-sm rounded-lg outline-none text-text-primary h-16 resize-none"
                />
              </div>

              <div className="pt-3 border-t border-border flex justify-end space-x-3">
                <button
                  type="button"
                  onClick={() => setShowBookModal(false)}
                  className="px-4 py-2 border border-border hover:bg-surface-hover text-xs font-semibold rounded-lg text-text-secondary"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isBooking}
                  className="px-6 py-2 bg-primary text-background hover:bg-primary-hover disabled:bg-primary/50 text-xs font-bold rounded-lg transition-all shadow flex items-center space-x-1.5"
                >
                  {isBooking && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                  <span>Confirm Appointment</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Online Payment Modal */}
      {payingInvoice && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-background/80 backdrop-blur-sm p-4 animate-fade-in">
          <div className="w-full max-w-md bg-surface border border-border rounded-2xl shadow-2xl p-6 space-y-6">
            <div className="flex justify-between items-center border-b border-border pb-4">
              <h3 className="text-lg font-bold text-text-primary flex items-center space-x-2">
                <CreditCard className="w-5 h-5 text-primary" />
                <span>Instant Online Payment</span>
              </h3>
              <button
                onClick={() => setPayingInvoice(null)}
                className="p-1 rounded-lg hover:bg-surface-hover text-text-secondary"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-4 bg-primary/5 border border-primary/20 rounded-xl space-y-2">
              <div className="flex justify-between text-xs text-text-secondary">
                <span>Invoice Number:</span>
                <span className="font-mono font-bold text-text-primary">{payingInvoice.invoiceNumber}</span>
              </div>
              <div className="flex justify-between text-sm font-bold text-text-primary">
                <span>Amount to Pay:</span>
                <span className="text-primary text-lg font-extrabold">
                  ₹{(payingInvoice.outstanding || payingInvoice.total).toLocaleString("en-IN")}
                </span>
              </div>
            </div>

            <form onSubmit={handlePayInvoice} className="space-y-4">
              <div className="space-y-2">
                <label className="text-xs font-semibold text-text-secondary uppercase">Select Payment Mode</label>
                <div className="grid grid-cols-3 gap-2">
                  {["UPI", "CARD", "ONLINE"].map((m) => (
                    <button
                      key={m}
                      type="button"
                      onClick={() => setPayMethod(m)}
                      className={`py-2 text-xs font-bold rounded-lg border transition-all cursor-pointer ${
                        payMethod === m
                          ? "bg-primary border-primary text-background shadow"
                          : "bg-background border-border text-text-primary hover:bg-surface"
                      }`}
                    >
                      {m}
                    </button>
                  ))}
                </div>
              </div>

              <div className="pt-3 border-t border-border flex justify-end space-x-3">
                <button
                  type="button"
                  onClick={() => setPayingInvoice(null)}
                  className="px-4 py-2 border border-border hover:bg-surface-hover text-xs font-semibold rounded-lg text-text-secondary"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isPaying}
                  className="px-6 py-2 bg-primary text-background hover:bg-primary-hover disabled:bg-primary/50 text-xs font-bold rounded-lg transition-all shadow flex items-center space-x-1.5 cursor-pointer"
                >
                  {isPaying && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                  <span>Authorize & Pay</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );

  if (isFullScreenMode) {
    return <div className="min-h-screen bg-background text-text-primary">{portalBody}</div>;
  }

  return <AppLayout>{portalBody}</AppLayout>;
}

export default function PatientPortalPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-background flex items-center justify-center text-text-secondary">
          <Loader2 className="w-8 h-8 animate-spin text-primary" />
        </div>
      }
    >
      <PatientPortalContent />
    </Suspense>
  );
}
