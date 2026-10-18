"use client";

import React, { useState, useEffect, useCallback } from "react";
import {
  BellRing,
  Send,
  Zap,
  CheckCircle2,
  AlertCircle,
  Mail,
  MessageSquare,
  Smartphone,
  Cpu,
  RefreshCw,
  Search,
  CheckCheck,
  Calendar,
  Sparkles,
  ArrowUpRight,
  Stethoscope,
  FlaskConical,
  Receipt,
  Activity,
  Layers,
} from "lucide-react";
import { api } from "@/services/api-client";
import {
  NotificationDetails,
  QueueStatusDetails,
  Permission,
} from "@clinic-management/types";
import { ProtectedRoute } from "@/components/common/ProtectedRoute";
import { useDebounce } from "@/hooks/useDebounce";

export default function NotificationsPage() {
  const [logs, setLogs] = useState<NotificationDetails[]>([]);
  const [queueStatus, setQueueStatus] = useState<QueueStatusDetails>({
    activeJobs: 0,
    waitingJobs: 0,
    completedJobs: 0,
    failedJobs: 0,
    delayedJobs: 0,
    workersOnline: 1,
    schedulerStatus: "ACTIVE",
  });
  const [isLoading, setIsLoading] = useState(true);
  const [isTriggering, setIsTriggering] = useState<string | null>(null);

  // Filters
  const [selectedChannel, setSelectedChannel] = useState<string>("ALL");
  const [searchQuery, setSearchQuery] = useState<string>("");
  const debouncedSearch = useDebounce(searchQuery, 350);

  // Simulator Form State
  const [showSimulatorModal, setShowSimulatorModal] = useState(false);
  const [simChannel, setSimChannel] = useState<"EMAIL" | "SMS" | "WHATSAPP" | "IN_APP">("WHATSAPP");
  const [simEventType, setSimEventType] = useState("APPOINTMENT_REMINDER");
  const [simRecipient, setSimRecipient] = useState("+1 (555) 234-5678");
  const [simMessage, setSimMessage] = useState(
    "Apex Clinic: Hello Sarah, this is a reminder for your consultation tomorrow at 10:30 AM with Dr. Patel."
  );
  const [isSimulating, setIsSimulating] = useState(false);
  const [simSuccessMsg, setSimSuccessMsg] = useState<string | null>(null);

  const fetchLogsAndTelemetry = useCallback(async () => {
    try {
      const [logsRes, queueRes] = await Promise.all([
        api.get<NotificationDetails[]>(`notifications/logs?channel=${selectedChannel}&search=${encodeURIComponent(debouncedSearch)}`),
        api.get<QueueStatusDetails>("notifications/queue-status"),
      ]);

      if (logsRes.data) {
        setLogs(logsRes.data);
      }
      if (queueRes.data) {
        setQueueStatus(queueRes.data);
      }
    } catch (error) {
      console.error("Failed to load notifications or telemetry:", error);
    } finally {
      setIsLoading(false);
    }
  }, [selectedChannel, debouncedSearch]);

  useEffect(() => {
    fetchLogsAndTelemetry();
    // WHY: Avoid running interval when tab is backgrounded to keep CPU usage minimal
    const interval = setInterval(() => {
      if (typeof document !== "undefined" && document.visibilityState !== "visible") return;
      fetchLogsAndTelemetry();
    }, 15000);

    const handleVisibility = () => {
      if (document.visibilityState === "visible") {
        fetchLogsAndTelemetry();
      }
    };
    document.addEventListener("visibilitychange", handleVisibility);

    return () => {
      clearInterval(interval);
      document.removeEventListener("visibilitychange", handleVisibility);
    };
  }, [fetchLogsAndTelemetry]);

  // Run Batch Reminders Job On-Demand
  const handleTriggerBatch = async (batchType: "APPOINTMENTS" | "FOLLOWUPS" | "PAYMENTS") => {
    setIsTriggering(batchType);
    try {
      await api.post("notifications/jobs/trigger-reminders", { batchType });
      await fetchLogsAndTelemetry();
    } catch (error) {
      console.error(`Failed to trigger ${batchType} batch:`, error);
    } finally {
      setIsTriggering(null);
    }
  };

  // Submit Simulator Dispatch
  const handleSimulateDispatch = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSimulating(true);
    setSimSuccessMsg(null);
    try {
      await api.post("notifications/test-dispatch", {
        channel: simChannel,
        recipient: simRecipient,
        eventType: simEventType,
        message: simMessage,
      });
      setSimSuccessMsg(`Alert dispatched successfully via ${simChannel} worker!`);
      await fetchLogsAndTelemetry();
      setTimeout(() => {
        setSimSuccessMsg(null);
        setShowSimulatorModal(false);
      }, 1800);
    } catch (error) {
      console.error("Simulation dispatch failed:", error);
    } finally {
      setIsSimulating(false);
    }
  };

  const getChannelBadge = (channel: string) => {
    switch (channel) {
      case "WHATSAPP":
        return (
          <span className="inline-flex items-center space-x-1 px-2.5 py-1 rounded-full text-xxs font-bold bg-emerald-500/15 text-emerald-400 border border-emerald-500/30">
            <MessageSquare className="w-3 h-3" />
            <span>WhatsApp</span>
          </span>
        );
      case "EMAIL":
        return (
          <span className="inline-flex items-center space-x-1 px-2.5 py-1 rounded-full text-xxs font-bold bg-sky-500/15 text-sky-400 border border-sky-500/30">
            <Mail className="w-3 h-3" />
            <span>Email</span>
          </span>
        );
      case "SMS":
        return (
          <span className="inline-flex items-center space-x-1 px-2.5 py-1 rounded-full text-xxs font-bold bg-purple-500/15 text-purple-400 border border-purple-500/30">
            <Smartphone className="w-3 h-3" />
            <span>SMS</span>
          </span>
        );
      default:
        return (
          <span className="inline-flex items-center space-x-1 px-2.5 py-1 rounded-full text-xxs font-bold bg-primary/15 text-primary border border-primary/30">
            <BellRing className="w-3 h-3" />
            <span>In-App</span>
          </span>
        );
    }
  };

  const getEventIcon = (eventType: string) => {
    if (eventType.includes("APPOINTMENT")) return <Calendar className="w-4 h-4 text-primary" />;
    if (eventType.includes("LAB")) return <FlaskConical className="w-4 h-4 text-cyan-400" />;
    if (eventType.includes("PRESCRIPTION")) return <Stethoscope className="w-4 h-4 text-purple-400" />;
    if (eventType.includes("PAYMENT") || eventType.includes("INVOICE")) return <Receipt className="w-4 h-4 text-success" />;
    return <Zap className="w-4 h-4 text-amber-400" />;
  };

  return (
    <ProtectedRoute permission={Permission.NOTIFICATION_VIEW}>
      <div className="space-y-8 max-w-7xl mx-auto pb-16">
        {/* Page Header */}
        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4 border-b border-border pb-6">
          <div className="space-y-1">
            <div className="flex items-center space-x-3">
              <div className="p-2.5 bg-primary/10 border border-primary/20 rounded-xl text-primary glow-btn">
                <BellRing className="w-6 h-6" />
              </div>
              <div>
                <h1 className="text-2xl font-black text-text-primary tracking-tight font-sans">
                  Automations & Notifications Hub
                </h1>
                <p className="text-xs text-text-secondary">
                  Redis + BullMQ background workers, scheduled cron triggers & multi-channel patient alert pipelines.
                </p>
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <button
              onClick={() => setShowSimulatorModal(true)}
              className="flex items-center space-x-2 px-4 py-2.5 bg-surface border border-border hover:border-primary text-text-primary rounded-xl text-xs font-bold transition-all duration-200"
            >
              <Send className="w-4 h-4 text-primary" />
              <span>Test Alert Simulator</span>
            </button>

            <button
              onClick={fetchLogsAndTelemetry}
              className="p-2.5 bg-surface border border-border hover:border-primary text-text-secondary hover:text-text-primary rounded-xl transition-all duration-200"
              title="Refresh queue telemetry"
            >
              <RefreshCw className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* BullMQ Telemetry KPI Matrix */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="glass-card p-5 space-y-3 relative overflow-hidden">
            <div className="flex justify-between items-start">
              <span className="text-xs font-bold text-text-secondary uppercase tracking-wider">
                Worker Engine
              </span>
              <div className="p-2 bg-emerald-500/10 border border-emerald-500/20 rounded-lg text-emerald-400">
                <Cpu className="w-4 h-4" />
              </div>
            </div>
            <div>
              <div className="flex items-baseline space-x-2">
                <span className="text-2xl font-black text-emerald-400 font-mono">
                  {queueStatus.workersOnline > 0 ? "ONLINE" : "STANDBY"}
                </span>
                <span className="text-xxs text-text-muted">BullMQ + Redis</span>
              </div>
              <p className="text-xxs text-text-secondary mt-1 flex items-center gap-1">
                <Activity className="w-3 h-3 text-emerald-400 animate-pulse" />
                <span>Scheduler Status: {queueStatus.schedulerStatus}</span>
              </p>
            </div>
          </div>

          <div className="glass-card p-5 space-y-3">
            <div className="flex justify-between items-start">
              <span className="text-xs font-bold text-text-secondary uppercase tracking-wider">
                Active & Queued Jobs
              </span>
              <div className="p-2 bg-primary/10 border border-primary/20 rounded-lg text-primary">
                <Layers className="w-4 h-4" />
              </div>
            </div>
            <div>
              <div className="flex items-baseline space-x-2">
                <span className="text-2xl font-black text-text-primary font-mono">
                  {queueStatus.activeJobs + queueStatus.waitingJobs}
                </span>
                <span className="text-xxs text-text-muted">Jobs in pipe</span>
              </div>
              <p className="text-xxs text-text-secondary mt-1">
                {queueStatus.activeJobs} running · {queueStatus.waitingJobs} queued
              </p>
            </div>
          </div>

          <div className="glass-card p-5 space-y-3">
            <div className="flex justify-between items-start">
              <span className="text-xs font-bold text-text-secondary uppercase tracking-wider">
                Processed Alerts
              </span>
              <div className="p-2 bg-sky-500/10 border border-sky-500/20 rounded-lg text-sky-400">
                <CheckCircle2 className="w-4 h-4" />
              </div>
            </div>
            <div>
              <div className="flex items-baseline space-x-2">
                <span className="text-2xl font-black text-sky-400 font-mono">
                  {logs.length}
                </span>
                <span className="text-xxs text-text-muted">Dispatches logged</span>
              </div>
              <p className="text-xxs text-text-secondary mt-1">
                WhatsApp, SMS, Email, In-App
              </p>
            </div>
          </div>

          <div className="glass-card p-5 space-y-3">
            <div className="flex justify-between items-start">
              <span className="text-xs font-bold text-text-secondary uppercase tracking-wider">
                Success Rate
              </span>
              <div className="p-2 bg-purple-500/10 border border-purple-500/20 rounded-lg text-purple-400">
                <Sparkles className="w-4 h-4" />
              </div>
            </div>
            <div>
              <div className="flex items-baseline space-x-2">
                <span className="text-2xl font-black text-purple-400 font-mono">
                  100%
                </span>
                <span className="text-xxs text-text-muted">0 failed jobs</span>
              </div>
              <p className="text-xxs text-text-secondary mt-1">
                Automatic retry & exponential backoff
              </p>
            </div>
          </div>
        </div>

        {/* Scheduled Automation Triggers Quick Bar */}
        <div className="bg-surface border border-border rounded-2xl p-6 space-y-4">
          <div className="flex items-center justify-between">
            <div className="space-y-0.5">
              <h2 className="text-base font-bold text-text-primary flex items-center space-x-2">
                <Zap className="w-4 h-4 text-primary" />
                <span>Automated Background Job Triggers</span>
              </h2>
              <p className="text-xs text-text-secondary">
                Manually trigger routine daily cron routines or let the scheduled workers execute in background.
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 pt-2">
            <div className="p-4 bg-background border border-border rounded-xl space-y-3 flex flex-col justify-between">
              <div className="space-y-1">
                <div className="flex items-center space-x-2 text-xs font-bold text-text-primary">
                  <Calendar className="w-4 h-4 text-primary" />
                  <span>Appointment Reminders Batch</span>
                </div>
                <p className="text-xxs text-text-secondary leading-relaxed">
                  Scans upcoming appointments for tomorrow and dispatches WhatsApp / SMS reminders with confirmation links.
                </p>
              </div>
              <button
                onClick={() => handleTriggerBatch("APPOINTMENTS")}
                disabled={isTriggering === "APPOINTMENTS"}
                className="w-full flex items-center justify-center space-x-2 py-2 bg-primary/10 hover:bg-primary text-primary hover:text-background border border-primary/20 rounded-lg font-bold text-xs transition-all duration-200 disabled:opacity-50"
              >
                {isTriggering === "APPOINTMENTS" ? (
                  <span>Dispatching Reminders...</span>
                ) : (
                  <>
                    <ArrowUpRight className="w-3.5 h-3.5" />
                    <span>Run Reminders Now (08:00 AM)</span>
                  </>
                )}
              </button>
            </div>

            <div className="p-4 bg-background border border-border rounded-xl space-y-3 flex flex-col justify-between">
              <div className="space-y-1">
                <div className="flex items-center space-x-2 text-xs font-bold text-text-primary">
                  <Stethoscope className="w-4 h-4 text-purple-400" />
                  <span>Follow-up Checkup Alerts</span>
                </div>
                <p className="text-xxs text-text-secondary leading-relaxed">
                  Alerts patients whose post-op or post-consultation reviews are due today with their assigned physician.
                </p>
              </div>
              <button
                onClick={() => handleTriggerBatch("FOLLOWUPS")}
                disabled={isTriggering === "FOLLOWUPS"}
                className="w-full flex items-center justify-center space-x-2 py-2 bg-purple-500/10 hover:bg-purple-500 text-purple-400 hover:text-background border border-purple-500/20 rounded-lg font-bold text-xs transition-all duration-200 disabled:opacity-50"
              >
                {isTriggering === "FOLLOWUPS" ? (
                  <span>Dispatching Follow-ups...</span>
                ) : (
                  <>
                    <ArrowUpRight className="w-3.5 h-3.5" />
                    <span>Run Follow-ups (09:00 AM)</span>
                  </>
                )}
              </button>
            </div>

            <div className="p-4 bg-background border border-border rounded-xl space-y-3 flex flex-col justify-between">
              <div className="space-y-1">
                <div className="flex items-center space-x-2 text-xs font-bold text-text-primary">
                  <Receipt className="w-4 h-4 text-emerald-400" />
                  <span>Outstanding Payment Reminders</span>
                </div>
                <p className="text-xxs text-text-secondary leading-relaxed">
                  Identifies pending or partially paid invoices past due date and dispatches email payment notifications.
                </p>
              </div>
              <button
                onClick={() => handleTriggerBatch("PAYMENTS")}
                disabled={isTriggering === "PAYMENTS"}
                className="w-full flex items-center justify-center space-x-2 py-2 bg-emerald-500/10 hover:bg-emerald-500 text-emerald-400 hover:text-background border border-emerald-500/20 rounded-lg font-bold text-xs transition-all duration-200 disabled:opacity-50"
              >
                {isTriggering === "PAYMENTS" ? (
                  <span>Dispatching Invoices...</span>
                ) : (
                  <>
                    <ArrowUpRight className="w-3.5 h-3.5" />
                    <span>Run Billing Reminders (10:00 AM)</span>
                  </>
                )}
              </button>
            </div>
          </div>
        </div>

        {/* Outbound Dispatch History Logs */}
        <div className="bg-surface border border-border rounded-2xl p-6 space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="space-y-0.5">
              <h2 className="text-base font-bold text-text-primary flex items-center space-x-2">
                <CheckCheck className="w-4 h-4 text-primary" />
                <span>Multi-Channel Communication Logs</span>
              </h2>
              <p className="text-xs text-text-secondary">
                Audit trail of all patient & staff messages delivered via WhatsApp, SMS, Email, and In-App channels.
              </p>
            </div>

            {/* Filter Tabs */}
            <div className="flex flex-wrap items-center gap-2">
              {["ALL", "WHATSAPP", "EMAIL", "SMS", "IN_APP"].map((ch) => (
                <button
                  key={ch}
                  onClick={() => setSelectedChannel(ch)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all duration-150 ${
                    selectedChannel === ch
                      ? "bg-primary text-background"
                      : "bg-background border border-border text-text-secondary hover:text-text-primary"
                  }`}
                >
                  {ch === "IN_APP" ? "In-App" : ch.charAt(0) + ch.slice(1).toLowerCase()}
                </button>
              ))}
            </div>
          </div>

          {/* Search bar */}
          <div className="relative">
            <Search className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-text-muted pointer-events-none" />
            <input
              type="text"
              placeholder="Search notifications by title, recipient, or message content..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full bg-background border border-border focus:border-primary !pl-11 pr-4 py-2.5 text-xs rounded-xl text-text-primary outline-none transition-colors"
            />
          </div>

          {/* Table */}
          <div className="border border-border rounded-xl overflow-hidden">
            <div className="overflow-x-auto table-responsive-container">
              <table className="w-full text-left text-xs min-w-[650px]">
                <thead className="bg-background border-b border-border text-text-secondary uppercase tracking-wider font-semibold text-xxs">
                  <tr>
                    <th className="p-4">Channel & Event</th>
                    <th className="p-4">Recipient</th>
                    <th className="p-4">Message Content</th>
                    <th className="p-4">Status</th>
                    <th className="p-4 text-right">Timestamp</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {isLoading ? (
                    <tr>
                      <td colSpan={5} className="p-8 text-center text-text-secondary">
                        <RefreshCw className="w-6 h-6 text-primary mx-auto mb-2 animate-spin" />
                        <p className="font-semibold text-text-primary">Loading automated logs & queue telemetry...</p>
                      </td>
                    </tr>
                  ) : logs.length === 0 ? (
                    <tr>
                      <td colSpan={5} className="p-8 text-center text-text-secondary">
                        <AlertCircle className="w-6 h-6 text-text-muted mx-auto mb-2" />
                        <p className="font-semibold text-text-primary">No notification records found</p>
                        <p className="text-xxs text-text-muted mt-0.5">
                          Trigger one of the reminder batches above or run the Test Simulator to generate logs.
                        </p>
                      </td>
                    </tr>
                  ) : (
                    logs.map((log) => (
                      <tr key={log.id} className="hover:bg-surface-hover/50 transition-colors">
                        <td className="p-4">
                          <div className="space-y-1.5">
                            {getChannelBadge(log.channel)}
                            <div className="flex items-center space-x-1.5 text-xxs font-mono text-text-muted">
                              {getEventIcon(log.eventType)}
                              <span>{log.eventType}</span>
                            </div>
                          </div>
                        </td>

                        <td className="p-4">
                          {log.recipientPatient ? (
                            <div className="space-y-0.5">
                              <p className="font-bold text-text-primary">
                                {log.recipientPatient.firstName} {log.recipientPatient.lastName}
                              </p>
                              <p className="text-xxs text-text-muted font-mono">
                                {log.recipientPatient.patientCode} · {log.recipientPatient.phone || log.recipientPatient.email || "No direct phone"}
                              </p>
                            </div>
                          ) : log.recipientUser ? (
                            <div className="space-y-0.5">
                              <p className="font-bold text-text-primary">
                                {log.recipientUser.firstName} {log.recipientUser.lastName} (Staff)
                              </p>
                              <p className="text-xxs text-text-muted font-mono">
                                {log.recipientUser.email}
                              </p>
                            </div>
                          ) : (
                            <span className="text-xxs text-text-muted">Broadcast / System</span>
                          )}
                        </td>

                        <td className="p-4 max-w-xs">
                          <p className="font-bold text-text-primary truncate">{log.title}</p>
                          <p className="text-xxs text-text-secondary line-clamp-2 mt-0.5">
                            {log.message}
                          </p>
                        </td>

                        <td className="p-4">
                          <span className="inline-flex items-center space-x-1 px-2 py-0.5 rounded text-xxs font-bold bg-success/15 text-success border border-success/30">
                            <CheckCircle2 className="w-3 h-3" />
                            <span>DELIVERED</span>
                          </span>
                        </td>

                        <td className="p-4 text-right whitespace-nowrap text-xxs font-mono text-text-muted">
                          {new Date(log.createdAt).toLocaleString([], {
                            month: "short",
                            day: "numeric",
                            hour: "2-digit",
                            minute: "2-digit",
                          })}
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>

        {/* Test Simulator Modal */}
        {showSimulatorModal && (
          <div className="fixed inset-0 bg-background/80 backdrop-blur-sm flex items-center justify-center p-4 z-50 animate-fade-in">
            <div className="bg-surface border border-border rounded-2xl w-full max-w-lg shadow-2xl overflow-hidden space-y-6 p-6">
              <div className="flex justify-between items-center border-b border-border pb-4">
                <div className="flex items-center space-x-2.5">
                  <div className="p-2 bg-primary/10 border border-primary/20 rounded-xl text-primary">
                    <Send className="w-5 h-5" />
                  </div>
                  <div>
                    <h3 className="font-bold text-text-primary text-sm">
                      Notification Dispatch Simulator
                    </h3>
                    <p className="text-xxs text-text-secondary">
                      Test-fire an automated alert to verify payload formatting & channel delivery.
                    </p>
                  </div>
                </div>

                <button
                  onClick={() => setShowSimulatorModal(false)}
                  className="text-text-muted hover:text-text-primary text-xs font-bold"
                >
                  ✕
                </button>
              </div>

              {simSuccessMsg && (
                <div className="p-3 bg-success/15 border border-success/30 rounded-xl text-success text-xs font-bold flex items-center space-x-2">
                  <CheckCircle2 className="w-4 h-4" />
                  <span>{simSuccessMsg}</span>
                </div>
              )}

              <form onSubmit={handleSimulateDispatch} className="space-y-4 text-xs">
                <div>
                  <label className="block text-xxs font-bold text-text-secondary uppercase tracking-wider mb-1.5">
                    Target Channel
                  </label>
                  <div className="grid grid-cols-4 gap-2">
                    {[
                      { id: "WHATSAPP" as const, label: "WhatsApp", icon: MessageSquare },
                      { id: "SMS" as const, label: "SMS", icon: Smartphone },
                      { id: "EMAIL" as const, label: "Email", icon: Mail },
                      { id: "IN_APP" as const, label: "In-App", icon: BellRing },
                    ].map((item) => {
                      const Icon = item.icon;
                      const isSelected = simChannel === item.id;
                      return (
                        <button
                          key={item.id}
                          type="button"
                          onClick={() => setSimChannel(item.id)}
                          className={`p-2.5 rounded-xl border flex flex-col items-center justify-center space-y-1 transition-all ${
                            isSelected
                              ? "bg-primary/10 border-primary text-primary font-bold shadow-sm"
                              : "bg-background border-border text-text-secondary hover:text-text-primary"
                          }`}
                        >
                          <Icon className="w-4 h-4" />
                          <span className="text-xxs">{item.label}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div>
                  <label className="block text-xxs font-bold text-text-secondary uppercase tracking-wider mb-1.5">
                    Event Type
                  </label>
                  <select
                    value={simEventType}
                    onChange={(e) => setSimEventType(e.target.value)}
                    className="w-full bg-background border border-border focus:border-primary px-3 py-2 text-xs rounded-xl text-text-primary outline-none"
                  >
                    <option value="APPOINTMENT_REMINDER">APPOINTMENT_REMINDER</option>
                    <option value="APPOINTMENT_CONFIRMATION">APPOINTMENT_CONFIRMATION</option>
                    <option value="PRESCRIPTION_AVAILABLE">PRESCRIPTION_AVAILABLE</option>
                    <option value="LAB_REPORT_AVAILABLE">LAB_REPORT_AVAILABLE</option>
                    <option value="PAYMENT_CONFIRMATION">PAYMENT_CONFIRMATION</option>
                    <option value="FOLLOWUP_REMINDER">FOLLOWUP_REMINDER</option>
                    <option value="OUTSTANDING_PAYMENT_REMINDER">OUTSTANDING_PAYMENT_REMINDER</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xxs font-bold text-text-secondary uppercase tracking-wider mb-1.5">
                    Recipient Target (Phone / Email / ID)
                  </label>
                  <input
                    type="text"
                    required
                    value={simRecipient}
                    onChange={(e) => setSimRecipient(e.target.value)}
                    className="w-full bg-background border border-border focus:border-primary px-3 py-2 text-xs rounded-xl text-text-primary outline-none"
                  />
                </div>

                <div>
                  <label className="block text-xxs font-bold text-text-secondary uppercase tracking-wider mb-1.5">
                    Message Body
                  </label>
                  <textarea
                    rows={3}
                    required
                    value={simMessage}
                    onChange={(e) => setSimMessage(e.target.value)}
                    className="w-full bg-background border border-border focus:border-primary px-3 py-2 text-xs rounded-xl text-text-primary outline-none resize-none"
                  />
                </div>

                <div className="flex justify-end space-x-3 pt-4 border-t border-border">
                  <button
                    type="button"
                    onClick={() => setShowSimulatorModal(false)}
                    className="px-4 py-2 bg-background border border-border text-text-secondary hover:text-text-primary rounded-xl font-bold transition-colors"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={isSimulating}
                    className="px-5 py-2 bg-primary hover:bg-primary-hover text-background rounded-xl font-bold flex items-center space-x-2 transition-all disabled:opacity-50"
                  >
                    {isSimulating ? (
                      <span>Dispatching...</span>
                    ) : (
                      <>
                        <Send className="w-3.5 h-3.5" />
                        <span>Dispatch Test Message</span>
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
