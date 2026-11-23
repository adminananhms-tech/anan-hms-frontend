/* eslint-disable @typescript-eslint/no-explicit-any, @typescript-eslint/no-unused-vars, react/no-unescaped-entities */
/**
 * File: page.tsx (Operations Staff Duty & Dispatch Hub)
 *
 * Purpose:
 * Centralized Hospital Operations console for Live Staff Duty Presence,
 * Auxiliary Task Dispatching (Ward boys, Housekeeping, Phlebotomy),
 * and 1-Click Emergency Crash Cart Team Alerts.
 *
 * Why this file exists:
 * Addresses hospital coordination bottlenecks (inspired by Infield 7):
 * Enables hospital administrators, nursing supervisors, and ER chiefs to track
 * real-time staff availability across departments, coordinate auxiliary tasks,
 * and rapidly dispatch personnel during critical medical emergencies.
 *
 * Important:
 * - Scoped strictly to the active clinic workspace.
 * - Auto-refreshes duty board to maintain real-time situational awareness.
 *
 * Related features:
 * Emergency Triage, IPD Wards, Nursing Handover, In-app Notifications.
 */

"use client";

import React, { useState, useEffect, useCallback } from "react";
import { useAuth } from "@/context/AuthContext";
import { api } from "@/services/api-client";
import {
  Users,
  Activity,
  Siren,
  Clock,
  CheckCircle2,
  AlertTriangle,
  RefreshCw,
  Search,
  Filter,
  Plus,
  Phone,
  MapPin,
  Building2,
  Sparkles,
  Bed,
  Check,
  Send,
  Loader2,
  X,
  Stethoscope,
  HeartPulse,
} from "lucide-react";
import { ProtectedRoute } from "@/components/common/ProtectedRoute";
import { Permission } from "@clinic-management/types";

interface StaffDutyItem {
  userId: string;
  firstName: string;
  lastName: string;
  email: string;
  phone?: string;
  role: string;
  specialization?: string | null;
  jobTitle?: string | null;
  status: "AVAILABLE" | "IN_PROCEDURE" | "ON_BREAK" | "OFF_DUTY" | "ON_CALL";
  department: string;
  station: string;
  notes?: string | null;
  lastActive?: string | null;
}

interface StaffTaskItem {
  id: string;
  taskNumber: string;
  title: string;
  description?: string;
  category: string;
  priority: "CRITICAL" | "URGENT" | "ROUTINE";
  status: "PENDING" | "ACCEPTED" | "IN_PROGRESS" | "COMPLETED" | "CANCELLED";
  location?: string;
  assignedTo?: {
    id: string;
    firstName: string;
    lastName: string;
    email: string;
  };
  createdBy?: {
    firstName: string;
    lastName: string;
  };
  createdAt: string;
}

interface ClinicOption {
  id: string;
  name: string;
}

