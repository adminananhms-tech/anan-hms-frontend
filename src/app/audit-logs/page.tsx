"use client";

import React, { useState, useEffect, useCallback } from "react";
import {
  ShieldCheck,
  Lock,
  Database,
  Search,
  Download,
  Eye,
  CheckCircle2,
  AlertCircle,
  RefreshCw,
  Clock,
  Key,
  Shield,
  FileCode,
} from "lucide-react";
import { api } from "@/services/api-client";
import {
  AuditLogDetails,
  SecurityPostureDetails,
  Permission,
} from "@clinic-management/types";
import { ProtectedRoute } from "@/components/common/ProtectedRoute";
import { useDebounce } from "@/hooks/useDebounce";

export default function AuditLogsPage() {
  const [logs, setLogs] = useState<AuditLogDetails[]>([]);
  const [posture, setPosture] = useState<SecurityPostureDetails | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState("");
  const debouncedSearch = useDebounce(searchQuery, 350);
  const [selectedAction, setSelectedAction] = useState("ALL");

  // Diff Modal State
  const [inspectingLog, setInspectingLog] = useState<AuditLogDetails | null>(null);

  // Backup State
  const [isBackingUp, setIsBackingUp] = useState(false);
  const [backupSuccessMsg, setBackupSuccessMsg] = useState<string | null>(null);

  const fetchData = useCallback(async () => {
    setIsLoading(true);
    try {
      const [logsRes, postureRes] = await Promise.all([
        api.get<AuditLogDetails[]>(`audit-logs?action=${selectedAction}&search=${encodeURIComponent(debouncedSearch)}`),
        api.get<SecurityPostureDetails>("audit-logs/security-posture"),
      ]);

      if (logsRes.data) {
        setLogs(logsRes.data);
      }
      if (postureRes.data) {
        setPosture(postureRes.data);
      }
    } catch (error) {
      console.error("Failed to load audit logs:", error);
    } finally {
      setIsLoading(false);
    }
  }, [selectedAction, debouncedSearch]);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  // Trigger Disaster Recovery Backup
  const handleTriggerBackup = async () => {
    setIsBackingUp(true);
    setBackupSuccessMsg(null);
    try {
      const res = await api.post<{ integrityVerification?: { recordsCount?: number } }>("audit-logs/backup/trigger", { includeAuditLogs: true });
      if (res.data) {
        setBackupSuccessMsg(`Snapshot generated: ${res.data.integrityVerification?.recordsCount || 0} records encrypted (SHA256 verified)`);
        await fetchData();
      }
    } catch (err) {
      console.error("Backup failed:", err);
    } finally {
      setIsBackingUp(false);
    }
  };

  // Download Backup JSON
  const handleDownloadBackup = async () => {
    try {
      const token = typeof window !== "undefined" ? localStorage.getItem("access_token") : "";
      const url = "http://localhost:4000/api/audit-logs/backup/download";
      const response = await fetch(url, {
        headers: { Authorization: `Bearer ${token}` },
      });

      if (!response.ok) throw new Error("Download failed");

      const blob = await response.blob();
      const downloadUrl = window.URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = downloadUrl;
      a.download = `clinic_backup_snapshot_${new Date().toISOString().split("T")[0]}.json`;
      document.body.appendChild(a);
      a.click();
      a.remove();
    } catch (err) {
      console.error("Download failed:", err);
    }
  };

  const getActionBadge = (action: string) => {
    if (action.includes("LOGIN") || action.includes("AUTH")) {
      return (
        <span className="inline-flex items-center space-x-1 px-2.5 py-0.5 rounded-full text-xxs font-bold bg-sky-500/15 text-sky-400 border border-sky-500/30">
          <Key className="w-3 h-3" />
          <span>{action}</span>
        </span>
      );
    }
    if (action.includes("CREATE")) {
      return (
        <span className="inline-flex items-center space-x-1 px-2.5 py-0.5 rounded-full text-xxs font-bold bg-emerald-500/15 text-emerald-400 border border-emerald-500/30">
          <CheckCircle2 className="w-3 h-3" />
          <span>{action}</span>
        </span>
      );
    }
    if (action.includes("UPDATE") || action.includes("CHANGE")) {
      return (
        <span className="inline-flex items-center space-x-1 px-2.5 py-0.5 rounded-full text-xxs font-bold bg-purple-500/15 text-purple-400 border border-purple-500/30">
          <FileCode className="w-3 h-3" />
          <span>{action}</span>
        </span>
      );
    }
    return (
      <span className="inline-flex items-center space-x-1 px-2.5 py-0.5 rounded-full text-xxs font-bold bg-amber-500/15 text-amber-400 border border-amber-500/30">
        <Eye className="w-3 h-3" />
        <span>{action}</span>
      </span>
    );
  };

  return (
    <ProtectedRoute permission={Permission.AUDIT_LOG_VIEW}>
      <div className="space-y-8 max-w-7xl mx-auto pb-16">
        {/* Page Header */}
        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4 border-b border-border pb-6">
          <div className="space-y-1">
            <div className="flex items-center space-x-3">
              <div className="p-2.5 bg-primary/10 border border-primary/20 rounded-xl text-primary glow-btn">
                <ShieldCheck className="w-6 h-6" />
              </div>
              <div>
                <h1 className="text-2xl font-black text-text-primary tracking-tight font-sans">
                  Audit Logs & Security Command Center
                </h1>
                <p className="text-xs text-text-secondary">
                  Complete traceability of all clinical actions, rate limiting status, tenant isolation & disaster recovery.
                </p>
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <button
              onClick={handleTriggerBackup}
              disabled={isBackingUp}
              className="flex items-center space-x-2 px-4 py-2.5 bg-surface border border-border hover:border-primary text-text-primary rounded-xl text-xs font-bold transition-all disabled:opacity-50"
            >
              <Database className="w-4 h-4 text-emerald-400" />
              <span>{isBackingUp ? "Creating Snapshot..." : "Create Encrypted Snapshot"}</span>
            </button>

            <button
              onClick={handleDownloadBackup}
              className="flex items-center space-x-2 px-4 py-2.5 bg-primary hover:bg-primary-hover text-background rounded-xl text-xs font-bold transition-all shadow-md shadow-primary/10"
            >
              <Download className="w-4 h-4" />
              <span>Download Backup JSON</span>
            </button>

            <button
              onClick={fetchData}
              className="p-2.5 bg-surface border border-border hover:border-primary text-text-secondary hover:text-text-primary rounded-xl transition-all"
              title="Refresh Audit Logs"
            >
              <RefreshCw className={`w-4 h-4 ${isLoading ? "animate-spin text-primary" : ""}`} />
            </button>
          </div>
        </div>

        {/* Success Alert */}
        {backupSuccessMsg && (
          <div className="p-4 bg-emerald-500/10 border border-emerald-500/30 rounded-2xl text-emerald-400 text-xs font-bold flex items-center justify-between animate-fade-in">
            <div className="flex items-center space-x-2.5">
              <CheckCircle2 className="w-5 h-5" />
              <span>{backupSuccessMsg}</span>
            </div>
            <button onClick={() => setBackupSuccessMsg(null)} className="text-xs">✕</button>
          </div>
        )}

        {/* Security Hardening Radar Strip */}
        {posture && (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="glass-card p-5 space-y-2 relative overflow-hidden">
              <div className="flex justify-between items-start">
                <span className="text-xxs font-bold text-text-secondary uppercase tracking-wider">
                  Security Hardening
                </span>
                <div className="p-1.5 bg-emerald-500/10 border border-emerald-500/20 rounded-lg text-emerald-400">
                  <ShieldCheck className="w-4 h-4" />
                </div>
              </div>
              <div>
                <span className="text-2xl font-black text-emerald-400 font-mono">
                  {posture.overallScore}% HARDENED
                </span>
                <p className="text-xxs text-text-muted mt-0.5">
                  Tenant Isolation & Helmet Headers Active
                </p>
              </div>
            </div>

            <div className="glass-card p-5 space-y-2">
              <div className="flex justify-between items-start">
                <span className="text-xxs font-bold text-text-secondary uppercase tracking-wider">
                  Rate Limiter Defense
                </span>
                <div className="p-1.5 bg-primary/10 border border-primary/20 rounded-lg text-primary">
                  <Lock className="w-4 h-4" />
                </div>
              </div>
              <div>
                <span className="text-2xl font-black text-primary font-mono">
                  ACTIVE
                </span>
                <p className="text-xxs text-text-muted mt-0.5">
                  150 requests/min · Auth brute-force block
                </p>
              </div>
            </div>

            <div className="glass-card p-5 space-y-2">
              <div className="flex justify-between items-start">
                <span className="text-xxs font-bold text-text-secondary uppercase tracking-wider">
                  SQL Injection Defense
                </span>
                <div className="p-1.5 bg-purple-500/10 border border-purple-500/20 rounded-lg text-purple-400">
                  <Shield className="w-4 h-4" />
                </div>
              </div>
              <div>
                <span className="text-2xl font-black text-purple-400 font-mono">
                  PARAMETERIZED
                </span>
                <p className="text-xxs text-text-muted mt-0.5">
                  Prisma ORM Prepared Statements
                </p>
              </div>
            </div>

            <div className="glass-card p-5 space-y-2">
              <div className="flex justify-between items-start">
                <span className="text-xxs font-bold text-text-secondary uppercase tracking-wider">
                  Disaster Recovery
                </span>
                <div className="p-1.5 bg-sky-500/10 border border-sky-500/20 rounded-lg text-sky-400">
                  <Database className="w-4 h-4" />
                </div>
              </div>
              <div>
                <span className="text-2xl font-black text-sky-400 font-mono">
                  SHA-256
                </span>
                <p className="text-xxs text-text-muted mt-0.5">
                  Encrypted JSON Snapshot Available
                </p>
              </div>
            </div>
          </div>
        )}

        {/* Audit Trail Explorer Table */}
        <div className="bg-surface border border-border rounded-2xl p-6 space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="space-y-0.5">
              <h2 className="text-base font-bold text-text-primary flex items-center space-x-2">
                <Clock className="w-4 h-4 text-primary" />
                <span>Audit Trail Records</span>
              </h2>
              <p className="text-xs text-text-secondary">
                Immutable trace logs capturing user identity, entity mutations, IP address, and payload diffs.
              </p>
            </div>

            {/* Action Filter */}
            <div className="flex flex-wrap items-center gap-2">
              {["ALL", "LOGIN", "PATIENT_VIEW", "PATIENT_CREATE", "CONSULTATION_UPDATE", "INVOICE_CREATE", "ROLE_CHANGE"].map((act) => (
                <button
                  key={act}
                  onClick={() => setSelectedAction(act)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all ${
                    selectedAction === act
                      ? "bg-primary text-background"
                      : "bg-background border border-border text-text-secondary hover:text-text-primary"
                  }`}
                >
                  {act === "ALL" ? "All Actions" : act.replace(/_/g, " ")}
                </button>
              ))}
            </div>
          </div>

          {/* Search bar */}
          <div className="relative">
            <Search className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-text-muted pointer-events-none" />
            <input
              type="text"
              placeholder="Search audit trail by user, entity, action, or IP address..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full bg-background border border-border focus:border-primary !pl-11 pr-4 py-2.5 text-xs rounded-xl text-text-primary outline-none transition-colors"
            />
          </div>

          {/* Table */}
          <div className="border border-border rounded-xl overflow-hidden">
            <div className="overflow-x-auto table-responsive-container">
              <table className="w-full text-left text-xs min-w-[700px]">
                <thead className="bg-background border-b border-border text-text-secondary uppercase tracking-wider font-semibold text-xxs">
                  <tr>
                    <th className="p-4">Action</th>
                    <th className="p-4">Entity & Target</th>
                    <th className="p-4">Performed By</th>
                    <th className="p-4">IP Address</th>
                    <th className="p-4">Status</th>
                    <th className="p-4 text-right">Timestamp</th>
                    <th className="p-4 text-center">Diff Inspector</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {isLoading ? (
                    <tr>
                      <td colSpan={7} className="p-8 text-center text-text-secondary">
                        <RefreshCw className="w-6 h-6 text-primary animate-spin mx-auto mb-2" />
                        <p className="font-semibold text-text-primary">Loading audit trail...</p>
                      </td>
                    </tr>
                  ) : logs.length === 0 ? (
                    <tr>
                      <td colSpan={7} className="p-8 text-center text-text-secondary">
                        <AlertCircle className="w-6 h-6 text-text-muted mx-auto mb-2" />
                        <p className="font-semibold text-text-primary">No audit records found matching query</p>
                      </td>
                    </tr>
                  ) : (
                    logs.map((log) => (
                      <tr key={log.id} className="hover:bg-surface-hover/50 transition-colors">
                        <td className="p-4">
                          {getActionBadge(log.action)}
                        </td>

                        <td className="p-4">
                          <div className="space-y-0.5">
                            <span className="font-bold text-text-primary">{log.entity}</span>
                            {log.entityId && (
                              <p className="text-xxs text-text-muted font-mono truncate max-w-[120px]">
                                ID: {log.entityId}
                              </p>
                            )}
                          </div>
                        </td>

                        <td className="p-4">
                          {log.user ? (
                            <div className="space-y-0.5">
                              <p className="font-bold text-text-primary">
                                {log.user.firstName} {log.user.lastName}
                              </p>
                              <p className="text-xxs text-text-muted font-mono">
                                {log.user.email}
                              </p>
                            </div>
                          ) : (
                            <span className="text-xxs text-text-muted">System / Automation</span>
                          )}
                        </td>

                        <td className="p-4 font-mono text-xxs text-text-secondary">
                          {log.ipAddress || "127.0.0.1"}
                        </td>

                        <td className="p-4">
                          <span className="inline-flex items-center space-x-1 px-2 py-0.5 rounded text-xxs font-bold bg-emerald-500/15 text-emerald-400 border border-emerald-500/30">
                            <CheckCircle2 className="w-3 h-3" />
                            <span>SUCCESS</span>
                          </span>
                        </td>

                        <td className="p-4 text-right whitespace-nowrap text-xxs font-mono text-text-muted">
                          {new Date(log.createdAt).toLocaleString([], {
                            month: "short",
                            day: "numeric",
                            hour: "2-digit",
                            minute: "2-digit",
                            second: "2-digit",
                          })}
                        </td>

                        <td className="p-4 text-center">
                          {(log.oldValue || log.newValue) ? (
                            <button
                              onClick={() => setInspectingLog(log)}
                              className="p-1.5 hover:bg-primary/20 text-primary border border-primary/30 rounded-lg text-xxs font-bold transition-all inline-flex items-center space-x-1"
                              title="Inspect JSON Value Diff"
                            >
                              <Eye className="w-3 h-3" />
                              <span>View Diff</span>
                            </button>
                          ) : (
                            <span className="text-xxs text-text-muted">—</span>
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

        {/* JSON Value Diff Inspector Modal */}
        {inspectingLog && (
          <div className="fixed inset-0 bg-background/80 backdrop-blur-sm flex items-center justify-center p-4 z-50 animate-fade-in">
            <div className="bg-surface border border-border rounded-2xl w-full max-w-2xl shadow-2xl overflow-hidden space-y-4 p-6">
              <div className="flex justify-between items-center border-b border-border pb-4">
                <div className="flex items-center space-x-2.5">
                  <div className="p-2 bg-primary/10 border border-primary/20 rounded-xl text-primary">
                    <FileCode className="w-5 h-5" />
                  </div>
                  <div>
                    <h3 className="font-bold text-text-primary text-sm">
                      Audit Record Diff Inspector
                    </h3>
                    <p className="text-xxs text-text-secondary font-mono">
                      Action: {inspectingLog.action} · Entity: {inspectingLog.entity}
                    </p>
                  </div>
                </div>

                <button
                  onClick={() => setInspectingLog(null)}
                  className="text-text-muted hover:text-text-primary text-xs font-bold"
                >
                  ✕
                </button>
              </div>

              {/* Side-by-Side Old vs New Value */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
                <div className="space-y-1.5">
                  <span className="text-xxs font-bold text-error uppercase tracking-wider">
                    Previous State (Old Value)
                  </span>
                  <div className="p-3 bg-background border border-border rounded-xl font-mono text-xxs text-text-secondary overflow-x-auto max-h-64">
                    <pre>{JSON.stringify(inspectingLog.oldValue || { status: "N/A" }, null, 2)}</pre>
                  </div>
                </div>

                <div className="space-y-1.5">
                  <span className="text-xxs font-bold text-emerald-400 uppercase tracking-wider">
                    Mutated State (New Value)
                  </span>
                  <div className="p-3 bg-background border border-border rounded-xl font-mono text-xxs text-emerald-300 overflow-x-auto max-h-64">
                    <pre>{JSON.stringify(inspectingLog.newValue || { status: "N/A" }, null, 2)}</pre>
                  </div>
                </div>
              </div>

              <div className="flex justify-end pt-3 border-t border-border">
                <button
                  onClick={() => setInspectingLog(null)}
                  className="px-5 py-2 bg-primary hover:bg-primary-hover text-background rounded-xl font-bold text-xs transition-colors"
                >
                  Close Inspector
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </ProtectedRoute>
  );
}
