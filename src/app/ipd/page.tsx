'use client';

import React, { useState, useEffect, useCallback } from 'react';
import { api } from '@/services/api-client';
import {
  RoomDetails,
  BedDetails,
  AdmissionDetails,
  PatientDetails,
} from '@clinic-management/types';
import { LoadingState } from '@/components/common/States';
import { ProtectedRoute } from '@/components/common/ProtectedRoute';
import {
  Bed as BedIcon,
  Plus,
  X,
  Search,
  Check,
  Loader2,
  AlertCircle,
  CheckCircle,
  RefreshCw,
  Activity,
  UserCheck,
  Stethoscope,
  ClipboardList,
  Building2,
  Layers,
  Wrench,
  LogOut,
} from 'lucide-react';

export default function IpdManagementPage() {
  const [activeTab, setActiveTab] = useState<'matrix' | 'admissions' | 'rooms'>('matrix');
  const [rooms, setRooms] = useState<RoomDetails[]>([]);
  const [beds, setBeds] = useState<BedDetails[]>([]);
  const [admissions, setAdmissions] = useState<AdmissionDetails[]>([]);
  const [patients, setPatients] = useState<PatientDetails[]>([]);
  const [doctors, setDoctors] = useState<Array<{ id: string; firstName: string; lastName: string }>>([]);

  const [isLoading, setIsLoading] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [filterRoomType, setFilterRoomType] = useState<string>('all');
  const [searchQuery, setSearchQuery] = useState<string>('');

  // Modals state
  const [showAdmitModal, setShowAdmitModal] = useState(false);
  const [showRoomModal, setShowRoomModal] = useState(false);
  const [showBedModal, setShowBedModal] = useState(false);
  const [showChartModal, setShowChartModal] = useState(false);
  const [showDischargeModal, setShowDischargeModal] = useState(false);

  // Admit form state
  const [admitPatientId, setAdmitPatientId] = useState('');
  const [admitDoctorId, setAdmitDoctorId] = useState('');
  const [admitBedId, setAdmitBedId] = useState('');
  const [admitReason, setAdmitReason] = useState('');
  const [admitNotes, setAdmitNotes] = useState('');

  // Room / Bed form state
  const [roomNumber, setRoomNumber] = useState('');
  const [roomType, setRoomType] = useState('GENERAL_WARD');
  const [roomPrice, setRoomPrice] = useState<number>(100);
  const [roomFloor, setRoomFloor] = useState('1st Floor');
  const [roomCapacity, setRoomCapacity] = useState<number>(4);
  const [targetRoomId, setTargetRoomId] = useState('');
  const [newBedNumber, setNewBedNumber] = useState('');

  // Selected admission for chart / discharge
  const [selectedAdmission, setSelectedAdmission] = useState<AdmissionDetails | null>(null);

  // Inpatient Daily Log form
  const [logType, setLogType] = useState<'DOCTOR_ROUND' | 'NURSING_NOTE' | 'MEDICATION' | 'PROCEDURE'>('DOCTOR_ROUND');
  const [logNotes, setLogNotes] = useState('');
  const [logCharges, setLogCharges] = useState<number>(0);
  const [logBp, setLogBp] = useState('');
  const [logPulse, setLogPulse] = useState('');
  const [logTemp, setLogTemp] = useState('');
  const [logSpo2, setLogSpo2] = useState('');

  // Discharge form state
  const [dischargeDiagnosis, setDischargeDiagnosis] = useState('');
  const [dischargeTreatment, setDischargeTreatment] = useState('');
  const [dischargeMeds, setDischargeMeds] = useState('');
  const [dischargeFollowUp, setDischargeFollowUp] = useState('');

  const [successMsg, setSuccessMsg] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const fetchData = useCallback(async () => {
    setIsLoading(true);
    try {
      const [roomsRes, bedsRes, admissionsRes, patientsRes, usersRes] = await Promise.all([
        api.get<RoomDetails[]>('ipd/rooms'),
        api.get<BedDetails[]>('ipd/beds'),
        api.get<AdmissionDetails[]>('ipd/admissions'),
        api.get<PatientDetails[]>('patients'),
        api.get<Array<{ id: string; firstName: string; lastName: string; role: string }>>('users'),
      ]);

      setRooms(roomsRes.data || []);
      setBeds(bedsRes.data || []);
      setAdmissions(admissionsRes.data || []);
      setPatients(patientsRes.data || []);
      
      const docList = (usersRes.data || []).filter(u => u.role === 'DOCTOR' || u.role === 'SUPER_ADMIN' || u.role === 'CLINIC_ADMIN');
      setDoctors(docList);
    } catch (err) {
      console.error('Error fetching IPD data:', err);
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  // Handle Room Creation
  const handleCreateRoom = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!roomNumber || roomPrice <= 0) {
      setErrorMsg('Please specify room number and valid daily price.');
      return;
    }

    setIsSubmitting(true);
    setErrorMsg(null);
    setSuccessMsg(null);
    try {
      await api.post('ipd/rooms', {
        roomNumber,
        roomType,
        pricePerDay: Number(roomPrice),
        floor: roomFloor,
        capacity: Number(roomCapacity),
      });

      setSuccessMsg(`Room "${roomNumber}" configured successfully.`);
      setShowRoomModal(false);
      setRoomNumber('');
      setRoomPrice(100);
      fetchData();
    } catch (err: unknown) {
      const error = err as { response?: { data?: { message?: string } } };
      setErrorMsg(error.response?.data?.message || 'Failed to create room.');
    } finally {
      setIsSubmitting(false);
    }
  };

  // Handle Bed Creation
  const handleCreateBed = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!targetRoomId || !newBedNumber) {
      setErrorMsg('Please select a room and bed number.');
      return;
    }

    setIsSubmitting(true);
    setErrorMsg(null);
    setSuccessMsg(null);
    try {
      await api.post('ipd/beds', {
        roomId: targetRoomId,
        bedNumber: newBedNumber,
      });

      setSuccessMsg(`Bed "${newBedNumber}" added to room.`);
      setShowBedModal(false);
      setNewBedNumber('');
      setTargetRoomId('');
      fetchData();
    } catch (err: unknown) {
      const error = err as { response?: { data?: { message?: string } } };
      setErrorMsg(error.response?.data?.message || 'Failed to add bed.');
    } finally {
      setIsSubmitting(false);
    }
  };

  // Toggle Bed Maintenance
  const handleToggleBedMaintenance = async (bedId: string, currentStatus: string) => {
    const nextStatus = currentStatus === 'MAINTENANCE' ? 'AVAILABLE' : 'MAINTENANCE';
    setErrorMsg(null);
    setSuccessMsg(null);
    try {
      await api.patch(`ipd/beds/${bedId}/status`, { status: nextStatus });
      setSuccessMsg(`Bed marked as ${nextStatus.toLowerCase()}.`);
      fetchData();
    } catch (err: unknown) {
      const error = err as { response?: { data?: { message?: string } } };
      setErrorMsg(error.response?.data?.message || 'Failed to update bed status.');
    }
  };

  // Open Quick Admit
  const handleOpenAdmitModal = (preselectedBedId?: string) => {
    if (preselectedBedId) {
      setAdmitBedId(preselectedBedId);
    } else {
      setAdmitBedId('');
    }
    setAdmitPatientId('');
    setAdmitDoctorId(doctors[0]?.id || '');
    setAdmitReason('');
    setAdmitNotes('');
    setShowAdmitModal(true);
  };

  // Handle Admission Submit
  const handleAdmitPatient = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!admitPatientId || !admitBedId || !admitReason) {
      setErrorMsg('Please select a patient, bed, and state admission reason.');
      return;
    }

    setIsSubmitting(true);
    setErrorMsg(null);
    setSuccessMsg(null);
    try {
      const res = await api.post<AdmissionDetails>('ipd/admissions', {
        patientId: admitPatientId,
        doctorId: admitDoctorId || doctors[0]?.id,
        bedId: admitBedId,
        reason: admitReason,
        initialAssessment: admitNotes ? { notes: admitNotes } : undefined,
      });

      setSuccessMsg(`Patient admitted successfully under record ${res.data.admissionNumber}!`);
      setShowAdmitModal(false);
      fetchData();
    } catch (err: unknown) {
      const error = err as { response?: { data?: { message?: string } } };
      setErrorMsg(error.response?.data?.message || 'Failed to admit patient.');
    } finally {
      setIsSubmitting(false);
    }
  };

  // Open Clinical Chart
  const handleOpenChart = async (admission: AdmissionDetails) => {
    try {
      const detailRes = await api.get<AdmissionDetails>(`ipd/admissions/${admission.id}`);
      setSelectedAdmission(detailRes.data);
    } catch {
      setSelectedAdmission(admission);
    }
    setLogNotes('');
    setLogCharges(0);
    setLogBp('');
    setLogPulse('');
    setLogTemp('');
    setLogSpo2('');
    setShowChartModal(true);
  };

  // Submit Daily Log
  const handleAddDailyLog = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedAdmission || !logNotes) {
      setErrorMsg('Please provide log notes.');
      return;
    }

    setIsSubmitting(true);
    setErrorMsg(null);
    try {
      const vitals: Record<string, string> = {};
      if (logBp) vitals.bp = logBp;
      if (logPulse) vitals.pulse = logPulse;
      if (logTemp) vitals.temperature = logTemp;
      if (logSpo2) vitals.spo2 = logSpo2;

      await api.post(`ipd/admissions/${selectedAdmission.id}/daily-logs`, {
        logType,
        notes: logNotes,
        vitals: Object.keys(vitals).length > 0 ? vitals : undefined,
        charges: Number(logCharges) || 0,
      });

      setSuccessMsg('Inpatient clinical log recorded.');
      setLogNotes('');
      setLogCharges(0);
      setLogBp('');
      setLogPulse('');
      setLogTemp('');
      setLogSpo2('');
      
      // Refresh single admission
      const detailRes = await api.get<AdmissionDetails>(`ipd/admissions/${selectedAdmission.id}`);
      setSelectedAdmission(detailRes.data);
      fetchData();
    } catch (err: unknown) {
      const error = err as { response?: { data?: { message?: string } } };
      setErrorMsg(error.response?.data?.message || 'Failed to record log.');
    } finally {
      setIsSubmitting(false);
    }
  };

  // Open Discharge Modal
  const handleOpenDischargeModal = (admission: AdmissionDetails) => {
    setSelectedAdmission(admission);
    setDischargeDiagnosis(admission.reason || '');
    setDischargeTreatment('Completed inpatient therapy and supportive recovery.');
    setDischargeMeds('Tab Paracetamol 500mg TDS x 3 days\nTab Amoxicillin 500mg BD x 5 days');
    setDischargeFollowUp('Follow-up in OPD after 7 days.');
    setShowDischargeModal(true);
  };

  // Execute Discharge & Invoicing
  const handleDischargePatient = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedAdmission || !dischargeDiagnosis || !dischargeTreatment) {
      setErrorMsg('Diagnosis and treatment summary are required for discharge.');
      return;
    }

    setIsSubmitting(true);
    setErrorMsg(null);
    setSuccessMsg(null);
    try {
      await api.post(`ipd/admissions/${selectedAdmission.id}/discharge`, {
        finalDiagnosis: dischargeDiagnosis,
        treatmentSummary: dischargeTreatment,
        dischargeMedications: dischargeMeds ? { instructions: dischargeMeds } : undefined,
        followUpAdvice: dischargeFollowUp,
        createInvoice: true,
      });

      setSuccessMsg('Patient discharged successfully and final invoice generated!');
      setShowDischargeModal(false);
      setShowChartModal(false);
      setSelectedAdmission(null);
      fetchData();
    } catch (err: unknown) {
      const error = err as { response?: { data?: { message?: string } } };
      setErrorMsg(error.response?.data?.message || 'Failed to process discharge.');
    } finally {
      setIsSubmitting(false);
    }
  };

  // Counts
  const totalBeds = beds.length;
  const availableBeds = beds.filter(b => b.status === 'AVAILABLE').length;
  const occupiedBeds = beds.filter(b => b.status === 'OCCUPIED').length;
  const maintenanceBeds = beds.filter(b => b.status === 'MAINTENANCE').length;
  const activeAdmissions = admissions.filter(a => a.status === 'ADMITTED');

  // Filtered beds
  const filteredBeds = beds.filter(b => {
    if (filterRoomType !== 'all' && b.room?.roomType !== filterRoomType) return false;
    if (searchQuery) {
      const query = searchQuery.toLowerCase();
      const bedMatch = b.bedNumber.toLowerCase().includes(query);
      const roomMatch = b.room?.roomNumber.toLowerCase().includes(query);
      const pat = b.admissions?.[0]?.patient;
      const patMatch = pat ? `${pat.firstName} ${pat.lastName}`.toLowerCase().includes(query) || pat.patientCode.toLowerCase().includes(query) : false;
      return bedMatch || roomMatch || patMatch;
    }
    return true;
  });

  return (
    <ProtectedRoute>
      <div className="max-w-7xl mx-auto p-4 md:p-8 space-y-6">
        {/* Header Section */}
        <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 bg-surface border border-border rounded-2xl p-6 shadow-sm">
          <div className="space-y-1">
            <h1 className="text-xl md:text-2xl font-black text-text-primary tracking-tight flex items-center space-x-2">
              <Building2 className="w-6 h-6 text-primary" />
              <span>Inpatient & Admission Management (IPD)</span>
            </h1>
            <p className="text-xs text-text-secondary">
              Manage hospital rooms, track real-time bed occupancy, conduct inpatient rounds, and automate discharge billing.
            </p>
          </div>

          <div className="flex flex-wrap gap-2.5">
            <button
              onClick={() => handleOpenAdmitModal()}
              disabled={availableBeds === 0}
              className="flex items-center space-x-2 bg-primary hover:bg-primary-hover disabled:bg-primary/40 text-background text-xs font-bold px-4 py-2 rounded-xl shadow-sm transition-colors"
            >
              <Plus className="w-4 h-4" />
              <span>Admit Patient</span>
            </button>
            <button
              onClick={() => setShowRoomModal(true)}
              className="flex items-center space-x-1.5 border border-border hover:bg-surface-hover text-text-primary text-xs font-bold px-3 py-2 rounded-xl transition-colors bg-background"
            >
              <Building2 className="w-4 h-4 text-primary" />
              <span>New Room/Ward</span>
            </button>
            <button
              onClick={() => setShowBedModal(true)}
              disabled={rooms.length === 0}
              className="flex items-center space-x-1.5 border border-border hover:bg-surface-hover text-text-primary text-xs font-bold px-3 py-2 rounded-xl transition-colors bg-background"
            >
              <BedIcon className="w-4 h-4 text-primary" />
              <span>Add Bed</span>
            </button>
          </div>
        </div>

        {/* Stats Metrics Cards */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
          <div className="bg-surface border border-border rounded-xl p-4 shadow-sm">
            <div className="flex justify-between items-center text-text-secondary text-xs">
              <span>Total Beds</span>
              <BedIcon className="w-4 h-4 text-text-muted" />
            </div>
            <p className="text-2xl font-black text-text-primary mt-2">{totalBeds}</p>
            <span className="text-xxs text-text-secondary">{rooms.length} configured rooms/wards</span>
          </div>

          <div className="bg-surface border border-border rounded-xl p-4 shadow-sm border-l-4 border-l-success">
            <div className="flex justify-between items-center text-success text-xs">
              <span className="font-bold">Available Beds</span>
              <CheckCircle className="w-4 h-4" />
            </div>
            <p className="text-2xl font-black text-success mt-2">{availableBeds}</p>
            <span className="text-xxs text-text-secondary">Ready for immediate admission</span>
          </div>

          <div className="bg-surface border border-border rounded-xl p-4 shadow-sm border-l-4 border-l-primary">
            <div className="flex justify-between items-center text-primary text-xs">
              <span className="font-bold">Occupied Beds</span>
              <Activity className="w-4 h-4" />
            </div>
            <p className="text-2xl font-black text-primary mt-2">{occupiedBeds}</p>
            <span className="text-xxs text-text-secondary">{activeAdmissions.length} active inpatients</span>
          </div>

          <div className="bg-surface border border-border rounded-xl p-4 shadow-sm border-l-4 border-l-warning">
            <div className="flex justify-between items-center text-warning text-xs">
              <span className="font-bold">Under Maintenance</span>
              <Wrench className="w-4 h-4" />
            </div>
            <p className="text-2xl font-black text-warning mt-2">{maintenanceBeds}</p>
            <span className="text-xxs text-text-secondary">Sanitization / Repairs</span>
          </div>
        </div>

        {/* Tab switcher */}
        <div className="flex border-b border-border space-x-6 pb-0.5 overflow-x-auto whitespace-nowrap table-responsive-container">
          <button
            onClick={() => setActiveTab('matrix')}
            className={`pb-3 font-semibold text-sm transition-all duration-200 border-b-2 flex items-center space-x-2 ${
              activeTab === 'matrix' ? 'border-primary text-primary' : 'border-transparent text-text-secondary hover:text-text-primary'
            }`}
          >
            <Layers className="w-4 h-4" />
            <span>Bed Occupancy Matrix ({beds.length})</span>
          </button>
          <button
            onClick={() => setActiveTab('admissions')}
            className={`pb-3 font-semibold text-sm transition-all duration-200 border-b-2 flex items-center space-x-2 ${
              activeTab === 'admissions' ? 'border-primary text-primary' : 'border-transparent text-text-secondary hover:text-text-primary'
            }`}
          >
            <ClipboardList className="w-4 h-4" />
            <span>Inpatient Admissions ({activeAdmissions.length})</span>
          </button>
          <button
            onClick={() => setActiveTab('rooms')}
            className={`pb-3 font-semibold text-sm transition-all duration-200 border-b-2 flex items-center space-x-2 ${
              activeTab === 'rooms' ? 'border-primary text-primary' : 'border-transparent text-text-secondary hover:text-text-primary'
            }`}
          >
            <Building2 className="w-4 h-4" />
            <span>Rooms & Wards Directory ({rooms.length})</span>
          </button>
        </div>

        {/* Alerts */}
        {successMsg && (
          <div className="p-4 bg-success/10 border border-success/20 rounded-xl text-xs text-success flex items-center space-x-2 animate-fade-in">
            <CheckCircle className="w-4 h-4 flex-shrink-0" />
            <span>{successMsg}</span>
          </div>
        )}
        {errorMsg && (
          <div className="p-4 bg-error/10 border border-error/20 rounded-xl text-xs text-error flex items-center space-x-2 animate-fade-in">
            <AlertCircle className="w-4 h-4 flex-shrink-0" />
            <span>{errorMsg}</span>
          </div>
        )}

        {/* TAB 1: BED OCCUPANCY MATRIX */}
        {activeTab === 'matrix' && (
          <div className="space-y-4">
            {/* Filter bar */}
            <div className="grid grid-cols-1 md:grid-cols-4 gap-4 items-center bg-surface border border-border rounded-xl p-4 shadow-sm">
              <div className="relative md:col-span-2">
                <Search className="w-4 h-4 text-text-secondary absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="text"
                  placeholder="Search bed, room, or admitted patient name..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="w-full bg-background border border-border focus:border-primary !pl-11 pr-4 py-2 text-xs rounded-lg outline-none text-text-primary transition-all"
                />
              </div>

              <div>
                <select
                  value={filterRoomType}
                  onChange={(e) => setFilterRoomType(e.target.value)}
                  className="w-full bg-background border border-border focus:border-primary px-3 py-2 text-xs rounded-lg outline-none text-text-primary"
                >
                  <option value="all">All Room Types</option>
                  <option value="GENERAL_WARD">General Ward</option>
                  <option value="SEMI_PRIVATE">Semi-Private</option>
                  <option value="PRIVATE_ROOM">Private Room</option>
                  <option value="DELUXE">Deluxe Suite</option>
                  <option value="ICU">ICU</option>
                </select>
              </div>

              <button
                onClick={fetchData}
                className="flex items-center justify-center space-x-1.5 text-xs text-text-secondary hover:text-text-primary transition-colors py-2 border border-border rounded-lg bg-background font-semibold"
              >
                <RefreshCw className="w-3.5 h-3.5" />
                <span>Refresh Matrix</span>
              </button>
            </div>

            {isLoading ? (
              <LoadingState message="Loading bed layout and real-time occupancy..." />
            ) : filteredBeds.length === 0 ? (
              <div className="glass-card p-12 text-center text-text-secondary text-xs">
                No beds configured matching the criteria. Click &quot;New Room/Ward&quot; or &quot;Add Bed&quot; to populate your inpatient wards.
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
                {filteredBeds.map((bed) => {
                  const admission = bed.admissions?.[0];
                  const pat = admission?.patient;
                  const doc = admission?.doctor;

                  return (
                    <div
                      key={bed.id}
                      className={`border rounded-2xl p-5 shadow-sm transition-all flex flex-col justify-between space-y-4 ${
                        bed.status === 'AVAILABLE'
                          ? 'bg-surface border-success/30 hover:border-success/60'
                          : bed.status === 'OCCUPIED'
                          ? 'bg-surface border-primary/40 hover:border-primary/70'
                          : 'bg-surface border-warning/30 hover:border-warning/60'
                      }`}
                    >
                      <div className="space-y-3">
                        <div className="flex justify-between items-start">
                          <div className="flex items-center space-x-2">
                            <div
                              className={`p-2 rounded-xl ${
                                bed.status === 'AVAILABLE'
                                  ? 'bg-success/15 text-success'
                                  : bed.status === 'OCCUPIED'
                                  ? 'bg-primary/15 text-primary'
                                  : 'bg-warning/15 text-warning'
                              }`}
                            >
                              <BedIcon className="w-5 h-5" />
                            </div>
                            <div>
                              <h3 className="font-bold text-sm text-text-primary">
                                Bed {bed.bedNumber}
                              </h3>
                              <p className="text-xxs text-text-secondary">
                                Room {bed.room?.roomNumber} • {bed.room?.roomType.replace('_', ' ')}
                              </p>
                            </div>
                          </div>

                          <span
                            className={`px-2 py-0.5 rounded text-xxs font-bold uppercase tracking-wider ${
                              bed.status === 'AVAILABLE'
                                ? 'bg-success/15 text-success border border-success/30'
                                : bed.status === 'OCCUPIED'
                                ? 'bg-primary/15 text-primary border border-primary/30'
                                : 'bg-warning/15 text-warning border border-warning/30'
                            }`}
                          >
                            {bed.status}
                          </span>
                        </div>

                        {/* Bed Content Body */}
                        {bed.status === 'OCCUPIED' && admission && pat ? (
                          <div className="p-3 bg-background border border-border rounded-xl space-y-1.5 text-xs">
                            <div className="flex justify-between items-start">
                              <span className="font-bold text-text-primary">
                                {pat.firstName} {pat.lastName}
                              </span>
                              <span className="text-xxs font-mono text-text-secondary">{pat.patientCode}</span>
                            </div>
                            <p className="text-xxs text-text-secondary truncate">
                              Attending: {doc ? `Dr. ${doc.firstName} ${doc.lastName}` : 'Assigned Physician'}
                            </p>
                            <p className="text-xxs text-text-secondary">
                              Admitted: {new Date(admission.admissionDate).toLocaleDateString()}
                            </p>
                          </div>
                        ) : bed.status === 'AVAILABLE' ? (
                          <div className="p-3 bg-background/50 border border-dashed border-border rounded-xl text-xs space-y-1">
                            <p className="text-xxs text-text-secondary">
                              Rate: <strong className="text-text-primary">${bed.room?.pricePerDay}/day</strong>
                            </p>
                            <p className="text-xxs text-success font-semibold">Vacant & Sanitized</p>
                          </div>
                        ) : (
                          <div className="p-3 bg-background/50 border border-dashed border-warning/30 rounded-xl text-xs">
                            <p className="text-xxs text-warning font-semibold">Currently Offline / Maintenance</p>
                          </div>
                        )}
                      </div>

                      {/* Card Action Footer */}
                      <div className="pt-2 border-t border-border flex items-center justify-between gap-2 text-xxs">
                        {bed.status === 'AVAILABLE' && (
                          <button
                            onClick={() => handleOpenAdmitModal(bed.id)}
                            className="w-full bg-success hover:bg-success/90 text-background font-bold py-1.5 rounded-lg transition-colors flex items-center justify-center space-x-1"
                          >
                            <Plus className="w-3.5 h-3.5" />
                            <span>Admit to Bed</span>
                          </button>
                        )}

                        {bed.status === 'OCCUPIED' && admission && (
                          <div className="w-full grid grid-cols-2 gap-2">
                            <button
                              onClick={() => handleOpenChart(admission)}
                              className="bg-primary hover:bg-primary-hover text-background font-bold py-1.5 rounded-lg transition-colors flex items-center justify-center space-x-1"
                            >
                              <Stethoscope className="w-3.5 h-3.5" />
                              <span>Rounds</span>
                            </button>
                            <button
                              onClick={() => handleOpenDischargeModal(admission)}
                              className="bg-surface border border-border hover:bg-surface-hover text-text-primary font-bold py-1.5 rounded-lg transition-colors flex items-center justify-center space-x-1"
                            >
                              <LogOut className="w-3.5 h-3.5 text-error" />
                              <span>Discharge</span>
                            </button>
                          </div>
                        )}

                        {bed.status !== 'OCCUPIED' && (
                          <button
                            onClick={() => handleToggleBedMaintenance(bed.id, bed.status)}
                            className="text-text-secondary hover:text-text-primary transition-colors p-1"
                            title={bed.status === 'MAINTENANCE' ? 'Mark Available' : 'Mark Maintenance'}
                          >
                            <Wrench className="w-3.5 h-3.5" />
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

        {/* TAB 2: ADMISSIONS TABLE */}
        {activeTab === 'admissions' && (
          isLoading ? (
            <LoadingState message="Fetching admissions records..." />
          ) : admissions.length === 0 ? (
            <div className="glass-card p-12 text-center text-text-secondary text-xs">
              No patient admissions recorded. Click &quot;Admit Patient&quot; to admit an inpatient.
            </div>
          ) : (
            <div className="border border-border rounded-2xl overflow-hidden bg-surface shadow-sm text-xs">
              <div className="overflow-x-auto table-responsive-container">
                <table className="w-full text-left border-collapse min-w-[700px]">
                <thead>
                  <tr className="border-b border-border bg-surface-hover text-text-secondary font-bold">
                    <th className="p-4">Admission ID / Patient</th>
                    <th className="p-4">Ward / Bed</th>
                    <th className="p-4">Attending Doctor</th>
                    <th className="p-4">Admission Date</th>
                    <th className="p-4">Reason</th>
                    <th className="p-4">Status</th>
                    <th className="p-4 text-right">Inpatient Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border text-text-primary">
                  {admissions.map((adm) => {
                    const patName = adm.patient ? `${adm.patient.firstName} ${adm.patient.lastName}` : 'N/A';
                    const docName = adm.doctor ? `Dr. ${adm.doctor.firstName} ${adm.doctor.lastName}` : 'N/A';
                    const roomInfo = adm.bed?.room ? `Room ${adm.bed.room.roomNumber} (${adm.bed.room.roomType})` : 'N/A';

                    return (
                      <tr key={adm.id} className="hover:bg-surface/30 transition-colors">
                        <td className="p-4">
                          <span className="font-bold text-primary block">{adm.admissionNumber}</span>
                          <span className="font-semibold text-text-primary">{patName}</span>
                          <span className="block text-xxs font-mono text-text-secondary">{adm.patient?.patientCode}</span>
                        </td>
                        <td className="p-4">
                          <span className="font-bold">Bed {adm.bed?.bedNumber}</span>
                          <span className="block text-xxs text-text-secondary">{roomInfo}</span>
                        </td>
                        <td className="p-4 text-text-secondary">{docName}</td>
                        <td className="p-4 text-text-secondary">
                          {new Date(adm.admissionDate).toLocaleDateString()}
                        </td>
                        <td className="p-4 max-w-xs truncate text-text-secondary">{adm.reason}</td>
                        <td className="p-4">
                          <span
                            className={`px-2 py-0.5 rounded text-xxs font-bold uppercase tracking-wider ${
                              adm.status === 'ADMITTED'
                                ? 'bg-primary/15 text-primary border border-primary/30'
                                : 'bg-success/15 text-success border border-success/30'
                            }`}
                          >
                            {adm.status}
                          </span>
                        </td>
                        <td className="p-4 text-right space-x-2">
                          <button
                            onClick={() => handleOpenChart(adm)}
                            className="bg-primary hover:bg-primary-hover text-background font-bold px-2.5 py-1.5 rounded transition-colors text-xxs"
                          >
                            Inpatient Chart
                          </button>
                          {adm.status === 'ADMITTED' && (
                            <button
                              onClick={() => handleOpenDischargeModal(adm)}
                              className="bg-surface border border-border hover:bg-surface-hover text-error font-bold px-2.5 py-1.5 rounded transition-colors text-xxs"
                            >
                              Discharge
                            </button>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
              </div>
            </div>
          )
        )}

        {/* TAB 3: ROOMS & WARDS DIRECTORY */}
        {activeTab === 'rooms' && (
          isLoading ? (
            <LoadingState message="Fetching rooms directory..." />
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              <div className="md:col-span-2 border border-border rounded-2xl overflow-hidden bg-surface shadow-sm text-xs">
                {rooms.length === 0 ? (
                  <div className="p-12 text-center text-text-secondary">
                    No rooms configured yet. Create a room or ward to begin adding beds.
                  </div>
                ) : (
                  <div className="overflow-x-auto table-responsive-container">
                    <table className="w-full text-left border-collapse min-w-[500px]">
                    <thead>
                      <tr className="border-b border-border bg-surface-hover text-text-secondary font-bold">
                        <th className="p-3">Room / Ward</th>
                        <th className="p-3">Type</th>
                        <th className="p-3">Floor</th>
                        <th className="p-3">Daily Rate</th>
                        <th className="p-3">Beds Count</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-border text-text-primary">
                      {rooms.map((rm) => (
                        <tr key={rm.id} className="hover:bg-surface/30 transition-colors">
                          <td className="p-3 font-bold text-primary">Room {rm.roomNumber}</td>
                          <td className="p-3">{rm.roomType.replace('_', ' ')}</td>
                          <td className="p-3 text-text-secondary">{rm.floor || 'N/A'}</td>
                          <td className="p-3 font-bold">${rm.pricePerDay.toFixed(2)}/day</td>
                          <td className="p-3">
                            <span className="bg-primary/10 border border-primary/20 text-primary px-2 py-0.5 rounded text-xxs font-bold font-mono">
                              {rm.beds?.length || 0} Beds
                            </span>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                  </div>
                )}
              </div>

              {/* Quick Guide Card */}
              <div className="bg-surface border border-border rounded-2xl p-6 shadow-sm h-fit space-y-4 text-xs">
                <h3 className="font-bold text-text-primary flex items-center space-x-1.5">
                  <Building2 className="w-4 h-4 text-primary" />
                  <span>IPD Room Categories</span>
                </h3>
                <div className="p-3 border border-border bg-background rounded-xl space-y-2 text-xxs text-text-secondary">
                  <p><strong>GENERAL WARD</strong>: Multi-bed shared recovery hall.</p>
                  <p><strong>SEMI-PRIVATE</strong>: 2-patient shared room with partition.</p>
                  <p><strong>PRIVATE / DELUXE</strong>: Single patient private suite with dedicated amenities.</p>
                  <p><strong>ICU</strong>: Intensive Care Unit with vital telemetry and monitor support.</p>
                </div>
              </div>
            </div>
          )
        )}

        {/* MODAL: ADMIT PATIENT */}
        {showAdmitModal && (
          <div className="fixed inset-0 bg-background/80 backdrop-blur-sm z-50 flex items-center justify-center p-4">
            <div className="bg-surface border border-border rounded-2xl shadow-xl w-full max-w-lg overflow-hidden">
              <div className="border-b border-border p-4 flex justify-between items-center bg-surface-hover">
                <h3 className="font-black text-xs text-text-primary uppercase tracking-wider flex items-center space-x-2">
                  <UserCheck className="w-5 h-5 text-primary" />
                  <span>Admit Inpatient</span>
                </h3>
                <button onClick={() => setShowAdmitModal(false)} className="p-1 hover:bg-surface rounded-full text-text-secondary hover:text-text-primary transition-colors">
                  <X className="w-5 h-5" />
                </button>
              </div>

              <form onSubmit={handleAdmitPatient} className="p-6 space-y-4 text-xs">
                <div className="space-y-1">
                  <label className="font-semibold text-text-secondary uppercase">Select Patient</label>
                  <select
                    value={admitPatientId}
                    onChange={(e) => setAdmitPatientId(e.target.value)}
                    className="w-full bg-background border border-border focus:border-primary px-3 py-2 rounded-lg outline-none text-text-primary"
                    required
                  >
                    <option value="">Choose Patient Profile...</option>
                    {patients.map(p => (
                      <option key={p.id} value={p.id}>
                        {p.firstName} {p.lastName} ({p.patientCode})
                      </option>
                    ))}
                  </select>
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-1">
                    <label className="font-semibold text-text-secondary uppercase">Attending Doctor</label>
                    <select
                      value={admitDoctorId}
                      onChange={(e) => setAdmitDoctorId(e.target.value)}
                      className="w-full bg-background border border-border focus:border-primary px-3 py-2 rounded-lg outline-none text-text-primary"
                    >
                      {doctors.map(d => (
                        <option key={d.id} value={d.id}>
                          Dr. {d.firstName} {d.lastName}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="space-y-1">
                    <label className="font-semibold text-text-secondary uppercase">Select Available Bed</label>
                    <select
                      value={admitBedId}
                      onChange={(e) => setAdmitBedId(e.target.value)}
                      className="w-full bg-background border border-border focus:border-primary px-3 py-2 rounded-lg outline-none text-text-primary"
                      required
                    >
                      <option value="">Choose Bed...</option>
                      {beds.filter(b => b.status === 'AVAILABLE').map(b => (
                        <option key={b.id} value={b.id}>
                          Bed {b.bedNumber} (Room {b.room?.roomNumber} - ${b.room?.pricePerDay}/d)
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                <div className="space-y-1">
                  <label className="font-semibold text-text-secondary uppercase">Reason for Admission / Provisional Diagnosis</label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. Acute Appendicitis / Observation"
                    value={admitReason}
                    onChange={(e) => setAdmitReason(e.target.value)}
                    className="w-full bg-background border border-border focus:border-primary px-3 py-2 rounded-lg outline-none text-text-primary"
                  />
                </div>

                <div className="space-y-1">
                  <label className="font-semibold text-text-secondary uppercase">Initial Clinical Assessment Notes</label>
                  <textarea
                    rows={2}
                    placeholder="Initial vitals, condition upon admission, allergy notices..."
                    value={admitNotes}
                    onChange={(e) => setAdmitNotes(e.target.value)}
                    className="w-full bg-background border border-border focus:border-primary px-3 py-2 rounded-lg outline-none text-text-primary"
                  />
                </div>

                <div className="flex justify-end pt-4 border-t border-border">
                  <button
                    type="submit"
                    disabled={isSubmitting}
                    className="flex items-center space-x-2 bg-primary hover:bg-primary-hover disabled:bg-primary/50 text-background px-4 py-2 rounded-xl font-bold transition-all shadow-sm"
                  >
                    {isSubmitting ? (
                      <Loader2 className="w-4 h-4 animate-spin" />
                    ) : (
                      <>
                        <Check className="w-4 h-4" />
                        <span>Confirm Admission</span>
                      </>
                    )}
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}

        {/* MODAL: CREATE ROOM */}
        {showRoomModal && (
          <div className="fixed inset-0 bg-background/80 backdrop-blur-sm z-50 flex items-center justify-center p-4">
            <div className="bg-surface border border-border rounded-2xl shadow-xl w-full max-w-md overflow-hidden">
              <div className="border-b border-border p-4 flex justify-between items-center bg-surface-hover">
                <h3 className="font-black text-xs text-text-primary uppercase tracking-wider flex items-center space-x-2">
                  <Building2 className="w-5 h-5 text-primary" />
                  <span>Configure New Room / Ward</span>
                </h3>
                <button onClick={() => setShowRoomModal(false)} className="p-1 hover:bg-surface rounded-full text-text-secondary hover:text-text-primary transition-colors">
                  <X className="w-5 h-5" />
                </button>
              </div>

              <form onSubmit={handleCreateRoom} className="p-6 space-y-4 text-xs">
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-1">
                    <label className="font-semibold text-text-secondary uppercase">Room / Ward Number</label>
                    <input
                      type="text"
                      required
                      placeholder="e.g. 101 or ICU-A"
                      value={roomNumber}
                      onChange={(e) => setRoomNumber(e.target.value)}
                      className="w-full bg-background border border-border focus:border-primary px-3 py-2 rounded-lg outline-none text-text-primary"
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="font-semibold text-text-secondary uppercase">Room Category</label>
                    <select
                      value={roomType}
                      onChange={(e) => setRoomType(e.target.value)}
                      className="w-full bg-background border border-border focus:border-primary px-3 py-2 rounded-lg outline-none text-text-primary"
                    >
                      <option value="GENERAL_WARD">General Ward</option>
                      <option value="SEMI_PRIVATE">Semi-Private</option>
                      <option value="PRIVATE_ROOM">Private Room</option>
                      <option value="DELUXE">Deluxe Suite</option>
                      <option value="ICU">ICU</option>
                    </select>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-1">
                    <label className="font-semibold text-text-secondary uppercase">Price Per Day ($)</label>
                    <input
                      type="number"
                      required
                      min="1"
                      value={roomPrice || ''}
                      onChange={(e) => setRoomPrice(Number(e.target.value) || 0)}
                      className="w-full bg-background border border-border focus:border-primary px-3 py-2 rounded-lg outline-none text-text-primary"
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="font-semibold text-text-secondary uppercase">Floor / Location</label>
                    <input
                      type="text"
                      value={roomFloor}
                      onChange={(e) => setRoomFloor(e.target.value)}
                      className="w-full bg-background border border-border focus:border-primary px-3 py-2 rounded-lg outline-none text-text-primary"
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="font-semibold text-text-secondary uppercase">Bed Capacity</label>
                    <input
                      type="number"
                      min="1"
                      value={roomCapacity || ''}
                      onChange={(e) => setRoomCapacity(Number(e.target.value) || 1)}
                      className="w-full bg-background border border-border focus:border-primary px-3 py-2 rounded-lg outline-none text-text-primary"
                    />
                  </div>
                </div>

                <div className="flex justify-end pt-4 border-t border-border">
                  <button
                    type="submit"
                    disabled={isSubmitting}
                    className="flex items-center space-x-2 bg-primary hover:bg-primary-hover disabled:bg-primary/50 text-background px-4 py-2 rounded-xl font-bold transition-all shadow-sm"
                  >
                    {isSubmitting ? (
                      <Loader2 className="w-4 h-4 animate-spin" />
                    ) : (
                      <>
                        <Check className="w-4 h-4" />
                        <span>Add Room</span>
                      </>
                    )}
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}

        {/* MODAL: CREATE BED */}
        {showBedModal && (
          <div className="fixed inset-0 bg-background/80 backdrop-blur-sm z-50 flex items-center justify-center p-4">
            <div className="bg-surface border border-border rounded-2xl shadow-xl w-full max-w-md overflow-hidden">
              <div className="border-b border-border p-4 flex justify-between items-center bg-surface-hover">
                <h3 className="font-black text-xs text-text-primary uppercase tracking-wider flex items-center space-x-2">
                  <BedIcon className="w-5 h-5 text-primary" />
                  <span>Add Bed to Room</span>
                </h3>
                <button onClick={() => setShowBedModal(false)} className="p-1 hover:bg-surface rounded-full text-text-secondary hover:text-text-primary transition-colors">
                  <X className="w-5 h-5" />
                </button>
              </div>

              <form onSubmit={handleCreateBed} className="p-6 space-y-4 text-xs">
                <div className="space-y-1">
                  <label className="font-semibold text-text-secondary uppercase">Select Room</label>
                  <select
                    value={targetRoomId}
                    onChange={(e) => setTargetRoomId(e.target.value)}
                    className="w-full bg-background border border-border focus:border-primary px-3 py-2 rounded-lg outline-none text-text-primary"
                    required
                  >
                    <option value="">Choose Room / Ward...</option>
                    {rooms.map(r => (
                      <option key={r.id} value={r.id}>
                        Room {r.roomNumber} ({r.roomType.replace('_', ' ')})
                      </option>
                    ))}
                  </select>
                </div>

                <div className="space-y-1">
                  <label className="font-semibold text-text-secondary uppercase">Bed Number</label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. Bed-01 or A"
                    value={newBedNumber}
                    onChange={(e) => setNewBedNumber(e.target.value)}
                    className="w-full bg-background border border-border focus:border-primary px-3 py-2 rounded-lg outline-none text-text-primary"
                  />
                </div>

                <div className="flex justify-end pt-4 border-t border-border">
                  <button
                    type="submit"
                    disabled={isSubmitting}
                    className="flex items-center space-x-2 bg-primary hover:bg-primary-hover disabled:bg-primary/50 text-background px-4 py-2 rounded-xl font-bold transition-all shadow-sm"
                  >
                    {isSubmitting ? (
                      <Loader2 className="w-4 h-4 animate-spin" />
                    ) : (
                      <>
                        <Check className="w-4 h-4" />
                        <span>Add Bed</span>
                      </>
                    )}
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}

        {/* MODAL: INPATIENT CLINICAL CHARTING & ROUNDS */}
        {showChartModal && selectedAdmission && (
          <div className="fixed inset-0 bg-background/80 backdrop-blur-sm z-50 flex items-center justify-center p-4">
            <div className="bg-surface border border-border rounded-2xl shadow-xl w-full max-w-4xl max-h-[90vh] flex flex-col overflow-hidden text-xs">
              {/* Header */}
              <div className="border-b border-border p-4 flex justify-between items-center bg-surface-hover flex-shrink-0">
                <div className="flex items-center space-x-3">
                  <div className="p-2 bg-primary/10 rounded-xl text-primary">
                    <Stethoscope className="w-5 h-5" />
                  </div>
                  <div>
                    <h3 className="font-bold text-sm text-text-primary">
                      Inpatient Clinical Chart: {selectedAdmission.patient?.firstName} {selectedAdmission.patient?.lastName}
                    </h3>
                    <p className="text-xxs text-text-secondary">
                      {selectedAdmission.admissionNumber} • Bed {selectedAdmission.bed?.bedNumber} (Room {selectedAdmission.bed?.room?.roomNumber})
                    </p>
                  </div>
                </div>

                <button onClick={() => setShowChartModal(false)} className="p-1 hover:bg-surface rounded-full text-text-secondary hover:text-text-primary transition-colors">
                  <X className="w-5 h-5" />
                </button>
              </div>

              {/* Body */}
              <div className="p-6 overflow-y-auto space-y-6 flex-1">
                {/* Patient Summary Header */}
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 p-4 bg-background border border-border rounded-xl text-xxs text-text-secondary">
                  <div>
                    <span className="uppercase font-bold block">Patient Code</span>
                    <strong className="text-text-primary font-mono text-xs">{selectedAdmission.patient?.patientCode}</strong>
                  </div>
                  <div>
                    <span className="uppercase font-bold block">Admission Date</span>
                    <strong className="text-text-primary text-xs">{new Date(selectedAdmission.admissionDate).toLocaleDateString()}</strong>
                  </div>
                  <div>
                    <span className="uppercase font-bold block">Attending Doctor</span>
                    <strong className="text-text-primary text-xs">{selectedAdmission.doctor ? `Dr. ${selectedAdmission.doctor.firstName} ${selectedAdmission.doctor.lastName}` : 'Physician'}</strong>
                  </div>
                  <div>
                    <span className="uppercase font-bold block">Admission Reason</span>
                    <strong className="text-primary text-xs">{selectedAdmission.reason}</strong>
                  </div>
                </div>

                {/* Record New Log / Round Form (Only if active) */}
                {selectedAdmission.status === 'ADMITTED' && (
                  <form onSubmit={handleAddDailyLog} className="p-4 bg-surface border border-primary/20 rounded-xl space-y-3">
                    <h4 className="font-bold text-xs text-text-primary flex items-center space-x-1.5">
                      <Plus className="w-4 h-4 text-primary" />
                      <span>Record Doctor Round / Nursing Notes</span>
                    </h4>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <div className="space-y-1">
                        <label className="font-semibold text-text-secondary uppercase text-xxs">Log Type</label>
                        <select
                          value={logType}
                          onChange={(e) => setLogType(e.target.value as 'DOCTOR_ROUND' | 'NURSING_NOTE' | 'MEDICATION' | 'PROCEDURE')}
                          className="w-full bg-background border border-border focus:border-primary px-3 py-1.5 rounded-lg outline-none text-text-primary"
                        >
                          <option value="DOCTOR_ROUND">Doctor Round</option>
                          <option value="NURSING_NOTE">Nursing Note</option>
                          <option value="MEDICATION">Medication Administration</option>
                          <option value="PROCEDURE">Inpatient Procedure</option>
                        </select>
                      </div>

                      <div className="space-y-1">
                        <label className="font-semibold text-text-secondary uppercase text-xxs">Procedure / Med Charges ($)</label>
                        <input
                          type="number"
                          placeholder="0"
                          value={logCharges || ''}
                          onChange={(e) => setLogCharges(Number(e.target.value) || 0)}
                          className="w-full bg-background border border-border focus:border-primary px-3 py-1.5 rounded-lg outline-none text-text-primary"
                        />
                      </div>
                    </div>

                    {/* Vitals inputs */}
                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 pt-1">
                      <input
                        type="text"
                        placeholder="BP (e.g. 120/80)"
                        value={logBp}
                        onChange={(e) => setLogBp(e.target.value)}
                        className="bg-background border border-border focus:border-primary px-2.5 py-1.5 rounded-lg outline-none text-text-primary text-xxs"
                      />
                      <input
                        type="text"
                        placeholder="Pulse (bpm)"
                        value={logPulse}
                        onChange={(e) => setLogPulse(e.target.value)}
                        className="bg-background border border-border focus:border-primary px-2.5 py-1.5 rounded-lg outline-none text-text-primary text-xxs"
                      />
                      <input
                        type="text"
                        placeholder="Temp (°F)"
                        value={logTemp}
                        onChange={(e) => setLogTemp(e.target.value)}
                        className="bg-background border border-border focus:border-primary px-2.5 py-1.5 rounded-lg outline-none text-text-primary text-xxs"
                      />
                      <input
                        type="text"
                        placeholder="SpO2 (%)"
                        value={logSpo2}
                        onChange={(e) => setLogSpo2(e.target.value)}
                        className="bg-background border border-border focus:border-primary px-2.5 py-1.5 rounded-lg outline-none text-text-primary text-xxs"
                      />
                    </div>

                    <div className="space-y-1">
                      <textarea
                        rows={2}
                        required
                        placeholder="Clinical observations, patient complaints, therapy given..."
                        value={logNotes}
                        onChange={(e) => setLogNotes(e.target.value)}
                        className="w-full bg-background border border-border focus:border-primary px-3 py-2 rounded-lg outline-none text-text-primary"
                      />
                    </div>

                    <div className="flex justify-end">
                      <button
                        type="submit"
                        disabled={isSubmitting}
                        className="bg-primary hover:bg-primary-hover disabled:bg-primary/50 text-background px-3 py-1.5 rounded-lg font-bold transition-colors text-xxs flex items-center space-x-1"
                      >
                        {isSubmitting ? <Loader2 className="w-3 h-3 animate-spin" /> : <Check className="w-3 h-3" />}
                        <span>Save Clinical Log</span>
                      </button>
                    </div>
                  </form>
                )}

                {/* Timeline of Clinical Logs */}
                <div className="space-y-3">
                  <h4 className="font-bold text-xs text-text-primary uppercase tracking-wider flex items-center space-x-1.5">
                    <ClipboardList className="w-4 h-4 text-primary" />
                    <span>Inpatient Daily Logs & Rounds History ({selectedAdmission.dailyLogs?.length || 0})</span>
                  </h4>

                  {(!selectedAdmission.dailyLogs || selectedAdmission.dailyLogs.length === 0) ? (
                    <p className="text-xxs text-text-secondary py-4 text-center italic bg-background border border-border rounded-xl">
                      No rounds or nursing notes logged for this admission yet.
                    </p>
                  ) : (
                    <div className="space-y-2.5">
                      {selectedAdmission.dailyLogs.map((log) => (
                        <div key={log.id} className="p-3 bg-background border border-border rounded-xl space-y-1.5">
                          <div className="flex justify-between items-center text-xxs">
                            <span className="font-bold text-primary uppercase bg-primary/10 px-2 py-0.5 rounded border border-primary/20">
                              {log.logType.replace('_', ' ')}
                            </span>
                            <span className="text-text-secondary font-mono">
                              {new Date(log.recordedAt).toLocaleString()}
                            </span>
                          </div>

                          <p className="text-text-primary text-xs font-sans whitespace-pre-wrap">{log.notes}</p>

                          {log.vitals && Object.keys(log.vitals).length > 0 && (
                            <div className="flex flex-wrap gap-2 pt-1">
                              {Object.entries(log.vitals).map(([k, v]) => (
                                <span key={k} className="bg-surface border border-border px-2 py-0.5 rounded text-xxs text-text-secondary font-mono">
                                  {k.toUpperCase()}: <strong className="text-text-primary">{String(v)}</strong>
                                </span>
                              ))}
                            </div>
                          )}

                          {log.charges > 0 && (
                            <p className="text-xxs text-success font-semibold pt-1">
                              Added Charge: ${log.charges.toFixed(2)}
                            </p>
                          )}
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            </div>
          </div>
        )}

        {/* MODAL: DISCHARGE SUMMARY & INVOICE WORKFLOW */}
        {showDischargeModal && selectedAdmission && (
          <div className="fixed inset-0 bg-background/80 backdrop-blur-sm z-50 flex items-center justify-center p-4">
            <div className="bg-surface border border-border rounded-2xl shadow-xl w-full max-w-xl max-h-[90vh] flex flex-col overflow-hidden text-xs">
              <div className="border-b border-border p-4 flex justify-between items-center bg-surface-hover flex-shrink-0">
                <div className="flex items-center space-x-2">
                  <LogOut className="w-5 h-5 text-error" />
                  <h3 className="font-black text-xs text-text-primary uppercase tracking-wider">
                    Inpatient Discharge & Final Invoicing
                  </h3>
                </div>
                <button onClick={() => setShowDischargeModal(false)} className="p-1 hover:bg-surface rounded-full text-text-secondary hover:text-text-primary transition-colors">
                  <X className="w-5 h-5" />
                </button>
              </div>

              <form onSubmit={handleDischargePatient} className="p-6 overflow-y-auto space-y-4 flex-1">
                {/* Stay Billing Preview Card */}
                <div className="p-4 bg-background border border-primary/20 rounded-xl space-y-2 text-xxs text-text-secondary">
                  <h4 className="font-bold text-xs text-primary">Inpatient Stay & Billing Summary</h4>
                  <div className="grid grid-cols-2 gap-2">
                    <div>
                      <span>Patient:</span>
                      <strong className="text-text-primary block text-xs">
                        {selectedAdmission.patient?.firstName} {selectedAdmission.patient?.lastName}
                      </strong>
                    </div>
                    <div>
                      <span>Room & Bed:</span>
                      <strong className="text-text-primary block text-xs">
                        Room {selectedAdmission.bed?.room?.roomNumber} (Bed {selectedAdmission.bed?.bedNumber})
                      </strong>
                    </div>
                    <div>
                      <span>Daily Room Rate:</span>
                      <strong className="text-text-primary block">${selectedAdmission.bed?.room?.pricePerDay}/day</strong>
                    </div>
                    <div>
                      <span>Admitted Date:</span>
                      <strong className="text-text-primary block">{new Date(selectedAdmission.admissionDate).toLocaleDateString()}</strong>
                    </div>
                  </div>
                  <p className="text-xxs text-success font-semibold border-t border-border pt-1">
                    Automatic invoice will be generated including room stay days and all procedure charges.
                  </p>
                </div>

                <div className="space-y-1">
                  <label className="font-semibold text-text-secondary uppercase text-xxs">Final Clinical Diagnosis</label>
                  <input
                    type="text"
                    required
                    value={dischargeDiagnosis}
                    onChange={(e) => setDischargeDiagnosis(e.target.value)}
                    className="w-full bg-background border border-border focus:border-primary px-3 py-2 rounded-lg outline-none text-text-primary"
                  />
                </div>

                <div className="space-y-1">
                  <label className="font-semibold text-text-secondary uppercase text-xxs">Treatment & Recovery Summary</label>
                  <textarea
                    rows={2}
                    required
                    value={dischargeTreatment}
                    onChange={(e) => setDischargeTreatment(e.target.value)}
                    className="w-full bg-background border border-border focus:border-primary px-3 py-2 rounded-lg outline-none text-text-primary"
                  />
                </div>

                <div className="space-y-1">
                  <label className="font-semibold text-text-secondary uppercase text-xxs">Discharge Medications & Dosage</label>
                  <textarea
                    rows={2}
                    value={dischargeMeds}
                    onChange={(e) => setDischargeMeds(e.target.value)}
                    className="w-full bg-background border border-border focus:border-primary px-3 py-2 rounded-lg outline-none text-text-primary font-mono"
                  />
                </div>

                <div className="space-y-1">
                  <label className="font-semibold text-text-secondary uppercase text-xxs">Follow-up Advice & Instructions</label>
                  <input
                    type="text"
                    value={dischargeFollowUp}
                    onChange={(e) => setDischargeFollowUp(e.target.value)}
                    className="w-full bg-background border border-border focus:border-primary px-3 py-2 rounded-lg outline-none text-text-primary"
                  />
                </div>

                <div className="flex justify-end pt-4 border-t border-border">
                  <button
                    type="submit"
                    disabled={isSubmitting}
                    className="flex items-center space-x-2 bg-error hover:bg-error/90 disabled:bg-error/50 text-background px-4 py-2 rounded-xl font-bold transition-all shadow-sm"
                  >
                    {isSubmitting ? (
                      <Loader2 className="w-4 h-4 animate-spin" />
                    ) : (
                      <>
                        <Check className="w-4 h-4" />
                        <span>Confirm Discharge & Finalize Bill</span>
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