export default function StaffDutyOperationsPage() {
  const { clinic, role } = useAuth();

  // Active Clinic Workspace
  const [clinics, setClinics] = useState<ClinicOption[]>([]);
  const [selectedClinicId, setSelectedClinicId] = useState<string>("");

  // Tabs
  const [activeTab, setActiveTab] = useState<"BOARD" | "TASKS" | "EMERGENCY_DISPATCH">("BOARD");

  // State: Staff Duty Board
  const [staffList, setStaffList] = useState<StaffDutyItem[]>([]);
  const [isLoadingStaff, setIsLoadingStaff] = useState(true);
  const [searchQuery, setSearchQuery] = useState("");
  const [deptFilter, setDeptFilter] = useState("ALL");
  const [statusFilter, setStatusFilter] = useState("ALL");

  // State: Auxiliary Tasks Queue
  const [tasks, setTasks] = useState<StaffTaskItem[]>([]);
  const [isLoadingTasks, setIsLoadingTasks] = useState(false);
  const [taskCategoryFilter, setTaskCategoryFilter] = useState("ALL");
  const [taskStatusFilter, setTaskStatusFilter] = useState("ALL");

  // Modals
  const [showCreateTaskModal, setShowCreateTaskModal] = useState(false);
  const [showDispatchCodeModal, setShowDispatchCodeModal] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);

  // New Task Form
  const [taskTitle, setTaskTitle] = useState("");
  const [taskDesc, setTaskDesc] = useState("");
  const [taskCategory, setTaskCategory] = useState<
    "BED_CLEANING" | "PATIENT_TRANSPORT" | "LAB_SAMPLE_COLLECTION" | "PHARMACY_DELIVERY" | "EMERGENCY_DISPATCH"
  >("BED_CLEANING");
  const [taskPriority, setTaskPriority] = useState<"ROUTINE" | "URGENT" | "CRITICAL">("ROUTINE");
  const [taskLocation, setTaskLocation] = useState("");
  const [taskAssignedToId, setTaskAssignedToId] = useState("");

  // Emergency Dispatch Form
  const [emergencyCode, setEmergencyCode] = useState<
    "CODE_BLUE" | "CODE_RED" | "TRAUMA_CRASH" | "RAPID_RESPONSE"
  >("CODE_BLUE");
  const [emergencyLocation, setEmergencyLocation] = useState("Emergency Bay 1");
  const [emergencyNotes, setEmergencyNotes] = useState("Cardiac arrest - Crash cart team needed");
  const [emergencyDocId, setEmergencyDocId] = useState("");
  const [emergencyNurseId, setEmergencyNurseId] = useState("");
  const [notifyAllAvailable, setNotifyAllAvailable] = useState(true);

  // Alerts
  const [successMsg, setSuccessMsg] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  /**
   * Fetch accessible clinics list
   */
  const fetchClinicsList = useCallback(async () => {
    try {
      const res = await api.get<ClinicOption[]>("clinics");
      if (res.data && res.data.length > 0) {
        setClinics(res.data);
        setSelectedClinicId((prev) => {
          if (prev && res.data.some((c) => c.id === prev)) return prev;
          if (clinic?.id && res.data.some((c) => c.id === clinic.id)) return clinic.id;
          return res.data[0].id;
        });
      } else if (clinic?.id) {
        setClinics([{ id: clinic.id, name: clinic.name || "Main Clinic" }]);
        setSelectedClinicId(clinic.id);
      }
    } catch {
      if (clinic?.id) {
        setClinics([{ id: clinic.id, name: clinic.name || "Main Clinic" }]);
        setSelectedClinicId(clinic.id);
      }
    }
  }, [clinic]);

  /**
   * Fetch Live Staff Duty Statuses
   */
  const fetchStaffDuty = useCallback(async () => {
    if (!selectedClinicId) return;
    setIsLoadingStaff(true);
    try {
      const res = await api.get<StaffDutyItem[]>(`staff-duty/statuses?clinicId=${selectedClinicId}`);
      setStaffList(res.data || []);
    } catch (err: unknown) {
      console.error("Failed to load staff duty board:", err);
    } finally {
      setIsLoadingStaff(false);
    }
  }, [selectedClinicId]);

  /**
   * Fetch Auxiliary Tasks Queue
   */
  const fetchTasks = useCallback(async () => {
    if (!selectedClinicId) return;
    setIsLoadingTasks(true);
    try {
      const res = await api.get<StaffTaskItem[]>(`staff-duty/tasks?clinicId=${selectedClinicId}`);
      setTasks(res.data || []);
    } catch (err: unknown) {
      console.error("Failed to load tasks:", err);
    } finally {
      setIsLoadingTasks(false);
    }
  }, [selectedClinicId]);

  useEffect(() => {
    fetchClinicsList();
  }, [fetchClinicsList]);

  useEffect(() => {
    if (selectedClinicId) {
      fetchStaffDuty();
      fetchTasks();
    }
  }, [selectedClinicId, fetchStaffDuty, fetchTasks]);

  // Handle Create Task Submission
  const handleCreateTask = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!taskTitle) return;
    setIsSubmitting(true);
    setErrorMsg(null);
    try {
      await api.post(`staff-duty/tasks?clinicId=${selectedClinicId}`, {
        title: taskTitle,
        description: taskDesc,
        category: taskCategory,
        priority: taskPriority,
        location: taskLocation,
        assignedToId: taskAssignedToId || undefined,
      });
      setSuccessMsg(`Task "${taskTitle}" successfully created and dispatched.`);
      setShowCreateTaskModal(false);
      setTaskTitle("");
      setTaskDesc("");
      setTaskLocation("");
      fetchTasks();
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "Failed to create task.";
      setErrorMsg(msg);
    } finally {
      setIsSubmitting(false);
    }
  };

  // Handle Emergency Dispatch Broadcast
  const handleDispatchEmergency = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmitting(true);
    setErrorMsg(null);
    try {
      const res = await api.post<{ message: string; dispatchedRecipientsCount: number }>(
        `staff-duty/dispatch-emergency?clinicId=${selectedClinicId}`,
        {
          emergencyCode,
          location: emergencyLocation,
          notes: emergencyNotes,
          doctorId: emergencyDocId || undefined,
          nurseId: emergencyNurseId || undefined,
          notifyAllOnDuty: notifyAllAvailable,
        }
      );
      setSuccessMsg(
        `🚨 ${emergencyCode.replace(/_/g, " ")} Broadcast Sent! Notified ${res.data.dispatchedRecipientsCount} on-duty medical responders.`
      );
      setShowDispatchCodeModal(false);
      fetchTasks();
      fetchStaffDuty();
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "Failed to trigger emergency dispatch.";
      setErrorMsg(msg);
    } finally {
      setIsSubmitting(false);
    }
  };

  // Handle Task Status Transition
  const handleUpdateTaskStatus = async (taskId: string, status: "ACCEPTED" | "IN_PROGRESS" | "COMPLETED" | "CANCELLED") => {
    try {
      await api.patch(`staff-duty/tasks/${taskId}/status`, { status });
      fetchTasks();
    } catch (err: unknown) {
      console.error("Failed to update task status:", err);
    }
  };

  // Filtered Staff
  const filteredStaff = staffList.filter((s) => {
    if (deptFilter !== "ALL" && s.department !== deptFilter) return false;
    if (statusFilter !== "ALL" && s.status !== statusFilter) return false;
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase().trim();
      const matchName = `${s.firstName} ${s.lastName}`.toLowerCase().includes(q);
      const matchRole = s.role.toLowerCase().includes(q);
      const matchDept = s.department.toLowerCase().includes(q);
      const matchStation = s.station.toLowerCase().includes(q);
      if (!matchName && !matchRole && !matchDept && !matchStation) return false;
    }
    return true;
  });

  // Filtered Tasks
  const filteredTasks = tasks.filter((t) => {
    if (taskCategoryFilter !== "ALL" && t.category !== taskCategoryFilter) return false;
    if (taskStatusFilter !== "ALL" && t.status !== taskStatusFilter) return false;
    return true;
  });

  // Metrics
  const availableCount = staffList.filter((s) => s.status === "AVAILABLE").length;
  const inProcedureCount = staffList.filter((s) => s.status === "IN_PROCEDURE").length;
  const onBreakCount = staffList.filter((s) => s.status === "ON_BREAK").length;
  const offDutyCount = staffList.filter((s) => s.status === "OFF_DUTY").length;
  const onCallCount = staffList.filter((s) => s.status === "ON_CALL").length;
  const pendingTasksCount = tasks.filter((t) => t.status === "PENDING" || t.status === "IN_PROGRESS").length;

  return (
    <ProtectedRoute permission={Permission.CLINIC_SETTINGS}>
      <div className="space-y-6">
        {/* Header Title */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <h2 className="text-2xl font-bold text-text-primary tracking-tight font-sans flex items-center gap-2">
              <Activity className="w-6 h-6 text-primary" />
              <span>Hospital Staff Duty & Dispatch Hub</span>
            </h2>
            <p className="text-text-secondary text-sm">
              Real-time staff presence board, emergency crash cart team dispatch, and support task coordination.
            </p>
          </div>

          <div className="flex items-center gap-3">
            <button
              onClick={() => setShowDispatchCodeModal(true)}
              className="px-4 py-2 bg-error hover:bg-error-hover text-white font-bold text-xs rounded-xl shadow-md shadow-error/20 flex items-center gap-2 transition-all cursor-pointer animate-pulse"
            >
              <Siren className="w-4 h-4" />
              <span>🚨 1-Click Code Blue Alert</span>
            </button>
            <button
              onClick={() => setShowCreateTaskModal(true)}
              className="px-4 py-2 bg-primary hover:bg-primary-hover text-background font-bold text-xs rounded-xl shadow-md shadow-primary/20 flex items-center gap-1.5 transition-all cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span>+ Dispatch Task</span>
            </button>
          </div>
        </div>

        {/* Multi-Clinic Workspace Filter */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-4 rounded-2xl border border-border bg-surface/50 backdrop-blur-sm shadow-sm">
          <div className="flex items-center space-x-3.5">
            <div className="w-10 h-10 rounded-xl bg-primary/10 border border-primary/20 flex items-center justify-center text-primary font-bold">
              <Building2 className="w-5 h-5" />
            </div>
            <div>
              <div className="text-[11px] font-semibold text-text-secondary uppercase tracking-wider">
                Current Hospital Workspace
              </div>
              <div className="text-base font-bold text-text-primary">
                {clinics.find((c) => c.id === selectedClinicId)?.name || "Selected Clinic"}
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2.5">
            <label htmlFor="clinic-duty-select" className="text-xs font-semibold text-text-secondary whitespace-nowrap">
              Select Clinic:
            </label>
            <select
              id="clinic-duty-select"
              value={selectedClinicId}
              onChange={(e) => setSelectedClinicId(e.target.value)}
              className="bg-surface border border-border focus:border-primary text-text-primary text-xs font-semibold rounded-xl px-3.5 py-2 outline-none cursor-pointer min-w-[220px] shadow-sm transition-all"
            >
              {clinics.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* Success/Error Alerts */}
        {successMsg && (
          <div className="flex items-start space-x-3 p-3.5 bg-success/15 border border-success/20 rounded-xl text-success text-sm animate-fade-in">
            <Check className="w-5 h-5 flex-shrink-0" />
            <span>{successMsg}</span>
          </div>
        )}
        {errorMsg && (
          <div className="flex items-start space-x-3 p-3.5 bg-error/10 border border-error/20 rounded-xl text-error text-sm animate-fade-in">
            <AlertTriangle className="w-5 h-5 flex-shrink-0" />
            <span>{errorMsg}</span>
          </div>
        )}

        {/* Real-Time Operational KPI Metrics */}
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
          <div className="p-3.5 rounded-xl border border-border bg-surface/50 space-y-1">
            <div className="text-[11px] font-bold text-text-muted uppercase">Total Staff</div>
            <div className="text-2xl font-bold text-text-primary">{staffList.length}</div>
          </div>
          <div className="p-3.5 rounded-xl border border-success/30 bg-success/5 space-y-1">
            <div className="text-[11px] font-bold text-success uppercase flex items-center gap-1">
              <span className="w-2 h-2 rounded-full bg-success animate-pulse" />
              <span>Available</span>
            </div>
            <div className="text-2xl font-bold text-success">{availableCount}</div>
          </div>
          <div className="p-3.5 rounded-xl border border-warning/30 bg-warning/5 space-y-1">
            <div className="text-[11px] font-bold text-warning uppercase">In Procedure</div>
            <div className="text-2xl font-bold text-warning">{inProcedureCount}</div>
          </div>
          <div className="p-3.5 rounded-xl border border-amber-500/30 bg-amber-500/5 space-y-1">
            <div className="text-[11px] font-bold text-amber-500 uppercase">On Break</div>
            <div className="text-2xl font-bold text-amber-500">{onBreakCount}</div>
          </div>
          <div className="p-3.5 rounded-xl border border-cyan-400/30 bg-cyan-400/5 space-y-1">
            <div className="text-[11px] font-bold text-cyan-400 uppercase">On Call</div>
            <div className="text-2xl font-bold text-cyan-400">{onCallCount}</div>
          </div>
          <div className="p-3.5 rounded-xl border border-error/30 bg-error/5 space-y-1">
            <div className="text-[11px] font-bold text-error uppercase">Active Tasks</div>
            <div className="text-2xl font-bold text-error">{pendingTasksCount}</div>
          </div>
        </div>

        {/* Navigation Tabs */}
        <div className="flex border-b border-border space-x-6">
          <button
            onClick={() => setActiveTab("BOARD")}
            className={`pb-3 font-semibold text-sm transition-all border-b-2 flex items-center space-x-2 ${
              activeTab === "BOARD"
                ? "border-primary text-primary"
                : "border-transparent text-text-secondary hover:text-text-primary"
            }`}
          >
            <Users className="w-4 h-4" />
            <span>Live Presence Board ({filteredStaff.length})</span>
          </button>
          <button
            onClick={() => setActiveTab("TASKS")}
            className={`pb-3 font-semibold text-sm transition-all border-b-2 flex items-center space-x-2 ${
              activeTab === "TASKS"
                ? "border-primary text-primary"
                : "border-transparent text-text-secondary hover:text-text-primary"
            }`}
          >
            <Clock className="w-4 h-4" />
            <span>Auxiliary Tasks Queue ({tasks.length})</span>
          </button>
        </div>

        {/* TAB 1: LIVE STAFF PRESENCE BOARD */}
        {activeTab === "BOARD" && (
          <div className="space-y-4 animate-fade-in">
            {/* Filter Bar */}
            <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
              <div className="relative flex-1 max-w-sm">
                <Search className="w-4 h-4 text-text-muted absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  placeholder="Search staff, role, station..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="w-full bg-surface border border-border focus:border-primary pl-9 pr-3 py-1.5 text-xs rounded-xl text-text-primary outline-none shadow-sm"
                />
              </div>

              <div className="flex items-center gap-2">
                <select
                  value={statusFilter}
                  onChange={(e) => setStatusFilter(e.target.value)}
                  className="bg-surface border border-border focus:border-primary px-3 py-1.5 text-xs rounded-xl text-text-primary outline-none cursor-pointer"
                >
                  <option value="ALL">All Statuses</option>
                  <option value="AVAILABLE">🟢 Available</option>
                  <option value="IN_PROCEDURE">🟡 In Procedure</option>
                  <option value="ON_BREAK">☕ On Break</option>
                  <option value="ON_CALL">📞 On Call</option>
                  <option value="OFF_DUTY">⚪ Off Duty</option>
                </select>

                <button
                  type="button"
                  onClick={fetchStaffDuty}
                  className="p-2 border border-border bg-surface hover:bg-surface-hover text-text-secondary rounded-xl transition-all"
                  title="Refresh Duty Board"
                >
                  <RefreshCw className={`w-3.5 h-3.5 ${isLoadingStaff ? "animate-spin" : ""}`} />
                </button>
              </div>
            </div>

            {/* Staff Grid Cards */}
            <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
              {filteredStaff.map((staff) => (
                <div
                  key={staff.userId}
                  className="glass-card p-4 rounded-2xl border border-border hover:border-primary/40 transition-all space-y-3"
                >
                  <div className="flex items-start justify-between">
                    <div className="flex items-center space-x-3">
                      <div className="w-10 h-10 rounded-xl bg-primary/10 border border-primary/20 flex items-center justify-center text-primary font-bold">
                        {staff.role === "DOCTOR" ? (
                          <Stethoscope className="w-5 h-5" />
                        ) : staff.role === "RECEPTIONIST" ? (
                          <Users className="w-5 h-5" />
                        ) : (
                          <Activity className="w-5 h-5" />
                        )}
                      </div>
                      <div>
                        <div className="font-bold text-text-primary text-sm">
                          {staff.role === "DOCTOR" ? `Dr. ${staff.firstName} ${staff.lastName}` : `${staff.firstName} ${staff.lastName}`}
                        </div>
                        <div className="text-xs text-text-secondary">
                          {staff.specialization || staff.jobTitle || staff.role.replace(/_/g, " ")}
                        </div>
                      </div>
                    </div>

                    {/* Live Status Badge */}
                    <span
                      className={`px-2.5 py-1 rounded-full text-[10px] font-bold inline-flex items-center gap-1.5 ${
                        staff.status === "AVAILABLE"
                          ? "bg-success/15 text-success border border-success/30"
                          : staff.status === "IN_PROCEDURE"
                          ? "bg-warning/15 text-warning border border-warning/30"
                          : staff.status === "ON_BREAK"
                          ? "bg-amber-500/15 text-amber-500 border border-amber-500/30"
                          : staff.status === "ON_CALL"
                          ? "bg-cyan-400/15 text-cyan-400 border border-cyan-400/30"
                          : "bg-surface text-text-muted border border-border"
                      }`}
                    >
                      <span
                        className={`w-1.5 h-1.5 rounded-full ${
                          staff.status === "AVAILABLE"
                            ? "bg-success animate-pulse"
                            : staff.status === "IN_PROCEDURE"
                            ? "bg-warning"
                            : staff.status === "ON_BREAK"
                            ? "bg-amber-500"
                            : staff.status === "ON_CALL"
                            ? "bg-cyan-400"
                            : "bg-slate-400"
                        }`}
                      />
                      <span>{staff.status.replace(/_/g, " ")}</span>
                    </span>
                  </div>

                  <div className="pt-2 border-t border-border/60 flex items-center justify-between text-xs text-text-secondary">
                    <div className="flex items-center gap-1">
                      <MapPin className="w-3.5 h-3.5 text-primary" />
                      <span>{staff.station || "General Area"}</span>
                    </div>
                    {staff.phone && (
                      <div className="flex items-center gap-1 text-text-muted">
                        <Phone className="w-3 h-3" />
                        <span>{staff.phone}</span>
                      </div>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* TAB 2: AUXILIARY TASKS QUEUE */}
        {activeTab === "TASKS" && (
          <div className="space-y-4 animate-fade-in">
            <div className="glass-card overflow-hidden rounded-2xl border border-border">
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs border-collapse">
                  <thead>
                    <tr className="border-b border-border text-text-secondary bg-surface/50 font-semibold uppercase text-[10px]">
                      <th className="p-3.5">Task #</th>
                      <th className="p-3.5">Category</th>
                      <th className="p-3.5">Title & Location</th>
                      <th className="p-3.5">Priority</th>
                      <th className="p-3.5">Assigned To</th>
                      <th className="p-3.5">Status</th>
                      <th className="p-3.5 text-right">Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-border">
                    {filteredTasks.length === 0 ? (
                      <tr>
                        <td colSpan={7} className="p-8 text-center text-text-muted text-xs">
                          No tasks logged in this queue. Use "+ Dispatch Task" to delegate bed sanitization or patient transport.
                        </td>
                      </tr>
                    ) : (
                      filteredTasks.map((task) => (
                        <tr key={task.id} className="hover:bg-surface/30 transition-colors">
                          <td className="p-3.5 font-mono font-bold text-primary">{task.taskNumber}</td>
                          <td className="p-3.5 font-semibold text-text-secondary">
                            {task.category.replace(/_/g, " ")}
                          </td>
                          <td className="p-3.5">
                            <div className="font-bold text-text-primary">{task.title}</div>
                            {task.location && (
                              <div className="text-[10px] text-text-muted flex items-center gap-1 mt-0.5">
                                <MapPin className="w-3 h-3 text-primary" />
                                <span>{task.location}</span>
                              </div>
                            )}
                          </td>
                          <td className="p-3.5">
                            <span
                              className={`px-2 py-0.5 rounded font-bold text-[10px] ${
                                task.priority === "CRITICAL"
                                  ? "bg-error/20 text-error"
                                  : task.priority === "URGENT"
                                  ? "bg-warning/20 text-warning"
                                  : "bg-surface text-text-muted"
                              }`}
                            >
                              {task.priority}
                            </span>
                          </td>
                          <td className="p-3.5 text-text-primary">
                            {task.assignedTo ? `${task.assignedTo.firstName} ${task.assignedTo.lastName}` : "Unassigned"}
                          </td>
                          <td className="p-3.5">
                            <span
                              className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                                task.status === "COMPLETED"
                                  ? "bg-success/20 text-success"
                                  : task.status === "IN_PROGRESS"
                                  ? "bg-primary/20 text-primary"
                                  : "bg-surface text-text-muted"
                              }`}
                            >
                              {task.status.replace(/_/g, " ")}
                            </span>
                          </td>
                          <td className="p-3.5 text-right space-x-1.5">
                            {task.status !== "COMPLETED" && (
                              <button
                                onClick={() => handleUpdateTaskStatus(task.id, "COMPLETED")}
                                className="px-2.5 py-1 bg-success/15 hover:bg-success/25 text-success rounded text-[11px] font-semibold transition-all"
                              >
                                Mark Done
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
          </div>
        )}

        {/* MODAL: CREATE DISPATCH TASK */}
        {showCreateTaskModal && (
          <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4 animate-fade-in">
            <div className="bg-surface border border-border rounded-2xl w-full max-w-lg shadow-2xl p-6 space-y-4 text-xs">
              <div className="flex justify-between items-center pb-2 border-b border-border">
                <h3 className="text-sm font-bold text-text-primary flex items-center gap-1.5">
                  <Plus className="w-4 h-4 text-primary" />
                  <span>Dispatch New Auxiliary Task</span>
                </h3>
                <button onClick={() => setShowCreateTaskModal(false)}>
                  <X className="w-4 h-4 text-text-muted hover:text-text-primary" />
                </button>
              </div>

              <form onSubmit={handleCreateTask} className="space-y-3.5">
                <div className="space-y-1">
                  <label className="text-[10px] font-bold uppercase text-text-secondary">Task Title *</label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. Sanitize Bed 204 or Stretcher Transfer to OT"
                    value={taskTitle}
                    onChange={(e) => setTaskTitle(e.target.value)}
                    className="w-full bg-background border border-border focus:border-primary p-2 rounded-lg text-text-primary outline-none"
                  />
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div className="space-y-1">
                    <label className="text-[10px] font-bold uppercase text-text-secondary">Category</label>
                    <select
                      value={taskCategory}
                      onChange={(e: any) => setTaskCategory(e.target.value)}
                      className="w-full bg-background border border-border focus:border-primary p-2 rounded-lg text-text-primary outline-none"
                    >
                      <option value="BED_CLEANING">Bed Sanitization / Cleaning</option>
                      <option value="PATIENT_TRANSPORT">Patient Stretcher / Wheelchair Transport</option>
                      <option value="LAB_SAMPLE_COLLECTION">Lab Sample Collection</option>
                      <option value="PHARMACY_DELIVERY">Pharmacy Medicine Delivery</option>
                      <option value="EMERGENCY_DISPATCH">Emergency Assistance</option>
                    </select>
                  </div>

                  <div className="space-y-1">
                    <label className="text-[10px] font-bold uppercase text-text-secondary">Priority</label>
                    <select
                      value={taskPriority}
                      onChange={(e: any) => setTaskPriority(e.target.value)}
                      className="w-full bg-background border border-border focus:border-primary p-2 rounded-lg text-text-primary outline-none"
                    >
                      <option value="ROUTINE">Routine</option>
                      <option value="URGENT">Urgent</option>
                      <option value="CRITICAL">Critical (Stat)</option>
                    </select>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div className="space-y-1">
                    <label className="text-[10px] font-bold uppercase text-text-secondary">Location / Bed</label>
                    <input
                      type="text"
                      placeholder="e.g. Bed 102 or ICU Bay A"
                      value={taskLocation}
                      onChange={(e) => setTaskLocation(e.target.value)}
                      className="w-full bg-background border border-border focus:border-primary p-2 rounded-lg text-text-primary outline-none"
                    />
                  </div>

                  <div className="space-y-1">
                    <label className="text-[10px] font-bold uppercase text-text-secondary">Assign To Staff</label>
                    <select
                      value={taskAssignedToId}
                      onChange={(e) => setTaskAssignedToId(e.target.value)}
                      className="w-full bg-background border border-border focus:border-primary p-2 rounded-lg text-text-primary outline-none"
                    >
                      <option value="">Unassigned (Queue)</option>
                      {staffList.map((s) => (
                        <option key={s.userId} value={s.userId}>
                          {s.firstName} {s.lastName} ({s.status})
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                <div className="flex justify-end gap-2 pt-2">
                  <button
                    type="button"
                    onClick={() => setShowCreateTaskModal(false)}
                    className="px-3 py-1.5 rounded-lg border border-border text-text-secondary"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={isSubmitting}
                    className="px-4 py-1.5 rounded-lg bg-primary hover:bg-primary-hover text-background font-bold"
                  >
                    {isSubmitting ? "Dispatching..." : "Dispatch Task"}
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}

        {/* MODAL: 1-CLICK CODE BLUE / EMERGENCY BROADCAST */}
        {showDispatchCodeModal && (
          <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-center justify-center p-4 animate-fade-in">
            <div className="bg-surface border-2 border-error/50 rounded-2xl w-full max-w-lg shadow-2xl p-6 space-y-4 text-xs">
              <div className="flex justify-between items-center pb-2 border-b border-border">
                <h3 className="text-sm font-bold text-error flex items-center gap-2">
                  <Siren className="w-5 h-5 animate-pulse" />
                  <span>1-Click Hospital Code Alert & Team Dispatch</span>
                </h3>
                <button onClick={() => setShowDispatchCodeModal(false)}>
                  <X className="w-4 h-4 text-text-muted hover:text-text-primary" />
                </button>
              </div>

              <form onSubmit={handleDispatchEmergency} className="space-y-3.5">
                <div className="space-y-1">
                  <label className="text-[10px] font-bold uppercase text-text-secondary">Emergency Code Protocol</label>
                  <select
                    value={emergencyCode}
                    onChange={(e: any) => setEmergencyCode(e.target.value)}
                    className="w-full bg-background border border-error/40 text-error font-bold p-2.5 rounded-lg outline-none"
                  >
                    <option value="CODE_BLUE">🚨 CODE BLUE (Cardiac / Respiratory Arrest)</option>
                    <option value="TRAUMA_CRASH">🚑 TRAUMA CRASH (Severe Accident / Hemorrhage)</option>
                    <option value="RAPID_RESPONSE">⚡ RAPID RESPONSE (Acutely Deteriorating Patient)</option>
                    <option value="CODE_RED">🔥 CODE RED (Fire / Environmental)</option>
                  </select>
                </div>

                <div className="space-y-1">
                  <label className="text-[10px] font-bold uppercase text-text-secondary">Crash Location / Bed Number *</label>
                  <input
                    type="text"
                    required
                    value={emergencyLocation}
                    onChange={(e) => setEmergencyLocation(e.target.value)}
                    placeholder="e.g. ICU Bed 4 or Emergency Bay 2"
                    className="w-full bg-background border border-border focus:border-error p-2 rounded-lg text-text-primary outline-none"
                  />
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div className="space-y-1">
                    <label className="text-[10px] font-bold uppercase text-text-secondary">Lead Physician</label>
                    <select
                      value={emergencyDocId}
                      onChange={(e) => setEmergencyDocId(e.target.value)}
                      className="w-full bg-background border border-border p-2 rounded-lg text-text-primary outline-none"
                    >
                      <option value="">Auto-Assign Next Available</option>
                      {staffList
                        .filter((s) => s.role === "DOCTOR" && (s.status === "AVAILABLE" || s.status === "ON_CALL"))
                        .map((d) => (
                          <option key={d.userId} value={d.userId}>
                            Dr. {d.firstName} {d.lastName} ({d.status})
                          </option>
                        ))}
                    </select>
                  </div>

                  <div className="space-y-1">
                    <label className="text-[10px] font-bold uppercase text-text-secondary">Primary Nurse</label>
                    <select
                      value={emergencyNurseId}
                      onChange={(e) => setEmergencyNurseId(e.target.value)}
                      className="w-full bg-background border border-border p-2 rounded-lg text-text-primary outline-none"
                    >
                      <option value="">Auto-Assign Next Available</option>
                      {staffList
                        .filter((s) => s.role !== "DOCTOR" && (s.status === "AVAILABLE" || s.status === "ON_CALL"))
                        .map((n) => (
                          <option key={n.userId} value={n.userId}>
                            {n.firstName} {n.lastName} ({n.status})
                          </option>
                        ))}
                    </select>
                  </div>
                </div>

                <div className="p-3 rounded-lg bg-error/10 border border-error/20 flex items-center gap-2">
                  <input
                    type="checkbox"
                    id="broadcast-all"
                    checked={notifyAllAvailable}
                    onChange={(e) => setNotifyAllAvailable(e.target.checked)}
                    className="cursor-pointer"
                  />
                  <label htmlFor="broadcast-all" className="text-text-primary font-semibold text-xs cursor-pointer">
                    Broadcast alert to ALL available on-duty emergency and ICU clinicians
                  </label>
                </div>

                <div className="flex justify-end gap-2 pt-2">
                  <button
                    type="button"
                    onClick={() => setShowDispatchCodeModal(false)}
                    className="px-3 py-1.5 rounded-lg border border-border text-text-secondary"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={isSubmitting}
                    className="px-4 py-1.5 rounded-lg bg-error hover:bg-error-hover text-white font-bold flex items-center gap-1.5 shadow-md shadow-error/30"
                  >
                    {isSubmitting ? "Broadcasting..." : "🚨 TRIGGER EMERGENCY DISPATCH"}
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
