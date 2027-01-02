'use client';

import React, { useState, useEffect, useCallback } from 'react';
import { useRouter } from 'next/navigation';
import { api } from '@/services/api-client';
import {
  LoadingState,
  EmptyState,
  ErrorState,
} from '@/components/common/States';
import {
  Search,
  Plus,
  X,
  Loader2,
  Check,
  AlertCircle,
  Calendar,
  Clock,
  User,
  Stethoscope,
  UserPlus,
  ExternalLink,
  ChevronDown,
  ChevronUp,
  CheckCircle2,
  MessageCircle,
} from 'lucide-react';
import { buildWhatsAppUrl } from '@/utils/clinical-helpers';
import { ProtectedRoute } from '@/components/common/ProtectedRoute';
import { Permission, AppointmentDetails, AvailabilitySlotResponse } from '@clinic-management/types';

interface PatientOption {
  id: string;
  firstName: string;
  lastName: string;
  patientCode: string;
}

interface DoctorOption {
  id: string;
  firstName: string;
  lastName: string;
}

export default function AppointmentsPage() {
  const router = useRouter();
  const [appointments, setAppointments] = useState<AppointmentDetails[]>([]);
  const [patients, setPatients] = useState<PatientOption[]>([]);
  const [doctors, setDoctors] = useState<DoctorOption[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [hasError, setHasError] = useState(false);
  
  // Filters
  const [filterStatus, setFilterStatus] = useState<string>('all');
  const [filterDate, setFilterDate] = useState<string>('');
  const [search, setSearch] = useState('');

  // Booking Modal
  const [showModal, setShowModal] = useState(false);
  const [selectedPatientId, setSelectedPatientId] = useState('');
  const [selectedDoctorId, setSelectedDoctorId] = useState('');
  const [selectedDate, setSelectedDate] = useState('');
  const [availableSlots, setAvailableSlots] = useState<AvailabilitySlotResponse[]>([]);
  const [isLoadingSlots, setIsLoadingSlots] = useState(false);
  const [selectedTime, setSelectedTime] = useState('');
  const [apptType, setApptType] = useState('CHECKUP_GENERAL');
  const [duration, setDuration] = useState(15);
  const [notes, setNotes] = useState('');

  // Quick Inline Patient Registration state
  const [showQuickRegister, setShowQuickRegister] = useState(false);
  const [quickFirstName, setQuickFirstName] = useState('');
  const [quickLastName, setQuickLastName] = useState('');
  const [quickPhone, setQuickPhone] = useState('');
  const [quickDob, setQuickDob] = useState('');
  const [quickGender, setQuickGender] = useState('Male');
  const [isQuickRegistering, setIsQuickRegistering] = useState(false);
  const [quickRegisterError, setQuickRegisterError] = useState<string | null>(null);

  const [successMsg, setSuccessMsg] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const fetchAppointments = useCallback(async () => {
    setIsLoading(true);
    setHasError(false);
    try {
      const params: Record<string, string> = {};
      if (filterStatus !== 'all') {
        params.status = filterStatus;
      }
      if (filterDate) {
        params.date = filterDate;
      }
      
      const response = await api.get<AppointmentDetails[]>('appointments', {
        params,
      });
      setAppointments(response.data || []);
    } catch (err: unknown) {
      console.error('Error fetching appointments:', err);
      setHasError(true);
    } finally {
      setIsLoading(false);
    }
  }, [filterStatus, filterDate]);

  const fetchRosterOptions = useCallback(async () => {
    try {
      const patientRes = await api.get<PatientOption[]>('patients');
      setPatients(patientRes.data || []);

      const userRes = await api.get<{ id: string; firstName: string; lastName: string; role: string }[]>('users');
      const docs = userRes.data?.filter(u => u.role === 'DOCTOR') || [];
      setDoctors(docs);

      if (docs.length > 0 && !selectedDoctorId) {
        setSelectedDoctorId(docs[0].id);
      }
    } catch (err: unknown) {
      console.error('Error fetching dropdown choices:', err);
    }
  }, [selectedDoctorId]);

  useEffect(() => {
    fetchAppointments();
    fetchRosterOptions();

    // Check if opened from Quick Actions (?book=true or ?action=new)
    if (typeof window !== 'undefined') {
      const searchParams = new URLSearchParams(window.location.search);
      if (searchParams.get('book') === 'true' || searchParams.get('action') === 'new') {
        setShowModal(true);
        const todayStr = new Date().toISOString().split('T')[0];
        setSelectedDate(todayStr);
      }
    }
  }, [fetchAppointments, fetchRosterOptions]);

  // Query slots when doctor or date changes
  const fetchAvailableSlots = useCallback(async () => {
    if (!selectedDoctorId || !selectedDate) {
      setAvailableSlots([]);
      return;
    }
    setIsLoadingSlots(true);
    setSelectedTime('');
    try {
      const response = await api.get<AvailabilitySlotResponse[]>('appointments/availability', {
        params: {
          doctorId: selectedDoctorId,
          date: selectedDate,
        }
      });
      setAvailableSlots(response.data || []);
    } catch (err: unknown) {
      console.error('Error fetching slot grid:', err);
      setAvailableSlots([]);
    } finally {
      setIsLoadingSlots(false);
    }
  }, [selectedDoctorId, selectedDate]);

  useEffect(() => {
    fetchAvailableSlots();
  }, [fetchAvailableSlots]);

  const handleQuickRegisterPatient = async (e: React.FormEvent) => {
    e.preventDefault();
    setQuickRegisterError(null);
    if (!quickFirstName || !quickLastName || !quickPhone || !quickDob) {
      setQuickRegisterError('Please fill all required patient fields.');
      return;
    }

    setIsQuickRegistering(true);
    try {
      const response = await api.post<{ id: string; firstName: string; lastName: string; patientCode: string }>('patients', {
        firstName: quickFirstName,
        lastName: quickLastName,
        phone: quickPhone,
        dateOfBirth: quickDob,
        gender: quickGender,
      });

      const newPat = response.data;
      if (newPat?.id) {
        // Add to local patients state and select immediately
        const newOption: PatientOption = {
          id: newPat.id,
          firstName: newPat.firstName,
          lastName: newPat.lastName,
          patientCode: newPat.patientCode || 'PAT-NEW',
        };
        setPatients((prev) => [newOption, ...prev]);
        setSelectedPatientId(newPat.id);
        setShowQuickRegister(false);
        setQuickFirstName('');
        setQuickLastName('');
        setQuickPhone('');
        setQuickDob('');
        setSuccessMsg(`Patient ${newPat.firstName} ${newPat.lastName} registered and selected for appointment.`);
      }
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Quick registration failed.';
      setQuickRegisterError(msg);
    } finally {
      setIsQuickRegistering(false);
    }
  };

  const handleCreateBooking = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedPatientId || !selectedDoctorId || !selectedDate || !selectedTime) {
      setErrorMsg('Please select a patient, practitioner, date, and available time slot.');
      return;
    }

    setErrorMsg(null);
    setSuccessMsg(null);
    setIsSubmitting(true);

    try {
      const visitTypeMap: Record<string, string> = {
        CHECKUP_GENERAL: 'ROUTINE_CHECKUP',
        CHECKUP_WELLNESS: 'ROUTINE_CHECKUP',
        FOLLOW_UP_POST_TX: 'FOLLOW_UP',
        FOLLOW_UP_CHRONIC: 'FOLLOW_UP',
        LAB_REPORT_REVIEW: 'DIAGNOSTIC_REVIEW',
        PROCEDURE_INJECTION: 'PROCEDURE_SERVICE',
        EMERGENCY_TRIAGE: 'EMERGENCY_TRIAGE',
        SECOND_OPINION: 'NEW_CONSULTATION',
      };

      const appointmentDate = new Date(`${selectedDate}T${selectedTime}:00.000Z`).toISOString();
      await api.post('appointments', {
        patientId: selectedPatientId,
        doctorId: selectedDoctorId,
        appointmentDate,
        type: apptType.startsWith('FOLLOW') ? 'FOLLOW_UP' : 'NEW_PATIENT',
        visitType: visitTypeMap[apptType] || 'ROUTINE_CHECKUP',
        visitReason: apptType,
        chiefComplaint: notes || undefined,
        duration,
        notes: notes || undefined,
      });

      setSuccessMsg('Appointment successfully booked and registered in scheduler.');
      setShowModal(false);
      
      // Reset
      setSelectedPatientId('');
      setSelectedTime('');
      setNotes('');
      
      fetchAppointments();
    } catch (err: unknown) {
      const errorMsgText = err instanceof Error ? err.message : 'Booking failed.';
      setErrorMsg(errorMsgText);
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleUpdateStatus = async (id: string, newStatus: string) => {
    setErrorMsg(null);
    setSuccessMsg(null);
    try {
      await api.patch(`appointments/${id}`, {
        status: newStatus,
      });
      setSuccessMsg(`Appointment status successfully marked as ${newStatus}.`);
      fetchAppointments();
    } catch (err: unknown) {
      const errorMsgText = err instanceof Error ? err.message : 'Status update failed.';
      setErrorMsg(errorMsgText);
    }
  };

  const getStatusStyle = (status: string) => {
    switch (status.toUpperCase()) {
      case 'CONFIRMED':
        return 'bg-primary/10 text-primary border-primary/20';
      case 'COMPLETED':
        return 'bg-success/10 text-success border-success/20';
      case 'PENDING':
        return 'bg-amber-500/10 text-amber-500 border-amber-500/20';
      case 'CANCELLED':
        return 'bg-error/10 text-error border-error/20';
      case 'NO_SHOW':
        return 'bg-text-secondary/10 text-text-secondary border-border';
      default:
        return 'bg-surface border-border text-text-muted';
    }
  };

  const getVisitReasonBadge = (app: AppointmentDetails) => {
    const reason = app.visitReason;
    const isFree = app.isFreeFollowUp;

    if (reason === 'FOLLOW_UP_POST_TX' || app.type === 'FOLLOW_UP') {
      return (
        <span className="inline-flex items-center gap-1 text-[11px] font-bold text-indigo-700 dark:text-indigo-300 bg-indigo-50 dark:bg-indigo-950/50 border border-indigo-200 dark:border-indigo-800 px-2 py-0.5 rounded-md">
          <span>🔄 Follow-Up</span>
          {isFree && <span className="text-[9px] text-emerald-600 dark:text-emerald-400 font-extrabold">(Free)</span>}
        </span>
      );
    }
    if (reason === 'EMERGENCY_TRIAGE' || app.type === 'EMERGENCY') {
      return (
        <span className="inline-flex items-center text-[11px] font-bold text-rose-700 dark:text-rose-300 bg-rose-50 dark:bg-rose-950/50 border border-rose-200 dark:border-rose-800 px-2 py-0.5 rounded-md animate-pulse">
          🚨 Emergency
        </span>
      );
    }
    if (reason === 'LAB_REPORT_REVIEW') {
      return (
        <span className="inline-flex items-center text-[11px] font-bold text-purple-700 dark:text-purple-300 bg-purple-50 dark:bg-purple-950/50 border border-purple-200 dark:border-purple-800 px-2 py-0.5 rounded-md">
          🧪 Lab Review
        </span>
      );
    }
    if (reason === 'PROCEDURE_INJECTION') {
      return (
        <span className="inline-flex items-center text-[11px] font-bold text-amber-700 dark:text-amber-300 bg-amber-50 dark:bg-amber-950/50 border border-amber-200 dark:border-amber-800 px-2 py-0.5 rounded-md">
          💉 Vaccine / Proc
        </span>
      );
    }
    if (reason === 'CHECKUP_WELLNESS') {
      return (
        <span className="inline-flex items-center text-[11px] font-bold text-emerald-700 dark:text-emerald-300 bg-emerald-50 dark:bg-emerald-950/50 border border-emerald-200 dark:border-emerald-800 px-2 py-0.5 rounded-md">
          ✨ Wellness
        </span>
      );
    }
    if (reason === 'SECOND_OPINION') {
      return (
        <span className="inline-flex items-center text-[11px] font-bold text-cyan-700 dark:text-cyan-300 bg-cyan-50 dark:bg-cyan-950/50 border border-cyan-200 dark:border-cyan-800 px-2 py-0.5 rounded-md">
          👨‍⚕️ Second Opinion
        </span>
      );
    }
    return (
      <span className="inline-flex items-center text-[11px] font-bold text-sky-700 dark:text-sky-300 bg-sky-50 dark:bg-sky-950/50 border border-sky-200 dark:border-sky-800 px-2 py-0.5 rounded-md">
        🩺 General Checkup
      </span>
    );
  };

  // Local filter for search name / notes
  const filteredAppointments = appointments.filter(app => {
    const pName = `${app.patient?.firstName || ''} ${app.patient?.lastName || ''}`.toLowerCase();
    const cleanSearch = search.toLowerCase();
    return pName.includes(cleanSearch) || app.type.toLowerCase().includes(cleanSearch);
  });

  return (
    <ProtectedRoute permission={Permission.APPOINTMENT_VIEW}>
      <div className="space-y-6">
        
        {/* Page Header */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h2 className="text-2xl font-bold text-text-primary tracking-tight font-sans">
              Appointment Scheduler
            </h2>
            <p className="text-text-secondary text-sm">
              Track consultations, scheduling requests, check-in waiting queues, and timetables.
            </p>
          </div>

          <button
            onClick={() => {
              setShowModal(true);
              if (!selectedDate) {
                setSelectedDate(new Date().toISOString().split('T')[0]);
              }
            }}
            className="flex items-center space-x-2 px-4 py-2.5 bg-primary text-background hover:bg-primary-hover rounded-lg text-sm font-semibold transition-all duration-200 shadow-md shadow-primary/10 active:scale-[0.99] self-start sm:self-center cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>Book Appointment</span>
          </button>
        </div>

        {/* Alerts Banner */}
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

        {/* Filters Area */}
        <div className="glass-card p-4 flex flex-col md:flex-row gap-4 items-center justify-between">
          <div className="relative w-full md:w-80">
            <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-text-muted pointer-events-none" />
            <input
              type="text"
              placeholder="Search patient or treatment..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full bg-surface border border-border focus:border-primary !pl-11 pr-4 py-2 text-sm rounded-lg text-text-primary outline-none transition-colors duration-150"
            />
          </div>

          <div className="flex flex-wrap items-center gap-3 w-full md:w-auto justify-end">
            <input
              type="date"
              value={filterDate}
              onChange={(e) => setFilterDate(e.target.value)}
              className="bg-surface border border-border text-text-secondary text-sm rounded-lg px-4 py-1.5 outline-none focus:border-primary"
            />

            <select
              value={filterStatus}
              onChange={(e) => setFilterStatus(e.target.value)}
              className="bg-surface border border-border text-text-secondary text-sm rounded-lg px-4 py-2 outline-none focus:border-primary transition-colors"
            >
              <option value="all">All Statuses</option>
              <option value="pending">Pending</option>
              <option value="confirmed">Confirmed</option>
              <option value="completed">Completed</option>
              <option value="cancelled">Cancelled</option>
              <option value="no_show">No Show</option>
            </select>
          </div>
        </div>

        {/* Dynamic State Rendering */}
        {isLoading && (
          <LoadingState message="Fetching clinical visit registry timetable..." />
        )}

        {hasError && (
          <ErrorState
            title="Could Not Load Appointments"
            message="We could not load appointments right now. Please try again."
            onRetry={fetchAppointments}
          />
        )}

        {!isLoading && !hasError && filteredAppointments.length === 0 && (
          <EmptyState
            title="No Bookings Found"
            message="No active medical consultations found matching search criteria."
            icon={<Calendar className="w-8 h-8 text-primary" />}
            action={
              <button
                onClick={() => {
                  setShowModal(true);
                  setSelectedDate(new Date().toISOString().split('T')[0]);
                }}
                className="flex items-center space-x-2 px-4 py-2.5 bg-primary text-background hover:bg-primary-hover rounded-md font-semibold text-sm transition-all duration-200 shadow-md"
              >
                <Plus className="w-4 h-4" />
                <span>Create First Booking</span>
              </button>
            }
          />
        )}

        {/* Appointments List Directory */}
        {!isLoading && !hasError && filteredAppointments.length > 0 && (
          <div className="glass-card overflow-hidden">
            <div className="overflow-x-auto table-responsive-container">
              <table className="w-full min-w-[700px] text-left text-sm border-collapse">
                <thead>
                  <tr className="border-b border-border text-text-secondary bg-surface/30">
                    <th className="p-4 font-semibold">Scheduled Time</th>
                    <th className="p-4 font-semibold">Patient File</th>
                    <th className="p-4 font-semibold">Practitioner</th>
                    <th className="p-4 font-semibold">Treatment Type</th>
                    <th className="p-4 font-semibold text-center">Status</th>
                    <th className="p-4 font-semibold text-right">Lifecycle Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {filteredAppointments.map((app) => {
                    const datePart = new Date(app.appointmentDate).toLocaleDateString();
                    const timePart = new Date(app.appointmentDate).toISOString().split('T')[1].substring(0, 5);

                    return (
                      <tr key={app.id} className="hover:bg-surface/20 transition-colors">
                        <td className="p-4">
                          <div className="flex flex-col">
                            <span className="font-bold text-text-primary">{datePart}</span>
                            <span className="text-xs text-primary font-semibold flex items-center space-x-1 mt-0.5">
                              <Clock className="w-3.5 h-3.5" />
                              <span>{timePart}</span>
                            </span>
                          </div>
                        </td>
                        <td className="p-4">
                          <div className="flex flex-col">
                            <span className="font-bold text-text-primary">
                              {app.patient ? `${app.patient.firstName} ${app.patient.lastName}` : 'N/A'}
                            </span>
                            <span className="text-xs font-mono text-text-secondary">
                              {app.patient?.patientCode}
                            </span>
                          </div>
                        </td>
                        <td className="p-4">
                          <span className="text-text-secondary font-medium">
                            {app.doctor ? `Dr. ${app.doctor.firstName} ${app.doctor.lastName}` : 'N/A'}
                          </span>
                        </td>
                        <td className="p-4">
                          {getVisitReasonBadge(app)}
                        </td>
                        <td className="p-4 text-center">
                          <span className={`inline-flex px-2.5 py-0.5 border text-xs font-semibold rounded-full capitalize ${getStatusStyle(app.status)}`}>
                            {app.status.toLowerCase().replace('_', ' ')}
                          </span>
                        </td>
                        <td className="p-4 text-right space-x-2">
                          {app.status === 'PENDING' && (
                            <button
                              onClick={() => handleUpdateStatus(app.id, 'CONFIRMED')}
                              className="text-xs text-primary font-bold hover:underline px-1.5 cursor-pointer"
                            >
                              Confirm
                            </button>
                          )}
                          {app.status === 'CONFIRMED' && (
                            <button
                              onClick={() => handleUpdateStatus(app.id, 'COMPLETED')}
                              className="text-xs text-success font-bold hover:underline px-1.5 cursor-pointer"
                            >
                              Complete
                            </button>
                          )}
                          {app.status !== 'CANCELLED' && app.status !== 'COMPLETED' && (
                            <>
                              <a
                                href={buildWhatsAppUrl(
                                  app.patient?.phone,
                                  `Hello ${app.patient ? `${app.patient.firstName} ${app.patient.lastName}` : ''},\nReminder: Your appointment${app.doctor ? ` with Dr. ${app.doctor.firstName} ${app.doctor.lastName}` : ''} is scheduled on ${datePart} at ${timePart}.\nPlease arrive 10 minutes early.`,
                                )}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="inline-flex items-center gap-1 text-xs text-emerald-600 font-semibold hover:underline px-1.5"
                                title="Send WhatsApp appointment reminder"
                              >
                                <MessageCircle className="w-3.5 h-3.5" />
                                <span>Remind</span>
                              </a>
                              <button
                                onClick={() => handleUpdateStatus(app.id, 'CANCELLED')}
                                className="text-xs text-error font-semibold hover:underline px-1.5 cursor-pointer"
                              >
                                Cancel
                              </button>
                              <button
                                onClick={() => handleUpdateStatus(app.id, 'NO_SHOW')}
                                className="text-xs text-text-secondary font-semibold hover:underline px-1.5 cursor-pointer"
                              >
                                No-Show
                              </button>
                            </>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* Book Appointment Modal Drawer */}
        {showModal && (
          <div className="fixed inset-0 z-50 flex items-center justify-end bg-background/80 backdrop-blur-sm animate-fade-in">
            <div className="w-full max-w-xl h-full bg-surface border-l border-border shadow-2xl flex flex-col justify-between overflow-hidden">
              
              {/* Header */}
              <div className="p-6 border-b border-border bg-surface flex justify-between items-center flex-shrink-0">
                <div className="flex items-center space-x-3">
                  <div className="p-2.5 bg-primary/10 border border-primary/20 rounded-xl text-primary">
                    <Calendar className="w-5 h-5" />
                  </div>
                  <div>
                    <h3 className="text-lg font-bold text-text-primary">
                      Book Medical Visit
                    </h3>
                    <p className="text-xs text-text-secondary">
                      Schedule consultation with live practitioner slot validation.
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
              <div className="flex-1 overflow-y-auto p-6 space-y-6">
                
                {/* 1. Patient Selection & Quick Registration Section */}
                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <label className="text-xs font-semibold text-text-secondary uppercase flex items-center space-x-1">
                      <User className="w-3.5 h-3.5 text-primary" />
                      <span>Select Patient <span className="text-error">*</span></span>
                    </label>

                    <div className="flex items-center space-x-2">
                      <button
                        type="button"
                        onClick={() => setShowQuickRegister(!showQuickRegister)}
                        className="text-xs text-primary hover:underline font-semibold flex items-center space-x-1 cursor-pointer"
                      >
                        <UserPlus className="w-3.5 h-3.5" />
                        <span>{showQuickRegister ? 'Hide Quick Register' : '+ Register New Patient'}</span>
                        {showQuickRegister ? <ChevronUp className="w-3 h-3" /> : <ChevronDown className="w-3 h-3" />}
                      </button>

                      <span className="text-text-muted text-xs">|</span>

                      <button
                        type="button"
                        onClick={() => {
                          setShowModal(false);
                          router.push('/patients?register=true');
                        }}
                        className="text-xs text-text-secondary hover:text-primary flex items-center space-x-1 transition-colors cursor-pointer"
                        title="Go to full patient registration page"
                      >
                        <span>Full Form</span>
                        <ExternalLink className="w-3 h-3" />
                      </button>
                    </div>
                  </div>

                  {/* Patient Dropdown */}
                  <select
                    value={selectedPatientId}
                    onChange={(e) => setSelectedPatientId(e.target.value)}
                    className="w-full bg-background border border-border focus:border-primary px-3.5 py-2 text-sm rounded-lg outline-none text-text-primary transition-colors"
                    required
                  >
                    <option value="">-- Select Registered Patient --</option>
                    {patients.map(p => (
                      <option key={p.id} value={p.id}>
                        {`${p.firstName} ${p.lastName} (${p.patientCode})`}
                      </option>
                    ))}
                  </select>

                  {patients.length === 0 && (
                    <div className="p-3 bg-amber-500/10 border border-amber-500/20 rounded-lg text-xs text-amber-500 flex items-center justify-between">
                      <span>No patients added yet.</span>
                      <button
                        type="button"
                        onClick={() => setShowQuickRegister(true)}
                        className="font-bold underline cursor-pointer"
                      >
                        Register Patient Now
                      </button>
                    </div>
                  )}

                  {/* Quick Patient Registration Accordion Box */}
                  {showQuickRegister && (
                    <form
                      onSubmit={handleQuickRegisterPatient}
                      className="p-4 bg-surface border border-primary/30 rounded-xl space-y-3.5 animate-fade-in"
                    >
                      <div className="flex items-center justify-between border-b border-border pb-2">
                        <span className="text-xs font-bold text-primary flex items-center space-x-1.5">
                          <UserPlus className="w-4 h-4" />
                          <span>Quick Patient Registration</span>
                        </span>
                        <span className="text-[11px] text-text-secondary">Will auto-select for this visit</span>
                      </div>

                      {quickRegisterError && (
                        <div className="p-2.5 bg-error/10 border border-error/20 rounded text-xs text-error">
                          {quickRegisterError}
                        </div>
                      )}

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        <div className="space-y-1">
                          <label className="text-[11px] font-semibold text-text-secondary uppercase">
                            First Name <span className="text-error">*</span>
                          </label>
                          <input
                            type="text"
                            placeholder="John"
                            value={quickFirstName}
                            onChange={(e) => setQuickFirstName(e.target.value)}
                            className="w-full bg-background border border-border focus:border-primary px-2.5 py-1.5 text-xs rounded outline-none text-text-primary"
                            required
                          />
                        </div>
                        <div className="space-y-1">
                          <label className="text-[11px] font-semibold text-text-secondary uppercase">
                            Last Name <span className="text-error">*</span>
                          </label>
                          <input
                            type="text"
                            placeholder="Doe"
                            value={quickLastName}
                            onChange={(e) => setQuickLastName(e.target.value)}
                            className="w-full bg-background border border-border focus:border-primary px-2.5 py-1.5 text-xs rounded outline-none text-text-primary"
                            required
                          />
                        </div>
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                        <div className="space-y-1 col-span-1">
                          <label className="text-[11px] font-semibold text-text-secondary uppercase">
                            Phone <span className="text-error">*</span>
                          </label>
                          <input
                            type="tel"
                            placeholder="+91 9876543210"
                            value={quickPhone}
                            onChange={(e) => setQuickPhone(e.target.value)}
                            className="w-full bg-background border border-border focus:border-primary px-2.5 py-1.5 text-xs rounded outline-none text-text-primary"
                            required
                          />
                        </div>

                        <div className="space-y-1 col-span-1">
                          <label className="text-[11px] font-semibold text-text-secondary uppercase">
                            DOB <span className="text-error">*</span>
                          </label>
                          <input
                            type="date"
                            value={quickDob}
                            onChange={(e) => setQuickDob(e.target.value)}
                            className="w-full bg-background border border-border focus:border-primary px-2 py-1.5 text-xs rounded outline-none text-text-primary"
                            required
                          />
                        </div>

                        <div className="space-y-1 col-span-1">
                          <label className="text-[11px] font-semibold text-text-secondary uppercase">
                            Gender
                          </label>
                          <select
                            value={quickGender}
                            onChange={(e) => setQuickGender(e.target.value)}
                            className="w-full bg-background border border-border focus:border-primary px-2 py-1.5 text-xs rounded outline-none text-text-primary"
                          >
                            <option value="Male">Male</option>
                            <option value="Female">Female</option>
                            <option value="Other">Other</option>
                          </select>
                        </div>
                      </div>

                      <div className="flex justify-end pt-1">
                        <button
                          type="submit"
                          disabled={isQuickRegistering}
                          className="px-4 py-1.5 bg-primary text-background hover:bg-primary-hover disabled:bg-primary/50 text-xs font-bold rounded transition-all flex items-center space-x-1.5 cursor-pointer shadow-sm"
                        >
                          {isQuickRegistering && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                          <span>Create & Select Patient</span>
                        </button>
                      </div>
                    </form>
                  )}
                </div>

                {/* 2. Main Booking Form Fields */}
                <form id="appointment-booking-form" onSubmit={handleCreateBooking} className="space-y-4">
                  {/* Select Practitioner */}
                  <div className="space-y-1.5">
                    <label className="text-xs font-semibold text-text-secondary uppercase flex items-center space-x-1">
                      <Stethoscope className="w-3.5 h-3.5 text-primary" />
                      <span>Select Practitioner <span className="text-error">*</span></span>
                    </label>
                    <select
                      value={selectedDoctorId}
                      onChange={(e) => setSelectedDoctorId(e.target.value)}
                      className="w-full bg-background border border-border focus:border-primary px-3.5 py-2 text-sm rounded-lg outline-none text-text-primary transition-colors"
                      required
                    >
                      {doctors.map(d => (
                        <option key={d.id} value={d.id}>
                          {`Dr. ${d.firstName} ${d.lastName}`}
                        </option>
                      ))}
                    </select>
                  </div>

                  {/* Select Date */}
                  <div className="space-y-1.5">
                    <label className="text-xs font-semibold text-text-secondary uppercase flex items-center space-x-1">
                      <Calendar className="w-3.5 h-3.5 text-primary" />
                      <span>Appointment Date <span className="text-error">*</span></span>
                    </label>
                    <input
                      type="date"
                      value={selectedDate}
                      onChange={(e) => setSelectedDate(e.target.value)}
                      min={new Date().toISOString().split('T')[0]}
                      className="w-full bg-background border border-border focus:border-primary px-3.5 py-2 text-sm rounded-lg outline-none text-text-primary transition-colors"
                      required
                    />
                  </div>

                  {/* Available Slots Grid */}
                  <div className="space-y-2">
                    <label className="text-xs font-semibold text-text-secondary uppercase flex items-center space-x-1">
                      <Clock className="w-3.5 h-3.5 text-primary" />
                      <span>Available Time Slots <span className="text-error">*</span></span>
                    </label>
                    
                    {isLoadingSlots && (
                      <div className="flex items-center space-x-2 text-xs text-text-secondary py-2">
                        <Loader2 className="w-4 h-4 animate-spin text-primary" />
                        <span>Loading practitioner availability...</span>
                      </div>
                    )}

                    {!isLoadingSlots && availableSlots.length === 0 && selectedDate && (
                      <p className="text-xs text-error bg-error/10 border border-error/20 p-3 rounded-lg">
                        Practitioner has no availability slots configured for this date.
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
                                ? 'bg-primary border-primary text-background font-bold shadow'
                                : slot.available
                                ? 'bg-surface hover:bg-surface-hover border-border text-text-primary'
                                : 'bg-surface/30 border-border/20 text-text-muted cursor-not-allowed line-through'
                            }`}
                          >
                            {slot.time}
                          </button>
                        ))}
                      </div>
                    )}
                  </div>

                  {/* Appointment Type and Duration */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div className="space-y-1.5">
                      <label className="text-xs font-semibold text-text-secondary uppercase">Why Patient Came (Visit Reason)</label>
                      <select
                        value={apptType}
                        onChange={(e) => setApptType(e.target.value)}
                        className="w-full bg-background border border-border focus:border-primary px-3.5 py-2 text-sm rounded-lg outline-none text-text-primary transition-colors"
                      >
                        <option value="CHECKUP_GENERAL">🩺 General Checkup</option>
                        <option value="FOLLOW_UP_POST_TX">🔄 Follow-Up Consultation</option>
                        <option value="CHECKUP_WELLNESS">✨ Annual Wellness / Health Check</option>
                        <option value="LAB_REPORT_REVIEW">🧪 Diagnostic Lab Report Review</option>
                        <option value="PROCEDURE_INJECTION">💉 Vaccination / Minor Procedure</option>
                        <option value="EMERGENCY_TRIAGE">🚨 Emergency Triage</option>
                        <option value="SECOND_OPINION">👨‍⚕️ Specialist Second Opinion</option>
                      </select>
                    </div>

                    <div className="space-y-1.5">
                      <label className="text-xs font-semibold text-text-secondary uppercase">Duration (mins)</label>
                      <input
                        type="number"
                        value={duration}
                        onChange={(e) => setDuration(Number(e.target.value))}
                        min={5}
                        step={5}
                        className="w-full bg-background border border-border focus:border-primary px-3.5 py-2 text-sm rounded-lg outline-none text-text-primary transition-colors"
                        required
                      />
                    </div>
                  </div>

                  {/* Notes */}
                  <div className="space-y-1.5">
                    <label className="text-xs font-semibold text-text-secondary uppercase">Visit Notes</label>
                    <textarea
                      value={notes}
                      onChange={(e) => setNotes(e.target.value)}
                      placeholder="Provide reason for visit or clinical notes..."
                      className="w-full bg-background border border-border focus:border-primary px-3.5 py-2 text-sm rounded-lg outline-none text-text-primary h-20 resize-none transition-colors"
                    />
                  </div>
                </form>
              </div>

              {/* Footer buttons */}
              <div className="p-4 border-t border-border bg-surface flex items-center justify-between flex-shrink-0">
                <button
                  type="button"
                  onClick={() => setShowModal(false)}
                  className="px-4 py-2 border border-border hover:bg-surface-hover text-sm rounded-lg font-semibold text-text-secondary transition-colors cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  form="appointment-booking-form"
                  disabled={isSubmitting}
                  className="px-6 py-2.5 bg-primary text-background font-bold hover:bg-primary-hover disabled:bg-primary/50 text-sm rounded-lg transition-all shadow-md shadow-primary/10 flex items-center space-x-2 cursor-pointer"
                >
                  {isSubmitting ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin" />
                      <span>Scheduling...</span>
                    </>
                  ) : (
                    <>
                      <Check className="w-4 h-4" />
                      <span>Confirm Booking</span>
                    </>
                  )}
                </button>
              </div>

            </div>
          </div>
        )}

      </div>
    </ProtectedRoute>
  );
}
