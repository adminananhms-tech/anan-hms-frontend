"use client";

import React, { useState, useEffect, useCallback } from "react";
import {
  BarChart3,
  Download,
  Printer,
  Calendar,
  Users,
  CreditCard,
  AlertTriangle,
  Stethoscope,
  CheckCircle2,
  XCircle,
  Clock,
  ArrowUpRight,
  RefreshCw,
  PieChart,
  FileSpreadsheet,
} from "lucide-react";
import { api, BASE_URL } from "@/services/api-client";
import {
  ComprehensiveClinicReport,
  AnalyticsPeriod,
  Permission,
} from "@clinic-management/types";
import { ProtectedRoute } from "@/components/common/ProtectedRoute";

export default function ReportsPage() {
  const [period, setPeriod] = useState<AnalyticsPeriod>("ALL");
  const [report, setReport] = useState<ComprehensiveClinicReport | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<"OVERVIEW" | "FINANCIALS" | "PATIENTS" | "APPOINTMENTS" | "DOCTORS" | "LEAKAGE">("OVERVIEW");
  const [isExporting, setIsExporting] = useState(false);

  const fetchReport = useCallback(async () => {
    setIsLoading(true);
    try {
      const res = await api.get<ComprehensiveClinicReport>(`reports/summary?period=${period}`);
      if (res.data) {
        setReport(res.data);
      }
    } catch (error) {
      console.error("Failed to load clinic executive report:", error);
    } finally {
      setIsLoading(false);
    }
  }, [period]);

  useEffect(() => {
    fetchReport();
  }, [fetchReport]);

  const handleDownloadCsv = async (reportType: "FINANCIALS" | "PATIENTS" | "APPOINTMENTS" | "DOCTORS" | "LEAKAGE") => {
    setIsExporting(true);
    try {
      const token =
        typeof window !== "undefined"
          ? localStorage.getItem("access_token") || sessionStorage.getItem("access_token")
          : "";
      const url = `${BASE_URL}/reports/export/csv?reportType=${reportType}&period=${period}`;
      
      const response = await fetch(url, {
        headers: { Authorization: `Bearer ${token}` },
      });

      if (!response.ok) throw new Error("Failed to download CSV");

      const blob = await response.blob();
      const downloadUrl = window.URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = downloadUrl;
      a.download = `${reportType.toLowerCase()}_report_${period.toLowerCase()}_${new Date().toISOString().split("T")[0]}.csv`;
      document.body.appendChild(a);
      a.click();
      a.remove();
    } catch (err) {
      console.error("CSV Download error:", err);
    } finally {
      setIsExporting(false);
    }
  };

  const handlePrint = () => {
    window.print();
  };

  return (
    <ProtectedRoute permission={Permission.REPORT_VIEW}>
      <div className="space-y-8 max-w-7xl mx-auto pb-16 print:p-0 print:max-w-full">
        {/* Page Header */}
        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4 border-b border-border pb-6 print:border-none">
          <div className="space-y-1">
            <div className="flex items-center space-x-3">
              <div className="p-2.5 bg-primary/10 border border-primary/20 rounded-xl text-primary glow-btn print:hidden">
                <BarChart3 className="w-6 h-6" />
              </div>
              <div>
                <h1 className="text-2xl font-black text-text-primary tracking-tight font-sans">
                  Executive Reports & Analytics
                </h1>
                <p className="text-xs text-text-secondary">
                  Holistic business intelligence across clinical volume, doctor utilization, financial velocity & revenue leakages.
                </p>
              </div>
            </div>
          </div>

          {/* Action Toolbar */}
          <div className="flex flex-wrap items-center gap-3 print:hidden">
            {/* Period Selector Tabs */}
            <div className="flex bg-surface border border-border rounded-xl p-1 text-xs font-bold">
              {[
                { id: "TODAY", label: "Today" },
                { id: "WEEK", label: "7 Days" },
                { id: "MONTH", label: "Month" },
                { id: "YEAR", label: "Year" },
                { id: "ALL", label: "All Time" },
              ].map((p) => (
                <button
                  key={p.id}
                  onClick={() => setPeriod(p.id as AnalyticsPeriod)}
                  className={`px-3 py-1.5 rounded-lg transition-all ${
                    period === p.id
                      ? "bg-primary text-background shadow-sm"
                      : "text-text-secondary hover:text-text-primary"
                  }`}
                >
                  {p.label}
                </button>
              ))}
            </div>

            {/* Print Button */}
            <button
              onClick={handlePrint}
              className="flex items-center space-x-1.5 px-3.5 py-2 bg-surface border border-border hover:border-primary text-text-primary rounded-xl text-xs font-bold transition-all duration-150"
              title="Print executive briefing"
            >
              <Printer className="w-4 h-4 text-text-muted" />
              <span>Print Briefing</span>
            </button>

            {/* CSV Export Dropdown */}
            <div className="relative group">
              <button
                disabled={isExporting}
                className="flex items-center space-x-2 px-4 py-2 bg-primary hover:bg-primary-hover text-background rounded-xl text-xs font-bold transition-all shadow-md shadow-primary/10 disabled:opacity-50"
              >
                <Download className="w-4 h-4" />
                <span>Export CSV</span>
              </button>

              <div className="absolute right-0 mt-2 w-48 bg-surface border border-border rounded-xl shadow-2xl z-50 p-2 space-y-1 hidden group-hover:block animate-fade-in text-xs font-medium">
                <button
                  onClick={() => handleDownloadCsv("FINANCIALS")}
                  className="w-full text-left px-3 py-2 rounded-lg hover:bg-surface-hover text-text-primary flex items-center space-x-2"
                >
                  <FileSpreadsheet className="w-3.5 h-3.5 text-emerald-400" />
                  <span>Financial Ledger</span>
                </button>
                <button
                  onClick={() => handleDownloadCsv("PATIENTS")}
                  className="w-full text-left px-3 py-2 rounded-lg hover:bg-surface-hover text-text-primary flex items-center space-x-2"
                >
                  <Users className="w-3.5 h-3.5 text-primary" />
                  <span>Patient Roster</span>
                </button>
                <button
                  onClick={() => handleDownloadCsv("APPOINTMENTS")}
                  className="w-full text-left px-3 py-2 rounded-lg hover:bg-surface-hover text-text-primary flex items-center space-x-2"
                >
                  <Calendar className="w-3.5 h-3.5 text-purple-400" />
                  <span>Appointment Logs</span>
                </button>
                <button
                  onClick={() => handleDownloadCsv("DOCTORS")}
                  className="w-full text-left px-3 py-2 rounded-lg hover:bg-surface-hover text-text-primary flex items-center space-x-2"
                >
                  <Stethoscope className="w-3.5 h-3.5 text-cyan-400" />
                  <span>Doctor Throughput</span>
                </button>
                <button
                  onClick={() => handleDownloadCsv("LEAKAGE")}
                  className="w-full text-left px-3 py-2 rounded-lg hover:bg-surface-hover text-text-primary flex items-center space-x-2"
                >
                  <AlertTriangle className="w-3.5 h-3.5 text-amber-400" />
                  <span>Revenue Leakages</span>
                </button>
              </div>
            </div>

            <button
              onClick={fetchReport}
              className="p-2 bg-surface border border-border hover:border-primary text-text-secondary hover:text-text-primary rounded-xl transition-all duration-150"
              title="Refresh Analytics"
            >
              <RefreshCw className={`w-4 h-4 ${isLoading ? "animate-spin text-primary" : ""}`} />
            </button>
          </div>
        </div>

        {/* Loading State */}
        {isLoading && !report ? (
          <div className="p-16 text-center space-y-4">
            <RefreshCw className="w-8 h-8 text-primary animate-spin mx-auto" />
            <p className="text-sm font-bold text-text-primary">Calculating real-time analytics across all 21 models...</p>
          </div>
        ) : report ? (
          <>
            {/* Top 5 KPI Summary Strip */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
              {/* Collected Revenue */}
              <div className="glass-card p-5 space-y-2">
                <div className="flex justify-between items-start">
                  <span className="text-xxs font-bold text-text-secondary uppercase tracking-wider">
                    Collected Revenue
                  </span>
                  <div className="p-1.5 bg-emerald-500/10 border border-emerald-500/20 rounded-lg text-emerald-400">
                    <CreditCard className="w-4 h-4" />
                  </div>
                </div>
                <div>
                  <span className="text-2xl font-black text-emerald-400 font-mono">
                    ${report.financials.collectedRevenue.toLocaleString()}
                  </span>
                  <p className="text-xxs text-text-muted mt-0.5">
                    Billed: ${report.financials.billedRevenue.toLocaleString()}
                  </p>
                </div>
              </div>

              {/* Outstanding Balance */}
              <div className="glass-card p-5 space-y-2">
                <div className="flex justify-between items-start">
                  <span className="text-xxs font-bold text-text-secondary uppercase tracking-wider">
                    Outstanding Balance
                  </span>
                  <div className="p-1.5 bg-amber-500/10 border border-amber-500/20 rounded-lg text-amber-400">
                    <Clock className="w-4 h-4" />
                  </div>
                </div>
                <div>
                  <span className="text-2xl font-black text-amber-400 font-mono">
                    ${report.financials.outstandingRevenue.toLocaleString()}
                  </span>
                  <p className="text-xxs text-text-muted mt-0.5">
                    Collection Rate: {report.financials.collectionRatePercentage}%
                  </p>
                </div>
              </div>

              {/* Total Patients */}
              <div className="glass-card p-5 space-y-2">
                <div className="flex justify-between items-start">
                  <span className="text-xxs font-bold text-text-secondary uppercase tracking-wider">
                    Patients Registered
                  </span>
                  <div className="p-1.5 bg-primary/10 border border-primary/20 rounded-lg text-primary">
                    <Users className="w-4 h-4" />
                  </div>
                </div>
                <div>
                  <span className="text-2xl font-black text-primary font-mono">
                    {report.patients.totalPatients}
                  </span>
                  <p className="text-xxs text-text-muted mt-0.5">
                    +{report.patients.newPatients} new in range
                  </p>
                </div>
              </div>

              {/* Appointments */}
              <div className="glass-card p-5 space-y-2">
                <div className="flex justify-between items-start">
                  <span className="text-xxs font-bold text-text-secondary uppercase tracking-wider">
                    Appointments
                  </span>
                  <div className="p-1.5 bg-purple-500/10 border border-purple-500/20 rounded-lg text-purple-400">
                    <Calendar className="w-4 h-4" />
                  </div>
                </div>
                <div>
                  <span className="text-2xl font-black text-purple-400 font-mono">
                    {report.appointments.totalAppointments}
                  </span>
                  <p className="text-xxs text-text-muted mt-0.5">
                    {report.appointments.completionRatePercentage}% completed
                  </p>
                </div>
              </div>

              {/* Potential Leakage */}
              <div className="glass-card p-5 space-y-2">
                <div className="flex justify-between items-start">
                  <span className="text-xxs font-bold text-text-secondary uppercase tracking-wider">
                    Potential Leakage ⭐
                  </span>
                  <div className="p-1.5 bg-error/10 border border-error/20 rounded-lg text-error">
                    <AlertTriangle className="w-4 h-4" />
                  </div>
                </div>
                <div>
                  <span className="text-2xl font-black text-error font-mono">
                    ${report.leakage.totalPotentialLeakage.toLocaleString()}
                  </span>
                  <p className="text-xxs text-text-muted mt-0.5">
                    Recovered: ${report.leakage.resolvedLeakageAmount.toLocaleString()}
                  </p>
                </div>
              </div>
            </div>

            {/* Analytical View Tabs */}
            <div className="flex border-b border-border space-x-2 text-xs font-bold print:hidden">
              {[
                { id: "OVERVIEW" as const, label: "Executive Overview", icon: BarChart3 },
                { id: "FINANCIALS" as const, label: "Financial Velocity", icon: CreditCard },
                { id: "PATIENTS" as const, label: "Patient Demographics", icon: Users },
                { id: "APPOINTMENTS" as const, label: "Appointment Flow", icon: Calendar },
                { id: "DOCTORS" as const, label: "Doctor Leaderboard", icon: Stethoscope },
                { id: "LEAKAGE" as const, label: "Revenue Leakage Audit", icon: AlertTriangle },
              ].map((tab) => {
                const Icon = tab.icon;
                const isActive = activeTab === tab.id;
                return (
                  <button
                    key={tab.id}
                    onClick={() => setActiveTab(tab.id)}
                    className={`flex items-center space-x-2 px-4 py-3 border-b-2 font-bold transition-all ${
                      isActive
                        ? "border-primary text-primary bg-primary/5"
                        : "border-transparent text-text-secondary hover:text-text-primary"
                    }`}
                  >
                    <Icon className="w-4 h-4" />
                    <span>{tab.label}</span>
                  </button>
                );
              })}
            </div>

            {/* TAB 1: EXECUTIVE OVERVIEW */}
            {(activeTab === "OVERVIEW" || activeTab === "FINANCIALS") && (
              <div className="space-y-6">
                <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                  {/* Revenue Distribution */}
                  <div className="bg-surface border border-border rounded-2xl p-6 space-y-4 lg:col-span-2">
                    <div className="flex justify-between items-center">
                      <div>
                        <h3 className="font-bold text-text-primary text-sm">
                          Financial Reconciliation Ledger
                        </h3>
                        <p className="text-xxs text-text-secondary">
                          Comparison between clinical projections, actual invoices billed, and funds collected.
                        </p>
                      </div>
                      <span className="px-2.5 py-1 bg-primary/10 text-primary border border-primary/20 rounded-lg text-xxs font-bold">
                        {report.financials.collectionRatePercentage}% Efficiency
                      </span>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 sm:gap-4 pt-2">
                      <div className="p-4 bg-background border border-border rounded-xl space-y-1">
                        <span className="text-xxs text-text-muted font-bold uppercase">Expected</span>
                        <p className="text-xl font-black text-text-primary font-mono">
                          ${report.financials.expectedRevenue.toLocaleString()}
                        </p>
                        <span className="text-xxs text-text-muted">Clinical potential</span>
                      </div>
                      <div className="p-4 bg-background border border-border rounded-xl space-y-1">
                        <span className="text-xxs text-text-muted font-bold uppercase">Billed Invoices</span>
                        <p className="text-xl font-black text-primary font-mono">
                          ${report.financials.billedRevenue.toLocaleString()}
                        </p>
                        <span className="text-xxs text-text-muted">Invoiced amount</span>
                      </div>
                      <div className="p-4 bg-background border border-border rounded-xl space-y-1">
                        <span className="text-xxs text-text-muted font-bold uppercase">Collected Cash</span>
                        <p className="text-xl font-black text-emerald-400 font-mono">
                          ${report.financials.collectedRevenue.toLocaleString()}
                        </p>
                        <span className="text-xxs text-text-muted">Settled in bank</span>
                      </div>
                    </div>

                    {/* Visual Progress Bar */}
                    <div className="space-y-1.5 pt-2">
                      <div className="flex justify-between text-xxs font-bold text-text-secondary">
                        <span>Collection Target Progress</span>
                        <span>{report.financials.collectionRatePercentage}%</span>
                      </div>
                      <div className="w-full bg-background h-3 rounded-full overflow-hidden flex border border-border">
                        <div
                          className="bg-emerald-500 h-full rounded-full transition-all duration-500"
                          style={{ width: `${Math.min(100, report.financials.collectionRatePercentage)}%` }}
                        />
                      </div>
                    </div>
                  </div>

                  {/* Payment Method Breakdown */}
                  <div className="bg-surface border border-border rounded-2xl p-6 space-y-4">
                    <h3 className="font-bold text-text-primary text-sm flex items-center space-x-2">
                      <PieChart className="w-4 h-4 text-purple-400" />
                      <span>Payment Method Mix</span>
                    </h3>

                    <div className="space-y-3 pt-2">
                      {[
                        { label: "Credit / Debit Card", amount: report.financials.paymentMethodBreakdown.card, color: "bg-sky-500" },
                        { label: "Cash Transactions", amount: report.financials.paymentMethodBreakdown.cash, color: "bg-emerald-500" },
                        { label: "UPI Instant Transfer", amount: report.financials.paymentMethodBreakdown.upi, color: "bg-purple-500" },
                        { label: "Online Gateway", amount: report.financials.paymentMethodBreakdown.online, color: "bg-amber-500" },
                      ].map((item) => (
                        <div key={item.label} className="p-3 bg-background border border-border rounded-xl flex justify-between items-center text-xs">
                          <div className="flex items-center space-x-2.5">
                            <span className={`w-2.5 h-2.5 rounded-full ${item.color}`} />
                            <span className="font-medium text-text-primary">{item.label}</span>
                          </div>
                          <span className="font-mono font-bold text-text-primary">
                            ${item.amount.toLocaleString()}
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* TAB 2: PATIENT DEMOGRAPHICS */}
            {(activeTab === "OVERVIEW" || activeTab === "PATIENTS") && (
              <div className="bg-surface border border-border rounded-2xl p-6 space-y-6">
                <div className="flex justify-between items-center">
                  <div>
                    <h3 className="font-bold text-text-primary text-sm">
                      Patient Inflow & Care Distribution
                    </h3>
                    <p className="text-xxs text-text-secondary">
                      Analysis of outpatient (OPD) visits versus inpatient (IPD) hospitalizations and retention.
                    </p>
                  </div>
                  <span className="px-2.5 py-1 bg-purple-500/10 text-purple-400 border border-purple-500/20 rounded-lg text-xxs font-bold">
                    {report.patients.growthRatePercentage}% New Acquisition
                  </span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                  <div className="p-4 bg-background border border-border rounded-xl space-y-1">
                    <span className="text-xxs text-text-muted font-bold uppercase">New Patients</span>
                    <p className="text-2xl font-black text-primary font-mono">{report.patients.newPatients}</p>
                    <span className="text-xxs text-text-muted">Registered in range</span>
                  </div>
                  <div className="p-4 bg-background border border-border rounded-xl space-y-1">
                    <span className="text-xxs text-text-muted font-bold uppercase">Returning Patients</span>
                    <p className="text-2xl font-black text-sky-400 font-mono">{report.patients.returningPatients}</p>
                    <span className="text-xxs text-text-muted">Follow-up consults</span>
                  </div>
                  <div className="p-4 bg-background border border-border rounded-xl space-y-1">
                    <span className="text-xxs text-text-muted font-bold uppercase">Outpatient (OPD)</span>
                    <p className="text-2xl font-black text-emerald-400 font-mono">{report.patients.opdPatients}</p>
                    <span className="text-xxs text-text-muted">Day clinic visits</span>
                  </div>
                  <div className="p-4 bg-background border border-border rounded-xl space-y-1">
                    <span className="text-xxs text-text-muted font-bold uppercase">Inpatient (IPD)</span>
                    <p className="text-2xl font-black text-purple-400 font-mono">{report.patients.ipdPatients}</p>
                    <span className="text-xxs text-text-muted">Admitted to wards</span>
                  </div>
                </div>
              </div>
            )}

            {/* TAB 3: APPOINTMENT FLOW */}
            {(activeTab === "OVERVIEW" || activeTab === "APPOINTMENTS") && (
              <div className="bg-surface border border-border rounded-2xl p-6 space-y-6">
                <div className="flex justify-between items-center">
                  <div>
                    <h3 className="font-bold text-text-primary text-sm">
                      Appointment Flow & Schedule Adherence
                    </h3>
                    <p className="text-xxs text-text-secondary">
                      Completed consultations, cancellations, no-shows, and urgent walk-in queues.
                    </p>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                  <div className="p-4 bg-background border border-border rounded-xl space-y-1">
                    <span className="text-xxs text-text-muted font-bold uppercase flex items-center gap-1">
                      <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />
                      <span>Completed</span>
                    </span>
                    <p className="text-2xl font-black text-emerald-400 font-mono">{report.appointments.completedAppointments}</p>
                    <span className="text-xxs text-text-muted">{report.appointments.completionRatePercentage}% of schedule</span>
                  </div>
                  <div className="p-4 bg-background border border-border rounded-xl space-y-1">
                    <span className="text-xxs text-text-muted font-bold uppercase flex items-center gap-1">
                      <XCircle className="w-3.5 h-3.5 text-error" />
                      <span>Cancelled</span>
                    </span>
                    <p className="text-2xl font-black text-error font-mono">{report.appointments.cancelledAppointments}</p>
                    <span className="text-xxs text-text-muted">Cancelled by patient/clinic</span>
                  </div>
                  <div className="p-4 bg-background border border-border rounded-xl space-y-1">
                    <span className="text-xxs text-text-muted font-bold uppercase flex items-center gap-1">
                      <Clock className="w-3.5 h-3.5 text-amber-400" />
                      <span>No-Shows</span>
                    </span>
                    <p className="text-2xl font-black text-amber-400 font-mono">{report.appointments.noShowAppointments}</p>
                    <span className="text-xxs text-text-muted">Did not arrive</span>
                  </div>
                  <div className="p-4 bg-background border border-border rounded-xl space-y-1">
                    <span className="text-xxs text-text-muted font-bold uppercase flex items-center gap-1">
                      <ArrowUpRight className="w-3.5 h-3.5 text-sky-400" />
                      <span>Walk-ins</span>
                    </span>
                    <p className="text-2xl font-black text-sky-400 font-mono">{report.appointments.walkInAppointments}</p>
                    <span className="text-xxs text-text-muted">Unscheduled tokens</span>
                  </div>
                </div>
              </div>
            )}

            {/* TAB 4: DOCTOR PERFORMANCE LEADERBOARD */}
            {(activeTab === "OVERVIEW" || activeTab === "DOCTORS") && (
              <div className="bg-surface border border-border rounded-2xl p-6 space-y-4">
                <div className="flex justify-between items-center">
                  <div>
                    <h3 className="font-bold text-text-primary text-sm">
                      Doctor Clinical Throughput & Revenue Leaderboard
                    </h3>
                    <p className="text-xxs text-text-secondary">
                      Performance matrix per physician: consultations completed, patient volume, and revenue generated.
                    </p>
                  </div>
                </div>

                <div className="border border-border rounded-xl overflow-hidden">
                  <div className="overflow-x-auto table-responsive-container">
                    <table className="w-full text-left text-xs min-w-[700px]">
                      <thead className="bg-background border-b border-border text-text-secondary uppercase tracking-wider font-semibold text-xxs">
                        <tr>
                          <th className="p-4">Physician Name</th>
                          <th className="p-4">Specialization</th>
                          <th className="p-4 text-center">Consultations</th>
                          <th className="p-4 text-center">Unique Patients</th>
                          <th className="p-4 text-center">Avg Patients/Day</th>
                          <th className="p-4 text-right">Revenue Generated</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-border">
                        {report.doctors.map((doc, idx) => (
                          <tr key={doc.doctorId} className="hover:bg-surface-hover/50 transition-colors">
                            <td className="p-4">
                              <div className="flex items-center space-x-2.5">
                                <div className="w-7 h-7 rounded-lg bg-primary/10 text-primary font-bold flex items-center justify-center text-xs font-mono">
                                  #{idx + 1}
                                </div>
                                <span className="font-bold text-text-primary">{doc.doctorName}</span>
                              </div>
                            </td>
                            <td className="p-4">
                              <span className="px-2.5 py-1 rounded-lg text-xxs font-bold bg-surface border border-border text-text-secondary">
                                {doc.specialty}
                              </span>
                            </td>
                            <td className="p-4 text-center font-mono font-bold text-text-primary">
                              {doc.consultationsCount}
                            </td>
                            <td className="p-4 text-center font-mono text-text-secondary">
                              {doc.totalPatients}
                            </td>
                            <td className="p-4 text-center font-mono text-text-secondary">
                              {doc.avgPatientsPerDay}
                            </td>
                            <td className="p-4 text-right font-mono font-bold text-emerald-400">
                              ${doc.revenueGenerated.toLocaleString()}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              </div>
            )}

            {/* TAB 5: REVENUE LEAKAGE AUDIT */}
            {(activeTab === "OVERVIEW" || activeTab === "LEAKAGE") && (
              <div className="bg-surface border border-border rounded-2xl p-6 space-y-4">
                <div className="flex justify-between items-center">
                  <div>
                    <h3 className="font-bold text-text-primary text-sm flex items-center space-x-2">
                      <AlertTriangle className="w-4 h-4 text-error" />
                      <span>Revenue Leakage Risk Summary ⭐</span>
                    </h3>
                    <p className="text-xxs text-text-secondary">
                      Automated audit findings categorizing potential losses from unbilled encounters, unpaid bills, and discrepancies.
                    </p>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 pt-2">
                  <div className="p-4 bg-background border border-border rounded-xl space-y-1">
                    <span className="text-xxs text-text-muted font-bold uppercase">Unbilled Consultations & Labs</span>
                    <p className="text-xl font-black text-error font-mono">
                      ${report.leakage.unbilledServicesAmount.toLocaleString()}
                    </p>
                    <span className="text-xxs text-text-muted">{report.leakage.unbilledServicesCount} clinical encounters missing invoice</span>
                  </div>

                  <div className="p-4 bg-background border border-border rounded-xl space-y-1">
                    <span className="text-xxs text-text-muted font-bold uppercase">Overdue Unpaid Invoices</span>
                    <p className="text-xl font-black text-amber-400 font-mono">
                      ${report.leakage.unpaidInvoicesAmount.toLocaleString()}
                    </p>
                    <span className="text-xxs text-text-muted">{report.leakage.unpaidInvoicesCount} invoices past due date</span>
                  </div>

                  <div className="p-4 bg-background border border-border rounded-xl space-y-1">
                    <span className="text-xxs text-text-muted font-bold uppercase">Payment Discrepancies</span>
                    <p className="text-xl font-black text-purple-400 font-mono">
                      ${report.leakage.paymentMismatchesAmount.toLocaleString()}
                    </p>
                    <span className="text-xxs text-text-muted">{report.leakage.paymentMismatchesCount} mismatched payments</span>
                  </div>

                  <div className="p-4 bg-background border border-border rounded-xl space-y-1">
                    <span className="text-xxs text-text-muted font-bold uppercase">Discount Anomalies</span>
                    <p className="text-xl font-black text-sky-400 font-mono">
                      ${report.leakage.discountExceptionsAmount.toLocaleString()}
                    </p>
                    <span className="text-xxs text-text-muted">{report.leakage.discountExceptionsCount} discounts requiring review</span>
                  </div>

                  <div className="p-4 bg-background border border-border rounded-xl space-y-1">
                    <span className="text-xxs text-text-muted font-bold uppercase">Status Mismatches</span>
                    <p className="text-xl font-black text-primary font-mono">
                      ${report.leakage.statusMismatchesAmount.toLocaleString()}
                    </p>
                    <span className="text-xxs text-text-muted">{report.leakage.statusMismatchesCount} cancelled appts with completed charts</span>
                  </div>

                  <div className="p-4 bg-background border border-border rounded-xl space-y-1">
                    <span className="text-xxs text-text-muted font-bold uppercase">Total Recovered</span>
                    <p className="text-xl font-black text-emerald-400 font-mono">
                      ${report.leakage.resolvedLeakageAmount.toLocaleString()}
                    </p>
                    <span className="text-xxs text-text-muted">Resolved by clinic administrators</span>
                  </div>
                </div>
              </div>
            )}
          </>
        ) : null}
      </div>
    </ProtectedRoute>
  );
}
