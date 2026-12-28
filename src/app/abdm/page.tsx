/**
 * File: page.tsx
 *
 * Purpose:
 * National Digital Health Mission (ABDM) and HL7 FHIR Interoperability console for Next.js.
 * Implements M1 ABHA generation & verification, M2 HL7 FHIR R4 document assembly and export,
 * and M3 patient-mediated health data consent management.
 *
 * Why this file exists:
 * Equips healthcare providers with compliant tools to issue 14-digit ABHA cards,
 * verify Aadhaar KYC, inspect NRCeS FHIR R4 document bundles, and honor patient consent
 * revocation in real time per national regulatory standards.
 *
 * Important:
 * - Never displays unmasked Aadhaar numbers on the screen.
 * - FHIR R4 documents strictly preserve clinical integrity and immutable audit timestamps.
 *
 * Related features:
 * Patient Registration, Electronic Health Records (EHR), OPD Consultations, Discharge Summaries.
 */

"use client";

import React, { useState, useEffect, useCallback } from "react";
import { useAuth } from "@/context/AuthContext";
import { api } from "@/services/api-client";
import {
  Permission,
  AbhaProfileDetails,
  FhirBundleDetails,
  AbdmSummaryDetails,
  PatientDetails,
} from "@/types";
import {
  Globe,
  ShieldCheck,
  FileCode2,
  CheckCircle2,
  AlertCircle,
  Search,
  Plus,
  RefreshCw,
  QrCode,
  Lock,
  UserCheck,
  Copy,
} from "lucide-react";

