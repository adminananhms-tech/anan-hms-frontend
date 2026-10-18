'use client';

import React, { useState, useEffect, useCallback } from 'react';
import { api } from '@/services/api-client';
import {
  RevenueAuditSummary,
  RevenueIssueDetails,
  RevenueIssueType,
  RevenueIssueStatus,
} from '@clinic-management/types';
import { LoadingState } from '@/components/common/States';
import { ProtectedRoute } from '@/components/common/ProtectedRoute';
import {
  ShieldAlert,
  AlertTriangle,
  CheckCircle,
  RefreshCw,
  Search,
  Check,
  X,
  Loader2,
  Receipt,
  Stethoscope,
  FlaskConical,
  AlertCircle,
  Clock,
  Sparkles,
  SlidersHorizontal,
} from 'lucide-react';
import { useDebounce } from '@/hooks/useDebounce';

export default function RevenueControlPage() {
  const [summary, setSummary] = useState<RevenueAuditSummary | null>(null);
  const [issues, setIssues] = useState<RevenueIssueDetails[]>([]);
  
  const [isLoading, setIsLoading] = useState(true);
  const [isScanning, setIsScanning] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Filters
  const [filterStatus, setFilterStatus] = useState<string>('OPEN');
  const [filterType, setFilterType] = useState<string>('ALL');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const debouncedSearch = useDebounce(searchQuery, 300);
  const [discountThreshold, setDiscountThreshold] = useState<number>(30);

  // Resolution modal state
  const [selectedIssue, setSelectedIssue] = useState<RevenueIssueDetails | null>(null);
  const [showResolveModal, setShowResolveModal] = useState(false);
  const [resolutionStatus, setResolutionStatus] = useState<RevenueIssueStatus>('RESOLVED');
  const [resolutionRemarks, setResolutionRemarks] = useState('');

  const [successMsg, setSuccessMsg] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const fetchData = useCallback(async () => {
    setIsLoading(true);
    try {
      const params: Record<string, string> = {};
      if (filterStatus !== 'ALL') params.status = filterStatus;
      if (filterType !== 'ALL') params.issueType = filterType;
      if (debouncedSearch) params.search = debouncedSearch;

      const [summaryRes, issuesRes] = await Promise.all([
        api.get<RevenueAuditSummary>('revenue-control/summary'),
        api.get<RevenueIssueDetails[]>('revenue-control/issues', { params }),
      ]);

      setSummary(summaryRes.data || null);
      setIssues(issuesRes.data || []);
    } catch (err) {
      console.error('Error loading revenue control data:', err);
    } finally {
      setIsLoading(false);
    }
  }, [filterStatus, filterType, debouncedSearch]);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  // Execute Real-time Audit Scan
  const handleRunAudit = async () => {
    setIsScanning(true);
    setErrorMsg(null);
    setSuccessMsg(null);
    try {
      const res = await api.post<{ detectedIssues: number; scannedConsultations: number; scannedLabs: number; scannedInvoices: number }>(
        'revenue-control/audit/run',
        { discountThresholdPercentage: discountThreshold }
      );

      setSuccessMsg(
        `Audit complete! Scanned ${res.data.scannedConsultations} consultations, ${res.data.scannedLabs} labs, and ${res.data.scannedInvoices} invoices. Detected ${res.data.detectedIssues} revenue checkpoints.`
      );
      fetchData();
    } catch (err: unknown) {
      const error = err as { response?: { data?: { message?: string } } };
      setErrorMsg(error.response?.data?.message || 'Failed to run revenue audit scan.');
    } finally {
      setIsScanning(false);
    }
  };

  // Quick Bill unbilled consultation or lab
  const handleQuickBill = async (issueId: string) => {
    setIsSubmitting(true);
    setErrorMsg(null);
    setSuccessMsg(null);
    try {
      const res = await api.post<{ invoiceNumber: string; total: number }>(
        `revenue-control/issues/${issueId}/quick-bill`,
        {},
      );
      setSuccessMsg(`Recovery invoice ${res.data.invoiceNumber} created for $${res.data.total.toFixed(2)} and issue resolved.`);
      fetchData();
    } catch (err: unknown) {
      const error = err as { response?: { data?: { message?: string } } };
      setErrorMsg(error.response?.data?.message || 'Failed to create recovery invoice.');
    } finally {
      setIsSubmitting(false);
    }
  };

  // Open Resolution Modal
  const handleOpenResolveModal = (issue: RevenueIssueDetails) => {
    setSelectedIssue(issue);
    setResolutionStatus(issue.status === 'OPEN' ? 'RESOLVED' : issue.status);
    setResolutionRemarks(issue.resolution || '');
    setShowResolveModal(true);
  };

  // Submit Resolution Update
  const handleSaveResolution = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedIssue) return;

    setIsSubmitting(true);
    setErrorMsg(null);
    setSuccessMsg(null);
    try {
      await api.patch(`revenue-control/issues/${selectedIssue.id}`, {
        status: resolutionStatus,
        resolution: resolutionRemarks || undefined,
      });

      setSuccessMsg(`Issue status updated to ${resolutionStatus}.`);
      setShowResolveModal(false);
      setSelectedIssue(null);
      fetchData();
    } catch (err: unknown) {
      const error = err as { response?: { data?: { message?: string } } };
      setErrorMsg(error.response?.data?.message || 'Failed to update issue.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const getIssueTypeBadge = (type: RevenueIssueType) => {
    switch (type) {
      case 'UNBILLED_CONSULTATION':
        return (
          <span className="inline-flex items-center space-x-1 bg-purple-500/15 text-purple-400 border border-purple-500/30 px-2 py-0.5 rounded text-xxs font-bold uppercase tracking-wider">
            <Stethoscope className="w-3 h-3" />
            <span>Unbilled Consultation</span>
          </span>
        );
      case 'UNBILLED_LAB':
        return (
          <span className="inline-flex items-center space-x-1 bg-cyan-500/15 text-cyan-400 border border-cyan-500/30 px-2 py-0.5 rounded text-xxs font-bold uppercase tracking-wider">
            <FlaskConical className="w-3 h-3" />
            <span>Unbilled Lab Test</span>
          </span>
        );
      case 'OUTSTANDING_PAYMENT':
        return (
          <span className="inline-flex items-center space-x-1 bg-warning/15 text-warning border border-warning/30 px-2 py-0.5 rounded text-xxs font-bold uppercase tracking-wider">
            <Receipt className="w-3 h-3" />
            <span>Unpaid Invoice</span>
          </span>
        );
      case 'PAYMENT_MISMATCH':
        return (
          <span className="inline-flex items-center space-x-1 bg-error/15 text-error border border-error/30 px-2 py-0.5 rounded text-xxs font-bold uppercase tracking-wider">
            <AlertCircle className="w-3 h-3" />
            <span>Payment Mismatch</span>
          </span>
        );
      case 'DISCOUNT_ANOMALY':
        return (
          <span className="inline-flex items-center space-x-1 bg-amber-500/15 text-amber-400 border border-amber-500/30 px-2 py-0.5 rounded text-xxs font-bold uppercase tracking-wider">
            <AlertTriangle className="w-3 h-3" />
            <span>Discount Anomaly</span>
          </span>
        );
      case 'STATUS_MISMATCH':
        return (
          <span className="inline-flex items-center space-x-1 bg-indigo-500/15 text-indigo-400 border border-indigo-500/30 px-2 py-0.5 rounded text-xxs font-bold uppercase tracking-wider">
            <Clock className="w-3 h-3" />
            <span>Status Mismatch</span>
          </span>
        );
      default:
        return <span className="px-2 py-0.5 rounded text-xxs font-bold uppercase tracking-wider bg-surface border border-border">{type}</span>;
    }
  };

  const getStatusBadge = (status: RevenueIssueStatus) => {
    switch (status) {
      case 'OPEN':
        return <span className="bg-error/15 text-error border border-error/30 px-2 py-0.5 rounded text-xxs font-bold uppercase tracking-wider">OPEN</span>;
      case 'UNDER_REVIEW':
        return <span className="bg-warning/15 text-warning border border-warning/30 px-2 py-0.5 rounded text-xxs font-bold uppercase tracking-wider">UNDER REVIEW</span>;
      case 'RESOLVED':
        return <span className="bg-success/15 text-success border border-success/30 px-2 py-0.5 rounded text-xxs font-bold uppercase tracking-wider">RESOLVED</span>;
      case 'DISMISSED':
        return <span className="bg-surface text-text-muted border border-border px-2 py-0.5 rounded text-xxs font-bold uppercase tracking-wider">DISMISSED</span>;
    }
  };

  return (
    <ProtectedRoute>
      <div className="max-w-7xl mx-auto space-y-6">
        {/* Header Section */}
        <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 bg-surface border border-border rounded-2xl p-6 shadow-sm">
          <div className="space-y-1">
            <h1 className="text-xl md:text-2xl font-black text-text-primary tracking-tight flex items-center space-x-2">
              <ShieldAlert className="w-6 h-6 text-primary" />
              <span>Revenue Control & Leakage Detection ⭐</span>
            </h1>
            <p className="text-xs text-text-secondary">
              Automated financial reconciliation comparing clinical activities, expected billings, invoices, and collected payments.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <div className="flex items-center space-x-2 bg-background border border-border px-3 py-1.5 rounded-xl text-xs">
              <SlidersHorizontal className="w-3.5 h-3.5 text-text-secondary" />
              <span className="text-text-secondary text-xxs">Discount Threshold:</span>
              <select
                value={discountThreshold}
                onChange={(e) => setDiscountThreshold(Number(e.target.value))}
                className="bg-transparent text-text-primary font-bold outline-none text-xs"
              >
                <option value={20}>20%</option>
                <option value={30}>30%</option>
                <option value={50}>50%</option>
              </select>
            </div>

            <button
              onClick={handleRunAudit}
              disabled={isScanning}
              className="flex items-center space-x-2 bg-primary hover:bg-primary-hover disabled:bg-primary/50 text-background text-xs font-bold px-4 py-2 rounded-xl shadow-sm transition-colors"
            >
              {isScanning ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  <span>Scanning Clinic Records...</span>
                </>
              ) : (
                <>
                  <Sparkles className="w-4 h-4" />
                  <span>Run Revenue Leakage Audit</span>
                </>
              )}
            </button>
          </div>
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

        {/* Executive Reconciliation KPI Cards */}
        {summary && (
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-4">
            <div className="bg-surface border border-border rounded-xl p-4 shadow-sm">
              <span className="text-xxs font-bold text-text-secondary uppercase tracking-wider block">Expected Revenue</span>
              <p className="text-xl font-black text-text-primary mt-1.5 font-mono">
                ${summary.expectedRevenue.toFixed(2)}
              </p>
              <span className="text-xxs text-text-muted mt-1 block">Clinical services rendered</span>
            </div>

            <div className="bg-surface border border-border rounded-xl p-4 shadow-sm">
              <span className="text-xxs font-bold text-text-secondary uppercase tracking-wider block">Billed Revenue</span>
              <p className="text-xl font-black text-text-primary mt-1.5 font-mono">
                ${summary.billedRevenue.toFixed(2)}
              </p>
              <span className="text-xxs text-text-muted mt-1 block">Invoices generated</span>
            </div>

            <div className="bg-surface border border-border rounded-xl p-4 shadow-sm border-l-4 border-l-success">
              <span className="text-xxs font-bold text-success uppercase tracking-wider block">Collected Payments</span>
              <p className="text-xl font-black text-success mt-1.5 font-mono">
                ${summary.collectedRevenue.toFixed(2)}
              </p>
              <span className="text-xxs text-text-secondary mt-1 block">Captured & reconciled</span>
            </div>

            <div className="bg-surface border border-border rounded-xl p-4 shadow-sm border-l-4 border-l-warning">
              <span className="text-xxs font-bold text-warning uppercase tracking-wider block">Outstanding Due</span>
              <p className="text-xl font-black text-warning mt-1.5 font-mono">
                ${summary.outstandingRevenue.toFixed(2)}
              </p>
              <span className="text-xxs text-text-secondary mt-1 block">Pending client settlement</span>
            </div>

            <div className="bg-surface border border-error/40 rounded-xl p-4 shadow-sm border-l-4 border-l-error bg-error/5">
              <span className="text-xxs font-black text-error uppercase tracking-wider block flex items-center justify-between">
                <span>Potential Leakage</span>
                <AlertTriangle className="w-3.5 h-3.5" />
              </span>
              <p className="text-xl font-black text-error mt-1.5 font-mono">
                ${summary.potentialLeakage.toFixed(2)}
              </p>
              <span className="text-xxs text-error/80 mt-1 block font-semibold">
                {summary.totalOpenIssuesCount} open audit checkpoints
              </span>
            </div>
          </div>
        )}

        {/* Breakdown Rule Checklist Counters */}
        {summary && (
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
            <button
              onClick={() => { setFilterType('UNBILLED_CONSULTATION'); setFilterStatus('ALL'); }}
              className={`p-3 rounded-xl border text-left transition-all ${
                filterType === 'UNBILLED_CONSULTATION'
                  ? 'bg-purple-500/10 border-purple-500/40 text-purple-400'
                  : 'bg-surface border-border text-text-secondary hover:border-purple-500/30'
              }`}
            >
              <span className="text-xxs block font-bold">Rule 1: Unbilled Consults</span>
              <span className="text-base font-black text-text-primary mt-1 block">{summary.unbilledConsultationsCount} Issues</span>
            </button>

            <button
              onClick={() => { setFilterType('UNBILLED_LAB'); setFilterStatus('ALL'); }}
              className={`p-3 rounded-xl border text-left transition-all ${
                filterType === 'UNBILLED_LAB'
                  ? 'bg-cyan-500/10 border-cyan-500/40 text-cyan-400'
                  : 'bg-surface border-border text-text-secondary hover:border-cyan-500/30'
              }`}
            >
              <span className="text-xxs block font-bold">Rule 2: Unbilled Labs</span>
              <span className="text-base font-black text-text-primary mt-1 block">{summary.unbilledLabsCount} Issues</span>
            </button>

            <button
              onClick={() => { setFilterType('OUTSTANDING_PAYMENT'); setFilterStatus('ALL'); }}
              className={`p-3 rounded-xl border text-left transition-all ${
                filterType === 'OUTSTANDING_PAYMENT'
                  ? 'bg-warning/10 border-warning/40 text-warning'
                  : 'bg-surface border-border text-text-secondary hover:border-warning/30'
              }`}
            >
              <span className="text-xxs block font-bold">Rule 3: Unpaid Invoices</span>
              <span className="text-base font-black text-text-primary mt-1 block">{summary.unpaidInvoicesCount} Issues</span>
            </button>

            <button
              onClick={() => { setFilterType('PAYMENT_MISMATCH'); setFilterStatus('ALL'); }}
              className={`p-3 rounded-xl border text-left transition-all ${
                filterType === 'PAYMENT_MISMATCH'
                  ? 'bg-error/10 border-error/40 text-error'
                  : 'bg-surface border-border text-text-secondary hover:border-error/30'
              }`}
            >
              <span className="text-xxs block font-bold">Rule 4: Mismatches</span>
              <span className="text-base font-black text-text-primary mt-1 block">{summary.paymentMismatchesCount} Issues</span>
            </button>

            <button
              onClick={() => { setFilterType('DISCOUNT_ANOMALY'); setFilterStatus('ALL'); }}
              className={`p-3 rounded-xl border text-left transition-all ${
                filterType === 'DISCOUNT_ANOMALY'
                  ? 'bg-amber-500/10 border-amber-500/40 text-amber-400'
                  : 'bg-surface border-border text-text-secondary hover:border-amber-500/30'
              }`}
            >
              <span className="text-xxs block font-bold">Rule 5: High Discounts</span>
              <span className="text-base font-black text-text-primary mt-1 block">{summary.discountExceptionsCount} Issues</span>
            </button>

            <button
              onClick={() => { setFilterType('STATUS_MISMATCH'); setFilterStatus('ALL'); }}
              className={`p-3 rounded-xl border text-left transition-all ${
                filterType === 'STATUS_MISMATCH'
                  ? 'bg-indigo-500/10 border-indigo-500/40 text-indigo-400'
                  : 'bg-surface border-border text-text-secondary hover:border-indigo-500/30'
              }`}
            >
              <span className="text-xxs block font-bold">Rule 6: Status Errors</span>
              <span className="text-base font-black text-text-primary mt-1 block">{summary.statusMismatchesCount} Issues</span>
            </button>
          </div>
        )}

        {/* Filter bar */}
        <div className="grid grid-cols-1 sm:grid-cols-4 gap-4 items-center bg-surface border border-border rounded-xl p-4 shadow-sm text-xs">
          <div className="relative sm:col-span-2">
            <Search className="w-4 h-4 text-text-secondary absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              placeholder="Search audit issues by patient, invoice, or audit reason..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full bg-background border border-border focus:border-primary !pl-11 pr-4 py-2 text-xs rounded-lg outline-none text-text-primary"
            />
          </div>

          <div>
            <select
              value={filterStatus}
              onChange={(e) => setFilterStatus(e.target.value)}
              className="w-full bg-background border border-border focus:border-primary px-3 py-2 text-xs rounded-lg outline-none text-text-primary"
            >
              <option value="OPEN">Open Checkpoints Only</option>
              <option value="UNDER_REVIEW">Under Review</option>
              <option value="RESOLVED">Resolved Checkpoints</option>
              <option value="DISMISSED">Dismissed / Authorized</option>
              <option value="ALL">All Audit Statuses</option>
            </select>
          </div>

          <button
            onClick={fetchData}
            className="flex items-center justify-center space-x-1.5 text-xs text-text-secondary hover:text-text-primary transition-colors py-2 border border-border rounded-lg bg-background font-semibold"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            <span>Refresh Audit Table</span>
          </button>
        </div>

        {/* Issues Table */}
        {isLoading ? (
          <LoadingState message="Scanning financial records and leakage issues..." />
        ) : issues.length === 0 ? (
          <div className="glass-card p-12 text-center text-text-secondary text-xs space-y-2">
            <CheckCircle className="w-8 h-8 text-success mx-auto" />
            <p className="font-bold text-text-primary">No revenue leakage issues found in this category.</p>
            <p className="text-xxs">Click &quot;Run Revenue Leakage Audit&quot; to scan all recent clinical appointments, consultations, and invoices.</p>
          </div>
        ) : (
          <div className="border border-border rounded-2xl overflow-hidden bg-surface shadow-sm text-xs">
            <div className="overflow-x-auto table-responsive-container">
              <table className="w-full text-left border-collapse min-w-[700px]">
              <thead>
                <tr className="border-b border-border bg-surface-hover text-text-secondary font-bold">
                  <th className="p-4">Rule / Issue Type</th>
                  <th className="p-4">Patient File</th>
                  <th className="p-4">Potential Discrepancy</th>
                  <th className="p-4">Audit Finding / Reason</th>
                  <th className="p-4">Status</th>
                  <th className="p-4 text-right">Resolution Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border text-text-primary">
                {issues.map((issue) => {
                  const patName = issue.patient ? `${issue.patient.firstName} ${issue.patient.lastName}` : 'N/A';

                  return (
                    <tr key={issue.id} className="hover:bg-surface/30 transition-colors">
                      <td className="p-4 space-y-1">
                        {getIssueTypeBadge(issue.issueType)}
                        <span className="block text-xxs font-mono text-text-secondary">
                          {new Date(issue.createdAt).toLocaleDateString()}
                        </span>
                      </td>
                      <td className="p-4">
                        <span className="font-bold text-text-primary block">{patName}</span>
                        <span className="text-xxs font-mono text-text-secondary">{issue.patient?.patientCode}</span>
                      </td>
                      <td className="p-4 font-bold text-error font-mono text-sm">
                        ${issue.amount.toFixed(2)}
                      </td>
                      <td className="p-4 max-w-sm">
                        <p className="text-xs text-text-primary">{issue.reason}</p>
                        {issue.resolution && (
                          <p className="text-xxs text-success font-mono mt-1 bg-success/5 border border-success/20 p-1.5 rounded">
                            Resolution: {issue.resolution}
                          </p>
                        )}
                      </td>
                      <td className="p-4">
                        {getStatusBadge(issue.status)}
                      </td>
                      <td className="p-4 text-right space-x-2">
                        {/* Quick Bill for unbilled items */}
                        {(issue.issueType === 'UNBILLED_CONSULTATION' || issue.issueType === 'UNBILLED_LAB') && issue.status === 'OPEN' && (
                          <button
                            onClick={() => handleQuickBill(issue.id)}
                            disabled={isSubmitting}
                            className="bg-primary hover:bg-primary-hover text-background font-bold px-2.5 py-1.5 rounded transition-colors text-xxs inline-flex items-center space-x-1"
                          >
                            <Receipt className="w-3 h-3" />
                            <span>Quick Bill</span>
                          </button>
                        )}

                        <button
                          onClick={() => handleOpenResolveModal(issue)}
                          className="bg-surface border border-border hover:bg-surface-hover text-text-primary font-semibold px-2.5 py-1.5 rounded transition-colors text-xxs"
                        >
                          Review / Resolve
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
            </div>
          </div>
        )}

        {/* MODAL: RESOLVE / JUSTIFY ISSUE */}
        {showResolveModal && selectedIssue && (
          <div className="fixed inset-0 bg-background/80 backdrop-blur-sm z-50 flex items-center justify-center p-4">
            <div className="bg-surface border border-border rounded-2xl shadow-xl w-full max-w-md overflow-hidden text-xs">
              <div className="border-b border-border p-4 flex justify-between items-center bg-surface-hover">
                <h3 className="font-black text-xs text-text-primary uppercase tracking-wider flex items-center space-x-2">
                  <ShieldAlert className="w-5 h-5 text-primary" />
                  <span>Audit Checkpoint Review</span>
                </h3>
                <button onClick={() => setShowResolveModal(false)} className="p-1 hover:bg-surface rounded-full text-text-secondary hover:text-text-primary transition-colors">
                  <X className="w-5 h-5" />
                </button>
              </div>

              <form onSubmit={handleSaveResolution} className="p-6 space-y-4">
                {/* Details Banner */}
                <div className="p-3 bg-background border border-border rounded-xl space-y-1 text-xxs text-text-secondary">
                  <div className="flex justify-between items-center">
                    <span className="font-bold text-text-primary text-xs">{selectedIssue.patient ? `${selectedIssue.patient.firstName} ${selectedIssue.patient.lastName}` : 'N/A'}</span>
                    <strong className="text-error text-xs font-mono">${selectedIssue.amount.toFixed(2)}</strong>
                  </div>
                  <p>{selectedIssue.reason}</p>
                </div>

                <div className="space-y-1">
                  <label className="font-semibold text-text-secondary uppercase text-xxs">Resolution Status</label>
                  <select
                    value={resolutionStatus}
                    onChange={(e) => setResolutionStatus(e.target.value as RevenueIssueStatus)}
                    className="w-full bg-background border border-border focus:border-primary px-3 py-2 rounded-lg outline-none text-text-primary text-xs"
                  >
                    <option value="OPEN">OPEN (Keep Unresolved)</option>
                    <option value="UNDER_REVIEW">UNDER REVIEW (Investigation In Progress)</option>
                    <option value="RESOLVED">RESOLVED (Action Taken / Billed)</option>
                    <option value="DISMISSED">DISMISSED (Authorized Exception / Courtesy Waiver)</option>
                  </select>
                </div>

                <div className="space-y-1">
                  <label className="font-semibold text-text-secondary uppercase text-xxs">Resolution Remarks / Justification</label>
                  <textarea
                    rows={3}
                    placeholder="Document resolution reason e.g. Approved medical director discount, payment settled in cash drawer, or recovered..."
                    value={resolutionRemarks}
                    onChange={(e) => setResolutionRemarks(e.target.value)}
                    className="w-full bg-background border border-border focus:border-primary px-3 py-2 rounded-lg outline-none text-text-primary text-xs"
                  />
                </div>

                <div className="flex justify-end pt-4 border-t border-border">
                  <button
                    type="submit"
                    disabled={isSubmitting}
                    className="flex items-center space-x-2 bg-primary hover:bg-primary-hover disabled:bg-primary/50 text-background px-4 py-2 rounded-xl font-bold transition-all shadow-sm text-xs"
                  >
                    {isSubmitting ? (
                      <Loader2 className="w-4 h-4 animate-spin" />
                    ) : (
                      <>
                        <Check className="w-4 h-4" />
                        <span>Save Audit Decision</span>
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
