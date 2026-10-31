/**
 * File: page.tsx
 *
 * Purpose:
 * Nursing Workstation featuring digital Medication Administration Records (MAR),
 * Graphic TPR Vitals Trend Curves (Temp/Pulse/Resp/BP/SpO2), and SBAR Shift Handovers.
 *
 * Why this file exists:
 * Inpatient nursing safety requires strict oversight of drug administration times to eliminate
 * wrong-dose or missed-dose medication errors, provides graphical vitals curves to detect patient
 * deterioration (such as sepsis), and ensures seamless nurse communication across shift rotations.
 *
 * Important:
 * - Protected by ProtectedRoute requiring `NURSE_MAR_VIEW`.
 * - MAR Overdue Rules: Doses scheduled >45 minutes in the past without sign-off trigger urgent alerts.
 * - SBAR Integrity: Handovers require formal acknowledgment by the incoming nurse.
 *
 * Related features:
 * Inpatient (IPD) Beds, Pharmacy Dispensing, Daily Ward Rounds, Early Warning Alerts
 */

/* eslint-disable @typescript-eslint/no-explicit-any */
'use client';

import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { api } from '@/services/api-client';
import {
  MedicationScheduleDetails,
  TprVitalsDetails,
  ShiftHandoverDetails,
  Permission,
} from '@clinic-management/types';
import { LoadingState } from '@/components/common/States';
import { ProtectedRoute } from '@/components/common/ProtectedRoute';
import {
  HeartPulse,
  Clock,
  CheckCircle,
  AlertTriangle,
  Plus,
  RefreshCw,
  X,
  Activity,
  Users,
  ClipboardList,
  AlertCircle,
} from 'lucide-react';

type NursingTab = 'mar' | 'tpr' | 'handover';