export default function AbdmGatewayPage() {
  const { hasPermission } = useAuth();

  const [activeTab, setActiveTab] = useState<"profiles" | "fhir" | "consent">("profiles");
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);

  // Summary KPIs
  const [summary, setSummary] = useState<AbdmSummaryDetails>({
    totalLinkedAbha: 0,
    kycVerifiedCount: 0,
    totalFhirBundles: 0,
    activeConsents: 0,
    bundleBreakdown: [],
  });

  // ABHA Profiles
  const [profiles, setProfiles] = useState<AbhaProfileDetails[]>([]);
  const [searchQuery, setSearchQuery] = useState<string>("");

  // FHIR Bundles
  const [fhirBundles, setFhirBundles] = useState<FhirBundleDetails[]>([]);
  const [selectedBundleType, setSelectedBundleType] = useState<string>("ALL");

  // Patients for dropdowns
  const [patients, setPatients] = useState<PatientDetails[]>([]);

  // Modals state
  const [isEnrollModalOpen, setIsEnrollModalOpen] = useState<boolean>(false);
  const [enrollStep, setEnrollStep] = useState<1 | 2>(1);
  const [enrollPatientId, setEnrollPatientId] = useState<string>("");
  const [enrollIdentifier, setEnrollIdentifier] = useState<string>("");
  const [preferredHandle, setPreferredHandle] = useState<string>("");
  const [enrollTxnId, setEnrollTxnId] = useState<string>("");
  const [maskedId, setMaskedId] = useState<string>("");
  const [otpCode, setOtpCode] = useState<string>("");
  const [enrolling, setEnrolling] = useState<boolean>(false);

  // FHIR Generate Modal
  const [isFhirModalOpen, setIsFhirModalOpen] = useState<boolean>(false);
  const [fhirPatientId, setFhirPatientId] = useState<string>("");
  const [fhirType, setFhirType] = useState<string>("OPD_CONSULT");
  const [generatingFhir, setGeneratingFhir] = useState<boolean>(false);

  // FHIR JSON Inspector Modal
  const [inspectingBundle, setInspectingBundle] = useState<FhirBundleDetails | null>(null);
  const [copiedJson, setCopiedJson] = useState<boolean>(false);

  // Digital ABHA Card Modal
  const [activeAbhaCard, setActiveAbhaCard] = useState<AbhaProfileDetails | null>(null);

  /**
   * Function: loadData
   *
   * Why:
   * Aggregates real-time ABDM stats, profile lists, and FHIR document catalog.
   */
  const loadData = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);

      const [summaryRes, profilesRes, fhirRes, patientsRes] = await Promise.all([
        api.get<AbdmSummaryDetails>("abdm/summary", { skipCache: true }).catch(() => null),
        api.get<{ data: AbhaProfileDetails[] }>(`abdm/profiles?search=${encodeURIComponent(searchQuery)}`, { skipCache: true }),
        api.get<{ data: FhirBundleDetails[] }>("abdm/fhir/bundles", { skipCache: true }),
        api.get<PatientDetails[] | { data: PatientDetails[] }>("patients", { skipCache: true }).catch(() => ({ data: [] })),
      ]);

      if (summaryRes?.data) setSummary(summaryRes.data);
      if (profilesRes?.data?.data) setProfiles(profilesRes.data.data);
      if (fhirRes?.data?.data) setFhirBundles(fhirRes.data.data);

      const resolvedPatients = Array.isArray(patientsRes?.data)
        ? patientsRes.data
        : (patientsRes?.data as { data?: PatientDetails[] })?.data || [];
      setPatients(resolvedPatients);
    } catch (err: unknown) {
      console.error("Failed to load ABDM gateway data:", err);
      const apiErr = err as { response?: { data?: { message?: string } } };
      setError(apiErr?.response?.data?.message || "Failed to load ABDM gateway records.");
    } finally {
      setLoading(false);
    }
  }, [searchQuery]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  /**
   * Function: handleInitiateEnrollment
   *
   * Why:
   * Dispatches ABDM M1 OTP initiation challenge via Aadhaar or Mobile.
   *
   * Business rule:
   * Citizen must exist in clinic patient registry; displays masked phone/Aadhaar on Step 2.
   */
  const handleInitiateEnrollment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!enrollPatientId) return;

    try {
      setEnrolling(true);
      setError(null);
      const res = await api.post<{ txnId: string; maskedIdentifier: string }>("abdm/enrollment/initiate", {
        patientId: enrollPatientId,
        identifier: enrollIdentifier || undefined,
        preferredAbhaAddress: preferredHandle || undefined,
        verificationMethod: "AADHAAR_OTP",
      });

      setEnrollTxnId(res.data.txnId);
      setMaskedId(res.data.maskedIdentifier);
      setEnrollStep(2);
      setSuccessMessage("OTP challenge dispatched successfully. (Sandbox Test OTP: 123456)");
    } catch (err: unknown) {
      const apiErr = err as { response?: { data?: { message?: string } } };
      setError(apiErr?.response?.data?.message || "Failed to initiate ABDM enrollment OTP.");
    } finally {
      setEnrolling(false);
    }
  };

  /**
   * Function: handleVerifyOtp
   *
   * Why:
   * Completes citizen verification and creates permanent 14-digit ABHA profile.
   */
  const handleVerifyOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!otpCode || !enrollPatientId) return;

    try {
      setEnrolling(true);
      setError(null);
      await api.post(`abdm/enrollment/verify-otp/${enrollPatientId}`, {
        txnId: enrollTxnId || "mock-txn",
        otp: otpCode,
      });

      setSuccessMessage("Citizen successfully verified and linked with digital ABHA ID!");
      setIsEnrollModalOpen(false);
      setEnrollStep(1);
      setOtpCode("");
      setEnrollPatientId("");
      setEnrollIdentifier("");
      setPreferredHandle("");
      loadData();
    } catch (err: unknown) {
      const apiErr = err as { response?: { data?: { message?: string } } };
      setError(apiErr?.response?.data?.message || "OTP verification failed. Please check the code and try again.");
    } finally {
      setEnrolling(false);
    }
  };

  /**
   * Function: handleGenerateFhir
   *
   * Why:
   * Compiles an HL7 FHIR R4 standardized JSON bundle for the patient encounter.
   */
  const handleGenerateFhir = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!fhirPatientId) return;

    try {
      setGeneratingFhir(true);
      setError(null);
      const res = await api.post<{ data: FhirBundleDetails } | FhirBundleDetails>("abdm/fhir/generate", {
        patientId: fhirPatientId,
        bundleType: fhirType,
      });

      const newBundle = "data" in res.data ? res.data.data : res.data;
      setSuccessMessage(`HL7 FHIR R4 document bundle generated successfully: ${newBundle?.id || ""}`);
      setIsFhirModalOpen(false);
      setFhirPatientId("");
      loadData();
    } catch (err: unknown) {
      const apiErr = err as { response?: { data?: { message?: string } } };
      setError(apiErr?.response?.data?.message || "Failed to generate FHIR R4 bundle.");
    } finally {
      setGeneratingFhir(false);
    }
  };

  /**
   * Function: handleToggleConsent
   *
   * Why:
   * Grants or revokes patient data sharing consent under ABDM Milestone 3 guidelines.
   */
  const handleToggleConsent = async (profile: AbhaProfileDetails) => {
    const nextStatus = profile.consentStatus === "GRANTED" ? "REVOKED" : "GRANTED";
    try {
      setError(null);
      await api.patch(`abdm/consent/${profile.patientId}`, {
        consentStatus: nextStatus,
      });
      setSuccessMessage(`Consent status for ${profile.patient?.firstName || "Patient"} updated to ${nextStatus}.`);
      loadData();
    } catch (err: unknown) {
      const apiErr = err as { response?: { data?: { message?: string } } };
      setError(apiErr?.response?.data?.message || "Failed to update consent status.");
    }
  };

  const filteredBundles = selectedBundleType === "ALL"
    ? fhirBundles
    : fhirBundles.filter((b) => b.bundleType === selectedBundleType);

  return (
    <div className="space-y-6 p-4 md:p-8 max-w-7xl mx-auto">
      {/* Top Header */}
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4 border-b border-gray-200 dark:border-gray-800 pb-5">
        <div>
          <div className="flex items-center gap-2">
            <span className="p-2 bg-indigo-50 dark:bg-indigo-950/40 text-indigo-600 dark:text-indigo-400 rounded-lg">
              <Globe className="w-6 h-6" />
            </span>
            <h1 className="text-2xl md:text-3xl font-bold text-gray-900 dark:text-white">
              ABDM &amp; HL7 FHIR Interoperability Gateway
            </h1>
          </div>
          <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">
            National Health Authority (NHA) Universal Identity (ABHA M1), NRCeS FHIR R4 Bundles (M2), &amp; Consent Manager (M3)
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <button
            onClick={() => loadData()}
            className="p-2 border border-gray-300 dark:border-gray-700 rounded-lg hover:bg-gray-100 dark:hover:bg-gray-800 transition text-gray-600 dark:text-gray-300"
            title="Refresh Registry"
          >
            <RefreshCw className={`w-4 h-4 ${loading ? "animate-spin" : ""}`} />
          </button>

          {hasPermission(Permission.FHIR_BUNDLE_EXPORT) && (
            <button
              onClick={() => setIsFhirModalOpen(true)}
              className="inline-flex items-center gap-2 px-3.5 py-2 text-sm font-medium bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg shadow-sm transition"
            >
              <FileCode2 className="w-4 h-4" />
              Generate FHIR Bundle
            </button>
          )}

          {hasPermission(Permission.ABDM_LINK_MANAGE) && (
            <button
              onClick={() => {
                setEnrollStep(1);
                setIsEnrollModalOpen(true);
              }}
              className="inline-flex items-center gap-2 px-3.5 py-2 text-sm font-medium bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg shadow-sm transition"
            >
              <Plus className="w-4 h-4" />
              Link / Enroll ABHA
            </button>
          )}
        </div>
      </div>

      {/* Alerts */}
      {error && (
        <div className="p-4 bg-red-50 dark:bg-red-950/30 border border-red-200 dark:border-red-900 rounded-lg flex items-center gap-3 text-red-700 dark:text-red-400 text-sm">
          <AlertCircle className="w-5 h-5 flex-shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {successMessage && (
        <div className="p-4 bg-emerald-50 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-900 rounded-lg flex items-center justify-between text-emerald-700 dark:text-emerald-400 text-sm">
          <div className="flex items-center gap-3">
            <CheckCircle2 className="w-5 h-5 flex-shrink-0" />
            <span>{successMessage}</span>
          </div>
          <button onClick={() => setSuccessMessage(null)} className="text-xs font-semibold hover:underline">
            Dismiss
          </button>
        </div>
      )}

      {/* KPI Stat Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="p-4 rounded-xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 shadow-sm flex items-center gap-4">
          <div className="p-3 bg-blue-50 dark:bg-blue-950/40 text-blue-600 dark:text-blue-400 rounded-lg">
            <QrCode className="w-6 h-6" />
          </div>
          <div>
            <p className="text-xs font-medium text-gray-500 dark:text-gray-400">Total Linked ABHA</p>
            <p className="text-2xl font-bold text-gray-900 dark:text-white mt-0.5">{summary.totalLinkedAbha}</p>
          </div>
        </div>

        <div className="p-4 rounded-xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 shadow-sm flex items-center gap-4">
          <div className="p-3 bg-emerald-50 dark:bg-emerald-950/40 text-emerald-600 dark:text-emerald-400 rounded-lg">
            <UserCheck className="w-6 h-6" />
          </div>
          <div>
            <p className="text-xs font-medium text-gray-500 dark:text-gray-400">Aadhaar KYC Verified</p>
            <p className="text-2xl font-bold text-gray-900 dark:text-white mt-0.5">{summary.kycVerifiedCount}</p>
          </div>
        </div>

        <div className="p-4 rounded-xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 shadow-sm flex items-center gap-4">
          <div className="p-3 bg-purple-50 dark:bg-purple-950/40 text-purple-600 dark:text-purple-400 rounded-lg">
            <FileCode2 className="w-6 h-6" />
          </div>
          <div>
            <p className="text-xs font-medium text-gray-500 dark:text-gray-400">HL7 FHIR R4 Bundles</p>
            <p className="text-2xl font-bold text-gray-900 dark:text-white mt-0.5">{summary.totalFhirBundles}</p>
          </div>
        </div>

        <div className="p-4 rounded-xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 shadow-sm flex items-center gap-4">
          <div className="p-3 bg-amber-50 dark:bg-amber-950/40 text-amber-600 dark:text-amber-400 rounded-lg">
            <ShieldCheck className="w-6 h-6" />
          </div>
          <div>
            <p className="text-xs font-medium text-gray-500 dark:text-gray-400">Active Data Consents</p>
            <p className="text-2xl font-bold text-gray-900 dark:text-white mt-0.5">{summary.activeConsents}</p>
          </div>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex border-b border-gray-200 dark:border-gray-800 space-x-8">
        <button
          onClick={() => setActiveTab("profiles")}
          className={`pb-3 text-sm font-semibold transition border-b-2 flex items-center gap-2 ${
            activeTab === "profiles"
              ? "border-indigo-600 text-indigo-600 dark:text-indigo-400"
              : "border-transparent text-gray-500 hover:text-gray-700 dark:hover:text-gray-300"
          }`}
        >
          <QrCode className="w-4 h-4" />
          ABHA Citizen Registry (M1)
          <span className="ml-1.5 px-2 py-0.5 text-xs bg-gray-100 dark:bg-gray-800 rounded-full font-medium">
            {profiles.length}
          </span>
        </button>

        <button
          onClick={() => setActiveTab("fhir")}
          className={`pb-3 text-sm font-semibold transition border-b-2 flex items-center gap-2 ${
            activeTab === "fhir"
              ? "border-indigo-600 text-indigo-600 dark:text-indigo-400"
              : "border-transparent text-gray-500 hover:text-gray-700 dark:hover:text-gray-300"
          }`}
        >
          <FileCode2 className="w-4 h-4" />
          HL7 FHIR R4 Documents (M2)
          <span className="ml-1.5 px-2 py-0.5 text-xs bg-gray-100 dark:bg-gray-800 rounded-full font-medium">
            {fhirBundles.length}
          </span>
        </button>

        <button
          onClick={() => setActiveTab("consent")}
          className={`pb-3 text-sm font-semibold transition border-b-2 flex items-center gap-2 ${
            activeTab === "consent"
              ? "border-indigo-600 text-indigo-600 dark:text-indigo-400"
              : "border-transparent text-gray-500 hover:text-gray-700 dark:hover:text-gray-300"
          }`}
        >
          <Lock className="w-4 h-4" />
          Consent Management &amp; ABDM Milestones (M3)
        </button>
      </div>

      {/* Tab 1: ABHA Profiles */}
      {activeTab === "profiles" && (
        <div className="space-y-4">
          <div className="flex flex-col sm:flex-row items-center justify-between gap-3 bg-white dark:bg-gray-900 p-3 rounded-lg border border-gray-200 dark:border-gray-800">
            <div className="relative w-full sm:w-80">
              <Search className="w-4 h-4 text-gray-400 absolute left-3 top-2.5" />
              <input
                type="text"
                placeholder="Search ABHA number, handle, or patient..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full pl-9 pr-4 py-1.5 text-sm rounded-lg border border-gray-300 dark:border-gray-700 bg-transparent text-gray-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-indigo-500"
              />
            </div>
            <p className="text-xs text-gray-500 dark:text-gray-400">
              Showing {profiles.length} registered ABHA health profiles
            </p>
          </div>

          <div className="overflow-x-auto rounded-xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 shadow-sm">
            <table className="w-full text-left text-sm text-gray-500 dark:text-gray-400">
              <thead className="bg-gray-50 dark:bg-gray-800/60 text-xs uppercase font-medium text-gray-700 dark:text-gray-300 border-b border-gray-200 dark:border-gray-800">
                <tr>
                  <th className="px-5 py-3">Patient</th>
                  <th className="px-5 py-3">14-Digit ABHA ID</th>
                  <th className="px-5 py-3">ABHA Address</th>
                  <th className="px-5 py-3">KYC Status</th>
                  <th className="px-5 py-3">Consent</th>
                  <th className="px-5 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-200 dark:divide-gray-800">
                {profiles.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="px-5 py-12 text-center text-gray-400">
                      <QrCode className="w-8 h-8 mx-auto mb-2 opacity-50" />
                      No ABHA profiles found. Click &quot;Link / Enroll ABHA&quot; to register a patient.
                    </td>
                  </tr>
                ) : (
                  profiles.map((p) => (
                    <tr key={p.id} className="hover:bg-gray-50 dark:hover:bg-gray-800/40 transition">
                      <td className="px-5 py-3.5 font-medium text-gray-900 dark:text-white">
                        <div className="flex flex-col">
                          <span>
                            {p.patient ? `${p.patient.firstName} ${p.patient.lastName}` : "Unknown Patient"}
                          </span>
                          <span className="text-xs text-gray-400 font-mono">
                            {p.patient?.patientCode || "N/A"} • {p.patient?.phone || "No phone"}
                          </span>
                        </div>
                      </td>
                      <td className="px-5 py-3.5">
                        <span className="font-mono text-xs font-semibold px-2 py-1 bg-indigo-50 dark:bg-indigo-950/50 text-indigo-700 dark:text-indigo-300 rounded border border-indigo-200 dark:border-indigo-900">
                          {p.abhaNumber || "Unassigned"}
                        </span>
                      </td>
                      <td className="px-5 py-3.5 font-mono text-xs text-gray-800 dark:text-gray-200">
                        {p.abhaAddress || "N/A"}
                      </td>
                      <td className="px-5 py-3.5">
                        {p.kycVerified ? (
                          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-medium bg-emerald-100 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300">
                            <CheckCircle2 className="w-3 h-3" />
                            KYC Verified
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-medium bg-amber-100 text-amber-800 dark:bg-amber-950/60 dark:text-amber-300">
                            <AlertCircle className="w-3 h-3" />
                            Pending KYC
                          </span>
                        )}
                      </td>
                      <td className="px-5 py-3.5">
                        <span
                          className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-medium ${
                            p.consentStatus === "GRANTED"
                              ? "bg-blue-100 text-blue-800 dark:bg-blue-950/60 dark:text-blue-300"
                              : "bg-red-100 text-red-800 dark:bg-red-950/60 dark:text-red-300"
                          }`}
                        >
                          {p.consentStatus}
                        </span>
                      </td>
                      <td className="px-5 py-3.5 text-right space-x-2">
                        <button
                          onClick={() => setActiveAbhaCard(p)}
                          className="px-2.5 py-1 text-xs font-medium rounded border border-gray-300 dark:border-gray-700 hover:bg-gray-100 dark:hover:bg-gray-800 text-gray-700 dark:text-gray-300 transition"
                        >
                          View Card
                        </button>
                        {hasPermission(Permission.ABDM_LINK_MANAGE) && (
                          <button
                            onClick={() => handleToggleConsent(p)}
                            className="px-2.5 py-1 text-xs font-medium rounded border border-gray-300 dark:border-gray-700 hover:bg-gray-100 dark:hover:bg-gray-800 text-gray-700 dark:text-gray-300 transition"
                          >
                            {p.consentStatus === "GRANTED" ? "Revoke Consent" : "Grant Consent"}
                          </button>
                        )}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Tab 2: HL7 FHIR Documents */}
      {activeTab === "fhir" && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3 bg-white dark:bg-gray-900 p-3 rounded-lg border border-gray-200 dark:border-gray-800">
            <div className="flex items-center gap-2">
              <span className="text-xs font-medium text-gray-500 dark:text-gray-400">Filter Resource:</span>
              {["ALL", "OPD_CONSULT", "DISCHARGE_SUMMARY", "LAB_REPORT", "PRESCRIPTION"].map((type) => (
                <button
                  key={type}
                  onClick={() => setSelectedBundleType(type)}
                  className={`px-2.5 py-1 text-xs rounded-md font-medium transition ${
                    selectedBundleType === type
                      ? "bg-indigo-600 text-white"
                      : "bg-gray-100 dark:bg-gray-800 text-gray-600 dark:text-gray-300 hover:bg-gray-200"
                  }`}
                >
                  {type.replace(/_/g, " ")}
                </button>
              ))}
            </div>
            <p className="text-xs text-gray-500 dark:text-gray-400">
              NRCeS FHIR R4 Compliant Documents
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {filteredBundles.length === 0 ? (
              <div className="col-span-2 p-12 text-center rounded-xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 text-gray-400">
                <FileCode2 className="w-8 h-8 mx-auto mb-2 opacity-50" />
                No FHIR R4 bundles match the selected filter. Click &quot;Generate FHIR Bundle&quot; above to assemble records.
              </div>
            ) : (
              filteredBundles.map((b) => (
                <div
                  key={b.id}
                  className="p-5 rounded-xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 shadow-sm flex flex-col justify-between space-y-4 hover:border-indigo-400 dark:hover:border-indigo-600 transition"
                >
                  <div>
                    <div className="flex items-center justify-between mb-2">
                      <span className="px-2.5 py-0.5 rounded text-xs font-mono font-semibold bg-purple-50 dark:bg-purple-950/50 text-purple-700 dark:text-purple-300 border border-purple-200 dark:border-purple-900">
                        {b.bundleType.replace(/_/g, " ")}
                      </span>
                      <span className="text-xs text-gray-400 font-mono">
                        {new Date(b.createdAt).toLocaleDateString()}
                      </span>
                    </div>
                    <h3 className="font-semibold text-gray-900 dark:text-white text-base">
                      {b.patient ? `${b.patient.firstName} ${b.patient.lastName}` : "Patient Record"}
                    </h3>
                    <p className="text-xs text-gray-500 dark:text-gray-400 font-mono mt-0.5">
                      Bundle ID: {b.id}
                    </p>
                    <p className="text-xs text-gray-400 mt-2">
                      Standard: HL7 FHIR Release {b.fhirVersion} Document Bundle (Composition root)
                    </p>
                  </div>

                  <div className="flex items-center justify-between pt-3 border-t border-gray-100 dark:border-gray-800 text-xs">
                    <span className="inline-flex items-center gap-1 text-emerald-600 font-medium">
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      Published for Gateway Exchange
                    </span>
                    <button
                      onClick={() => setInspectingBundle(b)}
                      className="inline-flex items-center gap-1 px-3 py-1 font-medium bg-gray-100 dark:bg-gray-800 hover:bg-gray-200 dark:hover:bg-gray-700 text-gray-800 dark:text-gray-200 rounded-lg transition"
                    >
                      <FileCode2 className="w-3.5 h-3.5" />
                      Inspect JSON
                    </button>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      )}

      {/* Tab 3: Consent & Milestones */}
      {activeTab === "consent" && (
        <div className="space-y-6">
          <div className="p-6 rounded-xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 shadow-sm">
            <h2 className="text-lg font-bold text-gray-900 dark:text-white mb-4 flex items-center gap-2">
              <ShieldCheck className="w-5 h-5 text-indigo-600" />
              ABDM Digital Health Integration Milestones Checklist
            </h2>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div className="p-4 rounded-lg border border-emerald-200 dark:border-emerald-900 bg-emerald-50/40 dark:bg-emerald-950/20">
                <div className="flex items-center gap-2 mb-2">
                  <CheckCircle2 className="w-5 h-5 text-emerald-600" />
                  <h3 className="font-semibold text-sm text-gray-900 dark:text-white">Milestone 1 (M1)</h3>
                </div>
                <p className="text-xs text-gray-600 dark:text-gray-300">
                  ABHA Creation &amp; Verification. Generates 14-digit national health identity, facilitates Aadhaar/Mobile OTP KYC authentication, and issues @abdm handles.
                </p>
              </div>

              <div className="p-4 rounded-lg border border-emerald-200 dark:border-emerald-900 bg-emerald-50/40 dark:bg-emerald-950/20">
                <div className="flex items-center gap-2 mb-2">
                  <CheckCircle2 className="w-5 h-5 text-emerald-600" />
                  <h3 className="font-semibold text-sm text-gray-900 dark:text-white">Milestone 2 (M2)</h3>
                </div>
                <p className="text-xs text-gray-600 dark:text-gray-300">
                  HIP (Health Information Provider) Service. Standardizes OPD consultations, IPD summaries, and lab reports into NRCeS HL7 FHIR R4 document bundles for record discovery.
                </p>
              </div>

              <div className="p-4 rounded-lg border border-emerald-200 dark:border-emerald-900 bg-emerald-50/40 dark:bg-emerald-950/20">
                <div className="flex items-center gap-2 mb-2">
                  <CheckCircle2 className="w-5 h-5 text-emerald-600" />
                  <h3 className="font-semibold text-sm text-gray-900 dark:text-white">Milestone 3 (M3)</h3>
                </div>
                <p className="text-xs text-gray-600 dark:text-gray-300">
                  HIU (Health Information User) &amp; Consent Manager. Honors patient consent artifacts, enables cryptographic record linking tokens, and immediate consent revocation.
                </p>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Modal: Enroll / Link ABHA */}
      {isEnrollModalOpen && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-white dark:bg-gray-900 rounded-2xl border border-gray-200 dark:border-gray-800 w-full max-w-lg p-6 shadow-2xl space-y-5">
            <div className="flex items-center justify-between border-b border-gray-200 dark:border-gray-800 pb-3">
              <h2 className="text-lg font-bold text-gray-900 dark:text-white flex items-center gap-2">
                <QrCode className="w-5 h-5 text-indigo-600" />
                {enrollStep === 1 ? "ABHA Citizen Registration (M1)" : "Enter OTP Verification"}
              </h2>
              <button
                onClick={() => setIsEnrollModalOpen(false)}
                className="text-gray-400 hover:text-gray-600 dark:hover:text-gray-300 text-sm font-semibold"
              >
                ✕
              </button>
            </div>

            {enrollStep === 1 ? (
              <form onSubmit={handleInitiateEnrollment} className="space-y-4">
                <div>
                  <label className="block text-xs font-semibold text-gray-700 dark:text-gray-300 mb-1">
                    Select Patient to Link *
                  </label>
                  <select
                    value={enrollPatientId}
                    onChange={(e) => setEnrollPatientId(e.target.value)}
                    required
                    className="w-full px-3 py-2 text-sm rounded-lg border border-gray-300 dark:border-gray-700 bg-transparent text-gray-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-indigo-500"
                  >
                    <option value="">-- Choose Patient --</option>
                    {patients.map((pt) => (
                      <option key={pt.id} value={pt.id}>
                        {pt.firstName} {pt.lastName} ({pt.patientCode})
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-gray-700 dark:text-gray-300 mb-1">
                    Aadhaar (12 Digits) or Mobile (10 Digits)
                  </label>
                  <input
                    type="text"
                    placeholder="e.g. 9876543210 or 123456789012"
                    value={enrollIdentifier}
                    onChange={(e) => setEnrollIdentifier(e.target.value)}
                    className="w-full px-3 py-2 text-sm rounded-lg border border-gray-300 dark:border-gray-700 bg-transparent text-gray-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-indigo-500"
                  />
                  <p className="text-[11px] text-gray-400 mt-1">
                    If left blank, will use the patient&apos;s registered phone number.
                  </p>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-gray-700 dark:text-gray-300 mb-1">
                    Preferred ABHA Address Handle
                  </label>
                  <div className="flex items-center">
                    <input
                      type="text"
                      placeholder="e.g. rahul.sharma"
                      value={preferredHandle}
                      onChange={(e) => setPreferredHandle(e.target.value)}
                      className="w-full px-3 py-2 text-sm rounded-l-lg border border-gray-300 dark:border-gray-700 bg-transparent text-gray-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-indigo-500"
                    />
                    <span className="px-3 py-2 text-sm bg-gray-100 dark:bg-gray-800 border-y border-r border-gray-300 dark:border-gray-700 rounded-r-lg text-gray-500 font-mono">
                      @abdm
                    </span>
                  </div>
                </div>

                <div className="flex items-center justify-end gap-3 pt-3 border-t border-gray-200 dark:border-gray-800">
                  <button
                    type="button"
                    onClick={() => setIsEnrollModalOpen(false)}
                    className="px-4 py-2 text-sm font-medium border border-gray-300 dark:border-gray-700 rounded-lg text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-800 transition"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={enrolling || !enrollPatientId}
                    className="px-5 py-2 text-sm font-medium bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg transition disabled:opacity-50"
                  >
                    {enrolling ? "Dispatching..." : "Send ABDM OTP"}
                  </button>
                </div>
              </form>
            ) : (
              <form onSubmit={handleVerifyOtp} className="space-y-4">
                <div className="p-3 bg-blue-50 dark:bg-blue-950/40 border border-blue-200 dark:border-blue-900 rounded-lg text-xs text-blue-700 dark:text-blue-300">
                  OTP challenge sent to registered channel: <span className="font-mono font-bold">{maskedId}</span>.
                  <br />
                  <span className="font-semibold text-blue-900 dark:text-blue-200">Sandbox Test OTP: 123456</span>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-gray-700 dark:text-gray-300 mb-1">
                    6-Digit Verification Code *
                  </label>
                  <input
                    type="text"
                    maxLength={6}
                    placeholder="123456"
                    value={otpCode}
                    onChange={(e) => setOtpCode(e.target.value)}
                    required
                    className="w-full text-center tracking-widest font-mono text-lg px-3 py-2 rounded-lg border border-gray-300 dark:border-gray-700 bg-transparent text-gray-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-indigo-500"
                  />
                </div>

                <div className="flex items-center justify-between pt-3 border-t border-gray-200 dark:border-gray-800">
                  <button
                    type="button"
                    onClick={() => setEnrollStep(1)}
                    className="text-xs text-indigo-600 hover:underline"
                  >
                    ← Back to Details
                  </button>
                  <button
                    type="submit"
                    disabled={enrolling || otpCode.length !== 6}
                    className="px-5 py-2 text-sm font-medium bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg transition disabled:opacity-50"
                  >
                    {enrolling ? "Verifying..." : "Verify & Link ABHA"}
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>
      )}

      {/* Modal: Generate FHIR Bundle */}
      {isFhirModalOpen && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-white dark:bg-gray-900 rounded-2xl border border-gray-200 dark:border-gray-800 w-full max-w-lg p-6 shadow-2xl space-y-5">
            <div className="flex items-center justify-between border-b border-gray-200 dark:border-gray-800 pb-3">
              <h2 className="text-lg font-bold text-gray-900 dark:text-white flex items-center gap-2">
                <FileCode2 className="w-5 h-5 text-emerald-600" />
                Assemble HL7 FHIR R4 Document Bundle
              </h2>
              <button
                onClick={() => setIsFhirModalOpen(false)}
                className="text-gray-400 hover:text-gray-600 dark:hover:text-gray-300 text-sm font-semibold"
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleGenerateFhir} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-gray-700 dark:text-gray-300 mb-1">
                  Select Patient Record *
                </label>
                <select
                  value={fhirPatientId}
                  onChange={(e) => setFhirPatientId(e.target.value)}
                  required
                  className="w-full px-3 py-2 text-sm rounded-lg border border-gray-300 dark:border-gray-700 bg-transparent text-gray-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-indigo-500"
                >
                  <option value="">-- Choose Patient --</option>
                  {patients.map((pt) => (
                    <option key={pt.id} value={pt.id}>
                      {pt.firstName} {pt.lastName} ({pt.patientCode})
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-gray-700 dark:text-gray-300 mb-1">
                  Clinical Document Type (FHIR Composition) *
                </label>
                <select
                  value={fhirType}
                  onChange={(e) => setFhirType(e.target.value)}
                  className="w-full px-3 py-2 text-sm rounded-lg border border-gray-300 dark:border-gray-700 bg-transparent text-gray-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-indigo-500"
                >
                  <option value="OPD_CONSULT">OPD Clinical Consultation Note (SNOMED 371530004)</option>
                  <option value="DISCHARGE_SUMMARY">Inpatient Discharge Summary (SNOMED 373942005)</option>
                  <option value="LAB_REPORT">Diagnostic &amp; Laboratory Report</option>
                  <option value="PRESCRIPTION">Electronic Prescription Record</option>
                </select>
              </div>

              <div className="p-3 bg-gray-50 dark:bg-gray-800/60 rounded-lg text-xs text-gray-500 space-y-1">
                <p className="font-semibold text-gray-700 dark:text-gray-300">Compliant FHIR Structure:</p>
                <p>• Bundle (type: &quot;document&quot;)</p>
                <p>• Entry 1: Composition (mandatory root header)</p>
                <p>• Entry 2: Patient demographics &amp; national ABHA identifier</p>
                <p>• Entry 3: Organization &amp; attending physician profile</p>
              </div>

              <div className="flex items-center justify-end gap-3 pt-3 border-t border-gray-200 dark:border-gray-800">
                <button
                  type="button"
                  onClick={() => setIsFhirModalOpen(false)}
                  className="px-4 py-2 text-sm font-medium border border-gray-300 dark:border-gray-700 rounded-lg text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-800 transition"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={generatingFhir || !fhirPatientId}
                  className="px-5 py-2 text-sm font-medium bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg transition disabled:opacity-50"
                >
                  {generatingFhir ? "Compiling..." : "Assemble & Publish Bundle"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal: Digital ABHA Card Visualizer */}
      {activeAbhaCard && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-white dark:bg-gray-900 rounded-2xl border border-gray-200 dark:border-gray-800 w-full max-w-md p-6 shadow-2xl space-y-5">
            <div className="flex items-center justify-between border-b border-gray-200 dark:border-gray-800 pb-3">
              <h2 className="text-base font-bold text-gray-900 dark:text-white">
                Official Digital ABHA Card
              </h2>
              <button
                onClick={() => setActiveAbhaCard(null)}
                className="text-gray-400 hover:text-gray-600 dark:hover:text-gray-300 text-sm font-semibold"
              >
                ✕
              </button>
            </div>

            {/* ABHA Card Graphics */}
            <div className="rounded-2xl p-5 bg-gradient-to-br from-indigo-700 via-indigo-800 to-blue-900 text-white shadow-xl relative overflow-hidden">
              <div className="absolute right-[-20px] top-[-20px] w-36 h-36 bg-white/10 rounded-full blur-xl pointer-events-none" />

              <div className="flex items-center justify-between border-b border-white/20 pb-3 mb-4">
                <div className="flex items-center gap-2">
                  <Globe className="w-5 h-5 text-amber-300" />
                  <span className="text-xs font-bold tracking-wider uppercase">Ayushman Bharat</span>
                </div>
                <span className="text-[10px] font-semibold bg-white/20 px-2 py-0.5 rounded-full uppercase">
                  National Health Authority
                </span>
              </div>

              <div className="flex items-center justify-between gap-4">
                <div className="space-y-1">
                  <p className="text-xs text-indigo-200">Name</p>
                  <p className="font-bold text-lg leading-tight">
                    {activeAbhaCard.patient
                      ? `${activeAbhaCard.patient.firstName} ${activeAbhaCard.patient.lastName}`
                      : "Citizen"}
                  </p>
                  <p className="text-xs text-indigo-200 mt-2">ABHA Address</p>
                  <p className="font-mono text-xs font-medium text-amber-200">
                    {activeAbhaCard.abhaAddress || "N/A"}
                  </p>
                </div>

                <div className="p-2 bg-white rounded-xl shadow">
                  <QrCode className="w-16 h-16 text-gray-900" />
                </div>
              </div>

              <div className="mt-5 pt-3 border-t border-white/20 flex items-center justify-between">
                <div>
                  <p className="text-[10px] text-indigo-200 uppercase">ABHA Number</p>
                  <p className="font-mono text-base font-bold tracking-wider">
                    {activeAbhaCard.abhaNumber || "00-0000-0000-0000"}
                  </p>
                </div>
                <div className="text-right">
                  <p className="text-[10px] text-indigo-200 uppercase">Status</p>
                  <span className="text-xs font-semibold text-emerald-300">
                    {activeAbhaCard.kycVerified ? "Verified" : "Active"}
                  </span>
                </div>
              </div>
            </div>

            <div className="text-center">
              <button
                onClick={() => setActiveAbhaCard(null)}
                className="w-full py-2 text-sm font-medium border border-gray-300 dark:border-gray-700 rounded-lg text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-800 transition"
              >
                Close Preview
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Modal: FHIR JSON Inspector */}
      {inspectingBundle && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-white dark:bg-gray-900 rounded-2xl border border-gray-200 dark:border-gray-800 w-full max-w-3xl p-6 shadow-2xl space-y-4 max-h-[85vh] flex flex-col">
            <div className="flex items-center justify-between border-b border-gray-200 dark:border-gray-800 pb-3 flex-shrink-0">
              <div>
                <h2 className="text-base font-bold text-gray-900 dark:text-white flex items-center gap-2">
                  <FileCode2 className="w-5 h-5 text-purple-600" />
                  HL7 FHIR R4 Bundle JSON Inspector
                </h2>
                <p className="text-xs text-gray-400 font-mono mt-0.5">
                  ID: {inspectingBundle.id} • Type: {inspectingBundle.bundleType}
                </p>
              </div>
              <button
                onClick={() => {
                  setInspectingBundle(null);
                  setCopiedJson(false);
                }}
                className="text-gray-400 hover:text-gray-600 dark:hover:text-gray-300 text-sm font-semibold"
              >
                ✕
              </button>
            </div>

            <div className="flex-1 overflow-auto bg-gray-950 p-4 rounded-xl border border-gray-800">
              <pre className="text-xs font-mono text-emerald-400 whitespace-pre">
                {JSON.stringify(inspectingBundle.bundleJson, null, 2)}
              </pre>
            </div>

            <div className="flex items-center justify-between pt-3 border-t border-gray-200 dark:border-gray-800 flex-shrink-0">
              <button
                onClick={() => {
                  navigator.clipboard.writeText(JSON.stringify(inspectingBundle.bundleJson, null, 2));
                  setCopiedJson(true);
                  setTimeout(() => setCopiedJson(false), 2000);
                }}
                className="inline-flex items-center gap-2 px-3 py-1.5 text-xs font-medium rounded-lg bg-gray-100 dark:bg-gray-800 hover:bg-gray-200 dark:hover:bg-gray-700 text-gray-800 dark:text-gray-200 transition"
              >
                <Copy className="w-3.5 h-3.5" />
                {copiedJson ? "Copied to Clipboard!" : "Copy Raw JSON"}
              </button>

              <button
                onClick={() => {
                  setInspectingBundle(null);
                  setCopiedJson(false);
                }}
                className="px-4 py-1.5 text-xs font-medium bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg transition"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
