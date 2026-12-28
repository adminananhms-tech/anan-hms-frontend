/**
 * File: consultations/[id]/prescription/page.tsx
 *
 * Purpose:
 * Professional, print-optimized clinical prescription pad (Rx) view.
 * Renders clinic letterhead, doctor credentials, patient vitals, diagnosis,
 * itemized medication table (Dosage, Frequency, Duration, Instructions),
 * follow-up date, and digital signature line.
 *
 * Why this file exists:
 * Patients and pharmacies require official, standardized physical or PDF
 * prescriptions. This view strips all dashboard navigation chrome on print
 * (@media print) to generate clean A4 medical prescriptions.
 *
 * Important:
 * - Uses `ProtectedRoute` with `noShell={true}` to prevent sidebar rendering.
 * - `@media print` rules ensure clean white background and zero margins on paper.
 *
 * Related features:
 * Consultations room, Doctor E-Charting, Patient detail history.
 */
'use client';

import React, { useEffect, useState, useCallback } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { api } from '@/services/api-client';
import { ConsultationDetails } from '@clinic-management/types';
import { LoadingState, ErrorState } from '@/components/common/States';
import { Printer, ArrowLeft, FileText, MessageCircle } from 'lucide-react';
import { ProtectedRoute } from '@/components/common/ProtectedRoute';
import { useAuth } from '@/context/AuthContext';