export default function NursingStationPage() {
  const [activeTab, setActiveTab] = useState<NursingTab>('mar');
  const [isLoading, setIsLoading] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [toastMessage, setToastMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  // Core Data
  const [schedules, setSchedules] = useState<MedicationScheduleDetails[]>([]);
  const [handovers, setHandovers] = useState<ShiftHandoverDetails[]>([]);
  const [admissions, setAdmissions] = useState<any[]>([]);

  // TPR states
  const [selectedAdmissionId, setSelectedAdmissionId] = useState<string>('');
  const [tprHistory, setTprHistory] = useState<TprVitalsDetails[]>([]);
  const [isLoadingTpr, setIsLoadingTpr] = useState(false);

  // Filters
  const [marStatusFilter, setMarStatusFilter] = useState<'ALL' | 'PENDING' | 'OVERDUE' | 'GIVEN' | 'HELD'>('ALL');
  const [wardFilter, setWardFilter] = useState('ALL');

  // Modals
  const [showAdministerModal, setShowAdministerModal] = useState(false);
  const [selectedSchedule, setSelectedSchedule] = useState<MedicationScheduleDetails | null>(null);
  const [administerStatus, setAdministerStatus] = useState<'GIVEN' | 'MISSED' | 'REFUSED' | 'HELD'>('GIVEN');
  const [administerRemarks, setAdministerRemarks] = useState('');

  // Schedule New Dose Modal
  const [showScheduleModal, setShowScheduleModal] = useState(false);
  const [schedAdmissionId, setSchedAdmissionId] = useState('');
  const [schedMedicine, setSchedMedicine] = useState('');
  const [schedDosage, setSchedDosage] = useState('');
  const [schedRoute, setSchedRoute] = useState('ORAL');
  const [schedFrequency, setSchedFrequency] = useState('BD');
  const [schedTime, setSchedTime] = useState('');
  const [schedRemarks, setSchedRemarks] = useState('');

  // Log TPR Modal
  const [showTprModal, setShowTprModal] = useState(false);
  const [tprTemp, setTprTemp] = useState<number>(98.6);
  const [tprPulse, setTprPulse] = useState<number>(72);
  const [tprResp, setTprResp] = useState<number>(18);
  const [tprSys, setTprSys] = useState<number>(120);
  const [tprDia, setTprDia] = useState<number>(80);
  const [tprSpo2, setTprSpo2] = useState<number>(98);
  const [tprNotes, setTprNotes] = useState('');

  // Create Handover Modal
  const [showHandoverModal, setShowHandoverModal] = useState(false);
  const [hoWard, setHoWard] = useState('General Ward');
  const [hoShift, setHoShift] = useState<'MORNING' | 'EVENING' | 'NIGHT'>('MORNING');
  const [hoAlerts, setHoAlerts] = useState('');
  const [hoNotes, setHoNotes] = useState('');

  const showToast = (text: string, type: 'success' | 'error' = 'success') => {
    setToastMessage({ text, type });
    setTimeout(() => setToastMessage(null), 4000);
  };

  // Fetch initial data
  const loadData = useCallback(async () => {
    try {
      setIsLoading(true);
      const [schedRes, hoRes, admRes] = await Promise.all([
        api.get<MedicationScheduleDetails[]>('/nursing/schedules', { skipCache: true }),
        api.get<ShiftHandoverDetails[]>('/nursing/handovers', { skipCache: true }),
        api.get<any[]>('/ipd/admissions?status=ADMITTED', { skipCache: true }),
      ]);

      if (schedRes?.data) setSchedules(schedRes.data);
      if (hoRes?.data) setHandovers(hoRes.data);
      if (admRes?.data) {
        setAdmissions(admRes.data);
        if (admRes.data.length > 0 && !selectedAdmissionId) {
          setSelectedAdmissionId(admRes.data[0].id);
        }
      }
    } catch (err: any) {
      showToast(err?.message || 'Failed to load nursing station data.', 'error');
    } finally {
      setIsLoading(false);
    }
  }, [selectedAdmissionId]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  // Load TPR history when admission changes
  const loadTprHistory = useCallback(async (admissionId: string) => {
    if (!admissionId) return;
    try {
      setIsLoadingTpr(true);
      const res = await api.get<TprVitalsDetails[]>(`/nursing/tpr/${admissionId}`, { skipCache: true });
      if (res?.data) {
        setTprHistory(res.data);
      }
    } catch (err: any) {
      showToast(err?.message || 'Failed to fetch TPR history.', 'error');
    } finally {
      setIsLoadingTpr(false);
    }
  }, []);

  useEffect(() => {
    if (selectedAdmissionId) {
      loadTprHistory(selectedAdmissionId);
    }
  }, [selectedAdmissionId, loadTprHistory]);

  // KPI Statistics
  const stats = useMemo(() => {
    const totalDoses = schedules.length;
    const overdueCount = schedules.filter((s) => s.isOverdue).length;
    const givenCount = schedules.filter((s) => s.status === 'GIVEN').length;
    const pendingCount = schedules.filter((s) => s.status === 'PENDING' && !s.isOverdue).length;
    const totalPatients = new Set(schedules.map((s) => s.admissionId)).size;

    return {
      totalDoses,
      overdueCount,
      givenCount,
      pendingCount,
      totalPatients,
    };
  }, [schedules]);

  // Filtered MAR schedules
  const filteredSchedules = useMemo(() => {
    return schedules.filter((s) => {
      if (marStatusFilter === 'OVERDUE') return s.isOverdue;
      if (marStatusFilter === 'PENDING') return s.status === 'PENDING' && !s.isOverdue;
      if (marStatusFilter === 'GIVEN') return s.status === 'GIVEN';
      if (marStatusFilter === 'HELD') return s.status === 'HELD' || s.status === 'REFUSED';
      return true;
    });
  }, [schedules, marStatusFilter]);

  // Filtered Handovers
  const filteredHandovers = useMemo(() => {
    return handovers.filter((h) => {
      return wardFilter === 'ALL' || h.wardName === wardFilter;
    });
  }, [handovers, wardFilter]);

  // Handle Administer Dose Submission
  const handleAdministerSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedSchedule) return;

    try {
      setIsSubmitting(true);
      await api.post(`/nursing/schedules/${selectedSchedule.id}/administer`, {
        status: administerStatus,
        remarks: administerRemarks.trim() || undefined,
      });

      showToast(`Dose marked as ${administerStatus}.`);
      setShowAdministerModal(false);
      setSelectedSchedule(null);
      setAdministerRemarks('');
      loadData();
    } catch (err: any) {
      showToast(err?.message || 'Failed to update dose status.', 'error');
    } finally {
      setIsSubmitting(false);
    }
  };

  // Handle Schedule New Dose
  const handleScheduleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!schedAdmissionId || !schedMedicine.trim() || !schedDosage.trim() || !schedTime) {
      showToast('Patient, Medicine, Dosage, and Time are mandatory.', 'error');
      return;
    }

    try {
      setIsSubmitting(true);
      await api.post('/nursing/schedules', {
        admissionId: schedAdmissionId,
        medicineName: schedMedicine.trim(),
        dosage: schedDosage.trim(),
        route: schedRoute,
        frequency: schedFrequency,
        scheduledTime: new Date(schedTime).toISOString(),
        remarks: schedRemarks.trim() || undefined,
      });

      showToast(`Scheduled dose for ${schedMedicine}.`);
      setShowScheduleModal(false);
      setSchedMedicine('');
      setSchedDosage('');
      setSchedTime('');
      loadData();
    } catch (err: any) {
      showToast(err?.message || 'Failed to schedule dose.', 'error');
    } finally {
      setIsSubmitting(false);
    }
  };

  // Handle Log TPR Vitals
  const handleLogTprSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedAdmissionId) {
      showToast('Select an inpatient admission first.', 'error');
      return;
    }

    try {
      setIsSubmitting(true);
      await api.post('/nursing/tpr', {
        admissionId: selectedAdmissionId,
        temperatureF: Number(tprTemp),
        pulseBpm: Number(tprPulse),
        respirationRate: Number(tprResp),
        systolicBp: Number(tprSys),
        diastolicBp: Number(tprDia),
        spo2Percent: Number(tprSpo2),
        clinicalNotes: tprNotes.trim() || undefined,
      });

      showToast('Bedside TPR vitals logged successfully.');
      setShowTprModal(false);
      setTprNotes('');
      loadTprHistory(selectedAdmissionId);
    } catch (err: any) {
      showToast(err?.message || 'Failed to log vitals.', 'error');
    } finally {
      setIsSubmitting(false);
    }
  };

  // Handle Create SBAR Handover
  const handleCreateHandover = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!hoNotes.trim()) {
      showToast('Clinical handover notes are required.', 'error');
      return;
    }

    try {
      setIsSubmitting(true);
      await api.post('/nursing/handovers', {
        wardName: hoWard,
        shiftName: hoShift,
        criticalAlerts: hoAlerts.trim() || undefined,
        notes: hoNotes.trim(),
      });

      showToast('SBAR Shift Handover submitted.');
      setShowHandoverModal(false);
      setHoNotes('');
      setHoAlerts('');
      loadData();
    } catch (err: any) {
      showToast(err?.message || 'Failed to submit shift handover.', 'error');
    } finally {
      setIsSubmitting(false);
    }
  };

  // Handle Acknowledge Handover
  const handleAcknowledgeHandover = async (handoverId: string) => {
    try {
      await api.post(`/nursing/handovers/${handoverId}/acknowledge`, {});
      showToast('Shift handover acknowledged.');
      loadData();
    } catch (err: any) {
      showToast(err?.message || 'Failed to acknowledge handover.', 'error');
    }
  };

  return (
    <ProtectedRoute permission={Permission.NURSE_MAR_VIEW}>
      <div className="min-h-screen bg-slate-50/60 p-4 md:p-6 lg:p-8 space-y-6">
        {/* Toast Alert */}
        {toastMessage && (
          <div
            className={`fixed top-5 right-5 z-50 flex items-center gap-2.5 px-4 py-3 rounded-xl shadow-lg border text-sm font-medium animate-in fade-in slide-in-from-top-2 ${
              toastMessage.type === 'success'
                ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
                : 'bg-rose-50 text-rose-800 border-rose-200'
            }`}
          >
            {toastMessage.type === 'success' ? (
              <CheckCircle className="w-5 h-5 text-emerald-600" />
            ) : (
              <AlertCircle className="w-5 h-5 text-rose-600" />
            )}
            {toastMessage.text}
          </div>
        )}

        {/* Header Banner */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 bg-white p-6 rounded-2xl border border-slate-200 shadow-xs">
          <div className="flex items-center gap-3.5">
            <div className="p-3 bg-rose-50 text-rose-600 rounded-xl border border-rose-100">
              <HeartPulse className="w-7 h-7" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h1 className="text-2xl font-bold text-slate-900 tracking-tight">Nursing Station & MAR</h1>
                <span className="px-2.5 py-0.5 rounded-full text-xs font-semibold bg-rose-100 text-rose-800">
                  Bedside Active
                </span>
              </div>
              <p className="text-sm text-slate-500 mt-0.5">
                Medication administration records, graphic TPR vitals curves, and SBAR shift handovers.
              </p>
            </div>
          </div>

          <div className="flex items-center flex-wrap gap-2.5">
            <button
              onClick={loadData}
              className="inline-flex items-center gap-2 px-3.5 py-2 text-sm font-medium text-slate-700 bg-white border border-slate-200 rounded-xl hover:bg-slate-50 transition-colors"
            >
              <RefreshCw className={`w-4 h-4 ${isLoading ? 'animate-spin' : ''}`} />
              Refresh
            </button>

            <button
              onClick={() => setShowScheduleModal(true)}
              className="inline-flex items-center gap-2 px-4 py-2 text-sm font-semibold text-white bg-rose-600 hover:bg-rose-700 rounded-xl shadow-xs transition-colors"
            >
              <Plus className="w-4 h-4" />
              Schedule Dose
            </button>

            <button
              onClick={() => setShowHandoverModal(true)}
              className="inline-flex items-center gap-2 px-4 py-2 text-sm font-semibold text-indigo-700 bg-indigo-50 hover:bg-indigo-100 border border-indigo-200 rounded-xl transition-colors"
            >
              <ClipboardList className="w-4 h-4" />
              SBAR Handover
            </button>
          </div>
        </div>

        {/* Operational KPI Strip */}
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3.5">
          <div className="bg-white p-4 rounded-xl border border-slate-200">
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium text-slate-500">Scheduled Doses</span>
              <Clock className="w-4 h-4 text-slate-400" />
            </div>
            <div className="text-2xl font-bold text-slate-900 mt-2">{stats.totalDoses}</div>
            <div className="text-xs text-slate-400 mt-1">Today on ward MAR</div>
          </div>

          <div className="bg-white p-4 rounded-xl border border-slate-200">
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium text-rose-600">Overdue Doses</span>
              <AlertTriangle className="w-4 h-4 text-rose-500 animate-pulse" />
            </div>
            <div className="text-2xl font-bold text-rose-600 mt-2">{stats.overdueCount}</div>
            <div className="text-xs text-rose-500 mt-1">&gt;45 min past schedule</div>
          </div>

          <div className="bg-white p-4 rounded-xl border border-slate-200">
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium text-emerald-600">Doses Administered</span>
              <CheckCircle className="w-4 h-4 text-emerald-500" />
            </div>
            <div className="text-2xl font-bold text-emerald-600 mt-2">{stats.givenCount}</div>
            <div className="text-xs text-emerald-500 mt-1">Signed off by nurse</div>
          </div>

          <div className="bg-white p-4 rounded-xl border border-slate-200">
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium text-amber-600">Upcoming Doses</span>
              <Clock className="w-4 h-4 text-amber-500" />
            </div>
            <div className="text-2xl font-bold text-amber-600 mt-2">{stats.pendingCount}</div>
            <div className="text-xs text-amber-500 mt-1">Pending administration</div>
          </div>

          <div className="bg-white p-4 rounded-xl border border-slate-200">
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium text-slate-500">Inpatients on MAR</span>
              <Users className="w-4 h-4 text-indigo-500" />
            </div>
            <div className="text-2xl font-bold text-indigo-600 mt-2">{stats.totalPatients}</div>
            <div className="text-xs text-slate-400 mt-1">Active bed admissions</div>
          </div>
        </div>

        {/* Tab Navigation */}
        <div className="flex items-center gap-1.5 border-b border-slate-200 pb-1 overflow-x-auto whitespace-nowrap">
          <button
            onClick={() => setActiveTab('mar')}
            className={`flex items-center gap-2 px-4 py-2.5 rounded-lg text-sm font-semibold transition-colors ${
              activeTab === 'mar'
                ? 'bg-rose-600 text-white shadow-xs'
                : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
            }`}
          >
            <Clock className="w-4 h-4" />
            Digital MAR Grid ({schedules.length})
          </button>

          <button
            onClick={() => setActiveTab('tpr')}
            className={`flex items-center gap-2 px-4 py-2.5 rounded-lg text-sm font-semibold transition-colors ${
              activeTab === 'tpr'
                ? 'bg-rose-600 text-white shadow-xs'
                : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
            }`}
          >
            <Activity className="w-4 h-4" />
            Graphic TPR Vitals Curves
          </button>

          <button
            onClick={() => setActiveTab('handover')}
            className={`flex items-center gap-2 px-4 py-2.5 rounded-lg text-sm font-semibold transition-colors ${
              activeTab === 'handover'
                ? 'bg-rose-600 text-white shadow-xs'
                : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
            }`}
          >
            <ClipboardList className="w-4 h-4" />
            SBAR Shift Handovers ({handovers.length})
          </button>
        </div>

        {/* Loading Indicator */}
        {isLoading && (
          <div className="py-16">
            <LoadingState message="Loading nursing workstation data..." />
          </div>
        )}

        {/* Tab 1: Digital MAR Grid */}
        {!isLoading && activeTab === 'mar' && (
          <div className="space-y-4">
            <div className="flex flex-col sm:flex-row gap-3 items-center justify-between bg-white p-3.5 rounded-xl border border-slate-200">
              <span className="text-sm font-semibold text-slate-700">Filter Medication Administration Status</span>

              <div className="flex items-center gap-2">
                <button
                  onClick={() => setMarStatusFilter('ALL')}
                  className={`px-3 py-1.5 text-xs font-semibold rounded-lg ${
                    marStatusFilter === 'ALL'
                      ? 'bg-slate-900 text-white'
                      : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                  }`}
                >
                  All ({schedules.length})
                </button>
                <button
                  onClick={() => setMarStatusFilter('OVERDUE')}
                  className={`px-3 py-1.5 text-xs font-semibold rounded-lg ${
                    marStatusFilter === 'OVERDUE'
                      ? 'bg-rose-600 text-white'
                      : 'bg-rose-50 text-rose-700 hover:bg-rose-100'
                  }`}
                >
                  Overdue ({stats.overdueCount})
                </button>
                <button
                  onClick={() => setMarStatusFilter('PENDING')}
                  className={`px-3 py-1.5 text-xs font-semibold rounded-lg ${
                    marStatusFilter === 'PENDING'
                      ? 'bg-amber-600 text-white'
                      : 'bg-amber-50 text-amber-700 hover:bg-amber-100'
                  }`}
                >
                  Pending ({stats.pendingCount})
                </button>
                <button
                  onClick={() => setMarStatusFilter('GIVEN')}
                  className={`px-3 py-1.5 text-xs font-semibold rounded-lg ${
                    marStatusFilter === 'GIVEN'
                      ? 'bg-emerald-600 text-white'
                      : 'bg-emerald-50 text-emerald-700 hover:bg-emerald-100'
                  }`}
                >
                  Administered ({stats.givenCount})
                </button>
              </div>
            </div>

            <div className="bg-white rounded-xl border border-slate-200 overflow-hidden shadow-xs">
              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm text-slate-600">
                  <thead className="bg-slate-50 border-b border-slate-200 text-xs uppercase text-slate-500 font-semibold">
                    <tr>
                      <th className="px-5 py-3.5">Bed / Room</th>
                      <th className="px-4 py-3.5">Inpatient</th>
                      <th className="px-4 py-3.5">Medication & Dosage</th>
                      <th className="px-4 py-3.5">Route</th>
                      <th className="px-4 py-3.5">Scheduled Time</th>
                      <th className="px-4 py-3.5 text-center">Status</th>
                      <th className="px-5 py-3.5 text-right">Bedside Sign-off</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {filteredSchedules.length === 0 ? (
                      <tr>
                        <td colSpan={7} className="px-5 py-12 text-center text-slate-400">
                          No medication doses found matching filter.
                        </td>
                      </tr>
                    ) : (
                      filteredSchedules.map((s) => (
                        <tr key={s.id} className="hover:bg-slate-50/80 transition-colors">
                          <td className="px-5 py-3.5 font-bold text-slate-900">
                            {s.admission?.bed ? `Bed ${s.admission.bed.bedNumber}` : 'Daycare'}
                            <span className="block text-xs font-normal text-slate-400">
                              {s.admission?.bed?.room?.roomNumber || 'Ward'}
                            </span>
                          </td>
                          <td className="px-4 py-3.5">
                            <div className="font-semibold text-slate-900">
                              {s.admission?.patient?.firstName} {s.admission?.patient?.lastName}
                            </div>
                            <div className="text-xs text-slate-400 font-mono">
                              {s.admission?.patient?.patientCode}
                            </div>
                          </td>
                          <td className="px-4 py-3.5 font-bold text-slate-900">
                            {s.medicineName}
                            <span className="block text-xs font-normal text-slate-500 font-mono">{s.dosage}</span>
                          </td>
                          <td className="px-4 py-3.5">
                            <span className="px-2 py-0.5 rounded-md text-xs font-semibold bg-slate-100 text-slate-700">
                              {s.route}
                            </span>
                          </td>
                          <td className="px-4 py-3.5 font-medium text-slate-800">
                            {new Date(s.scheduledTime).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                            <span className="block text-xs text-slate-400">
                              {new Date(s.scheduledTime).toLocaleDateString([], { month: 'short', day: 'numeric' })}
                            </span>
                          </td>
                          <td className="px-4 py-3.5 text-center">
                            {s.isOverdue ? (
                              <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-bold bg-rose-100 text-rose-800 animate-pulse">
                                Overdue
                              </span>
                            ) : s.status === 'GIVEN' ? (
                              <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-emerald-100 text-emerald-800">
                                Given
                              </span>
                            ) : s.status === 'HELD' ? (
                              <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-amber-100 text-amber-800">
                                Held
                              </span>
                            ) : s.status === 'REFUSED' ? (
                              <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-slate-200 text-slate-800">
                                Refused
                              </span>
                            ) : (
                              <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-sky-100 text-sky-800">
                                Pending
                              </span>
                            )}
                          </td>
                          <td className="px-5 py-3.5 text-right">
                            {s.status === 'PENDING' ? (
                              <button
                                onClick={() => {
                                  setSelectedSchedule(s);
                                  setAdministerStatus('GIVEN');
                                  setShowAdministerModal(true);
                                }}
                                className="px-3.5 py-1.5 text-xs font-bold text-white bg-rose-600 hover:bg-rose-700 rounded-lg shadow-xs transition-colors"
                              >
                                Sign-Off Dose
                              </button>
                            ) : (
                              <div className="text-xs text-slate-400">
                                {s.nurse ? `By ${s.nurse.firstName}` : 'Signed'}
                              </div>
                            )}
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}

        {/* Tab 2: Graphic TPR Vitals Curves */}
        {!isLoading && activeTab === 'tpr' && (
          <div className="space-y-4">
            <div className="flex flex-col sm:flex-row gap-3 items-center justify-between bg-white p-4 rounded-xl border border-slate-200">
              <div className="flex items-center gap-3 w-full sm:w-auto">
                <span className="text-sm font-semibold text-slate-700">Select Patient / Bed:</span>
                <select
                  value={selectedAdmissionId}
                  onChange={(e) => setSelectedAdmissionId(e.target.value)}
                  className="px-3 py-2 text-sm border border-slate-200 rounded-lg bg-white font-medium text-slate-800"
                >
                  {admissions.map((adm) => (
                    <option key={adm.id} value={adm.id}>
                      {adm.patient?.firstName} {adm.patient?.lastName} — Bed {adm.bed?.bedNumber || 'N/A'}
                    </option>
                  ))}
                </select>
              </div>

              <button
                onClick={() => setShowTprModal(true)}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-white bg-rose-600 hover:bg-rose-700 rounded-lg shadow-xs transition-colors"
              >
                <Plus className="w-3.5 h-3.5" />
                Log Bedside TPR
              </button>
            </div>

            {isLoadingTpr ? (
              <div className="py-12 bg-white rounded-xl border border-slate-200 text-center">
                <LoadingState message="Extracting patient TPR curve timeseries..." />
              </div>
            ) : tprHistory.length === 0 ? (
              <div className="bg-white p-12 text-center text-slate-400 rounded-xl border border-slate-200">
                <Activity className="w-10 h-10 text-rose-500 mx-auto mb-2 opacity-50" />
                No TPR vitals recorded for this admission yet. Click &quot;Log Bedside TPR&quot; above to begin charting.
              </div>
            ) : (
              <div className="space-y-4">
                {/* Visual TPR Cards */}
                <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
                  {tprHistory.slice(-4).map((pt) => (
                    <div key={pt.id} className="bg-white p-4 rounded-xl border border-slate-200 shadow-xs space-y-3">
                      <div className="flex items-center justify-between border-b border-slate-100 pb-2">
                        <span className="text-xs font-bold text-slate-700">
                          {new Date(pt.recordedAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                        </span>
                        <span className="text-[11px] text-slate-400">
                          {new Date(pt.recordedAt).toLocaleDateString([], { month: 'short', day: 'numeric' })}
                        </span>
                      </div>

                      <div className="grid grid-cols-2 gap-2 text-xs">
                        <div className="bg-rose-50 p-2 rounded-lg border border-rose-100">
                          <span className="text-[11px] text-rose-700 block">Temp</span>
                          <span className="font-extrabold text-rose-900 text-sm">{pt.temperatureF}°F</span>
                        </div>

                        <div className="bg-teal-50 p-2 rounded-lg border border-teal-100">
                          <span className="text-[11px] text-teal-700 block">Pulse</span>
                          <span className="font-extrabold text-teal-900 text-sm">{pt.pulseBpm} BPM</span>
                        </div>

                        <div className="bg-sky-50 p-2 rounded-lg border border-sky-100">
                          <span className="text-[11px] text-sky-700 block">Resp</span>
                          <span className="font-extrabold text-sky-900 text-sm">{pt.respirationRate}/min</span>
                        </div>

                        <div className="bg-indigo-50 p-2 rounded-lg border border-indigo-100">
                          <span className="text-[11px] text-indigo-700 block">BP</span>
                          <span className="font-extrabold text-indigo-900 text-sm">
                            {pt.systolicBp}/{pt.diastolicBp}
                          </span>
                        </div>
                      </div>

                      {pt.notes && <p className="text-[11px] text-slate-500 italic mt-1">&quot;{pt.notes}&quot;</p>}
                    </div>
                  ))}
                </div>

                {/* Chronological Table */}
                <div className="bg-white rounded-xl border border-slate-200 overflow-hidden shadow-xs">
                  <div className="overflow-x-auto">
                    <table className="w-full text-left text-sm text-slate-600">
                      <thead className="bg-slate-50 border-b border-slate-200 text-xs uppercase text-slate-500 font-semibold">
                        <tr>
                          <th className="px-5 py-3.5">Timestamp</th>
                          <th className="px-4 py-3.5">Temperature (°F)</th>
                          <th className="px-4 py-3.5">Pulse (BPM)</th>
                          <th className="px-4 py-3.5">Respiration</th>
                          <th className="px-4 py-3.5">Blood Pressure</th>
                          <th className="px-4 py-3.5">SpO2 (%)</th>
                          <th className="px-5 py-3.5">Notes</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100">
                        {tprHistory.map((row) => (
                          <tr key={row.id} className="hover:bg-slate-50/80 transition-colors">
                            <td className="px-5 py-3.5 font-medium text-slate-800">
                              {new Date(row.recordedAt).toLocaleString()}
                            </td>
                            <td className="px-4 py-3.5 font-bold text-rose-700">{row.temperatureF}°F</td>
                            <td className="px-4 py-3.5 font-bold text-teal-700">{row.pulseBpm}</td>
                            <td className="px-4 py-3.5 font-bold text-sky-700">{row.respirationRate}/min</td>
                            <td className="px-4 py-3.5 font-bold text-indigo-700">
                              {row.systolicBp}/{row.diastolicBp}
                            </td>
                            <td className="px-4 py-3.5 font-bold text-emerald-700">{row.spo2Percent}%</td>
                            <td className="px-5 py-3.5 text-xs text-slate-500">{row.notes || '—'}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              </div>
            )}
          </div>
        )}

        {/* Tab 3: SBAR Shift Handovers */}
        {!isLoading && activeTab === 'handover' && (
          <div className="space-y-4">
            <div className="flex flex-col sm:flex-row gap-3 items-center justify-between bg-white p-3.5 rounded-xl border border-slate-200">
              <div className="flex items-center gap-2">
                <span className="text-sm font-semibold text-slate-700">Ward Unit:</span>
                <select
                  value={wardFilter}
                  onChange={(e) => setWardFilter(e.target.value)}
                  className="px-3 py-1.5 text-xs font-medium border border-slate-200 rounded-lg bg-white text-slate-700"
                >
                  <option value="ALL">All Wards</option>
                  <option value="General Ward">General Ward</option>
                  <option value="ICU">ICU</option>
                  <option value="Semi-Private">Semi-Private</option>
                  <option value="Maternity">Maternity</option>
                </select>
              </div>

              <button
                onClick={() => setShowHandoverModal(true)}
                className="inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-semibold text-white bg-indigo-600 hover:bg-indigo-700 rounded-lg shadow-xs transition-colors"
              >
                <Plus className="w-3.5 h-3.5" />
                New SBAR Handover
              </button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {filteredHandovers.length === 0 ? (
                <div className="col-span-full bg-white p-12 text-center text-slate-400 rounded-xl border border-slate-200">
                  No SBAR shift handover reports recorded yet for this ward.
                </div>
              ) : (
                filteredHandovers.map((h) => (
                  <div key={h.id} className="bg-white p-5 rounded-xl border border-slate-200 shadow-xs flex flex-col justify-between">
                    <div>
                      <div className="flex items-center justify-between border-b border-slate-100 pb-2.5">
                        <div className="flex items-center gap-2">
                          <span className="font-bold text-slate-900">{h.wardName}</span>
                          <span className="px-2 py-0.5 rounded-md text-xs font-bold bg-indigo-50 text-indigo-700">
                            {h.shiftName} Shift
                          </span>
                        </div>
                        <span className="text-xs text-slate-400">
                          {new Date(h.handoverDate).toLocaleDateString([], { month: 'short', day: 'numeric' })}
                        </span>
                      </div>

                      <div className="mt-3 text-xs space-y-1">
                        <div>
                          <strong className="text-slate-700">Outgoing Nurse:</strong>{' '}
                          {h.outgoingNurse?.firstName} {h.outgoingNurse?.lastName}
                        </div>
                        {h.incomingNurse && (
                          <div>
                            <strong className="text-slate-700">Acknowledged By:</strong>{' '}
                            {h.incomingNurse.firstName} {h.incomingNurse.lastName}
                          </div>
                        )}
                      </div>

                      {h.criticalAlerts && (
                        <div className="mt-3 p-2.5 bg-rose-50 border border-rose-100 rounded-lg text-xs text-rose-800">
                          <strong>Critical Alerts:</strong> {h.criticalAlerts}
                        </div>
                      )}

                      <div className="mt-3 p-3 bg-slate-50 rounded-lg border border-slate-100 text-xs text-slate-700 whitespace-pre-line">
                        {h.notes}
                      </div>
                    </div>

                    <div className="mt-4 pt-3 border-t border-slate-100 flex items-center justify-between">
                      <span
                        className={`px-2.5 py-0.5 rounded-full text-xs font-bold ${
                          h.status === 'ACKNOWLEDGED'
                            ? 'bg-emerald-100 text-emerald-800'
                            : 'bg-amber-100 text-amber-800 animate-pulse'
                        }`}
                      >
                        {h.status === 'ACKNOWLEDGED' ? 'Acknowledged' : 'Pending Acknowledgment'}
                      </span>

                      {h.status === 'SUBMITTED' && (
                        <button
                          onClick={() => handleAcknowledgeHandover(h.id)}
                          className="px-3 py-1.5 bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold rounded-lg shadow-xs transition-colors"
                        >
                          Acknowledge Handover
                        </button>
                      )}
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        )}

        {/* Modal: Administer Dose */}
        {showAdministerModal && selectedSchedule && (
          <div className="fixed inset-0 z-50 bg-slate-900/40 backdrop-blur-xs flex items-center justify-center p-4">
            <div className="bg-white rounded-2xl border border-slate-200 shadow-xl max-w-md w-full p-6 animate-in fade-in zoom-in-95">
              <div className="flex items-center justify-between pb-3 border-b border-slate-100">
                <h3 className="font-bold text-slate-900">Bedside Dose Sign-Off</h3>
                <button onClick={() => setShowAdministerModal(false)} className="text-slate-400 hover:text-slate-600">
                  <X className="w-5 h-5" />
                </button>
              </div>

              <div className="mt-3 p-3 bg-slate-50 rounded-xl border border-slate-100 text-xs space-y-1">
                <div><strong>Patient:</strong> {selectedSchedule.admission?.patient?.firstName} {selectedSchedule.admission?.patient?.lastName}</div>
                <div><strong>Bed:</strong> Bed {selectedSchedule.admission?.bed?.bedNumber}</div>
                <div><strong>Medication:</strong> {selectedSchedule.medicineName} ({selectedSchedule.dosage})</div>
                <div><strong>Route:</strong> {selectedSchedule.route}</div>
              </div>

              <form onSubmit={handleAdministerSubmit} className="mt-4 space-y-3.5 text-sm">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Administration Status *</label>
                  <select
                    value={administerStatus}
                    onChange={(e: any) => setAdministerStatus(e.target.value)}
                    className="w-full px-3 py-2 border border-slate-200 rounded-lg bg-white"
                  >
                    <option value="GIVEN">Given (Administered at Bedside)</option>
                    <option value="HELD">Held (Clinically Withheld)</option>
                    <option value="REFUSED">Refused by Patient</option>
                    <option value="MISSED">Missed</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Clinical Remarks</label>
                  <input
                    type="text"
                    placeholder="e.g. Given via peripheral cannula without reactions"
                    value={administerRemarks}
                    onChange={(e) => setAdministerRemarks(e.target.value)}
                    className="w-full px-3 py-2 border border-slate-200 rounded-lg"
                  />
                </div>

                <div className="pt-3 border-t border-slate-100 flex items-center justify-end gap-2">
                  <button
                    type="button"
                    onClick={() => setShowAdministerModal(false)}
                    className="px-4 py-2 text-sm text-slate-600 hover:bg-slate-100 rounded-lg"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={isSubmitting}
                    className="px-4 py-2 text-sm font-semibold text-white bg-rose-600 hover:bg-rose-700 rounded-lg disabled:opacity-50"
                  >
                    {isSubmitting ? 'Signing...' : 'Sign Dose'}
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}

        {/* Modal: Schedule New Dose */}
        {showScheduleModal && (
          <div className="fixed inset-0 z-50 bg-slate-900/40 backdrop-blur-xs flex items-center justify-center p-4">
            <div className="bg-white rounded-2xl border border-slate-200 shadow-xl max-w-lg w-full p-6 animate-in fade-in zoom-in-95">
              <div className="flex items-center justify-between pb-3 border-b border-slate-100">
                <h3 className="font-bold text-slate-900">Schedule Inpatient Medication (MAR)</h3>
                <button onClick={() => setShowScheduleModal(false)} className="text-slate-400 hover:text-slate-600">
                  <X className="w-5 h-5" />
                </button>
              </div>

              <form onSubmit={handleScheduleSubmit} className="mt-4 space-y-3.5 text-sm">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Inpatient Bed / Admission *</label>
                  <select
                    required
                    value={schedAdmissionId}
                    onChange={(e) => setSchedAdmissionId(e.target.value)}
                    className="w-full px-3 py-2 border border-slate-200 rounded-lg bg-white"
                  >
                    <option value="">-- Select Patient Bed --</option>
                    {admissions.map((adm) => (
                      <option key={adm.id} value={adm.id}>
                        {adm.patient?.firstName} {adm.patient?.lastName} — Bed {adm.bed?.bedNumber || 'N/A'}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">Medicine Name *</label>
                    <input
                      type="text"
                      required
                      placeholder="e.g. Ceftriaxone"
                      value={schedMedicine}
                      onChange={(e) => setSchedMedicine(e.target.value)}
                      className="w-full px-3 py-2 border border-slate-200 rounded-lg"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">Dosage *</label>
                    <input
                      type="text"
                      required
                      placeholder="e.g. 1 g IV"
                      value={schedDosage}
                      onChange={(e) => setSchedDosage(e.target.value)}
                      className="w-full px-3 py-2 border border-slate-200 rounded-lg"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-3 gap-3">
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">Route</label>
                    <select
                      value={schedRoute}
                      onChange={(e) => setSchedRoute(e.target.value)}
                      className="w-full px-3 py-2 border border-slate-200 rounded-lg bg-white"
                    >
                      <option value="ORAL">Oral</option>
                      <option value="IV">IV</option>
                      <option value="IM">IM</option>
                      <option value="SC">SC</option>
                      <option value="TOPICAL">Topical</option>
                      <option value="INHALATION">Inhalation</option>
                    </select>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">Frequency</label>
                    <select
                      value={schedFrequency}
                      onChange={(e) => setSchedFrequency(e.target.value)}
                      className="w-full px-3 py-2 border border-slate-200 rounded-lg bg-white"
                    >
                      <option value="STAT">STAT (Immediate)</option>
                      <option value="OD">OD (Once Daily)</option>
                      <option value="BD">BD (Twice Daily)</option>
                      <option value="TDS">TDS (Thrice Daily)</option>
                      <option value="QID">QID (Four times)</option>
                      <option value="SOS">SOS (As needed)</option>
                    </select>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">Scheduled Time *</label>
                    <input
                      type="datetime-local"
                      required
                      value={schedTime}
                      onChange={(e) => setSchedTime(e.target.value)}
                      className="w-full px-3 py-2 border border-slate-200 rounded-lg text-xs"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Doctor Remarks / Directives</label>
                  <input
                    type="text"
                    placeholder="e.g. Infuse over 30 mins"
                    value={schedRemarks}
                    onChange={(e) => setSchedRemarks(e.target.value)}
                    className="w-full px-3 py-2 border border-slate-200 rounded-lg"
                  />
                </div>

                <div className="pt-3 border-t border-slate-100 flex items-center justify-end gap-2">
                  <button
                    type="button"
                    onClick={() => setShowScheduleModal(false)}
                    className="px-4 py-2 text-sm text-slate-600 hover:bg-slate-100 rounded-lg"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={isSubmitting}
                    className="px-4 py-2 text-sm font-semibold text-white bg-rose-600 hover:bg-rose-700 rounded-lg disabled:opacity-50"
                  >
                    {isSubmitting ? 'Scheduling...' : 'Add to MAR'}
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}

        {/* Modal: Bedside TPR Vitals */}
        {showTprModal && (
          <div className="fixed inset-0 z-50 bg-slate-900/40 backdrop-blur-xs flex items-center justify-center p-4">
            <div className="bg-white rounded-2xl border border-slate-200 shadow-xl max-w-lg w-full p-6 animate-in fade-in zoom-in-95">
              <div className="flex items-center justify-between pb-3 border-b border-slate-100">
                <h3 className="font-bold text-slate-900">Record Bedside TPR Vitals</h3>
                <button onClick={() => setShowTprModal(false)} className="text-slate-400 hover:text-slate-600">
                  <X className="w-5 h-5" />
                </button>
              </div>

              <form onSubmit={handleLogTprSubmit} className="mt-4 space-y-3.5 text-sm">
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">Temperature (°F) *</label>
                    <input
                      type="number"
                      step="0.1"
                      required
                      value={tprTemp}
                      onChange={(e) => setTprTemp(Number(e.target.value))}
                      className="w-full px-3 py-2 border border-slate-200 rounded-lg font-bold text-rose-700"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">Heart Rate (Pulse BPM) *</label>
                    <input
                      type="number"
                      required
                      value={tprPulse}
                      onChange={(e) => setTprPulse(Number(e.target.value))}
                      className="w-full px-3 py-2 border border-slate-200 rounded-lg font-bold text-teal-700"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-3 gap-3">
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">Resp Rate (/min) *</label>
                    <input
                      type="number"
                      required
                      value={tprResp}
                      onChange={(e) => setTprResp(Number(e.target.value))}
                      className="w-full px-3 py-2 border border-slate-200 rounded-lg font-bold text-sky-700"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">Systolic BP *</label>
                    <input
                      type="number"
                      required
                      value={tprSys}
                      onChange={(e) => setTprSys(Number(e.target.value))}
                      className="w-full px-3 py-2 border border-slate-200 rounded-lg font-bold"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">Diastolic BP *</label>
                    <input
                      type="number"
                      required
                      value={tprDia}
                      onChange={(e) => setTprDia(Number(e.target.value))}
                      className="w-full px-3 py-2 border border-slate-200 rounded-lg font-bold"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">SpO2 Blood Oxygen %</label>
                  <input
                    type="number"
                    min="50"
                    max="100"
                    value={tprSpo2}
                    onChange={(e) => setTprSpo2(Number(e.target.value))}
                    className="w-full px-3 py-2 border border-slate-200 rounded-lg font-bold text-emerald-700"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Clinical Observation Notes</label>
                  <input
                    type="text"
                    placeholder="e.g. Afebrile, breathing comfortably on room air"
                    value={tprNotes}
                    onChange={(e) => setTprNotes(e.target.value)}
                    className="w-full px-3 py-2 border border-slate-200 rounded-lg"
                  />
                </div>

                <div className="pt-3 border-t border-slate-100 flex items-center justify-end gap-2">
                  <button
                    type="button"
                    onClick={() => setShowTprModal(false)}
                    className="px-4 py-2 text-sm text-slate-600 hover:bg-slate-100 rounded-lg"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={isSubmitting}
                    className="px-4 py-2 text-sm font-semibold text-white bg-rose-600 hover:bg-rose-700 rounded-lg disabled:opacity-50"
                  >
                    {isSubmitting ? 'Logging...' : 'Save Vitals'}
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}

        {/* Modal: New SBAR Shift Handover */}
        {showHandoverModal && (
          <div className="fixed inset-0 z-50 bg-slate-900/40 backdrop-blur-xs flex items-center justify-center p-4">
            <div className="bg-white rounded-2xl border border-slate-200 shadow-xl max-w-lg w-full p-6 animate-in fade-in zoom-in-95">
              <div className="flex items-center justify-between pb-3 border-b border-slate-100">
                <h3 className="font-bold text-slate-900">New SBAR Shift Handover</h3>
                <button onClick={() => setShowHandoverModal(false)} className="text-slate-400 hover:text-slate-600">
                  <X className="w-5 h-5" />
                </button>
              </div>

              <form onSubmit={handleCreateHandover} className="mt-4 space-y-3.5 text-sm">
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">Ward Name *</label>
                    <select
                      value={hoWard}
                      onChange={(e) => setHoWard(e.target.value)}
                      className="w-full px-3 py-2 border border-slate-200 rounded-lg bg-white"
                    >
                      <option value="General Ward">General Ward</option>
                      <option value="ICU">ICU</option>
                      <option value="Semi-Private">Semi-Private</option>
                      <option value="Maternity">Maternity</option>
                    </select>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">Shift Name *</label>
                    <select
                      value={hoShift}
                      onChange={(e: any) => setHoShift(e.target.value)}
                      className="w-full px-3 py-2 border border-slate-200 rounded-lg bg-white"
                    >
                      <option value="MORNING">Morning Shift</option>
                      <option value="EVENING">Evening Shift</option>
                      <option value="NIGHT">Night Shift</option>
                    </select>
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-rose-700 mb-1">Critical Alerts & Urgent Follow-ups</label>
                  <input
                    type="text"
                    placeholder="e.g. Bed 4 repeat potassium at 16:00, Bed 2 post-op dressing check"
                    value={hoAlerts}
                    onChange={(e) => setHoAlerts(e.target.value)}
                    className="w-full px-3 py-2 border border-rose-200 bg-rose-50/50 rounded-lg text-rose-900 font-medium"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">SBAR Clinical Notes *</label>
                  <textarea
                    rows={4}
                    required
                    placeholder="Situation: Ward status...
Background: High-risk admissions...
Assessment: Patient stability & pending labs...
Recommendation: Night orders & medication..."
                    value={hoNotes}
                    onChange={(e) => setHoNotes(e.target.value)}
                    className="w-full px-3 py-2 border border-slate-200 rounded-lg font-mono text-xs"
                  />
                </div>

                <div className="pt-3 border-t border-slate-100 flex items-center justify-end gap-2">
                  <button
                    type="button"
                    onClick={() => setShowHandoverModal(false)}
                    className="px-4 py-2 text-sm text-slate-600 hover:bg-slate-100 rounded-lg"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={isSubmitting}
                    className="px-4 py-2 text-sm font-semibold text-white bg-indigo-600 hover:bg-indigo-700 rounded-lg disabled:opacity-50"
                  >
                    {isSubmitting ? 'Submitting...' : 'Submit Handover'}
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
