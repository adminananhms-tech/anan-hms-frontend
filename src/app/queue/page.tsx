'use client';

import React, { useState, useEffect, useCallback } from 'react';
import Link from 'next/link';
import { api } from '@/services/api-client';
import {
  LoadingState,
  ErrorState,
} from '@/components/common/States';
import { Plus, X, Loader2, Check, AlertCircle, RefreshCw, Volume2, UserCheck, Stethoscope, Zap, BellRing, Play, CheckCircle2, ArrowRight } from 'lucide-react';
import { ProtectedRoute } from '@/components/common/ProtectedRoute';
import { Permission, AppointmentDetails } from '@clinic-management/types';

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

export default function QueuePage() {
  const [appointments, setAppointments] = useState<AppointmentDetails[]>([]);
  const [patients, setPatients] = useState<PatientOption[]>([]);
  const [doctors, setDoctors] = useState<DoctorOption[]>([]);
  
  const [isLoading, setIsLoading] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [hasError, setHasError] = useState(false);
  
  // Selected Filter
  const [selectedDoctorId, setSelectedDoctorId] = useState<string>('all');

  // Walk-in Check-in Drawer
  const [showDrawer, setShowDrawer] = useState(false);
  const [walkInPatientId, setWalkInPatientId] = useState('');
  const [walkInDoctorId, setWalkInDoctorId] = useState('');
  const [visitReason, setVisitReason] = useState('CHECKUP_GENERAL');
  const [notes, setNotes] = useState('');

  // Mobile column tab view selector ('all', 'waiting', 'called', 'in_consultation')
  const [mobileColumn, setMobileColumn] = useState<'all' | 'waiting' | 'called' | 'in_consultation'>('all');

  const [successMsg, setSuccessMsg] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const fetchQueue = useCallback(async () => {
    setIsLoading(true);
    setHasError(false);
    try {
      const todayStr = new Date().toISOString().split('T')[0];
      const response = await api.get<AppointmentDetails[]>('appointments', {
        params: { date: todayStr },
      });
      // Filter by checked-in status or active queue statuses
      setAppointments(response.data || []);
    } catch (err: unknown) {
      console.error('Error fetching today queue:', err);
      setHasError(true);
    } finally {
      setIsLoading(false);
    }
  }, []);

  const fetchDropdowns = useCallback(async () => {
    try {
      const patientRes = await api.get<PatientOption[]>('patients');
      setPatients(patientRes.data || []);

      const userRes = await api.get<{ id: string; firstName: string; lastName: string; role: string }[]>('users');
      const docs = userRes.data?.filter(u => u.role === 'DOCTOR') || [];
      setDoctors(docs);
      if (docs.length > 0) {
        setWalkInDoctorId(docs[0].id);
      }
    } catch (err: unknown) {
      console.error('Error loading dropdown rosters:', err);
    }
  }, []);

  useEffect(() => {
    fetchQueue();
    fetchDropdowns();
  }, [fetchQueue, fetchDropdowns]);

  // Queue actions
  const handleUpdateQueueStatus = async (id: string, newQueueStatus: string) => {
    setErrorMsg(null);
    setSuccessMsg(null);
    try {
      await api.patch(`appointments/${id}/queue`, {
        queueStatus: newQueueStatus,
      });
      setSuccessMsg(`Queue state transitioned to ${newQueueStatus}.`);
      fetchQueue();
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Queue state change failed.';
      setErrorMsg(msg);
    }
  };

  const handleUpdatePriority = async (id: string, priority: number) => {
    try {
      await api.patch(`appointments/${id}/queue`, {
        queueStatus: 'WAITING',
        priority,
      });
      setSuccessMsg(`Patient queue priority raised.`);
      fetchQueue();
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Priority change failed.';
      setErrorMsg(msg);
    }
  };

  const handleWalkInCheckIn = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!walkInPatientId || !walkInDoctorId) {
      setErrorMsg('Please select a patient and practitioner.');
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
      };

      const response = await api.post<{ tokenNumber: string }>('appointments/walk-in', {
        patientId: walkInPatientId,
        doctorId: walkInDoctorId,
        visitType: visitTypeMap[visitReason] || 'ROUTINE_CHECKUP',
        visitReason,
        chiefComplaint: notes || undefined,
        notes: notes || undefined,
      });

      setSuccessMsg(`Walk-in registered. Token: ${response.data.tokenNumber}`);
      setShowDrawer(false);
      setWalkInPatientId('');
      setVisitReason('CHECKUP_GENERAL');
      setNotes('');
      fetchQueue();
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Walk-in registration failed.';
      setErrorMsg(msg);
    } finally {
      setIsSubmitting(false);
    }
  };

  // Filter queues
  const activeQueue = appointments.filter(app => {
    const isDoctorMatch = selectedDoctorId === 'all' || app.doctorId === selectedDoctorId;
    return isDoctorMatch && app.status === 'CHECKED_IN';
  });

  const waitingQueue = activeQueue
    .filter(app => app.queueStatus === 'WAITING')
    .sort((a, b) => (b.priority || 0) - (a.priority || 0));

  const calledQueue = activeQueue.filter(app => app.queueStatus === 'CALLED');
  const inConsultationQueue = activeQueue.filter(app => app.queueStatus === 'IN_CONSULTATION');

  const getVisitReasonBadge = (app: AppointmentDetails) => {
    const reason = app.visitReason;
    const isFree = app.isFreeFollowUp;

    if (reason === 'FOLLOW_UP_POST_TX' || app.type === 'FOLLOW_UP') {
      return (
        <span className="text-[10px] font-bold text-indigo-700 dark:text-indigo-300 bg-indigo-50 dark:bg-indigo-950/50 border border-indigo-200 dark:border-indigo-800 px-1.5 py-0.5 rounded flex items-center gap-1">
          <span>🔄 Follow-Up</span>
          {isFree && <span className="text-[9px] text-emerald-600 dark:text-emerald-400 font-extrabold">(Free)</span>}
        </span>
      );
    }
    if (reason === 'EMERGENCY_TRIAGE' || (app.priority || 0) >= 2) {
      return (
        <span className="text-[10px] font-bold text-rose-700 dark:text-rose-300 bg-rose-50 dark:bg-rose-950/50 border border-rose-200 dark:border-rose-800 px-1.5 py-0.5 rounded animate-pulse">
          🚨 Emergency
        </span>
      );
    }
    if (reason === 'LAB_REPORT_REVIEW') {
      return (
        <span className="text-[10px] font-bold text-purple-700 dark:text-purple-300 bg-purple-50 dark:bg-purple-950/50 border border-purple-200 dark:border-purple-800 px-1.5 py-0.5 rounded">
          🧪 Lab Review
        </span>
      );
    }
    if (reason === 'PROCEDURE_INJECTION') {
      return (
        <span className="text-[10px] font-bold text-amber-700 dark:text-amber-300 bg-amber-50 dark:bg-amber-950/50 border border-amber-200 dark:border-amber-800 px-1.5 py-0.5 rounded">
          💉 Vaccine / Proc
        </span>
      );
    }
    if (reason === 'CHECKUP_WELLNESS') {
      return (
        <span className="text-[10px] font-bold text-emerald-700 dark:text-emerald-300 bg-emerald-50 dark:bg-emerald-950/50 border border-emerald-200 dark:border-emerald-800 px-1.5 py-0.5 rounded">
          ✨ Wellness
        </span>
      );
    }
    return (
      <span className="text-[10px] font-bold text-sky-700 dark:text-sky-300 bg-sky-50 dark:bg-sky-950/50 border border-sky-200 dark:border-sky-800 px-1.5 py-0.5 rounded">
        🩺 Checkup
      </span>
    );
  };

  return (
    <ProtectedRoute permission={Permission.APPOINTMENT_VIEW}>
      <div className="space-y-6">
        
        {/* Page Header */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h2 className="text-2xl font-bold text-text-primary tracking-tight font-sans">
              Check-in & Live Queue Management
            </h2>
            <p className="text-text-secondary text-sm">
              Manage physical patient arrivals, direct walk-ins, doctor queues, and called status.
            </p>
          </div>

          <div className="flex items-center space-x-2">
            <button
              onClick={fetchQueue}
              className="p-2 border border-border hover:bg-surface-hover rounded-lg text-text-secondary transition-colors"
              title="Refresh queue dashboard"
            >
              <RefreshCw className="w-4 h-4" />
            </button>

            <button
              onClick={() => setShowDrawer(true)}
              className="flex items-center space-x-2 px-4 py-2 bg-primary text-background hover:bg-primary-hover rounded-lg text-sm font-semibold transition-colors duration-200"
            >
              <Plus className="w-4 h-4" />
              <span>Register Walk-In</span>
            </button>
          </div>
        </div>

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

        {/* Doctor selector */}
        <div className="glass-card p-4 flex flex-col md:flex-row gap-4 items-center justify-between">
          <div className="flex items-center space-x-2">
            <Stethoscope className="w-4 h-4 text-primary" />
            <span className="text-sm font-semibold text-text-secondary">Filter by Doctor:</span>
            <select
              value={selectedDoctorId}
              onChange={(e) => setSelectedDoctorId(e.target.value)}
              className="bg-surface border border-border text-text-primary text-sm rounded-lg px-3 py-1.5 outline-none focus:border-primary"
            >
              <option value="all">All Doctors</option>
              {doctors.map(doc => (
                <option key={doc.id} value={doc.id}>
                  {`Dr. ${doc.firstName} ${doc.lastName}`}
                </option>
              ))}
            </select>
          </div>
          
          <div className="text-xs text-text-muted font-medium bg-surface/50 border border-border px-3 py-1 rounded-full">
            Today: {new Date().toLocaleDateString(undefined, { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' })}
          </div>
        </div>

        {/* Quick Call Action Banner */}
        {waitingQueue.length > 0 && !isLoading && !hasError && (
          <div className="p-4 rounded-2xl bg-gradient-to-r from-amber-500/10 via-primary/10 to-emerald-500/10 border border-primary/20 flex flex-col sm:flex-row items-center justify-between gap-4 shadow-sm backdrop-blur-sm">
            <div className="flex items-center space-x-3.5">
              <div className="w-12 h-12 rounded-xl bg-primary/20 flex items-center justify-center text-primary shadow-inner">
                <Zap className="w-6 h-6 animate-pulse text-primary" />
              </div>
              <div>
                <div className="text-xs font-bold uppercase tracking-wider text-text-muted flex items-center gap-1.5">
                  <span>Next Patient In Waiting Line</span>
                  <span className="w-2 h-2 rounded-full bg-emerald-500 animate-ping" />
                </div>
                <div className="text-base font-extrabold text-text-primary flex items-center gap-2 mt-0.5">
                  <span className="font-mono text-primary bg-primary/10 px-2.5 py-0.5 rounded-lg border border-primary/20 font-black">
                    Token {waitingQueue[0].tokenNumber}
                  </span>
                  <span>{waitingQueue[0].patient ? `${waitingQueue[0].patient.firstName} ${waitingQueue[0].patient.lastName}` : 'Walk-In Patient'}</span>
                  <span className="text-xs font-medium text-text-secondary">
                    • Dr. {waitingQueue[0].doctor?.firstName} {waitingQueue[0].doctor?.lastName}
                  </span>
                </div>
              </div>
            </div>

            <button
              onClick={() => handleUpdateQueueStatus(waitingQueue[0].id, 'CALLED')}
              className="px-6 py-3 bg-primary text-background hover:bg-primary-hover rounded-xl text-sm font-black shadow-lg shadow-primary/25 flex items-center space-x-2 transition-all transform hover:scale-[1.02] active:scale-[0.98]"
            >
              <Volume2 className="w-4 h-4" />
              <span>⚡ Call Next Patient ({waitingQueue[0].tokenNumber})</span>
            </button>
          </div>
        )}

        {/* Dynamic States */}
        {isLoading && (
          <LoadingState message="Fetching live checked-in checkin registers..." />
        )}

        {hasError && (
          <ErrorState
            title="Queue Synch Failed"
            message="Could not load the queue registry. Please check your network."
            onRetry={fetchQueue}
          />
        )}

        {/* Mobile Segmented Queue Column Tabs */}
        {!isLoading && !hasError && (
          <div className="flex lg:hidden overflow-x-auto gap-2 pb-1 table-responsive-container">
            <button
              onClick={() => setMobileColumn('all')}
              className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all whitespace-nowrap cursor-pointer ${
                mobileColumn === 'all'
                  ? 'bg-primary text-background shadow-sm'
                  : 'bg-surface hover:bg-surface-hover border border-border text-text-secondary'
              }`}
            >
              All Boards ({waitingQueue.length + calledQueue.length + inConsultationQueue.length})
            </button>
            <button
              onClick={() => setMobileColumn('waiting')}
              className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all whitespace-nowrap cursor-pointer ${
                mobileColumn === 'waiting'
                  ? 'bg-amber-500 text-black shadow-sm'
                  : 'bg-surface hover:bg-surface-hover border border-border text-text-secondary'
              }`}
            >
              Waiting ({waitingQueue.length})
            </button>
            <button
              onClick={() => setMobileColumn('called')}
              className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all whitespace-nowrap cursor-pointer ${
                mobileColumn === 'called'
                  ? 'bg-primary text-background shadow-sm'
                  : 'bg-surface hover:bg-surface-hover border border-border text-text-secondary'
              }`}
            >
              Announced ({calledQueue.length})
            </button>
            <button
              onClick={() => setMobileColumn('in_consultation')}
              className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all whitespace-nowrap cursor-pointer ${
                mobileColumn === 'in_consultation'
                  ? 'bg-success text-black shadow-sm'
                  : 'bg-surface hover:bg-surface-hover border border-border text-text-secondary'
              }`}
            >
              In Cabin ({inConsultationQueue.length})
            </button>
          </div>
        )}

        {/* Live Queue Boards Grid */}
        {!isLoading && !hasError && (
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            
            {/* COLUMN 1: WAITING */}
            <div className={`glass-card flex flex-col h-[520px] sm:h-[580px] overflow-hidden ${mobileColumn !== 'all' && mobileColumn !== 'waiting' ? 'hidden lg:flex' : 'flex'}`}>
              <div className="p-4 border-b border-border bg-surface/50 flex justify-between items-center">
                <h3 className="font-bold text-text-primary flex items-center space-x-2">
                  <span className="w-2.5 h-2.5 rounded-full bg-amber-500" />
                  <span>Waiting Queue</span>
                </h3>
                <span className="bg-amber-500/10 text-amber-500 border border-amber-500/20 text-xs px-2.5 py-0.5 rounded-full font-bold">
                  {waitingQueue.length}
                </span>
              </div>

              <div className="flex-1 overflow-y-auto p-4 space-y-3">
                {waitingQueue.length === 0 ? (
                  <div className="text-center text-xs text-text-muted py-16 flex flex-col items-center justify-center">
                    <CheckCircle2 className="w-8 h-8 text-text-muted/40 mb-2" />
                    <span>No patients waiting in queue.</span>
                  </div>
                ) : (
                  waitingQueue.map((app, idx) => (
                    <div key={app.id} className="p-3.5 bg-background border border-border rounded-xl hover:border-primary transition-all space-y-3 shadow-sm">
                      <div className="flex justify-between items-start">
                        <div>
                          <div className="flex items-center gap-2">
                            <span className="text-xs font-black text-primary px-2.5 py-0.5 bg-primary/10 rounded-lg border border-primary/20 font-mono">
                              Token {app.tokenNumber}
                            </span>
                            <span className="text-[11px] text-text-muted">#{idx + 1}</span>
                          </div>
                          <h4 className="font-bold text-sm text-text-primary mt-1.5">
                            {app.patient ? `${app.patient.firstName} ${app.patient.lastName}` : 'N/A'}
                          </h4>
                          <div className="flex flex-wrap items-center gap-1.5 mt-1">
                            <p className="text-xs text-text-secondary">Dr. {app.doctor?.firstName} {app.doctor?.lastName}</p>
                            {getVisitReasonBadge(app)}
                          </div>
                        </div>
                        {(app.priority || 0) > 0 && (
                          <span className="text-[10px] uppercase font-bold text-error bg-error/10 px-2 py-0.5 rounded border border-error/20 animate-pulse">
                            Urgent
                          </span>
                        )}
                      </div>

                      <div className="flex justify-between items-center border-t border-border/50 pt-2.5">
                        <select
                          value={app.priority || 0}
                          onChange={(e) => handleUpdatePriority(app.id, Number(e.target.value))}
                          className="bg-surface text-[11px] text-text-secondary border border-border rounded-lg px-2 py-1 outline-none"
                        >
                          <option value={0}>Standard Priority</option>
                          <option value={1}>Urgent Priority</option>
                          <option value={2}>Emergency Triage</option>
                        </select>

                        <button
                          onClick={() => handleUpdateQueueStatus(app.id, 'CALLED')}
                          className="flex items-center space-x-1 px-3 py-1.5 bg-primary text-background hover:bg-primary-hover rounded-lg text-xs font-bold transition-all shadow-sm"
                        >
                          <Volume2 className="w-3.5 h-3.5" />
                          <span>Call Patient</span>
                        </button>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>

            {/* COLUMN 2: CALLED */}
            <div className={`glass-card flex flex-col h-[520px] sm:h-[580px] overflow-hidden border-primary/30 ${mobileColumn !== 'all' && mobileColumn !== 'called' ? 'hidden lg:flex' : 'flex'}`}>
              <div className="p-4 border-b border-border bg-primary/5 flex justify-between items-center">
                <h3 className="font-bold text-text-primary flex items-center space-x-2">
                  <span className="w-2.5 h-2.5 rounded-full bg-primary animate-ping" />
                  <span>Now Calling / Announced</span>
                </h3>
                <span className="bg-primary/15 text-primary border border-primary/30 text-xs px-2.5 py-0.5 rounded-full font-bold">
                  {calledQueue.length}
                </span>
              </div>

              <div className="flex-1 overflow-y-auto p-4 space-y-3">
                {calledQueue.length === 0 ? (
                  <div className="text-center text-xs text-text-muted py-16 flex flex-col items-center justify-center">
                    <Volume2 className="w-8 h-8 text-text-muted/40 mb-2" />
                    <span>No active calling announcements.</span>
                  </div>
                ) : (
                  calledQueue.map(app => (
                    <div key={app.id} className="p-3.5 bg-primary/5 border-2 border-primary/30 rounded-xl space-y-3 shadow-md shadow-primary/5">
                      <div>
                        <div className="flex justify-between items-center">
                          <span className="text-xs font-black text-primary px-2.5 py-0.5 bg-primary/15 rounded-lg border border-primary/30 font-mono">
                            Token {app.tokenNumber}
                          </span>
                          <span className="text-[11px] text-primary font-bold flex items-center space-x-1 animate-pulse">
                            <Volume2 className="w-3.5 h-3.5" />
                            <span>Broadcasting...</span>
                          </span>
                        </div>
                        <h4 className="font-bold text-sm text-text-primary mt-1.5">
                          {app.patient ? `${app.patient.firstName} ${app.patient.lastName}` : 'N/A'}
                        </h4>
                        <div className="flex flex-wrap items-center gap-1.5 mt-1">
                          <p className="text-xs text-text-secondary">Dr. {app.doctor?.firstName} {app.doctor?.lastName}</p>
                          {getVisitReasonBadge(app)}
                        </div>
                      </div>

                      <div className="flex flex-col gap-2 pt-1 border-t border-border/50">
                        <button
                          onClick={() => handleUpdateQueueStatus(app.id, 'IN_CONSULTATION')}
                          className="w-full py-2 bg-success text-white hover:bg-success/90 rounded-lg text-xs font-bold transition-all flex items-center justify-center space-x-1.5 shadow-sm"
                        >
                          <Play className="w-3.5 h-3.5" />
                          <span>Send to Cabin (Start Consultation)</span>
                        </button>

                        <div className="flex space-x-2">
                          <button
                            onClick={() => handleUpdateQueueStatus(app.id, 'CALLED')}
                            className="flex-1 py-1.5 border border-primary text-primary hover:bg-primary/10 rounded-lg text-xs font-bold transition-all text-center flex items-center justify-center gap-1"
                            title="Ring TV Bell Chime & Re-announce"
                          >
                            <BellRing className="w-3 h-3" />
                            <span>Ring Again</span>
                          </button>
                          <button
                            onClick={() => handleUpdateQueueStatus(app.id, 'SKIPPED')}
                            className="flex-1 py-1.5 border border-error/50 text-error hover:bg-error/10 rounded-lg text-xs font-bold transition-all text-center"
                          >
                            Skip / No-Show
                          </button>
                        </div>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>

            {/* COLUMN 3: IN CONSULTATION */}
            <div className={`glass-card flex flex-col h-[520px] sm:h-[580px] overflow-hidden border-success/30 ${mobileColumn !== 'all' && mobileColumn !== 'in_consultation' ? 'hidden lg:flex' : 'flex'}`}>
              <div className="p-4 border-b border-border bg-success/5 flex justify-between items-center">
                <h3 className="font-bold text-text-primary flex items-center space-x-2">
                  <span className="w-2.5 h-2.5 rounded-full bg-success animate-pulse" />
                  <span>In Doctor Cabin</span>
                </h3>
                <span className="bg-success/15 text-success border border-success/30 text-xs px-2.5 py-0.5 rounded-full font-bold">
                  {inConsultationQueue.length}
                </span>
              </div>

              <div className="flex-1 overflow-y-auto p-4 space-y-3">
                {inConsultationQueue.length === 0 ? (
                  <div className="text-center text-xs text-text-muted py-16 flex flex-col items-center justify-center">
                    <UserCheck className="w-8 h-8 text-text-muted/40 mb-2" />
                    <span>No consultations currently in progress.</span>
                  </div>
                ) : (
                  inConsultationQueue.map(app => (
                    <div key={app.id} className="p-3.5 bg-success/5 border border-success/20 rounded-xl space-y-3 shadow-sm">
                      <div className="flex justify-between items-center">
                        <span className="text-xs font-black text-success px-2.5 py-0.5 bg-success/10 rounded-lg border border-success/20 font-mono">
                          Token {app.tokenNumber}
                        </span>
                        <span className="text-xs font-bold text-success flex items-center space-x-1">
                          <UserCheck className="w-3.5 h-3.5" />
                          <span>In Cabin</span>
                        </span>
                      </div>
                      <div>
                        <h4 className="font-bold text-sm text-text-primary">
                          {app.patient ? `${app.patient.firstName} ${app.patient.lastName}` : 'N/A'}
                        </h4>
                        <div className="flex flex-wrap items-center gap-1.5 mt-1">
                          <p className="text-xs text-text-secondary">Dr. {app.doctor?.firstName} {app.doctor?.lastName}</p>
                          {getVisitReasonBadge(app)}
                        </div>
                      </div>

                      <div className="flex flex-col gap-2 pt-2 border-t border-border/50">
                        <button
                          onClick={() => handleUpdateQueueStatus(app.id, 'COMPLETED')}
                          className="w-full py-1.5 bg-surface-hover hover:bg-surface border border-border text-text-primary rounded-lg text-xs font-bold transition-all flex items-center justify-center gap-1"
                        >
                          <CheckCircle2 className="w-3.5 h-3.5 text-success" />
                          <span>Complete Visit</span>
                        </button>
                        <Link
                          href="/consultations"
                          className="w-full py-1.5 text-center text-xs font-semibold text-primary hover:underline flex items-center justify-center gap-1"
                        >
                          <span>Open EMR Chart</span>
                          <ArrowRight className="w-3 h-3" />
                        </Link>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>

          </div>
        )}

        {/* walk-in checkin sliding drawer */}
        {showDrawer && (
          <div className="fixed inset-0 z-50 flex items-center justify-end bg-background/80 backdrop-blur-sm animate-fade-in">
            <div className="w-full max-w-md h-full bg-surface border-l border-border p-6 shadow-2xl flex flex-col justify-between overflow-y-auto">
              
              <div className="flex justify-between items-center border-b border-border pb-4">
                <div>
                  <h3 className="text-lg font-bold text-text-primary flex items-center space-x-2">
                    <UserCheck className="w-5 h-5 text-primary" />
                    <span>Register Walk-In Patient</span>
                  </h3>
                  <p className="text-xs text-text-secondary">Quick check-in and live token scheduling.</p>
                </div>
                <button 
                  onClick={() => setShowDrawer(false)}
                  className="p-1 rounded hover:bg-surface-hover text-text-secondary"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              <form onSubmit={handleWalkInCheckIn} className="space-y-4 flex-1 pt-6">
                
                {/* Select Patient */}
                <div className="space-y-1">
                  <label className="text-xs font-semibold text-text-secondary uppercase">Select Patient</label>
                  <select
                    value={walkInPatientId}
                    onChange={(e) => setWalkInPatientId(e.target.value)}
                    className="w-full bg-background border border-border focus:border-primary px-3 py-2 text-sm rounded-lg outline-none text-text-primary"
                    required
                  >
                    <option value="">-- Choose Patient Registry --</option>
                    {patients.map(p => (
                      <option key={p.id} value={p.id}>
                        {`${p.firstName} ${p.lastName} (${p.patientCode})`}
                      </option>
                    ))}
                  </select>
                </div>

                {/* Select Doctor */}
                <div className="space-y-1">
                  <label className="text-xs font-semibold text-text-secondary uppercase">Assign Doctor</label>
                  <select
                    value={walkInDoctorId}
                    onChange={(e) => setWalkInDoctorId(e.target.value)}
                    className="w-full bg-background border border-border focus:border-primary px-3 py-2 text-sm rounded-lg outline-none text-text-primary"
                    required
                  >
                    {doctors.map(d => (
                      <option key={d.id} value={d.id}>
                        {`Dr. ${d.firstName} ${d.lastName}`}
                      </option>
                    ))}
                  </select>
                </div>

                {/* Why Patient Came (Visit Purpose & Reason) */}
                <div className="space-y-1.5">
                  <label className="text-xs font-semibold text-text-secondary uppercase">
                    Why Did The Patient Come? (Visit Reason)
                  </label>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    {[
                      { id: 'CHECKUP_GENERAL', label: '🩺 General Checkup', desc: 'Routine consultation / illness' },
                      { id: 'FOLLOW_UP_POST_TX', label: '🔄 Follow-Up', desc: 'Post-treatment review' },
                      { id: 'LAB_REPORT_REVIEW', label: '🧪 Lab Report Review', desc: 'Discuss test findings' },
                      { id: 'PROCEDURE_INJECTION', label: '💉 Vaccine / Dressing', desc: 'Clinical procedure' },
                      { id: 'EMERGENCY_TRIAGE', label: '🚨 Emergency Triage', desc: 'Urgent immediate care' },
                      { id: 'CHECKUP_WELLNESS', label: '✨ Wellness Check', desc: 'Annual health package' },
                    ].map((item) => (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => setVisitReason(item.id)}
                        className={`p-2 rounded-lg border text-left transition-all cursor-pointer ${
                          visitReason === item.id
                            ? 'bg-primary/10 border-primary ring-1 ring-primary/40 text-text-primary font-bold shadow-xs'
                            : 'bg-background border-border hover:bg-surface-hover text-text-secondary font-medium'
                        }`}
                      >
                        <span className="block text-xs">{item.label}</span>
                        <span className="block text-[10px] text-text-muted mt-0.5">{item.desc}</span>
                      </button>
                    ))}
                  </div>
                </div>

                {/* Notes */}
                <div className="space-y-1">
                  <label className="text-xs font-semibold text-text-secondary uppercase">Symptoms / Chief Complaint</label>
                  <textarea
                    value={notes}
                    onChange={(e) => setNotes(e.target.value)}
                    placeholder="Short description of patient complaint..."
                    className="w-full bg-background border border-border focus:border-primary px-3 py-2 text-sm rounded-lg outline-none text-text-primary h-24 resize-none"
                  />
                </div>

                {/* Submit buttons */}
                <div className="border-t border-border pt-6 flex space-x-3 justify-end">
                  <button
                    type="button"
                    onClick={() => setShowDrawer(false)}
                    className="px-4 py-2 border border-border hover:bg-surface-hover text-sm rounded-lg font-semibold text-text-secondary"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={isSubmitting}
                    className="px-6 py-2 bg-primary text-background font-bold hover:bg-primary-hover disabled:bg-primary/50 text-sm rounded-lg transition-all flex items-center space-x-1.5"
                  >
                    {isSubmitting && <Loader2 className="w-4 h-4 animate-spin" />}
                    <span>Issue Token</span>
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