export default function PrescriptionPrintPage() {
  const { id } = useParams() as { id: string };
  const router = useRouter();
  const { clinic } = useAuth();
  const [consultation, setConsultation] = useState<ConsultationDetails | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [hasError, setHasError] = useState(false);

  const fetchConsultation = useCallback(async () => {
    setIsLoading(true);
    setHasError(false);
    try {
      const response = await api.get<ConsultationDetails>(`consultations/${id}`);
      setConsultation(response.data);
    } catch (err) {
      console.error('Error fetching consultation details:', err);
      setHasError(true);
    } finally {
      setIsLoading(false);
    }
  }, [id]);

  useEffect(() => {
    if (id) {
      fetchConsultation();
    }
  }, [id, fetchConsultation]);

  const handlePrint = () => {
    window.print();
  };

  if (isLoading) {
    return <LoadingState message="Formatting clinical prescription pad..." />;
  }

  if (hasError || !consultation) {
    return (
      <ErrorState
        title="Failed to Load Prescription"
        message="Could not retrieve this consultation chart. Confirm the ID is valid."
        onRetry={fetchConsultation}
      />
    );
  }

  const { patient, doctor, vitals: Vit, diagnosis: diag } = consultation;
  const clinicMeta = clinic as (typeof clinic & { phone?: string; email?: string; address?: string }) | null;
  const clinicName = clinic?.name || 'Anan HMS Clinic';
  const docName = doctor ? `${doctor.firstName} ${doctor.lastName}` : 'Practitioner';
  const patientName = patient ? `${patient.firstName} ${patient.lastName}` : 'N/A';
  const age = patient?.dateOfBirth ? new Date().getFullYear() - new Date(patient.dateOfBirth).getFullYear() : 'N/A';
  const patientMeta = patient as (typeof patient & { phone?: string }) | undefined;
  const rawPatientPhone = (patientMeta?.phone || '').replace(/\D/g, '');
  const waPhone = rawPatientPhone.length === 10 ? `91${rawPatientPhone}` : rawPatientPhone;
  const rxLines = (consultation.prescription || [])
    .map((m, i) => `${i + 1}. ${m.medicineName}${m.strength ? ` ${m.strength}` : ''} - ${m.dosage} (${m.frequency}, ${m.duration})`)
    .join('\n');
  const waMessage = `Hello ${patientName},\nYour prescription from ${clinicName} (Dr. ${docName}) on ${new Date(consultation.createdAt).toLocaleDateString('en-IN')}:\n${rxLines || 'Please refer to the printed prescription.'}`;
  const waShareUrl = waPhone ? `https://wa.me/${waPhone}?text=${encodeURIComponent(waMessage)}` : `https://wa.me/?text=${encodeURIComponent(waMessage)}`;

  return (
    <ProtectedRoute noShell>
      {/* Action Buttons Panel (Hidden on print) */}
      <div className="print:hidden max-w-4xl mx-auto p-4 mb-6 flex justify-between items-center bg-surface border border-border rounded-xl shadow-sm mt-6">
        <button
          onClick={() => router.back()}
          className="flex items-center space-x-2 text-xs font-bold text-text-secondary hover:text-text-primary transition-colors"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Back to Room</span>
        </button>

        <div className="flex flex-wrap gap-2.5">
          <a
            href={waShareUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="flex items-center space-x-2 text-xs bg-emerald-600 text-white hover:bg-emerald-700 font-bold px-4 py-2 rounded-lg transition-colors shadow-sm"
          >
            <MessageCircle className="w-4 h-4" />
            <span>Share on WhatsApp</span>
          </a>
          <button
            onClick={handlePrint}
            className="flex items-center space-x-2 text-xs bg-primary text-background hover:bg-primary-hover font-bold px-4 py-2 rounded-lg transition-colors shadow-sm"
          >
            <Printer className="w-4 h-4" />
            <span>Print Rx / Save PDF</span>
          </button>
        </div>
      </div>

      {/* Main Prescription Document Container */}
      <div className="max-w-4xl mx-auto p-8 md:p-12 bg-background border border-border rounded-xl shadow-sm print:shadow-none print:border-none print:p-0 my-6 print:my-0 text-text-primary relative overflow-hidden font-sans">
        
        {/* Rx Pad Letterhead */}
        <div className="border-b-2 border-primary/20 pb-6 mb-8 flex justify-between items-start">
          <div className="space-y-1">
            <h1 className="text-2xl font-black tracking-tight text-primary flex items-center space-x-2">
              <FileText className="w-6 h-6" />
              <span>{clinicName}</span>
            </h1>
            <p className="text-xxs text-text-secondary font-medium tracking-wide">
              INTEGRATED HEALTHCARE PLATFORM & E-CHARTING
            </p>
          </div>
          
          <div className="text-right text-xxs text-text-secondary space-y-0.5">
            <p className="font-semibold text-text-primary text-xs">Dr. {docName}</p>
            <p>Clinical Practitioner</p>
            {(clinicMeta?.phone || clinicMeta?.email) && (
              <p>
                {[clinicMeta?.phone, clinicMeta?.email].filter(Boolean).join(' | ')}
              </p>
            )}
          </div>
        </div>

        {/* Patient Details Banner Grid */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 p-4 bg-surface/30 border border-border rounded-lg mb-8 text-xxs">
          <div className="space-y-0.5">
            <span className="text-text-secondary uppercase font-bold tracking-wider">Patient Name</span>
            <p className="text-text-primary font-bold text-xs">{patientName}</p>
          </div>
          <div className="space-y-0.5">
            <span className="text-text-secondary uppercase font-bold tracking-wider">Patient ID</span>
            <p className="text-text-primary font-mono font-semibold">{patient?.patientCode || 'N/A'}</p>
          </div>
          <div className="space-y-0.5">
            <span className="text-text-secondary uppercase font-bold tracking-wider">Age / Gender</span>
            <p className="text-text-primary font-semibold">{age} Yrs / {patient?.gender || 'N/A'}</p>
          </div>
          <div className="space-y-0.5">
            <span className="text-text-secondary uppercase font-bold tracking-wider">Date</span>
            <p className="text-text-primary font-semibold">{new Date(consultation.createdAt).toLocaleDateString()}</p>
          </div>
        </div>

        {/* Dynamic Vitals Panel */}
        {Vit && (Object.values(Vit).some(v => v)) && (
          <div className="mb-8">
            <h3 className="text-xxs font-black text-text-secondary uppercase tracking-wider mb-3">Vitals Check</h3>
            <div className="grid grid-cols-3 md:grid-cols-6 gap-3">
              {Vit.temperature && (
                <div className="p-2 border border-border rounded-lg bg-surface/10 text-center">
                  <span className="text-xxs text-text-secondary">Temp</span>
                  <p className="text-xs font-bold text-text-primary">{Vit.temperature} °F</p>
                </div>
              )}
              {Vit.bp && (
                <div className="p-2 border border-border rounded-lg bg-surface/10 text-center">
                  <span className="text-xxs text-text-secondary">BP</span>
                  <p className="text-xs font-bold text-text-primary">{Vit.bp} mmHg</p>
                </div>
              )}
              {Vit.pulse && (
                <div className="p-2 border border-border rounded-lg bg-surface/10 text-center">
                  <span className="text-xxs text-text-secondary">Pulse</span>
                  <p className="text-xs font-bold text-text-primary">{Vit.pulse} bpm</p>
                </div>
              )}
              {Vit.spo2 && (
                <div className="p-2 border border-border rounded-lg bg-surface/10 text-center">
                  <span className="text-xxs text-text-secondary">SpO2</span>
                  <p className="text-xs font-bold text-text-primary">{Vit.spo2} %</p>
                </div>
              )}
              {Vit.weight && (
                <div className="p-2 border border-border rounded-lg bg-surface/10 text-center">
                  <span className="text-xxs text-text-secondary">Weight</span>
                  <p className="text-xs font-bold text-text-primary">{Vit.weight} kg</p>
                </div>
              )}
              {Vit.height && (
                <div className="p-2 border border-border rounded-lg bg-surface/10 text-center">
                  <span className="text-xxs text-text-secondary">Height</span>
                  <p className="text-xs font-bold text-text-primary">{Vit.height} cm</p>
                </div>
              )}
            </div>
          </div>
        )}

        {/* Diagnosis Block */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-8 text-xxs">
          <div className="p-3 border border-border rounded-lg bg-surface/10 space-y-1">
            <span className="font-black text-text-secondary uppercase tracking-wider">Chief Complaint</span>
            <p className="text-xs font-medium text-text-primary">{consultation.chiefComplaint || 'None logged.'}</p>
          </div>
          
          <div className="p-3 border border-border rounded-lg bg-surface/10 space-y-1">
            <span className="font-black text-text-secondary uppercase tracking-wider">Primary Diagnosis</span>
            <p className="text-xs font-bold text-primary">{diag?.primary || 'Clinical evaluation pending final codes.'}</p>
          </div>
        </div>

        {/* Prescription Pad Core Grid */}
        <div className="mb-10">
          <div className="flex items-center space-x-2 border-b-2 border-primary/20 pb-2 mb-4">
            <span className="text-2xl font-bold font-serif text-primary italic">Rx</span>
            <span className="text-xxs font-black text-text-secondary uppercase tracking-wider pt-1.5">Prescribed Medicines</span>
          </div>

          {consultation.prescription && consultation.prescription.length > 0 ? (
            <div className="border border-border rounded-lg overflow-hidden bg-background">
              <table className="w-full text-left text-xs border-collapse">
                <thead>
                  <tr className="border-b border-border bg-surface text-text-secondary font-bold">
                    <th className="p-3">Medicine</th>
                    <th className="p-3">Strength</th>
                    <th className="p-3">Dosage</th>
                    <th className="p-3">Frequency</th>
                    <th className="p-3">Duration</th>
                    <th className="p-3">Food Relation</th>
                    <th className="p-3">Qty</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {consultation.prescription.map((m, idx) => (
                    <React.Fragment key={idx}>
                      <tr className="text-text-primary font-medium hover:bg-surface/5">
                        <td className="p-3 font-bold text-primary">{m.medicineName}</td>
                        <td className="p-3">{m.strength || '-'}</td>
                        <td className="p-3">{m.dosage}</td>
                        <td className="p-3 font-mono">{m.frequency}</td>
                        <td className="p-3">{m.duration}</td>
                        <td className="p-3">{m.beforeAfterFood}</td>
                        <td className="p-3 font-bold">{m.quantity}</td>
                      </tr>
                      {m.instructions && (
                        <tr className="bg-surface/10 text-xxs text-text-secondary">
                          <td colSpan={7} className="px-4 py-2 italic">
                            * Instructions: {m.instructions}
                          </td>
                        </tr>
                      )}
                    </React.Fragment>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <p className="text-xs text-text-muted italic">No pharmacotherapy medicines issued during this consultation.</p>
          )}
        </div>

        {/* Footer follow-up & signature */}
        <div className="mt-12 pt-8 border-t border-border flex justify-between items-end text-xxs">
          <div className="space-y-1.5 max-w-md">
            {(() => {
              const fup = consultation.followUp as { date?: string; notes?: string } | null;
              if (fup && fup.date) {
                return (
                  <div className="bg-primary/5 p-3 border border-primary/10 rounded-lg">
                    <span className="font-black text-primary uppercase tracking-wider block mb-1">Follow-Up Schedule</span>
                    <p className="font-semibold text-text-primary">
                      Date: {new Date(fup.date).toLocaleDateString()}
                    </p>
                    {fup.notes && (
                      <p className="text-text-secondary italic mt-0.5">Notes: {fup.notes}</p>
                    )}
                  </div>
                );
              }
              return null;
            })()}
            <p className="text-text-muted">This is a digitally compiled prescription pad. Valid only with authentic doctor seal.</p>
          </div>

          <div className="text-center space-y-4 w-48">
            <div className="border-b border-text-secondary/30 h-10 w-full"></div>
            <div>
              <p className="font-bold text-text-primary">Dr. {docName}</p>
              <p className="text-text-secondary">Signature & Stamp</p>
            </div>
          </div>
        </div>

      </div>

      <style jsx global>{`
        @media print {
          body {
            background: white !important;
            color: black !important;
            font-size: 12pt !important;
          }
          .print\\:hidden {
            display: none !important;
          }
          .print\\:shadow-none {
            box-shadow: none !important;
          }
          .print\\:border-none {
            border: none !important;
          }
          .print\\:p-0 {
            padding: 0 !important;
          }
          .print\\:my-0 {
            margin: 0 !important;
          }
        }
      `}</style>
    </ProtectedRoute>
  );
}
