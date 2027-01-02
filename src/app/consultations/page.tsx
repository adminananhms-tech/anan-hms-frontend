'use client';

import React, { useState, useEffect, useCallback } from 'react';
import { api } from '@/services/api-client';
import { Loader2, Check, AlertCircle, RefreshCw, Clipboard, FileText, Heart, Activity, CheckSquare, Plus, Trash2, ShieldAlert } from 'lucide-react';
import { ProtectedRoute } from '@/components/common/ProtectedRoute';
import { Permission, AppointmentDetails, ConsultationDetails, TimelineEvent } from '@clinic-management/types';
import {
  INDIAN_COMMON_MEDICINES,
  RX_TEMPLATES,
  calculateBmi,
} from '@/utils/clinical-helpers';

export default function ConsultationsRoomPage() {
  const [appointments, setAppointments] = useState<AppointmentDetails[]>([]);
  const [activeConsultation, setActiveConsultation] = useState<ConsultationDetails | null>(null);
  const [patientHistory, setPatientHistory] = useState<TimelineEvent[]>([]);
  const [currentUser, setCurrentUser] = useState<{ id: string; firstName: string; lastName: string; role: string } | null>(null);

  const [isLoading, setIsLoading] = useState(true);
  const [isLoadingHistory, setIsLoadingHistory] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [isCompleting, setIsCompleting] = useState(false);
  
  // UI Tabs
  const [activeTab, setActiveTab] = useState<'history' | 'vitals' | 'diagnosis' | 'prescription' | 'complete'>('vitals');

  // EHR Wizard Forms State
  const [complaint, setComplaint] = useState('');
  const [symptoms, setSymptoms] = useState('');
  const [history, setHistory] = useState('');
  
  // Vitals
  const [temp, setTemp] = useState('');
  const [bp, setBp] = useState('');
  const [pulse, setPulse] = useState('');
  const [weight, setWeight] = useState('');
  const [height, setHeight] = useState('');
  const [spo2, setSpo2] = useState('');

  // Diagnosis
  const [exam, setExam] = useState('');
  const [primaryDiag, setPrimaryDiag] = useState('');
  const [notes, setNotes] = useState('');

  // Prescriptions
  const [prescription, setPrescription] = useState<Array<{
    medicineName: string;
    strength: string;
    dosage: string;
    frequency: string;
    duration: string;
    instructions: string;
    beforeAfterFood: string;
    quantity: number;
  }>>([]);
  const [medName, setMedName] = useState('');
  const [medStrength, setMedStrength] = useState('');
  const [medDosage, setMedDosage] = useState('');
  const [medFreq, setMedFreq] = useState('');
  const [medDuration, setMedDuration] = useState('');
  const [medInstructions, setMedInstructions] = useState('');
  const [medFood, setMedFood] = useState('After food');
  const [medQty, setMedQty] = useState(1);

  // Lab Orders
  const [labOrders, setLabOrders] = useState<Array<{ testName: string; instructions: string }>>([]);
  const [labTest, setLabTest] = useState('');
  const [labInstructions, setLabInstructions] = useState('');

  // Follow-up
  const [followUpDate, setFollowUpDate] = useState('');
  const [followUpNotes, setFollowUpNotes] = useState('');

  const [doctors, setDoctors] = useState<Array<{ id: string; firstName: string; lastName: string }>>([]);
  const [selectedDoctorId, setSelectedDoctorId] = useState<string>('all');

  const [successMsg, setSuccessMsg] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const fetchSessionUser = useCallback(async () => {
    try {
      const response = await api.get<{ id: string; firstName: string; lastName: string; role: string }>('auth/me');
      setCurrentUser(response.data);
      if (response.data.role === 'DOCTOR') {
        setSelectedDoctorId(response.data.id);
      } else if (response.data.role === 'CLINIC_ADMIN' || response.data.role === 'SUPER_ADMIN') {
        const userRes = await api.get<Array<{ id: string; firstName: string; lastName: string; role: string }>>('users');
        const docs = userRes.data?.filter(u => u.role === 'DOCTOR') || [];
        setDoctors(docs);
      }
    } catch (err) {
      console.error('Error fetching session user:', err);
    }
  }, []);

  const fetchDoctorQueue = useCallback(async () => {
    if (!currentUser) return;
    const isDoctor = currentUser.role === 'DOCTOR';
    const isAdmin = currentUser.role === 'CLINIC_ADMIN' || currentUser.role === 'SUPER_ADMIN';
    if (!isDoctor && !isAdmin) return;

    setIsLoading(true);
    try {
      const todayStr = new Date().toISOString().split('T')[0];
      const params: Record<string, string> = { date: todayStr };
      if (isDoctor) {
        params.doctorId = currentUser.id;
      } else if (isAdmin && selectedDoctorId && selectedDoctorId !== 'all') {
        params.doctorId = selectedDoctorId;
      }

      const response = await api.get<AppointmentDetails[]>('appointments', { params });
      // Filter list of checked in appointments
      const checkedIn = response.data?.filter(a => a.status === 'CHECKED_IN') || [];
      setAppointments(checkedIn);
    } catch (err) {
      console.error('Error loading queue:', err);
    } finally {
      setIsLoading(false);
    }
  }, [currentUser, selectedDoctorId]);

  useEffect(() => {
    fetchSessionUser();
  }, [fetchSessionUser]);

  useEffect(() => {
    if (currentUser) {
      fetchDoctorQueue();
    }
  }, [currentUser, fetchDoctorQueue]);

  // Fetch patient previous consultations / timeline history
  const fetchPatientMedicalHistory = useCallback(async (pId: string) => {
    setIsLoadingHistory(true);
    try {
      const res = await api.get<TimelineEvent[]>(`patients/${pId}/timeline`);
      setPatientHistory(res.data || []);
    } catch (err) {
      console.error('Error fetching patient history:', err);
    } finally {
      setIsLoadingHistory(false);
    }
  }, []);

  // Set local state variables when active consultation is loaded
  const syncConsultationState = (c: ConsultationDetails) => {
    setComplaint(c.chiefComplaint || '');
    setSymptoms(c.symptoms || '');
    setHistory(c.history || '');
    
    const vit = c.vitals as Record<string, string> | null | undefined;
    setTemp(vit?.temperature || '');
    setBp(vit?.bp || '');
    setPulse(vit?.pulse || '');
    setWeight(vit?.weight || '');
    setHeight(vit?.height || '');
    setSpo2(vit?.spo2 || '');

    setExam(c.examination || '');
    const diag = c.diagnosis as Record<string, unknown> | null | undefined;
    setPrimaryDiag((diag?.primary as string) || '');
    setNotes(c.notes || '');

    setPrescription((c.prescription as Array<{
      medicineName: string;
      strength: string;
      dosage: string;
      frequency: string;
      duration: string;
      instructions: string;
      beforeAfterFood: string;
      quantity: number;
    }>) || []);
    setLabOrders((c.labOrders as Array<{ testName: string; instructions: string }>) || []);
    
    const fup = c.followUp as Record<string, string> | null | undefined;
    setFollowUpDate(fup?.date || '');
    setFollowUpNotes(fup?.notes || '');
  };

  const handleStartConsultation = async (appt: AppointmentDetails) => {
    setErrorMsg(null);
    setSuccessMsg(null);
    try {
      const response = await api.post<ConsultationDetails>('consultations', {
        patientId: appt.patientId,
        appointmentId: appt.id,
      });
      setActiveConsultation(response.data);
      syncConsultationState(response.data);
      fetchPatientMedicalHistory(appt.patientId);
      
      // Update local appointments list immediately
      fetchDoctorQueue();
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Failed to start consultation.';
      setErrorMsg(msg);
    }
  };

  const handleSaveProgress = async () => {
    if (!activeConsultation) return;
    setIsSaving(true);
    setErrorMsg(null);
    setSuccessMsg(null);

    try {
      const payload = {
        chiefComplaint: complaint,
        symptoms,
        history,
        vitals: {
          temperature: temp,
          bp,
          pulse,
          weight,
          height,
          spo2,
        },
        examination: exam,
        diagnosis: {
          primary: primaryDiag,
          secondary: [],
        },
        prescription,
        labOrders,
        followUp: {
          date: followUpDate,
          notes: followUpNotes,
        },
        notes,
      };

      const res = await api.patch<ConsultationDetails>(`consultations/${activeConsultation.id}`, payload);
      setActiveConsultation(res.data);
      setSuccessMsg('Progress saved successfully.');
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Save failed.';
      setErrorMsg(msg);
    } finally {
      setIsSaving(false);
    }
  };

  const handleFinalizeConsultation = async () => {
    if (!activeConsultation) return;
    setIsCompleting(true);
    setErrorMsg(null);
    setSuccessMsg(null);

    try {
      // 1. Save first
      const payload = {
        chiefComplaint: complaint,
        symptoms,
        history,
        vitals: {
          temperature: temp,
          bp,
          pulse,
          weight,
          height,
          spo2,
        },
        examination: exam,
        diagnosis: {
          primary: primaryDiag,
          secondary: [],
        },
        prescription,
        labOrders,
        followUp: {
          date: followUpDate,
          notes: followUpNotes,
        },
        notes,
      };

      await api.patch(`consultations/${activeConsultation.id}`, payload);

      // 2. Finalize
      await api.post(`consultations/${activeConsultation.id}/complete`, {});

      setSuccessMsg('Consultation finalized and closed.');
      setActiveConsultation(null);
      
      // Clear forms
      setComplaint('');
      setSymptoms('');
      setHistory('');
      setTemp('');
      setBp('');
      setPulse('');
      setWeight('');
      setHeight('');
      setSpo2('');
      setExam('');
      setPrimaryDiag('');
      setNotes('');
      setPrescription([]);
      setLabOrders([]);
      setFollowUpDate('');
      setFollowUpNotes('');

      fetchDoctorQueue();
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Finalization failed.';
      setErrorMsg(msg);
    } finally {
      setIsCompleting(false);
    }
  };

  const bmiResult = calculateBmi(weight, height);

  // Auto-fill fields when doctor picks a known everyday Indian medicine
  const handleMedNameChange = (val: string) => {
    setMedName(val);
    const match = INDIAN_COMMON_MEDICINES.find(
      (m) => m.medicineName.toLowerCase() === val.trim().toLowerCase(),
    );
    if (match) {
      setMedStrength(match.strength);
      setMedDosage(match.dosage);
      setMedFreq(match.frequency);
      setMedDuration(match.duration);
      setMedFood(match.beforeAfterFood);
      setMedQty(match.quantity);
      if (match.instructions) setMedInstructions(match.instructions);
    }
  };

  // Apply a one-click OPD starter template (appends medicines and fills diagnosis if empty)
  const handleApplyRxTemplate = (templateId: string) => {
    const template = RX_TEMPLATES.find((t) => t.id === templateId);
    if (!template) return;
    if (!primaryDiag.trim()) {
      setPrimaryDiag(template.primaryDiagnosis);
    }
    if (!notes.trim() && template.notes) {
      setNotes(template.notes);
    }
    setPrescription((prev) => [
      ...prev,
      ...template.medicines.map((m) => ({ ...m, instructions: m.instructions || '' })),
    ]);
    setSuccessMsg(`Applied "${template.label}" template — please review dosages before finalizing.`);
  };

  // Add prescription item
  const handleAddMedicine = () => {
    if (!medName || !medDosage) return;
    setPrescription([
      ...prescription,
      {
        medicineName: medName,
        strength: medStrength,
        dosage: medDosage,
        frequency: medFreq,
        duration: medDuration,
        instructions: medInstructions,
        beforeAfterFood: medFood,
        quantity: Number(medQty) || 1,
      },
    ]);
    setMedName('');
    setMedStrength('');
    setMedDosage('');
    setMedFreq('');
    setMedDuration('');
    setMedInstructions('');
    setMedFood('After food');
    setMedQty(1);
  };

  const handleRemoveMedicine = (idx: number) => {
    setPrescription(prescription.filter((_, i) => i !== idx));
  };

  // Add lab order item
  const handleAddLab = () => {
    if (!labTest) return;
    setLabOrders([
      ...labOrders,
      { testName: labTest, instructions: labInstructions },
    ]);
    setLabTest('');
    setLabInstructions('');
  };

  const handleRemoveLab = (idx: number) => {
    setLabOrders(labOrders.filter((_, i) => i !== idx));
  };

  if (
    currentUser &&
    currentUser.role !== 'DOCTOR' &&
    currentUser.role !== 'CLINIC_ADMIN' &&
    currentUser.role !== 'SUPER_ADMIN'
  ) {
    return (
      <ProtectedRoute permission={Permission.CONSULTATION_CREATE}>
        <div className="p-12 text-center space-y-3">
          <ShieldAlert className="w-12 h-12 text-error mx-auto" />
          <h3 className="text-lg font-bold text-text-primary">Practitioners & Administrators Space Only</h3>
          <p className="text-text-secondary text-sm">
            Only registered doctors and clinic administrators are permitted to access consultation queue charts.
          </p>
        </div>
      </ProtectedRoute>
    );
  }

  // Find current and next patients in queue
  const waitingAppts = appointments.filter(a => a.queueStatus === 'WAITING' || a.queueStatus === 'CALLED');

  return (
    <ProtectedRoute permission={Permission.CONSULTATION_CREATE}>
      <div className="flex flex-col xl:flex-row gap-6 h-auto xl:h-[calc(100vh-140px)] min-h-0 xl:min-h-[600px] overflow-visible xl:overflow-hidden">
        
        {/* LEFT COLUMN: Queue Directory Sidebar */}
        <div className="w-full xl:w-80 flex flex-col glass-card shrink-0 max-h-[350px] xl:max-h-none">
          <div className="p-4 border-b border-border bg-surface/30 space-y-2.5">
            <div className="flex justify-between items-center">
              <div>
                <h3 className="font-bold text-text-primary flex items-center gap-1.5">
                  Clinic Queue
                  {(currentUser?.role === 'CLINIC_ADMIN' || currentUser?.role === 'SUPER_ADMIN') && (
                    <span className="text-[10px] bg-primary/10 text-primary border border-primary/20 px-1.5 py-0.5 rounded font-semibold">
                      Admin Oversight
                    </span>
                  )}
                </h3>
                <p className="text-xs text-text-muted">Today&apos;s active arrivals</p>
              </div>
              <button
                onClick={fetchDoctorQueue}
                className="p-1.5 border border-border hover:bg-surface-hover rounded text-text-secondary transition-colors"
                title="Refresh Queue"
              >
                <RefreshCw className="w-3.5 h-3.5" />
              </button>
            </div>

            {/* Admin Doctor Selector Dropdown */}
            {(currentUser?.role === 'CLINIC_ADMIN' || currentUser?.role === 'SUPER_ADMIN') && (
              <div className="space-y-1">
                <label className="text-[10px] font-semibold text-text-muted uppercase tracking-wider">
                  Filter by Practitioner
                </label>
                <select
                  value={selectedDoctorId}
                  onChange={(e) => setSelectedDoctorId(e.target.value)}
                  className="w-full text-xs bg-background border border-border rounded-md px-2.5 py-1.5 text-text-primary focus:outline-none focus:border-primary cursor-pointer"
                >
                  <option value="all">🏥 All Clinic Doctors ({doctors.length})</option>
                  {doctors.map((doc) => (
                    <option key={doc.id} value={doc.id}>
                      Dr. {doc.firstName} {doc.lastName}
                    </option>
                  ))}
                </select>
              </div>
            )}
          </div>

          <div className="flex-1 overflow-y-auto p-4 space-y-4">
            
            {/* Current Active Consultation */}
            <div className="space-y-2">
              <h4 className="text-xs font-bold text-text-secondary uppercase">Current Consultation</h4>
              {activeConsultation ? (
                <div className="p-3 bg-success/15 border border-success/20 rounded-lg space-y-2">
                  <div className="flex justify-between items-center">
                    <span className="text-[10px] font-bold text-success uppercase bg-success/25 border border-success/30 px-2 py-0.5 rounded-full">
                      Active
                    </span>
                    <span className="text-[10px] text-text-secondary">Token {activeConsultation.appointmentId ? 'Checked-In' : 'Direct'}</span>
                  </div>
                  <h5 className="font-bold text-sm text-text-primary">
                    {activeConsultation.patient ? `${activeConsultation.patient.firstName} ${activeConsultation.patient.lastName}` : 'N/A'}
                  </h5>
                </div>
              ) : (
                <div className="p-4 border border-dashed border-border rounded-lg text-center text-xs text-text-muted">
                  No active session.
                </div>
              )}
            </div>

            {/* Waiting Queue List */}
            <div className="space-y-2 flex-1">
              <h4 className="text-xs font-bold text-text-secondary uppercase">Waiting Room ({waitingAppts.length})</h4>
              
              {isLoading && (
                <div className="flex items-center space-x-2 text-xs text-text-muted py-6">
                  <Loader2 className="w-4 h-4 animate-spin text-primary" />
                  <span>Syncing queues...</span>
                </div>
              )}

              {!isLoading && waitingAppts.length === 0 && (
                <p className="text-xs text-text-muted py-6 text-center">No waiting list patients today.</p>
              )}

              {!isLoading && waitingAppts.map(appt => (
                <div key={appt.id} className="p-3 bg-background border border-border hover:border-primary transition-all rounded-lg space-y-2.5">
                  <div className="flex justify-between items-start">
                    <div>
                      <span className="text-[10px] font-bold text-primary px-2 py-0.5 bg-primary/10 rounded-full border border-primary/20">
                        Token {appt.tokenNumber}
                      </span>
                      <h5 className="font-bold text-sm text-text-primary mt-1">
                        {appt.patient ? `${appt.patient.firstName} ${appt.patient.lastName}` : 'N/A'}
                      </h5>
                      <span className="text-[10px] text-text-muted capitalize">{appt.type.toLowerCase().replace('_', ' ')}</span>
                    </div>
                    {appt.queueStatus === 'CALLED' && (
                      <span className="text-[9px] uppercase font-bold text-amber-500 bg-amber-500/10 px-1.5 py-0.5 rounded border border-amber-500/20">
                        Called
                      </span>
                    )}
                  </div>

                  <button
                    onClick={() => handleStartConsultation(appt)}
                    disabled={activeConsultation !== null}
                    className="w-full py-1.5 text-center text-xs font-bold bg-primary text-background hover:bg-primary-hover disabled:bg-primary/40 rounded transition-all"
                  >
                    Start Consultation
                  </button>
                </div>
              ))}
            </div>

          </div>
        </div>

        {/* RIGHT COLUMN: Electronic Medical Records EHR charting Room */}
        <div className="flex-1 flex flex-col glass-card h-full overflow-hidden">
          
          {!activeConsultation ? (
            <div className="flex-1 flex items-center justify-center p-6 text-center">
              <div className="max-w-sm space-y-3">
                <Clipboard className="w-12 h-12 text-primary/40 mx-auto" />
                <h3 className="text-lg font-bold text-text-primary">EHR Clinical Desk</h3>
                <p className="text-text-secondary text-sm">
                  Select a checked-in patient from the live queue waiting list on the left to begin documentation charting.
                </p>
              </div>
            </div>
          ) : (
            <div className="flex-1 flex flex-col overflow-hidden justify-between">
              
              {/* Patient header info */}
              <div className="p-4 border-b border-border bg-surface/30 flex flex-col sm:flex-row justify-between sm:items-center gap-4">
                <div>
                  <h3 className="font-bold text-text-primary text-lg flex items-center space-x-2">
                    <span>{`${activeConsultation.patient?.firstName} ${activeConsultation.patient?.lastName}`}</span>
                    <span className="text-xs font-mono font-normal text-text-secondary">({activeConsultation.patient?.patientCode})</span>
                  </h3>
                  <p className="text-xs text-text-secondary">
                    Consultation started at {new Date(activeConsultation.createdAt).toLocaleTimeString()}
                  </p>
                </div>

                <div className="flex space-x-2">
                  <button
                    onClick={handleSaveProgress}
                    disabled={isSaving}
                    className="flex items-center space-x-1.5 px-4 py-1.5 border border-border hover:bg-surface-hover text-text-secondary text-sm font-semibold rounded-lg transition-all"
                  >
                    {isSaving && <Loader2 className="w-4 h-4 animate-spin text-primary" />}
                    <span>Save Draft</span>
                  </button>
                  <button
                    onClick={handleFinalizeConsultation}
                    disabled={isCompleting}
                    className="flex items-center space-x-1.5 px-5 py-1.5 bg-success text-background hover:bg-success/90 text-sm font-bold rounded-lg transition-all"
                  >
                    {isCompleting && <Loader2 className="w-4 h-4 animate-spin" />}
                    <span>Complete Visit</span>
                  </button>
                </div>
              </div>

              {/* Error and Success alerts */}
              {(successMsg || errorMsg) && (
                <div className="px-6 py-3 border-b border-border bg-surface/10 space-y-2">
                  {successMsg && (
                    <div className="text-xs text-success bg-success/15 border border-success/20 p-2 rounded flex items-center space-x-1.5">
                      <Check className="w-4 h-4" />
                      <span>{successMsg}</span>
                    </div>
                  )}
                  {errorMsg && (
                    <div className="text-xs text-error bg-error/10 border border-error/20 p-2 rounded flex items-center space-x-1.5">
                      <AlertCircle className="w-4 h-4" />
                      <span>{errorMsg}</span>
                    </div>
                  )}
                </div>
              )}

              {/* Navigation Tabs */}
              <div className="border-b border-border bg-surface/20 flex overflow-x-auto">
                <button
                  onClick={() => setActiveTab('vitals')}
                  className={`px-5 py-3 text-xs font-bold border-b-2 flex items-center space-x-1.5 shrink-0 ${
                    activeTab === 'vitals' ? 'border-primary text-primary' : 'border-transparent text-text-secondary'
                  }`}
                >
                  <Heart className="w-4 h-4" />
                  <span>Vitals & Symptoms</span>
                </button>
                <button
                  onClick={() => setActiveTab('diagnosis')}
                  className={`px-5 py-3 text-xs font-bold border-b-2 flex items-center space-x-1.5 shrink-0 ${
                    activeTab === 'diagnosis' ? 'border-primary text-primary' : 'border-transparent text-text-secondary'
                  }`}
                >
                  <Activity className="w-4 h-4" />
                  <span>Clinical Charts</span>
                </button>
                <button
                  onClick={() => setActiveTab('prescription')}
                  className={`px-5 py-3 text-xs font-bold border-b-2 flex items-center space-x-1.5 shrink-0 ${
                    activeTab === 'prescription' ? 'border-primary text-primary' : 'border-transparent text-text-secondary'
                  }`}
                >
                  <FileText className="w-4 h-4" />
                  <span>PrescriptionPad & Labs</span>
                </button>
                <button
                  onClick={() => setActiveTab('complete')}
                  className={`px-5 py-3 text-xs font-bold border-b-2 flex items-center space-x-1.5 shrink-0 ${
                    activeTab === 'complete' ? 'border-primary text-primary' : 'border-transparent text-text-secondary'
                  }`}
                >
                  <CheckSquare className="w-4 h-4" />
                  <span>Follow-Up & Finalize</span>
                </button>
                <button
                  onClick={() => setActiveTab('history')}
                  className={`px-5 py-3 text-xs font-bold border-b-2 flex items-center space-x-1.5 shrink-0 ${
                    activeTab === 'history' ? 'border-primary text-primary' : 'border-transparent text-text-secondary'
                  }`}
                >
                  <Clipboard className="w-4 h-4" />
                  <span>Patient Medical History</span>
                </button>
              </div>

              {/* EHR Tab Contents */}
              <div className="flex-1 overflow-y-auto p-6 bg-background/50">
                
                {/* VITALS & SYMPTOMS TAB */}
                {activeTab === 'vitals' && (
                  <div className="space-y-6 max-w-2xl">
                    
                    {/* Chief complaints */}
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <div className="space-y-1.5">
                        <label className="text-xs font-semibold text-text-secondary uppercase">Chief Complaint</label>
                        <input
                          type="text"
                          value={complaint}
                          onChange={(e) => setComplaint(e.target.value)}
                          placeholder="e.g. Cough, runny nose, low grade fever"
                          className="w-full bg-background border border-border focus:border-primary px-3 py-2 text-sm rounded-lg outline-none text-text-primary"
                        />
                      </div>
                      <div className="space-y-1.5">
                        <label className="text-xs font-semibold text-text-secondary uppercase">Associated Symptoms</label>
                        <input
                          type="text"
                          value={symptoms}
                          onChange={(e) => setSymptoms(e.target.value)}
                          placeholder="e.g. Chest congestion, fatigue"
                          className="w-full bg-background border border-border focus:border-primary px-3 py-2 text-sm rounded-lg outline-none text-text-primary"
                        />
                      </div>
                    </div>

                    {/* Vitals metrics */}
                    <div className="space-y-3">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <h4 className="text-xs font-bold text-text-secondary uppercase tracking-wider flex items-center space-x-1">
                          <Heart className="w-3.5 h-3.5 text-primary" />
                          <span>Physiological Vitals</span>
                        </h4>
                        {bmiResult && (
                          <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-primary/10 text-primary border border-primary/20">
                            <span>BMI: {bmiResult.value}</span>
                            <span className="opacity-75">({bmiResult.category})</span>
                          </span>
                        )}
                      </div>
                      <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-6 gap-3">
                        <div className="space-y-1 bg-surface/50 border border-border p-2.5 rounded-lg">
                          {/* WHY: Uses °F to match printed prescription sheet and standard Indian clinic thermometers */}
                          <label className="text-[10px] font-bold text-text-secondary uppercase">Temp (°F)</label>
                          <input
                            type="text"
                            value={temp}
                            onChange={(e) => setTemp(e.target.value)}
                            placeholder="98.6"
                            className="w-full bg-transparent text-sm font-bold text-text-primary border-none outline-none focus:ring-0"
                          />
                        </div>
                        <div className="space-y-1 bg-surface/50 border border-border p-2.5 rounded-lg">
                          <label className="text-[10px] font-bold text-text-secondary uppercase">BP (mmHg)</label>
                          <input
                            type="text"
                            value={bp}
                            onChange={(e) => setBp(e.target.value)}
                            placeholder="120/80"
                            className="w-full bg-transparent text-sm font-bold text-text-primary border-none outline-none focus:ring-0"
                          />
                        </div>
                        <div className="space-y-1 bg-surface/50 border border-border p-2.5 rounded-lg">
                          <label className="text-[10px] font-bold text-text-secondary uppercase">Pulse (bpm)</label>
                          <input
                            type="text"
                            value={pulse}
                            onChange={(e) => setPulse(e.target.value)}
                            placeholder="72"
                            className="w-full bg-transparent text-sm font-bold text-text-primary border-none outline-none focus:ring-0"
                          />
                        </div>
                        <div className="space-y-1 bg-surface/50 border border-border p-2.5 rounded-lg">
                          <label className="text-[10px] font-bold text-text-secondary uppercase">SpO2 (%)</label>
                          <input
                            type="text"
                            value={spo2}
                            onChange={(e) => setSpo2(e.target.value)}
                            placeholder="98"
                            className="w-full bg-transparent text-sm font-bold text-text-primary border-none outline-none focus:ring-0"
                          />
                        </div>
                        <div className="space-y-1 bg-surface/50 border border-border p-2.5 rounded-lg">
                          <label className="text-[10px] font-bold text-text-secondary uppercase">Weight (kg)</label>
                          <input
                            type="text"
                            value={weight}
                            onChange={(e) => setWeight(e.target.value)}
                            placeholder="70"
                            className="w-full bg-transparent text-sm font-bold text-text-primary border-none outline-none focus:ring-0"
                          />
                        </div>
                        <div className="space-y-1 bg-surface/50 border border-border p-2.5 rounded-lg">
                          <label className="text-[10px] font-bold text-text-secondary uppercase">Height (cm)</label>
                          <input
                            type="text"
                            value={height}
                            onChange={(e) => setHeight(e.target.value)}
                            placeholder="175"
                            className="w-full bg-transparent text-sm font-bold text-text-primary border-none outline-none focus:ring-0"
                          />
                        </div>
                      </div>
                    </div>

                    {/* Medical history */}
                    <div className="space-y-1.5">
                      <label className="text-xs font-semibold text-text-secondary uppercase">Relevant Medical History Notes</label>
                      <textarea
                        value={history}
                        onChange={(e) => setHistory(e.target.value)}
                        placeholder="e.g. Diabetic, hypertensive, allergic to penicillin"
                        className="w-full bg-background border border-border focus:border-primary px-3 py-2 text-sm rounded-lg outline-none text-text-primary h-28 resize-none"
                      />
                    </div>
                  </div>
                )}

                {/* CLINICAL CHARTS / DIAGNOSIS TAB */}
                {activeTab === 'diagnosis' && (
                  <div className="space-y-6 max-w-2xl">
                    <div className="space-y-1.5">
                      <label className="text-xs font-semibold text-text-secondary uppercase">Physical/Clinical Examination Notes</label>
                      <textarea
                        value={exam}
                        onChange={(e) => setExam(e.target.value)}
                        placeholder="Describe findings from stethoscope check, throat inspection, abdominal palpitations..."
                        className="w-full bg-background border border-border focus:border-primary px-3 py-2 text-sm rounded-lg outline-none text-text-primary h-28 resize-none"
                      />
                    </div>

                    <div className="space-y-1.5 col-span-1">
                      <label className="text-xs font-semibold text-text-secondary uppercase">Primary Diagnosis (ICD Code / Description)</label>
                      <input
                        type="text"
                        value={primaryDiag}
                        onChange={(e) => setPrimaryDiag(e.target.value)}
                        placeholder="e.g. Acute Bronchitis (J20.9)"
                        className="w-full bg-background border border-border focus:border-primary px-3 py-2 text-sm rounded-lg outline-none text-text-primary font-semibold"
                      />
                    </div>

                    <div className="space-y-1.5">
                      <label className="text-xs font-semibold text-text-secondary uppercase">Additional Treatment/Consultation Notes</label>
                      <textarea
                        value={notes}
                        onChange={(e) => setNotes(e.target.value)}
                        placeholder="Any extra instructions, rest recommendations, lifestyle advisory..."
                        className="w-full bg-background border border-border focus:border-primary px-3 py-2 text-sm rounded-lg outline-none text-text-primary h-24 resize-none"
                      />
                    </div>
                  </div>
                )}

                {/* PRESCRIPTION PAD & LABS TAB */}
                {activeTab === 'prescription' && (
                  <div className="space-y-8">
                    
                    {/* Prescription section */}
                    <div className="space-y-4">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <h4 className="text-xs font-bold text-text-secondary uppercase tracking-wider">Electronic Prescription Pad</h4>
                        <div className="flex flex-wrap items-center gap-1.5">
                          <span className="text-[10px] text-text-muted font-semibold">Quick Templates:</span>
                          {RX_TEMPLATES.map((tpl) => (
                            <button
                              key={tpl.id}
                              type="button"
                              onClick={() => handleApplyRxTemplate(tpl.id)}
                              className="px-2.5 py-1 rounded-full text-[11px] font-semibold bg-primary/10 text-primary border border-primary/20 hover:bg-primary hover:text-white transition-colors cursor-pointer"
                            >
                              + {tpl.label}
                            </button>
                          ))}
                        </div>
                      </div>
                      
                      {/* Inputs row */}
                      <div className="grid grid-cols-2 md:grid-cols-4 gap-3 bg-surface/30 p-3 rounded-lg border border-border">
                        <input
                          type="text"
                          list="indian-common-medicines"
                          placeholder="Medicine Name (type or pick)"
                          value={medName}
                          onChange={(e) => handleMedNameChange(e.target.value)}
                          className="bg-background border border-border text-xs px-2.5 py-1.5 rounded outline-none focus:border-primary md:col-span-2 text-text-primary"
                        />
                        <datalist id="indian-common-medicines">
                          {INDIAN_COMMON_MEDICINES.map((m) => (
                            <option key={m.medicineName} value={m.medicineName} />
                          ))}
                        </datalist>
                        <input
                          type="text"
                          placeholder="Strength (e.g. 500 mg)"
                          value={medStrength}
                          onChange={(e) => setMedStrength(e.target.value)}
                          className="bg-background border border-border text-xs px-2.5 py-1.5 rounded outline-none focus:border-primary text-text-primary"
                        />
                        <input
                          type="text"
                          placeholder="Dosage (e.g. 1 Tab)"
                          value={medDosage}
                          onChange={(e) => setMedDosage(e.target.value)}
                          className="bg-background border border-border text-xs px-2.5 py-1.5 rounded outline-none focus:border-primary text-text-primary"
                        />
                        <input
                          type="text"
                          placeholder="Frequency (e.g. 1-0-1)"
                          value={medFreq}
                          onChange={(e) => setMedFreq(e.target.value)}
                          className="bg-background border border-border text-xs px-2.5 py-1.5 rounded outline-none focus:border-primary text-text-primary"
                        />
                        <input
                          type="text"
                          placeholder="Duration (e.g. 5 Days)"
                          value={medDuration}
                          onChange={(e) => setMedDuration(e.target.value)}
                          className="bg-background border border-border text-xs px-2.5 py-1.5 rounded outline-none focus:border-primary text-text-primary"
                        />
                        <select
                          value={medFood}
                          onChange={(e) => setMedFood(e.target.value)}
                          className="bg-background border border-border text-xs px-2.5 py-1.5 rounded outline-none focus:border-primary text-text-primary"
                        >
                          <option value="After food">After food</option>
                          <option value="Before food">Before food</option>
                          <option value="With food">With food</option>
                          <option value="No preference">No preference</option>
                        </select>
                        <div className="flex items-center space-x-2">
                          <span className="text-xxs text-text-secondary uppercase whitespace-nowrap">Qty:</span>
                          <input
                            type="number"
                            min="1"
                            value={medQty}
                            onChange={(e) => setMedQty(Number(e.target.value) || 1)}
                            className="w-full bg-background border border-border text-xs px-2.5 py-1.5 rounded outline-none focus:border-primary text-text-primary"
                          />
                        </div>
                        <input
                          type="text"
                          placeholder="Instructions (e.g. Take with warm water)"
                          value={medInstructions}
                          onChange={(e) => setMedInstructions(e.target.value)}
                          className="bg-background border border-border text-xs px-2.5 py-1.5 rounded outline-none focus:border-primary md:col-span-2 text-text-primary"
                        />
                        <button
                          type="button"
                          onClick={handleAddMedicine}
                          className="col-span-2 md:col-span-4 py-1.5 bg-primary text-background font-bold hover:bg-primary-hover rounded text-xs transition-colors flex items-center justify-center space-x-1"
                        >
                          <Plus className="w-3.5 h-3.5" />
                          <span>Add Medicine to Rx</span>
                        </button>
                      </div>

                      {/* Items table */}
                      {prescription.length > 0 && (
                        <div className="border border-border rounded-lg overflow-hidden bg-background animate-fade-in">
                          <div className="overflow-x-auto table-responsive-container">
                            <table className="w-full text-left text-xs min-w-[650px]">
                            <thead>
                              <tr className="border-b border-border bg-surface text-text-secondary font-semibold">
                                <th className="p-2">Medicine Name</th>
                                <th className="p-2">Strength</th>
                                <th className="p-2">Dosage</th>
                                <th className="p-2">Frequency</th>
                                <th className="p-2">Duration</th>
                                <th className="p-2">Food relation</th>
                                <th className="p-2">Qty</th>
                                <th className="p-2">Instructions</th>
                                <th className="p-2 text-right">Delete</th>
                              </tr>
                            </thead>
                            <tbody className="divide-y divide-border">
                              {prescription.map((m, idx) => (
                                <tr key={idx} className="text-text-primary hover:bg-surface/30">
                                  <td className="p-2 font-bold">{m.medicineName}</td>
                                  <td className="p-2">{m.strength}</td>
                                  <td className="p-2">{m.dosage}</td>
                                  <td className="p-2">{m.frequency}</td>
                                  <td className="p-2">{m.duration}</td>
                                  <td className="p-2">{m.beforeAfterFood}</td>
                                  <td className="p-2">{m.quantity}</td>
                                  <td className="p-2 italic text-text-muted">{m.instructions || '-'}</td>
                                  <td className="p-2 text-right">
                                    <button onClick={() => handleRemoveMedicine(idx)} className="text-error hover:text-error/80 p-1">
                                      <Trash2 className="w-3.5 h-3.5" />
                                    </button>
                                  </td>
                                </tr>
                              ))}
                            </tbody>
                          </table>
                          </div>
                        </div>
                      )}
                    </div>

                    {/* Labs orders section */}
                    <div className="space-y-4">
                      <h4 className="text-xs font-bold text-text-secondary uppercase tracking-wider">Required Lab Diagnostics</h4>
                      
                      <div className="grid grid-cols-1 md:grid-cols-3 gap-3 bg-surface/30 p-3 rounded-lg border border-border">
                        <input
                          type="text"
                          placeholder="Diagnostic Test (e.g. CBC, Lipid Profile)"
                          value={labTest}
                          onChange={(e) => setLabTest(e.target.value)}
                          className="bg-background border border-border text-xs px-2.5 py-1.5 rounded outline-none focus:border-primary text-text-primary"
                        />
                        <input
                          type="text"
                          placeholder="Special Instructions (e.g. Fasting required)"
                          value={labInstructions}
                          onChange={(e) => setLabInstructions(e.target.value)}
                          className="bg-background border border-border text-xs px-2.5 py-1.5 rounded outline-none focus:border-primary md:col-span-2 text-text-primary"
                        />
                        <button
                          type="button"
                          onClick={handleAddLab}
                          className="md:col-span-3 py-1.5 bg-primary text-background font-bold hover:bg-primary-hover rounded text-xs transition-colors flex items-center justify-center space-x-1"
                        >
                          <Plus className="w-3.5 h-3.5" />
                          <span>Request Lab Test</span>
                        </button>
                      </div>

                      {labOrders.length > 0 && (
                        <div className="border border-border rounded-lg overflow-hidden bg-background">
                          <table className="w-full text-left text-xs">
                            <thead>
                              <tr className="border-b border-border bg-surface text-text-secondary font-semibold">
                                <th className="p-2">Lab Test</th>
                                <th className="p-2">Instructions</th>
                                <th className="p-2 text-right">Delete</th>
                              </tr>
                            </thead>
                            <tbody className="divide-y divide-border">
                              {labOrders.map((l, idx) => (
                                <tr key={idx} className="text-text-primary">
                                  <td className="p-2 font-bold">{l.testName}</td>
                                  <td className="p-2">{l.instructions}</td>
                                  <td className="p-2 text-right">
                                    <button onClick={() => handleRemoveLab(idx)} className="text-error hover:text-error/80 p-1">
                                      <Trash2 className="w-3.5 h-3.5" />
                                    </button>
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

                {/* FOLLOW UP & FINALIZE TAB */}
                {activeTab === 'complete' && (
                  <div className="space-y-6 max-w-2xl">
                    <div className="space-y-3 bg-surface/30 p-4 border border-border rounded-lg">
                      <h4 className="text-xs font-bold text-text-secondary uppercase">Follow-Up Booking</h4>
                      
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                        <div className="space-y-1.5">
                          <label className="text-[10px] font-bold text-text-secondary uppercase">Recommended Follow-up Date</label>
                          <input
                            type="date"
                            value={followUpDate}
                            onChange={(e) => setFollowUpDate(e.target.value)}
                            min={new Date().toISOString().split('T')[0]}
                            className="w-full bg-background border border-border focus:border-primary px-3 py-1.5 text-xs rounded outline-none text-text-primary"
                          />
                        </div>
                        <div className="space-y-1.5">
                          <label className="text-[10px] font-bold text-text-secondary uppercase">Follow-up Notes / Targets</label>
                          <input
                            type="text"
                            value={followUpNotes}
                            onChange={(e) => setFollowUpNotes(e.target.value)}
                            placeholder="e.g. Review vitals levels, stitch removal"
                            className="w-full bg-background border border-border focus:border-primary px-3 py-1.5 text-xs rounded outline-none text-text-primary"
                          />
                        </div>
                      </div>
                    </div>

                    <div className="bg-primary/5 p-4 border border-primary/10 rounded-lg space-y-2">
                      <h4 className="text-sm font-bold text-text-primary">Ready to Finalize Consultation?</h4>
                      <p className="text-xs text-text-secondary">
                        Finalizing compiles the vitals history, issues the prescription pad, schedules follow-ups, and logs the clinical summary event to the patient timeline profile. This action completes the active check-in session.
                      </p>
                    </div>
                  </div>
                )}

                {/* PATIENT HISTORY TIMELINE TAB */}
                {activeTab === 'history' && (
                  <div className="space-y-6">
                    <h4 className="text-xs font-bold text-text-secondary uppercase tracking-wider">Chronological Patient File Timeline</h4>
                    
                    {isLoadingHistory ? (
                      <div className="flex items-center space-x-2 text-xs text-text-muted py-6">
                        <Loader2 className="w-4 h-4 animate-spin text-primary" />
                        <span>Aggregating timeline logs...</span>
                      </div>
                    ) : patientHistory.length === 0 ? (
                      <p className="text-xs text-text-muted py-6">No previous visit records found for this patient.</p>
                    ) : (
                      <div className="relative border-l-2 border-border pl-6 space-y-6 ml-3">
                        {patientHistory.map(evt => (
                          <div key={evt.id} className="relative">
                            <span className="absolute -left-9 top-1 w-5 h-5 rounded-full border border-border bg-surface flex items-center justify-center">
                              <Clipboard className="w-3 h-3 text-primary" />
                            </span>
                            <div className="text-xs text-text-secondary">{new Date(evt.eventDate).toLocaleDateString()}</div>
                            <h5 className="font-bold text-sm text-text-primary mt-0.5 capitalize">{evt.category}</h5>
                            <p className="text-xs text-text-secondary mt-1">{evt.description}</p>
                            {Boolean(evt.details) && (
                              <pre className="text-[10px] bg-surface border border-border p-2 rounded mt-1.5 max-h-32 overflow-y-auto text-text-secondary font-mono">
                                {JSON.stringify(evt.details, null, 2)}
                              </pre>
                            )}
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                )}

              </div>
            </div>
          )}

        </div>

      </div>
    </ProtectedRoute>
  );
}
