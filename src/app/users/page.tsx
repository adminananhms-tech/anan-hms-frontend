/**
 * File: users/page.tsx
 *
 * Purpose:
 * Centralized User Management and Access Governance console for the Web application.
 * Enables authorized administrators to search, filter, provision, view, edit, and deactivate
 * users (Clinic Heads, Doctors, Nurses, Receptionists, Lab Staff, Billing Staff, and Patients),
 * assign normalized classification tags, create custom clinic tags, and manage security credentials.
 *
 * Why this file exists:
 * Consolidates user provisioning and lifecycle operations across clinics while enforcing strict
 * tenant boundaries and preventing privilege escalation. Clinic Heads can only provision and administer
 * users within their authorized clinic context, while Super Admins can provision Clinic Heads and clinics.
 *
 * Important:
 * - Gated behind Permission.USER_MANAGE via ProtectedRoute.
 * - Selecting role 'CLINIC_ADMIN' automatically binds the predefined 'Clinic Head' tag.
 * - Deactivating an account revokes active refresh tokens immediately to prevent unauthorized sessions.
 * - Tags are classifications ONLY and do not automatically grant permissions; authorization is
 *   enforced by the centralized role and permission matrix.
 *
 * Related features:
 * ProtectedRoute, Sidebar, AuthContext, RolesPermissionsManager, AuditLogs.
 */
"use client";

import React, { useState, useEffect, useCallback, useMemo } from "react";
import { ProtectedRoute } from "@/components/common/ProtectedRoute";
import { api } from "@/services/api-client";
import { useAuth } from "@/context/AuthContext";
import { Permission, UserRole, ManagedUser, TagDto } from "@clinic-management/types";
import {
  Users,
  Search,
  Plus,
  RefreshCw,
  UserCheck,
  UserX,
  ShieldCheck,
  Tag as TagIcon,
  Eye,
  EyeOff,
  Edit2,
  KeyRound,
  X,
  Check,
  Building2,
  AlertCircle,
  CheckCircle2,
  Loader2,
  Sparkles,
} from "lucide-react";
import { LoadingState, EmptyState, ErrorState } from "@/components/common/States";

interface ClinicOption {
  id: string;
  name: string;
}

export default function UserManagementPage() {
  const { user: currentUser, clinic: currentClinic, role: userRole } = useAuth();
  const isSuperAdmin = userRole === UserRole.SUPER_ADMIN;

  // State: Users & Filters
  const [users, setUsers] = useState<ManagedUser[]>([]);
  const [availableTags, setAvailableTags] = useState<TagDto[]>([]);
  const [clinics, setClinics] = useState<ClinicOption[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [hasError, setHasError] = useState(false);
  const [search, setSearch] = useState("");
  const [roleFilter, setRoleFilter] = useState<string>("ALL");
  const [tagFilter, setTagFilter] = useState<string>("ALL");
  const [statusFilter, setStatusFilter] = useState<string>("ALL");
  const [clinicFilter, setClinicFilter] = useState<string>("ALL");

  // Notifications
  const [successMsg, setSuccessMsg] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  // Modals state
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [showEditModal, setShowEditModal] = useState(false);
  const [showViewModal, setShowViewModal] = useState(false);
  const [showPasswordModal, setShowPasswordModal] = useState(false);
  const [selectedUser, setSelectedUser] = useState<ManagedUser | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Form states: Create User
  const [createFirstName, setCreateFirstName] = useState("");
  const [createLastName, setCreateLastName] = useState("");
  const [createUsername, setCreateUsername] = useState("");
  const [createDob, setCreateDob] = useState("");
  const [createAge, setCreateAge] = useState("");
  const [createGender, setCreateGender] = useState("MALE");
  const [createEmail, setCreateEmail] = useState("");
  const [createPassword, setCreatePassword] = useState("");
  const [createPhone, setCreatePhone] = useState("");
  const [createRole, setCreateRole] = useState<UserRole>(UserRole.DOCTOR);
  const [createClinicId, setCreateClinicId] = useState("");
  const [createSelectedTags, setCreateSelectedTags] = useState<string[]>([]);
  const [createSpecialization, setCreateSpecialization] = useState("General Medicine");
  const [createRegNumber, setCreateRegNumber] = useState("");
  const [createFee, setCreateFee] = useState<number>(500);
  const [createDepartment, setCreateDepartment] = useState("Front Desk");
  const [createJobTitle, setCreateJobTitle] = useState("Staff");
  const [createIsActive, setCreateIsActive] = useState(true);
  const [showCreatePassword, setShowCreatePassword] = useState(false);

  // Form states: Edit User
  const [editFirstName, setEditFirstName] = useState("");
  const [editLastName, setEditLastName] = useState("");
  const [editUsername, setEditUsername] = useState("");
  const [editDob, setEditDob] = useState("");
  const [editAge, setEditAge] = useState("");
  const [editGender, setEditGender] = useState("MALE");
  const [editPhone, setEditPhone] = useState("");
  const [editRole, setEditRole] = useState<UserRole>(UserRole.DOCTOR);
  const [editSelectedTags, setEditSelectedTags] = useState<string[]>([]);
  const [editSpecialization, setEditSpecialization] = useState("");
  const [editRegNumber, setEditRegNumber] = useState("");
  const [editFee, setEditFee] = useState<number>(0);
  const [editDepartment, setEditDepartment] = useState("");
  const [editJobTitle, setEditJobTitle] = useState("");
  const [editIsActive, setEditIsActive] = useState(true);

  // Helper functions for DOB & Age calculation
  const handleDobCalculateAge = (val: string, target: "create" | "edit") => {
    const setDob = target === "create" ? setCreateDob : setEditDob;
    const setAge = target === "create" ? setCreateAge : setEditAge;
    setDob(val);
    if (val) {
      const dobDate = new Date(val);
      if (!isNaN(dobDate.getTime())) {
        const diffMs = Date.now() - dobDate.getTime();
        const calculated = Math.floor(diffMs / (1000 * 60 * 60 * 24 * 365.25));
        if (calculated >= 0 && calculated <= 130) {
          setAge(calculated.toString());
        }
      }
    }
  };

  const handleAgeCalculateDob = (val: string, target: "create" | "edit") => {
    const setDob = target === "create" ? setCreateDob : setEditDob;
    const setAge = target === "create" ? setCreateAge : setEditAge;
    setAge(val);
    const num = parseInt(val, 10);
    if (!isNaN(num) && num >= 0 && num <= 130) {
      const approxYear = new Date().getFullYear() - num;
      setDob(`${approxYear}-01-01`);
    }
  };

  // Inline Custom Tag creation in modals
  const [customTagName, setCustomTagName] = useState("");
  const [customTagColor, setCustomTagColor] = useState("#06B6D4");
  const [showCustomTagInput, setShowCustomTagInput] = useState(false);
  const [isCreatingTag, setIsCreatingTag] = useState(false);

  // Force Password Reset modal
  const [resetPasswordValue, setResetPasswordValue] = useState("");
  const [showResetPassword, setShowResetPassword] = useState(false);

  /**
   * Fetch master list of users based on active filters
   */
  const fetchUsers = useCallback(async () => {
    setIsLoading(true);
    setHasError(false);
    try {
      const params = new URLSearchParams();
      if (search.trim()) params.append("search", search.trim());
      if (roleFilter !== "ALL") params.append("role", roleFilter);
      if (tagFilter !== "ALL") params.append("tag", tagFilter);
      if (statusFilter !== "ALL") params.append("status", statusFilter);
      if (isSuperAdmin && clinicFilter !== "ALL") params.append("clinicId", clinicFilter);

      const queryString = params.toString() ? `?${params.toString()}` : "";
      const res = await api.get<ManagedUser[]>(`users${queryString}`);
      if (res.data) {
        setUsers(res.data);
      }
    } catch (err) {
      console.error("Failed to fetch users list:", err);
      setHasError(true);
    } finally {
      setIsLoading(false);
    }
  }, [search, roleFilter, tagFilter, statusFilter, clinicFilter, isSuperAdmin]);

  /**
   * Fetch all tags (predefined and custom)
   */
  const fetchTags = useCallback(async () => {
    try {
      const res = await api.get<TagDto[]>("users/tags");
      if (res.data) {
        setAvailableTags(res.data);
      }
    } catch (err) {
      console.error("Failed to fetch available tags:", err);
    }
  }, []);

  /**
   * Fetch clinics list for Super Admin dropdowns
   */
  const fetchClinics = useCallback(async () => {
    if (!isSuperAdmin) return;
    try {
      const res = await api.get<ClinicOption[]>("clinics");
      if (res.data) {
        setClinics(res.data);
        if (res.data.length > 0 && !createClinicId) {
          setCreateClinicId(res.data[0].id);
        }
      }
    } catch (err) {
      console.error("Failed to fetch clinics for super admin:", err);
    }
  }, [isSuperAdmin, createClinicId]);

  useEffect(() => {
    fetchUsers();
    fetchTags();
    fetchClinics();
  }, [fetchUsers, fetchTags, fetchClinics]);

  // Debounced search effect
  useEffect(() => {
    const timer = setTimeout(() => {
      fetchUsers();
    }, 300);
    return () => clearTimeout(timer);
  }, [search, fetchUsers]);

  // Clear alerts after 5 seconds
  useEffect(() => {
    if (successMsg || errorMsg) {
      const timer = setTimeout(() => {
        setSuccessMsg(null);
        setErrorMsg(null);
      }, 5000);
      return () => clearTimeout(timer);
    }
  }, [successMsg, errorMsg]);

  /**
   * Automatically bind 'Clinic Head' tag when CLINIC_ADMIN role is selected in creation form
   */
  const handleRoleChangeInCreate = (newRole: UserRole) => {
    setCreateRole(newRole);
    if (newRole === UserRole.CLINIC_ADMIN) {
      if (!createSelectedTags.includes("Clinic Head")) {
        setCreateSelectedTags((prev) => [...prev, "Clinic Head"]);
      }
    }
  };

  /**
   * Handle tag toggle for creation modal
   */
  const toggleCreateTag = (tagName: string) => {
    if (createRole === UserRole.CLINIC_ADMIN && tagName === "Clinic Head") {
      return;
    }
    setCreateSelectedTags((prev) =>
      prev.includes(tagName) ? prev.filter((t) => t !== tagName) : [...prev, tagName]
    );
  };

  /**
   * Handle tag toggle for editing modal
   */
  const toggleEditTag = (tagName: string) => {
    if (editRole === UserRole.CLINIC_ADMIN && tagName === "Clinic Head") {
      return;
    }
    setEditSelectedTags((prev) =>
      prev.includes(tagName) ? prev.filter((t) => t !== tagName) : [...prev, tagName]
    );
  };

  /**
   * Handle custom tag creation
   */
  const handleCreateCustomTag = async (targetModal: "create" | "edit") => {
    const trimmed = customTagName.trim();
    if (!trimmed) return;
    setIsCreatingTag(true);
    try {
      const res = await api.post<TagDto>("users/tags", {
        name: trimmed,
        color: customTagColor,
      });

      if (res.data) {
        await fetchTags();
        if (targetModal === "create") {
          setCreateSelectedTags((prev) => (prev.includes(trimmed) ? prev : [...prev, trimmed]));
        } else {
          setEditSelectedTags((prev) => (prev.includes(trimmed) ? prev : [...prev, trimmed]));
        }
        setCustomTagName("");
        setShowCustomTagInput(false);
      }
    } catch (err: unknown) {
      const msg = (err as { response?: { data?: { message?: string } } })?.response?.data?.message;
      setErrorMsg(msg || "Failed to create custom tag.");
    } finally {
      setIsCreatingTag(false);
    }
  };

  /**
   * Submit Create User form
   */
  const handleCreateUser = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setSuccessMsg(null);

    if (!createFirstName || !createLastName || !createEmail || !createPassword) {
      setErrorMsg("Please fill in all required fields.");
      return;
    }

    if (createPassword.length < 6) {
      setErrorMsg("Password must be at least 6 characters.");
      return;
    }

    setIsSubmitting(true);
    try {
      const payload: Record<string, unknown> = {
        firstName: createFirstName.trim(),
        lastName: createLastName.trim(),
        username: createUsername.trim() || undefined,
        dateOfBirth: createDob || undefined,
        age: createAge ? Number(createAge) : undefined,
        gender: createGender || undefined,
        email: createEmail.trim(),
        password: createPassword,
        phone: createPhone.trim() || undefined,
        role: createRole,
        tags: createSelectedTags,
        isActive: createIsActive,
        clinicId: isSuperAdmin ? createClinicId : currentClinic?.id,
      };

      if (createRole === UserRole.DOCTOR) {
        payload.specialization = createSpecialization.trim() || "General Medicine";
        payload.registrationNumber = createRegNumber.trim() || "REG-PENDING";
        payload.consultationFee = Number(createFee) || 0;
      }

      if (createRole === UserRole.RECEPTIONIST || createRole === UserRole.LAB_STAFF) {
        payload.department = createDepartment.trim() || "Operations";
        payload.jobTitle = createJobTitle.trim() || "Staff Member";
      }

      const res = await api.post("users", payload);
      if (res.data) {
        setSuccessMsg(`User "${createFirstName} ${createLastName}" provisioned successfully.`);
        setShowCreateModal(false);
        resetCreateForm();
        fetchUsers();
      }
    } catch (err: unknown) {
      const msg = (err as { response?: { data?: { message?: string } } })?.response?.data?.message;
      setErrorMsg(msg || "Failed to provision user.");
    } finally {
      setIsSubmitting(false);
    }
  };

  const resetCreateForm = () => {
    setCreateFirstName("");
    setCreateLastName("");
    setCreateUsername("");
    setCreateDob("");
    setCreateAge("");
    setCreateGender("NOT_SPECIFIED");
    setCreateEmail("");
    setCreatePassword("");
    setCreatePhone("");
    setCreateRole(UserRole.DOCTOR);
    setCreateSelectedTags([]);
    setCreateSpecialization("General Medicine");
    setCreateRegNumber("");
    setCreateFee(500);
    setCreateDepartment("Front Desk");
    setCreateJobTitle("Staff");
    setCreateIsActive(true);
  };

  /**
   * Open Edit modal for a user
   */
  const handleOpenEdit = (user: ManagedUser) => {
    setSelectedUser(user);
    setEditFirstName(user.firstName);
    setEditLastName(user.lastName);
    setEditUsername(user.username || "");
    setEditDob(user.dateOfBirth ? new Date(user.dateOfBirth).toISOString().split("T")[0] : "");
    setEditAge(user.age !== null && user.age !== undefined ? String(user.age) : "");
    setEditGender(user.gender || "NOT_SPECIFIED");
    setEditPhone(user.phone || "");
    setEditRole(user.role);
    setEditSelectedTags(user.tags.map((t) => t.name));
    setEditIsActive(user.isActive);

    if (user.doctorProfile) {
      setEditSpecialization(user.doctorProfile.specialization || "");
      setEditRegNumber(user.doctorProfile.registrationNumber || "");
      setEditFee(user.doctorProfile.consultationFee || 0);
    } else {
      setEditSpecialization("");
      setEditRegNumber("");
      setEditFee(0);
    }

    if (user.staffProfile) {
      setEditDepartment(user.staffProfile.department || "");
      setEditJobTitle(user.staffProfile.jobTitle || "");
    } else {
      setEditDepartment("");
      setEditJobTitle("");
    }

    setShowEditModal(true);
  };

  /**
   * Submit Edit User form
   */
  const handleUpdateUser = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedUser) return;
    setErrorMsg(null);
    setSuccessMsg(null);
    setIsSubmitting(true);

    try {
      const payload: Record<string, unknown> = {
        firstName: editFirstName.trim(),
        lastName: editLastName.trim(),
        username: editUsername.trim() || undefined,
        dateOfBirth: editDob || undefined,
        age: editAge ? Number(editAge) : undefined,
        gender: editGender || undefined,
        phone: editPhone.trim() || undefined,
        tags: editSelectedTags,
        isActive: editIsActive,
      };

      if (isSuperAdmin || (userRole === UserRole.CLINIC_ADMIN && editRole !== UserRole.SUPER_ADMIN && editRole !== UserRole.CLINIC_ADMIN)) {
        payload.role = editRole;
      }

      if (editRole === UserRole.DOCTOR) {
        payload.specialization = editSpecialization.trim() || undefined;
        payload.registrationNumber = editRegNumber.trim() || undefined;
        payload.consultationFee = Number(editFee);
      }

      if (editRole === UserRole.RECEPTIONIST || editRole === UserRole.LAB_STAFF) {
        payload.department = editDepartment.trim() || undefined;
        payload.jobTitle = editJobTitle.trim() || undefined;
      }

      const res = await api.patch(`users/${selectedUser.id}`, payload);
      if (res.data) {
        setSuccessMsg(`User "${editFirstName} ${editLastName}" updated successfully.`);
        setShowEditModal(false);
        fetchUsers();
      }
    } catch (err: unknown) {
      const msg = (err as { response?: { data?: { message?: string } } })?.response?.data?.message;
      setErrorMsg(msg || "Failed to update user.");
    } finally {
      setIsSubmitting(false);
    }
  };

  /**
   * Toggle user active/inactive status
   */
  const handleToggleStatus = async (user: ManagedUser) => {
    const action = user.isActive ? "deactivate" : "activate";
    const confirmMessage = user.isActive
      ? `Are you sure you want to deactivate ${user.firstName} ${user.lastName}? This will revoke all active sessions immediately.`
      : `Are you sure you want to activate ${user.firstName} ${user.lastName}?`;

    if (!window.confirm(confirmMessage)) return;

    try {
      const res = await api.patch(`users/${user.id}/status`, {
        isActive: !user.isActive,
      });
      if (res.data) {
        setSuccessMsg(`Account for "${user.firstName} ${user.lastName}" has been ${action}d.`);
        fetchUsers();
      }
    } catch (err: unknown) {
      const msg = (err as { response?: { data?: { message?: string } } })?.response?.data?.message;
      setErrorMsg(msg || `Failed to ${action} user.`);
    }
  };

  /**
   * Force reset password
   */
  const handleForceResetPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedUser) return;
    if (resetPasswordValue.length < 6) {
      setErrorMsg("Password must be at least 6 characters.");
      return;
    }

    setIsSubmitting(true);
    try {
      const res = await api.post(`users/${selectedUser.id}/reset-password`, {
        password: resetPasswordValue,
      });
      if (res.data) {
        setSuccessMsg(`Password for "${selectedUser.firstName} ${selectedUser.lastName}" reset successfully.`);
        setShowPasswordModal(false);
        setResetPasswordValue("");
      }
    } catch (err: unknown) {
      const msg = (err as { response?: { data?: { message?: string } } })?.response?.data?.message;
      setErrorMsg(msg || "Failed to reset password.");
    } finally {
      setIsSubmitting(false);
    }
  };

  // Metrics summary
  const metrics = useMemo(() => {
    const total = users.length;
    const active = users.filter((u) => u.isActive).length;
    const clinicHeads = users.filter((u) => u.role === UserRole.CLINIC_ADMIN).length;
    const doctors = users.filter((u) => u.role === UserRole.DOCTOR).length;
    const patients = users.filter((u) => u.role === UserRole.PATIENT).length;
    return { total, active, clinicHeads, doctors, patients };
  }, [users]);

  return (
    <ProtectedRoute permission={Permission.USER_MANAGE}>
      <div className="space-y-6 max-w-7xl mx-auto pb-12">
        {/* Header Block */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <div className="flex items-center space-x-3">
              <div className="p-2.5 rounded-xl bg-primary/10 border border-primary/20 text-primary">
                <Users className="w-6 h-6" />
              </div>
              <div>
                <h1 className="text-2xl font-bold text-text-primary tracking-tight font-sans">
                  Users &amp; Staff Management
                </h1>
                <p className="text-text-secondary text-sm">
                  Provision clinic practitioners, clinic heads, and team members with classification tags and RBAC access.
                </p>
              </div>
            </div>
          </div>

          <div className="flex items-center space-x-2 self-start sm:self-center">
            <button
              onClick={() => {
                fetchUsers();
                fetchTags();
              }}
              className="p-2.5 border border-border hover:bg-surface text-text-secondary hover:text-text-primary rounded-xl transition-colors cursor-pointer"
              title="Refresh list"
            >
              <RefreshCw className="w-4 h-4" />
            </button>
            <button
              onClick={() => {
                resetCreateForm();
                setShowCreateModal(true);
              }}
              className="flex items-center space-x-2 px-4 py-2.5 bg-primary text-white hover:bg-primary-hover rounded-xl text-sm font-semibold transition-all duration-150 shadow-md shadow-primary/20 active:scale-[0.99] cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span>Create User</span>
            </button>
          </div>
        </div>

        {/* Global Notifications */}
        {successMsg && (
          <div className="flex items-start space-x-3 p-4 bg-emerald-500/10 border border-emerald-500/30 rounded-xl text-emerald-400 text-sm animate-fade-in shadow-sm">
            <CheckCircle2 className="w-5 h-5 flex-shrink-0 mt-0.5" />
            <span className="font-medium">{successMsg}</span>
          </div>
        )}
        {errorMsg && (
          <div className="flex items-start space-x-3 p-4 bg-rose-500/10 border border-rose-500/30 rounded-xl text-rose-400 text-sm animate-fade-in shadow-sm">
            <AlertCircle className="w-5 h-5 flex-shrink-0 mt-0.5" />
            <span className="font-medium">{errorMsg}</span>
          </div>
        )}

        {/* KPI Metrics */}
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
          <div className="glass-card p-4 rounded-2xl flex items-center space-x-3 border border-border/80">
            <div className="p-3 rounded-xl bg-cyan-500/10 text-cyan-500">
              <Users className="w-5 h-5" />
            </div>
            <div>
              <div className="text-xl font-bold text-text-primary font-mono">{metrics.total}</div>
              <div className="text-xs text-text-secondary">Total Users</div>
            </div>
          </div>

          <div className="glass-card p-4 rounded-2xl flex items-center space-x-3 border border-border/80">
            <div className="p-3 rounded-xl bg-emerald-500/10 text-emerald-500">
              <UserCheck className="w-5 h-5" />
            </div>
            <div>
              <div className="text-xl font-bold text-text-primary font-mono">{metrics.active}</div>
              <div className="text-xs text-text-secondary">Active Accounts</div>
            </div>
          </div>

          <div className="glass-card p-4 rounded-2xl flex items-center space-x-3 border border-border/80">
            <div className="p-3 rounded-xl bg-purple-500/10 text-purple-500">
              <ShieldCheck className="w-5 h-5" />
            </div>
            <div>
              <div className="text-xl font-bold text-text-primary font-mono">{metrics.clinicHeads}</div>
              <div className="text-xs text-text-secondary">Clinic Heads</div>
            </div>
          </div>

          <div className="glass-card p-4 rounded-2xl flex items-center space-x-3 border border-border/80">
            <div className="p-3 rounded-xl bg-blue-500/10 text-blue-500">
              <Sparkles className="w-5 h-5" />
            </div>
            <div>
              <div className="text-xl font-bold text-text-primary font-mono">{metrics.doctors}</div>
              <div className="text-xs text-text-secondary">Practitioners</div>
            </div>
          </div>

          <div className="glass-card p-4 rounded-2xl flex items-center space-x-3 border border-border/80">
            <div className="p-3 rounded-xl bg-teal-500/10 text-teal-600">
              <Users className="w-5 h-5" />
            </div>
            <div>
              <div className="text-xl font-bold text-text-primary font-mono">{metrics.patients}</div>
              <div className="text-xs text-text-secondary">Patients</div>
            </div>
          </div>
        </div>

        {/* Filter and Search Bar */}
        <div className="glass-card p-4 rounded-2xl border border-border/80 space-y-3">
          <div className="flex flex-col md:flex-row gap-3">
            {/* Search Input */}
            <div className="relative flex-1">
              <Search className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-text-secondary pointer-events-none" />
              <input
                type="text"
                placeholder="Search by name, email, or phone..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="w-full !pl-11 pr-10 py-2.5 bg-surface border border-border rounded-xl text-sm text-text-primary placeholder:text-text-secondary/60 focus:border-primary outline-none transition-colors"
              />
              {search && (
                <button
                  onClick={() => setSearch("")}
                  className="absolute right-3.5 top-1/2 -translate-y-1/2 p-1 text-text-secondary hover:text-text-primary rounded-lg transition-colors cursor-pointer"
                  title="Clear search"
                  aria-label="Clear search"
                >
                  <X className="w-4 h-4" />
                </button>
              )}
            </div>

            {/* Role Filter */}
            <div className="w-full md:w-44">
              <select
                value={roleFilter}
                onChange={(e) => setRoleFilter(e.target.value)}
                className="w-full px-3 py-2.5 bg-surface border border-border rounded-xl text-sm text-text-primary focus:border-primary outline-none transition-colors cursor-pointer"
              >
                <option value="ALL">All Roles</option>
                <option value="CLINIC_ADMIN">Clinic Head</option>
                <option value="DOCTOR">Doctor</option>
                <option value="RECEPTIONIST">Receptionist</option>
                <option value="LAB_STAFF">Lab Staff</option>
                <option value="PATIENT">Patient</option>
              </select>
            </div>

            {/* Tag Filter */}
            <div className="w-full md:w-44">
              <select
                value={tagFilter}
                onChange={(e) => setTagFilter(e.target.value)}
                className="w-full px-3 py-2.5 bg-surface border border-border rounded-xl text-sm text-text-primary focus:border-primary outline-none transition-colors cursor-pointer"
              >
                <option value="ALL">All Tags</option>
                {availableTags.map((tag) => (
                  <option key={tag.id} value={tag.name}>
                    {tag.name}
                  </option>
                ))}
              </select>
            </div>

            {/* Status Filter */}
            <div className="w-full md:w-36">
              <select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
                className="w-full px-3 py-2.5 bg-surface border border-border rounded-xl text-sm text-text-primary focus:border-primary outline-none transition-colors cursor-pointer"
              >
                <option value="ALL">All Status</option>
                <option value="ACTIVE">Active</option>
                <option value="INACTIVE">Inactive</option>
              </select>
            </div>

            {/* Clinic Filter (Super Admin only) */}
            {isSuperAdmin && (
              <div className="w-full md:w-48">
                <select
                  value={clinicFilter}
                  onChange={(e) => setClinicFilter(e.target.value)}
                  className="w-full px-3 py-2.5 bg-surface border border-border rounded-xl text-sm text-text-primary focus:border-primary outline-none transition-colors cursor-pointer"
                >
                  <option value="ALL">All Clinics</option>
                  {clinics.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name}
                    </option>
                  ))}
                </select>
              </div>
            )}
          </div>
        </div>

        {/* Dynamic State Rendering */}
        {isLoading ? (
          <LoadingState message="Fetching clinic user directory and permission scope..." />
        ) : hasError ? (
          <ErrorState
            title="Failed to Load Users"
            message="An error occurred while communicating with the User Management API."
            onRetry={fetchUsers}
          />
        ) : users.length === 0 ? (
          <EmptyState
            title="No Users Found"
            message={
              search || roleFilter !== "ALL" || tagFilter !== "ALL" || statusFilter !== "ALL"
                ? "No users match your applied search and filtering criteria."
                : "No users provisioned in this clinic workspace yet."
            }
            action={
              <button
                type="button"
                onClick={() => setShowCreateModal(true)}
                className="px-4 py-2 bg-primary text-white text-xs font-semibold rounded-xl hover:bg-primary-hover shadow-sm transition-all"
              >
                Create First User
              </button>
            }
          />
        ) : (
          <>
            {/* Desktop Table View */}
            <div className="hidden md:block glass-card rounded-2xl border border-border/80 overflow-hidden shadow-sm">
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="border-b border-border bg-surface/50 text-[11px] font-bold text-text-secondary uppercase tracking-wider">
                      <th className="py-3 px-4">User</th>
                      <th className="py-3 px-4">Role</th>
                      <th className="py-3 px-4">Classification Tags</th>
                      <th className="py-3 px-4">Clinic Scope</th>
                      <th className="py-3 px-4">Status</th>
                      <th className="py-3 px-4 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-border/60 text-sm">
                    {users.map((u) => {
                      const isSelf = u.id === currentUser?.id;
                      return (
                        <tr
                          key={u.id}
                          className="hover:bg-surface/60 transition-colors duration-150 group"
                        >
                          {/* User details */}
                          <td className="py-3.5 px-4">
                            <div className="flex items-center space-x-3">
                              <div
                                className={`w-9 h-9 rounded-xl flex items-center justify-center font-bold text-xs uppercase shrink-0 ${
                                  u.role === UserRole.CLINIC_ADMIN
                                    ? "bg-purple-500/20 text-purple-400 border border-purple-500/30"
                                    : u.role === UserRole.DOCTOR
                                    ? "bg-cyan-500/20 text-cyan-400 border border-cyan-500/30"
                                    : u.role === UserRole.PATIENT
                                    ? "bg-emerald-500/20 text-emerald-500 border border-emerald-500/30"
                                    : "bg-primary/20 text-primary border border-primary/30"
                                }`}
                              >
                                {u.firstName ? u.firstName[0] : "U"}
                                {u.lastName ? u.lastName[0] : ""}
                              </div>
                              <div className="min-w-0">
                                <div className="font-semibold text-text-primary flex items-center space-x-1.5 flex-wrap">
                                  <span>{u.firstName} {u.lastName}</span>
                                  {u.username && (
                                    <span className="text-[11px] font-mono text-primary bg-primary/10 px-1.5 py-0.5 rounded border border-primary/20">
                                      @{u.username}
                                    </span>
                                  )}
                                  {isSelf && (
                                    <span className="text-[10px] px-1.5 py-0.5 rounded bg-primary/20 text-primary font-bold">
                                      You
                                    </span>
                                  )}
                                </div>
                                <div className="text-xs text-text-secondary truncate flex items-center space-x-2">
                                  <span>{u.email}</span>
                                  {((u.age !== null && u.age !== undefined) || (u.gender && u.gender !== "NOT_SPECIFIED")) && (
                                    <span className="text-[11px] text-text-secondary/70">
                                      • {u.age !== null && u.age !== undefined ? `${u.age} yrs` : ""}{u.gender && u.gender !== "NOT_SPECIFIED" ? ` (${u.gender.toLowerCase()})` : ""}
                                    </span>
                                  )}
                                </div>
                                {u.phone && (
                                  <div className="text-[11px] text-text-secondary/70">{u.phone}</div>
                                )}
                              </div>
                            </div>
                          </td>

                          {/* Role badge */}
                          <td className="py-3.5 px-4">
                            <span
                              className={`inline-flex items-center px-2.5 py-1 rounded-lg text-xs font-semibold ${
                                u.role === UserRole.SUPER_ADMIN
                                  ? "bg-amber-500/15 text-amber-500 border border-amber-500/30"
                                  : u.role === UserRole.CLINIC_ADMIN
                                  ? "bg-purple-500/15 text-purple-500 border border-purple-500/30"
                                  : u.role === UserRole.DOCTOR
                                  ? "bg-cyan-500/15 text-cyan-500 border border-cyan-500/30"
                                  : u.role === UserRole.LAB_STAFF
                                  ? "bg-pink-500/15 text-pink-500 border border-pink-500/30"
                                  : u.role === UserRole.RECEPTIONIST
                                  ? "bg-blue-500/15 text-blue-500 border border-blue-500/30"
                                  : u.role === UserRole.PATIENT
                                  ? "bg-emerald-500/15 text-emerald-600 border border-emerald-500/30"
                                  : "bg-surface text-text-secondary border border-border"
                              }`}
                            >
                              {u.role === UserRole.CLINIC_ADMIN ? "Clinic Head" : u.role === UserRole.PATIENT ? "Patient" : u.role}
                            </span>
                          </td>

                          {/* Tags */}
                          <td className="py-3.5 px-4">
                            <div className="flex flex-wrap gap-1.5 max-w-xs">
                              {u.tags && u.tags.length > 0 ? (
                                u.tags.map((t) => (
                                  <span
                                    key={t.id}
                                    style={{
                                      backgroundColor: `${t.color || "#06B6D4"}18`,
                                      borderColor: `${t.color || "#06B6D4"}40`,
                                      color: t.color || "#06B6D4",
                                    }}
                                    className="px-2 py-0.5 rounded-md text-[11px] font-semibold border flex items-center space-x-1"
                                  >
                                    <span>{t.name}</span>
                                  </span>
                                ))
                              ) : (
                                <span className="text-xs text-text-secondary/50 italic">No tags</span>
                              )}
                            </div>
                          </td>

                          {/* Clinic Assignment */}
                          <td className="py-3.5 px-4">
                            <div className="flex items-center space-x-1 text-xs text-text-secondary">
                              <Building2 className="w-3.5 h-3.5 text-text-secondary/70 shrink-0" />
                              <span className="truncate max-w-[140px]">{u.clinicName || "Global"}</span>
                            </div>
                          </td>

                          {/* Status */}
                          <td className="py-3.5 px-4">
                            <span
                              className={`inline-flex items-center px-2 py-0.5 rounded-full text-xs font-semibold ${
                                u.isActive
                                  ? "bg-emerald-500/15 text-emerald-400 border border-emerald-500/30"
                                  : "bg-rose-500/15 text-rose-400 border border-rose-500/30"
                              }`}
                            >
                              <span
                                className={`w-1.5 h-1.5 rounded-full mr-1.5 ${
                                  u.isActive ? "bg-emerald-400" : "bg-rose-400"
                                }`}
                              />
                              {u.isActive ? "Active" : "Inactive"}
                            </span>
                          </td>

                          {/* Actions */}
                          <td className="py-3.5 px-4 text-right">
                            <div className="flex items-center justify-end space-x-1">
                              <button
                                onClick={() => {
                                  setSelectedUser(u);
                                  setShowViewModal(true);
                                }}
                                className="p-1.5 hover:bg-surface text-text-secondary hover:text-text-primary rounded-lg transition-colors cursor-pointer"
                                title="View Details"
                              >
                                <Eye className="w-4 h-4" />
                              </button>
                              <button
                                onClick={() => handleOpenEdit(u)}
                                className="p-1.5 hover:bg-surface text-text-secondary hover:text-cyan-400 rounded-lg transition-colors cursor-pointer"
                                title="Edit User"
                              >
                                <Edit2 className="w-4 h-4" />
                              </button>
                              {u.role === UserRole.PATIENT ? (
                                <a
                                  href={`/patients/${u.id}`}
                                  className="p-1.5 hover:bg-surface text-text-secondary hover:text-emerald-500 rounded-lg transition-colors cursor-pointer"
                                  title="Open Patient Medical Record & Visits"
                                >
                                  <UserCheck className="w-4 h-4 text-emerald-500" />
                                </a>
                              ) : (
                                <button
                                  onClick={() => {
                                    setSelectedUser(u);
                                    setResetPasswordValue("");
                                    setShowPasswordModal(true);
                                  }}
                                  className="p-1.5 hover:bg-surface text-text-secondary hover:text-amber-400 rounded-lg transition-colors cursor-pointer"
                                  title="Force Reset Password"
                                >
                                  <KeyRound className="w-4 h-4" />
                                </button>
                              )}
                              {!isSelf && (
                                <button
                                  onClick={() => handleToggleStatus(u)}
                                  className={`p-1.5 hover:bg-surface rounded-lg transition-colors cursor-pointer ${
                                    u.isActive
                                      ? "text-text-secondary hover:text-rose-400"
                                      : "text-text-secondary hover:text-emerald-400"
                                  }`}
                                  title={u.isActive ? "Deactivate User" : "Activate User"}
                                >
                                  {u.isActive ? (
                                    <UserX className="w-4 h-4" />
                                  ) : (
                                    <UserCheck className="w-4 h-4" />
                                  )}
                                </button>
                              )}
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>

            {/* Mobile Adaptive Cards View */}
            <div className="md:hidden space-y-3">
              {users.map((u) => {
                const isSelf = u.id === currentUser?.id;
                return (
                  <div
                    key={u.id}
                    className="glass-card p-4 rounded-2xl border border-border space-y-3"
                  >
                    <div className="flex items-start justify-between">
                      <div className="flex items-center space-x-3">
                        <div
                          className={`w-10 h-10 rounded-xl flex items-center justify-center font-bold text-sm uppercase shrink-0 ${
                            u.role === UserRole.CLINIC_ADMIN
                              ? "bg-purple-500/20 text-purple-400 border border-purple-500/30"
                              : u.role === UserRole.DOCTOR
                              ? "bg-cyan-500/20 text-cyan-400 border border-cyan-500/30"
                              : u.role === UserRole.PATIENT
                              ? "bg-emerald-500/20 text-emerald-500 border border-emerald-500/30"
                              : "bg-primary/20 text-primary border border-primary/30"
                          }`}
                        >
                          {u.firstName ? u.firstName[0] : "U"}
                          {u.lastName ? u.lastName[0] : ""}
                        </div>
                        <div>
                          <div className="font-semibold text-text-primary flex items-center space-x-2">
                            <span>{u.firstName} {u.lastName}</span>
                            {isSelf && (
                              <span className="text-[10px] px-1.5 py-0.2 rounded bg-primary/20 text-primary font-bold">
                                You
                              </span>
                            )}
                          </div>
                          <div className="text-xs text-text-secondary">{u.email}</div>
                        </div>
                      </div>

                      <span
                        className={`inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-semibold ${
                          u.isActive
                            ? "bg-emerald-500/15 text-emerald-400 border border-emerald-500/30"
                            : "bg-rose-500/15 text-rose-400 border border-rose-500/30"
                        }`}
                      >
                        {u.isActive ? "Active" : "Inactive"}
                      </span>
                    </div>

                    <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-border/60 text-xs">
                      <span className="px-2 py-0.5 rounded bg-surface border border-border text-text-primary font-medium">
                        {u.role === UserRole.CLINIC_ADMIN ? "Clinic Head" : u.role === UserRole.PATIENT ? "Patient" : u.role}
                      </span>
                      <span className="text-text-secondary flex items-center space-x-1">
                        <Building2 className="w-3 h-3 text-text-secondary" />
                        <span>{u.clinicName || "Global"}</span>
                      </span>
                    </div>

                    {/* Tags */}
                    {u.tags && u.tags.length > 0 && (
                      <div className="flex flex-wrap gap-1.5 pt-1">
                        {u.tags.map((t) => (
                          <span
                            key={t.id}
                            style={{
                              backgroundColor: `${t.color || "#06B6D4"}18`,
                              borderColor: `${t.color || "#06B6D4"}40`,
                              color: t.color || "#06B6D4",
                            }}
                            className="px-2 py-0.5 rounded-md text-[10px] font-semibold border"
                          >
                            {t.name}
                          </span>
                        ))}
                      </div>
                    )}

                    {/* Action buttons */}
                    <div className="flex items-center justify-end space-x-2 pt-2 border-t border-border/60">
                      <button
                        onClick={() => {
                          setSelectedUser(u);
                          setShowViewModal(true);
                        }}
                        className="px-3 py-1.5 rounded-lg border border-border text-xs text-text-secondary hover:text-text-primary flex items-center space-x-1"
                      >
                        <Eye className="w-3.5 h-3.5" />
                        <span>View</span>
                      </button>
                      {u.role === UserRole.PATIENT ? (
                        <a
                          href={`/patients/${u.id}`}
                          className="px-3 py-1.5 rounded-lg border border-emerald-500/30 bg-emerald-500/10 text-xs text-emerald-600 font-semibold flex items-center space-x-1"
                        >
                          <UserCheck className="w-3.5 h-3.5 text-emerald-600" />
                          <span>Medical Record</span>
                        </a>
                      ) : (
                        <button
                          onClick={() => handleOpenEdit(u)}
                          className="px-3 py-1.5 rounded-lg bg-surface border border-border text-xs text-text-primary hover:text-cyan-400 flex items-center space-x-1"
                        >
                          <Edit2 className="w-3.5 h-3.5" />
                          <span>Edit</span>
                        </button>
                      )}
                      {!isSelf && (
                        <button
                          onClick={() => handleToggleStatus(u)}
                          className={`px-3 py-1.5 rounded-lg text-xs font-medium border ${
                            u.isActive
                              ? "border-rose-500/30 text-rose-400 bg-rose-500/10"
                              : "border-emerald-500/30 text-emerald-400 bg-emerald-500/10"
                          }`}
                        >
                          {u.isActive ? "Deactivate" : "Activate"}
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </>
        )}

        {/* =========================================================================
            CREATE USER MODAL
        ========================================================================= */}
        {showCreateModal && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm animate-fade-in">
            <div className="w-full max-w-2xl glass-card rounded-2xl border border-border p-6 space-y-5 max-h-[90vh] overflow-y-auto">
              <div className="flex items-center justify-between pb-3 border-b border-border">
                <div className="flex items-center space-x-2.5">
                  <div className="p-2 rounded-lg bg-primary/10 text-primary">
                    <Plus className="w-5 h-5" />
                  </div>
                  <div>
                    <h2 className="text-lg font-bold text-text-primary">Create New User</h2>
                    <p className="text-xs text-text-secondary">
                      Provision a new staff member or practitioner with role and classification tags.
                    </p>
                  </div>
                </div>
                <button
                  onClick={() => setShowCreateModal(false)}
                  className="p-1.5 text-text-secondary hover:text-text-primary rounded-lg transition-colors cursor-pointer"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              <form onSubmit={handleCreateUser} className="space-y-4">
                {/* Clinic Selector (Super Admin only) */}
                {isSuperAdmin && (
                  <div className="space-y-1.5">
                    <label className="text-xs font-semibold text-text-secondary uppercase tracking-wider">
                      Target Clinic / Tenant
                    </label>
                    <select
                      value={createClinicId}
                      onChange={(e) => setCreateClinicId(e.target.value)}
                      className="w-full px-3 py-2 bg-surface border border-border rounded-xl text-sm text-text-primary outline-none focus:border-primary"
                      required
                    >
                      {clinics.map((c) => (
                        <option key={c.id} value={c.id}>
                          {c.name}
                        </option>
                      ))}
                    </select>
                  </div>
                )}

                {/* Name */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div className="space-y-1.5">
                    <label className="text-xs font-semibold text-text-secondary uppercase tracking-wider">
                      First Name *
                    </label>
                    <input
                      type="text"
                      placeholder="e.g. Sarah"
                      value={createFirstName}
                      onChange={(e) => setCreateFirstName(e.target.value)}
                      className="w-full px-3 py-2 bg-surface border border-border rounded-xl text-sm text-text-primary outline-none focus:border-primary"
                      required
                    />
                  </div>
                  <div className="space-y-1.5">
                    <label className="text-xs font-semibold text-text-secondary uppercase tracking-wider">
                      Last Name *
                    </label>
                    <input
                      type="text"
                      placeholder="e.g. Patel"
                      value={createLastName}
                      onChange={(e) => setCreateLastName(e.target.value)}
                      className="w-full px-3 py-2 bg-surface border border-border rounded-xl text-sm text-text-primary outline-none focus:border-primary"
                      required
                    />
                  </div>
                </div>

                {/* Email & Phone */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div className="space-y-1.5">
                    <label className="text-xs font-semibold text-text-secondary uppercase tracking-wider">
                      Email Address *
                    </label>
                    <input
                      type="email"
                      placeholder="sarah.patel@clinic.com"
                      value={createEmail}
                      onChange={(e) => setCreateEmail(e.target.value)}
                      className="w-full px-3 py-2 bg-surface border border-border rounded-xl text-sm text-text-primary outline-none focus:border-primary"
                      required
                    />
                  </div>
                  <div className="space-y-1.5">
                    <label className="text-xs font-semibold text-text-secondary uppercase tracking-wider">
                      Phone Number
                    </label>
                    <input
                      type="tel"
                      placeholder="+91 9876543210"
                      value={createPhone}
                      onChange={(e) => setCreatePhone(e.target.value)}
                      className="w-full px-3 py-2 bg-surface border border-border rounded-xl text-sm text-text-primary outline-none focus:border-primary"
                    />
                  </div>
                </div>

                {/* Username & Gender */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div className="space-y-1.5">
                    <label className="text-xs font-semibold text-text-secondary uppercase tracking-wider">
                      Username (Optional)
                    </label>
                    <div className="relative">
                      <span className="absolute left-3 top-1/2 -translate-y-1/2 text-text-secondary font-mono text-sm">@</span>
                      <input
                        type="text"
                        placeholder="sarah_patel"
                        value={createUsername}
                        onChange={(e) => setCreateUsername(e.target.value.toLowerCase().replace(/[^a-z0-9._-]/g, ""))}
                        className="w-full pl-8 pr-3 py-2 bg-surface border border-border rounded-xl text-sm text-text-primary outline-none focus:border-primary font-mono"
                      />
                    </div>
                    <p className="text-[11px] text-text-secondary">Unique handle for direct credential sign-in.</p>
                  </div>
                  <div className="space-y-1.5">
                    <label className="text-xs font-semibold text-text-secondary uppercase tracking-wider">
                      Gender
                    </label>
                    <select
                      value={createGender}
                      onChange={(e) => setCreateGender(e.target.value)}
                      className="w-full px-3 py-2 bg-surface border border-border rounded-xl text-sm text-text-primary outline-none focus:border-primary"
                    >
                      <option value="NOT_SPECIFIED">Prefer not to say</option>
                      <option value="MALE">Male</option>
                      <option value="FEMALE">Female</option>
                      <option value="OTHER">Other</option>
                    </select>
                  </div>
                </div>

                {/* Date of Birth & Age (Auto synchronized) */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div className="space-y-1.5">
                    <label className="text-xs font-semibold text-text-secondary uppercase tracking-wider">
                      Date of Birth
                    </label>
                    <input
                      type="date"
                      value={createDob}
                      onChange={(e) => handleDobCalculateAge(e.target.value, "create")}
                      max={new Date().toISOString().split("T")[0]}
                      className="w-full px-3 py-2 bg-surface border border-border rounded-xl text-sm text-text-primary outline-none focus:border-primary"
                    />
                  </div>
                  <div className="space-y-1.5">
                    <label className="text-xs font-semibold text-text-secondary uppercase tracking-wider">
                      Age (Years)
                    </label>
                    <input
                      type="number"
                      placeholder="e.g. 32"
                      value={createAge}
                      onChange={(e) => handleAgeCalculateDob(e.target.value, "create")}
                      min={0}
                      max={130}
                      className="w-full px-3 py-2 bg-surface border border-border rounded-xl text-sm text-text-primary outline-none focus:border-primary"
                    />
                  </div>
                </div>

                {/* Initial Password */}
                <div className="space-y-1.5">
                  <label className="text-xs font-semibold text-text-secondary uppercase tracking-wider">
                    Initial Password *
                  </label>
                  <div className="relative">
                    <input
                      type={showCreatePassword ? "text" : "password"}
                      placeholder="••••••••"
                      value={createPassword}
                      onChange={(e) => setCreatePassword(e.target.value)}
                      className="w-full px-3 py-2 pr-10 bg-surface border border-border rounded-xl text-sm text-text-primary outline-none focus:border-primary"
                      required
                      minLength={6}
                    />
                    <button
                      type="button"
                      onClick={() => setShowCreatePassword(!showCreatePassword)}
                      tabIndex={-1}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-text-secondary hover:text-text-primary p-1 rounded-md transition-colors cursor-pointer"
                      aria-label={showCreatePassword ? "Hide password" : "Show password"}
                    >
                      {showCreatePassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                  </div>
                  <p className="text-[11px] text-text-secondary">Minimum 6 characters. User can update later.</p>
                </div>

                {/* Role Selector */}
                <div className="space-y-1.5">
                  <label className="text-xs font-semibold text-text-secondary uppercase tracking-wider">
                    Role &amp; Permissions Profile *
                  </label>
                  <select
                    value={createRole}
                    onChange={(e) => handleRoleChangeInCreate(e.target.value as UserRole)}
                    className="w-full px-3 py-2 bg-surface border border-border rounded-xl text-sm text-text-primary outline-none focus:border-primary cursor-pointer"
                    required
                  >
                    {isSuperAdmin && (
                      <option value={UserRole.CLINIC_ADMIN}>
                        Clinic Head (Clinic Administrator)
                      </option>
                    )}
                    <option value={UserRole.DOCTOR}>Doctor (Clinical Practitioner)</option>
                    <option value={UserRole.RECEPTIONIST}>Receptionist (Front Desk)</option>
                    <option value={UserRole.LAB_STAFF}>Lab Technician / Staff</option>
                    <option value={UserRole.PATIENT}>Patient Portal User</option>
                  </select>
                  {createRole === UserRole.CLINIC_ADMIN && (
                    <p className="text-[11px] text-purple-400 font-medium">
                      Note: Selecting Clinic Head automatically attaches the predefined &quot;Clinic Head&quot; classification tag.
                    </p>
                  )}
                </div>

                {/* Classification Tags Section */}
                <div className="space-y-2 pt-2 border-t border-border">
                  <div className="flex items-center justify-between">
                    <label className="text-xs font-semibold text-text-secondary uppercase tracking-wider flex items-center space-x-1.5">
                      <TagIcon className="w-3.5 h-3.5 text-primary" />
                      <span>Classification Tags</span>
                    </label>
                    <button
                      type="button"
                      onClick={() => setShowCustomTagInput(!showCustomTagInput)}
                      className="text-xs text-primary font-semibold hover:underline flex items-center space-x-1 cursor-pointer"
                    >
                      <Plus className="w-3 h-3" />
                      <span>Create Custom Tag</span>
                    </button>
                  </div>

                  {/* Inline custom tag creator */}
                  {showCustomTagInput && (
                    <div className="p-3 rounded-xl bg-surface/80 border border-primary/30 flex flex-col sm:flex-row gap-2 items-center animate-fade-in">
                      <input
                        type="text"
                        placeholder="Tag name (e.g. On-Call Specialist)"
                        value={customTagName}
                        onChange={(e) => setCustomTagName(e.target.value)}
                        className="flex-1 px-3 py-1.5 bg-background border border-border rounded-lg text-xs text-text-primary outline-none focus:border-primary"
                      />
                      <input
                        type="color"
                        value={customTagColor}
                        onChange={(e) => setCustomTagColor(e.target.value)}
                        className="w-8 h-8 rounded border border-border cursor-pointer bg-transparent"
                        title="Pick tag color"
                      />
                      <button
                        type="button"
                        onClick={() => handleCreateCustomTag("create")}
                        disabled={isCreatingTag || !customTagName.trim()}
                        className="px-3 py-1.5 bg-primary text-white rounded-lg text-xs font-semibold hover:bg-primary-hover disabled:opacity-50 cursor-pointer"
                      >
                        {isCreatingTag ? "Saving..." : "Add Tag"}
                      </button>
                    </div>
                  )}

                  {/* Tag chips */}
                  <div className="flex flex-wrap gap-2">
                    {availableTags.map((tag) => {
                      const isSelected = createSelectedTags.includes(tag.name);
                      const isLockedHead = createRole === UserRole.CLINIC_ADMIN && tag.name === "Clinic Head";

                      return (
                        <button
                          key={tag.id}
                          type="button"
                          onClick={() => toggleCreateTag(tag.name)}
                          style={{
                            borderColor: isSelected ? tag.color || "#06B6D4" : undefined,
                            backgroundColor: isSelected ? `${tag.color || "#06B6D4"}22` : undefined,
                            color: isSelected ? tag.color || "#06B6D4" : undefined,
                          }}
                          className={`px-3 py-1 rounded-lg text-xs font-medium border transition-all cursor-pointer flex items-center space-x-1.5 ${
                            isSelected
                              ? "border-primary font-semibold"
                              : "bg-surface border-border text-text-secondary hover:text-text-primary"
                          }`}
                        >
                          {isSelected && <Check className="w-3 h-3" />}
                          <span>{tag.name}</span>
                          {isLockedHead && <span className="text-[9px] opacity-75">(Required)</span>}
                        </button>
                      );
                    })}
                  </div>
                  <p className="text-[11px] text-text-secondary">
                    Tags are classifications for scheduling, triage, and departments. Permissions are governed by RBAC.
                  </p>
                </div>

                {/* Doctor-Specific Parameters */}
                {createRole === UserRole.DOCTOR && (
                  <div className="p-3.5 rounded-xl bg-surface border border-border/80 space-y-3">
                    <div className="text-xs font-bold text-text-primary uppercase tracking-wider">
                      Practitioner Profile Details
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                      <div className="space-y-1">
                        <label className="text-[11px] text-text-secondary">Specialization</label>
                        <input
                          type="text"
                          placeholder="e.g. Cardiology"
                          value={createSpecialization}
                          onChange={(e) => setCreateSpecialization(e.target.value)}
                          className="w-full px-2.5 py-1.5 bg-background border border-border rounded-lg text-xs text-text-primary outline-none focus:border-primary"
                        />
                      </div>
                      <div className="space-y-1">
                        <label className="text-[11px] text-text-secondary">Medical Reg No.</label>
                        <input
                          type="text"
                          placeholder="MCI-12345"
                          value={createRegNumber}
                          onChange={(e) => setCreateRegNumber(e.target.value)}
                          className="w-full px-2.5 py-1.5 bg-background border border-border rounded-lg text-xs text-text-primary outline-none focus:border-primary"
                        />
                      </div>
                      <div className="space-y-1">
                        <label className="text-[11px] text-text-secondary">Consultation Fee (₹)</label>
                        <input
                          type="number"
                          value={createFee}
                          onChange={(e) => setCreateFee(Number(e.target.value))}
                          className="w-full px-2.5 py-1.5 bg-background border border-border rounded-lg text-xs text-text-primary outline-none focus:border-primary"
                        />
                      </div>
                    </div>
                  </div>
                )}

                {/* Staff-Specific Parameters */}
                {(createRole === UserRole.RECEPTIONIST || createRole === UserRole.LAB_STAFF) && (
                  <div className="p-3.5 rounded-xl bg-surface border border-border/80 space-y-3">
                    <div className="text-xs font-bold text-text-primary uppercase tracking-wider">
                      Staff Profile Details
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                      <div className="space-y-1">
                        <label className="text-[11px] text-text-secondary">Department</label>
                        <input
                          type="text"
                          value={createDepartment}
                          onChange={(e) => setCreateDepartment(e.target.value)}
                          className="w-full px-2.5 py-1.5 bg-background border border-border rounded-lg text-xs text-text-primary outline-none focus:border-primary"
                        />
                      </div>
                      <div className="space-y-1">
                        <label className="text-[11px] text-text-secondary">Job Title</label>
                        <input
                          type="text"
                          value={createJobTitle}
                          onChange={(e) => setCreateJobTitle(e.target.value)}
                          className="w-full px-2.5 py-1.5 bg-background border border-border rounded-lg text-xs text-text-primary outline-none focus:border-primary"
                        />
                      </div>
                    </div>
                  </div>
                )}

                {/* Initial Status Toggle */}
                <div className="flex items-center justify-between p-3 rounded-xl bg-surface border border-border">
                  <div>
                    <div className="text-xs font-semibold text-text-primary">Activate Account Immediately</div>
                    <div className="text-[11px] text-text-secondary">User can immediately log in with provisioned credentials.</div>
                  </div>
                  <input
                    type="checkbox"
                    checked={createIsActive}
                    onChange={(e) => setCreateIsActive(e.target.checked)}
                    className="w-4 h-4 rounded text-primary focus:ring-primary cursor-pointer"
                  />
                </div>

                {/* Submit Actions */}
                <div className="flex items-center justify-end space-x-2 pt-3 border-t border-border">
                  <button
                    type="button"
                    onClick={() => setShowCreateModal(false)}
                    className="px-4 py-2 border border-border hover:bg-surface text-text-secondary rounded-xl text-sm font-medium transition-colors cursor-pointer"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={isSubmitting}
                    className="px-5 py-2 bg-primary hover:bg-primary-hover text-white rounded-xl text-sm font-semibold transition-all shadow-md shadow-primary/20 disabled:opacity-50 flex items-center space-x-1.5 cursor-pointer"
                  >
                    {isSubmitting ? (
                      <>
                        <Loader2 className="w-4 h-4 animate-spin" />
                        <span>Provisioning...</span>
                      </>
                    ) : (
                      <span>Create Account</span>
                    )}
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}

        {/* =========================================================================
            EDIT USER MODAL
        ========================================================================= */}
        {showEditModal && selectedUser && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm animate-fade-in">
            <div className="w-full max-w-2xl glass-card rounded-2xl border border-border p-6 space-y-5 max-h-[90vh] overflow-y-auto">
              <div className="flex items-center justify-between pb-3 border-b border-border">
                <div className="flex items-center space-x-2.5">
                  <div className="p-2 rounded-lg bg-cyan-500/10 text-cyan-400">
                    <Edit2 className="w-5 h-5" />
                  </div>
                  <div>
                    <h2 className="text-lg font-bold text-text-primary">Edit User Profile</h2>
                    <p className="text-xs text-text-secondary">{selectedUser.email}</p>
                  </div>
                </div>
                <button
                  onClick={() => setShowEditModal(false)}
                  className="p-1.5 text-text-secondary hover:text-text-primary rounded-lg transition-colors cursor-pointer"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              <form onSubmit={handleUpdateUser} className="space-y-4">
                {/* Name */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div className="space-y-1.5">
                    <label className="text-xs font-semibold text-text-secondary uppercase tracking-wider">
                      First Name *
                    </label>
                    <input
                      type="text"
                      value={editFirstName}
                      onChange={(e) => setEditFirstName(e.target.value)}
                      className="w-full px-3 py-2 bg-surface border border-border rounded-xl text-sm text-text-primary outline-none focus:border-primary"
                      required
                    />
                  </div>
                  <div className="space-y-1.5">
                    <label className="text-xs font-semibold text-text-secondary uppercase tracking-wider">
                      Last Name *
                    </label>
                    <input
                      type="text"
                      value={editLastName}
                      onChange={(e) => setEditLastName(e.target.value)}
                      className="w-full px-3 py-2 bg-surface border border-border rounded-xl text-sm text-text-primary outline-none focus:border-primary"
                      required
                    />
                  </div>
                </div>

                {/* Phone */}
                <div className="space-y-1.5">
                  <label className="text-xs font-semibold text-text-secondary uppercase tracking-wider">
                    Phone Number
                  </label>
                  <input
                    type="tel"
                    value={editPhone}
                    onChange={(e) => setEditPhone(e.target.value)}
                    className="w-full px-3 py-2 bg-surface border border-border rounded-xl text-sm text-text-primary outline-none focus:border-primary"
                  />
                </div>

                {/* Username & Gender */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div className="space-y-1.5">
                    <label className="text-xs font-semibold text-text-secondary uppercase tracking-wider">
                      Username (Optional)
                    </label>
                    <div className="relative">
                      <span className="absolute left-3 top-1/2 -translate-y-1/2 text-text-secondary font-mono text-sm">@</span>
                      <input
                        type="text"
                        placeholder="username"
                        value={editUsername}
                        onChange={(e) => setEditUsername(e.target.value.toLowerCase().replace(/[^a-z0-9._-]/g, ""))}
                        className="w-full pl-8 pr-3 py-2 bg-surface border border-border rounded-xl text-sm text-text-primary outline-none focus:border-primary font-mono"
                      />
                    </div>
                  </div>
                  <div className="space-y-1.5">
                    <label className="text-xs font-semibold text-text-secondary uppercase tracking-wider">
                      Gender
                    </label>
                    <select
                      value={editGender}
                      onChange={(e) => setEditGender(e.target.value)}
                      className="w-full px-3 py-2 bg-surface border border-border rounded-xl text-sm text-text-primary outline-none focus:border-primary"
                    >
                      <option value="NOT_SPECIFIED">Prefer not to say</option>
                      <option value="MALE">Male</option>
                      <option value="FEMALE">Female</option>
                      <option value="OTHER">Other</option>
                    </select>
                  </div>
                </div>

                {/* Date of Birth & Age (Auto synchronized) */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div className="space-y-1.5">
                    <label className="text-xs font-semibold text-text-secondary uppercase tracking-wider">
                      Date of Birth
                    </label>
                    <input
                      type="date"
                      value={editDob}
                      onChange={(e) => handleDobCalculateAge(e.target.value, "edit")}
                      max={new Date().toISOString().split("T")[0]}
                      className="w-full px-3 py-2 bg-surface border border-border rounded-xl text-sm text-text-primary outline-none focus:border-primary"
                    />
                  </div>
                  <div className="space-y-1.5">
                    <label className="text-xs font-semibold text-text-secondary uppercase tracking-wider">
                      Age (Years)
                    </label>
                    <input
                      type="number"
                      placeholder="e.g. 32"
                      value={editAge}
                      onChange={(e) => handleAgeCalculateDob(e.target.value, "edit")}
                      min={0}
                      max={130}
                      className="w-full px-3 py-2 bg-surface border border-border rounded-xl text-sm text-text-primary outline-none focus:border-primary"
                    />
                  </div>
                </div>

                {/* Role modification (if authorized) */}
                {(isSuperAdmin || (userRole === UserRole.CLINIC_ADMIN && editRole !== UserRole.SUPER_ADMIN && editRole !== UserRole.CLINIC_ADMIN)) && (
                  <div className="space-y-1.5">
                    <label className="text-xs font-semibold text-text-secondary uppercase tracking-wider">
                      Assigned Role
                    </label>
                    <select
                      value={editRole}
                      onChange={(e) => setEditRole(e.target.value as UserRole)}
                      className="w-full px-3 py-2 bg-surface border border-border rounded-xl text-sm text-text-primary outline-none focus:border-primary cursor-pointer"
                    >
                      {isSuperAdmin && (
                        <option value={UserRole.CLINIC_ADMIN}>Clinic Head (Clinic Administrator)</option>
                      )}
                      <option value={UserRole.DOCTOR}>Doctor (Clinical Practitioner)</option>
                      <option value={UserRole.RECEPTIONIST}>Receptionist</option>
                      <option value={UserRole.LAB_STAFF}>Lab Technician</option>
                      <option value={UserRole.PATIENT}>Patient</option>
                    </select>
                  </div>
                )}

                {/* Classification Tags Section */}
                <div className="space-y-2 pt-2 border-t border-border">
                  <div className="flex items-center justify-between">
                    <label className="text-xs font-semibold text-text-secondary uppercase tracking-wider flex items-center space-x-1.5">
                      <TagIcon className="w-3.5 h-3.5 text-primary" />
                      <span>Classification Tags</span>
                    </label>
                    <button
                      type="button"
                      onClick={() => setShowCustomTagInput(!showCustomTagInput)}
                      className="text-xs text-primary font-semibold hover:underline flex items-center space-x-1 cursor-pointer"
                    >
                      <Plus className="w-3 h-3" />
                      <span>Create Custom Tag</span>
                    </button>
                  </div>

                  {showCustomTagInput && (
                    <div className="p-3 rounded-xl bg-surface/80 border border-primary/30 flex flex-col sm:flex-row gap-2 items-center animate-fade-in">
                      <input
                        type="text"
                        placeholder="Tag name"
                        value={customTagName}
                        onChange={(e) => setCustomTagName(e.target.value)}
                        className="flex-1 px-3 py-1.5 bg-background border border-border rounded-lg text-xs text-text-primary outline-none focus:border-primary"
                      />
                      <input
                        type="color"
                        value={customTagColor}
                        onChange={(e) => setCustomTagColor(e.target.value)}
                        className="w-8 h-8 rounded border border-border cursor-pointer bg-transparent"
                      />
                      <button
                        type="button"
                        onClick={() => handleCreateCustomTag("edit")}
                        disabled={isCreatingTag || !customTagName.trim()}
                        className="px-3 py-1.5 bg-primary text-white rounded-lg text-xs font-semibold hover:bg-primary-hover disabled:opacity-50 cursor-pointer"
                      >
                        {isCreatingTag ? "Saving..." : "Add Tag"}
                      </button>
                    </div>
                  )}

                  <div className="flex flex-wrap gap-2">
                    {availableTags.map((tag) => {
                      const isSelected = editSelectedTags.includes(tag.name);
                      return (
                        <button
                          key={tag.id}
                          type="button"
                          onClick={() => toggleEditTag(tag.name)}
                          style={{
                            borderColor: isSelected ? tag.color || "#06B6D4" : undefined,
                            backgroundColor: isSelected ? `${tag.color || "#06B6D4"}22` : undefined,
                            color: isSelected ? tag.color || "#06B6D4" : undefined,
                          }}
                          className={`px-3 py-1 rounded-lg text-xs font-medium border transition-all cursor-pointer flex items-center space-x-1.5 ${
                            isSelected
                              ? "border-primary font-semibold"
                              : "bg-surface border-border text-text-secondary hover:text-text-primary"
                          }`}
                        >
                          {isSelected && <Check className="w-3 h-3" />}
                          <span>{tag.name}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Doctor profile details */}
                {editRole === UserRole.DOCTOR && (
                  <div className="p-3.5 rounded-xl bg-surface border border-border/80 space-y-3">
                    <div className="text-xs font-bold text-text-primary uppercase tracking-wider">
                      Practitioner Parameters
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                      <div className="space-y-1">
                        <label className="text-[11px] text-text-secondary">Specialization</label>
                        <input
                          type="text"
                          value={editSpecialization}
                          onChange={(e) => setEditSpecialization(e.target.value)}
                          className="w-full px-2.5 py-1.5 bg-background border border-border rounded-lg text-xs text-text-primary outline-none focus:border-primary"
                        />
                      </div>
                      <div className="space-y-1">
                        <label className="text-[11px] text-text-secondary">Reg Number</label>
                        <input
                          type="text"
                          value={editRegNumber}
                          onChange={(e) => setEditRegNumber(e.target.value)}
                          className="w-full px-2.5 py-1.5 bg-background border border-border rounded-lg text-xs text-text-primary outline-none focus:border-primary"
                        />
                      </div>
                      <div className="space-y-1">
                        <label className="text-[11px] text-text-secondary">Fee (₹)</label>
                        <input
                          type="number"
                          value={editFee}
                          onChange={(e) => setEditFee(Number(e.target.value))}
                          className="w-full px-2.5 py-1.5 bg-background border border-border rounded-lg text-xs text-text-primary outline-none focus:border-primary"
                        />
                      </div>
                    </div>
                  </div>
                )}

                {/* Status Toggle */}
                <div className="flex items-center justify-between p-3 rounded-xl bg-surface border border-border">
                  <div>
                    <div className="text-xs font-semibold text-text-primary">Account Active Status</div>
                    <div className="text-[11px] text-text-secondary">
                      Deactivating revokes all active tokens and prevents login.
                    </div>
                  </div>
                  <input
                    type="checkbox"
                    checked={editIsActive}
                    onChange={(e) => setEditIsActive(e.target.checked)}
                    className="w-4 h-4 rounded text-primary focus:ring-primary cursor-pointer"
                  />
                </div>

                {/* Actions */}
                <div className="flex items-center justify-end space-x-2 pt-3 border-t border-border">
                  <button
                    type="button"
                    onClick={() => setShowEditModal(false)}
                    className="px-4 py-2 border border-border hover:bg-surface text-text-secondary rounded-xl text-sm font-medium transition-colors cursor-pointer"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={isSubmitting}
                    className="px-5 py-2 bg-primary hover:bg-primary-hover text-white rounded-xl text-sm font-semibold transition-all shadow-md shadow-primary/20 disabled:opacity-50 flex items-center space-x-1.5 cursor-pointer"
                  >
                    {isSubmitting ? (
                      <>
                        <Loader2 className="w-4 h-4 animate-spin" />
                        <span>Saving Changes...</span>
                      </>
                    ) : (
                      <span>Save Changes</span>
                    )}
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}

        {/* =========================================================================
            VIEW USER DETAILS MODAL
        ========================================================================= */}
        {showViewModal && selectedUser && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm animate-fade-in">
            <div className="w-full max-w-lg glass-card rounded-2xl border border-border p-6 space-y-5 max-h-[90vh] overflow-y-auto">
              <div className="flex items-center justify-between pb-3 border-b border-border">
                <div className="flex items-center space-x-3">
                  <div className="w-11 h-11 rounded-xl bg-primary/20 text-primary border border-primary/30 flex items-center justify-center font-bold text-base">
                    {selectedUser.firstName[0]}
                    {selectedUser.lastName[0]}
                  </div>
                  <div>
                    <h2 className="text-lg font-bold text-text-primary flex items-center space-x-2">
                      <span>{selectedUser.firstName} {selectedUser.lastName}</span>
                      {selectedUser.username && (
                        <span className="text-xs font-mono text-primary bg-primary/10 px-2 py-0.5 rounded border border-primary/20">
                          @{selectedUser.username}
                        </span>
                      )}
                    </h2>
                    <p className="text-xs text-text-secondary">{selectedUser.email}</p>
                  </div>
                </div>
                <button
                  onClick={() => setShowViewModal(false)}
                  className="p-1.5 text-text-secondary hover:text-text-primary rounded-lg transition-colors cursor-pointer"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              <div className="space-y-4 text-xs">
                {/* Status & Role Row */}
                <div className="grid grid-cols-2 gap-3 p-3 rounded-xl bg-surface border border-border">
                  <div>
                    <div className="text-[11px] text-text-secondary">Account Status</div>
                    <div className="mt-1 font-semibold flex items-center space-x-1.5">
                      <span
                        className={`w-2 h-2 rounded-full ${
                          selectedUser.isActive ? "bg-emerald-400" : "bg-rose-400"
                        }`}
                      />
                      <span className={selectedUser.isActive ? "text-emerald-400" : "text-rose-400"}>
                        {selectedUser.isActive ? "Active Account" : "Deactivated"}
                      </span>
                    </div>
                  </div>
                  <div>
                    <div className="text-[11px] text-text-secondary">Assigned Role</div>
                    <div className="mt-1 font-semibold text-text-primary">
                      {selectedUser.role === UserRole.CLINIC_ADMIN ? "Clinic Head" : selectedUser.role}
                    </div>
                  </div>
                </div>

                {/* Clinic & Phone */}
                <div className="grid grid-cols-2 gap-3 p-3 rounded-xl bg-surface border border-border">
                  <div>
                    <div className="text-[11px] text-text-secondary">Clinic Workspace</div>
                    <div className="mt-1 font-medium text-text-primary">
                      {selectedUser.clinicName || "Global Platform"}
                    </div>
                  </div>
                  <div>
                    <div className="text-[11px] text-text-secondary">Phone Number</div>
                    <div className="mt-1 font-medium text-text-primary">
                      {selectedUser.phone || "Not provided"}
                    </div>
                  </div>
                </div>

                {/* Demographics / Identity Row */}
                <div className="grid grid-cols-3 gap-3 p-3 rounded-xl bg-surface border border-border">
                  <div>
                    <div className="text-[11px] text-text-secondary">Age / DOB</div>
                    <div className="mt-1 font-medium text-text-primary">
                      {selectedUser.age !== null && selectedUser.age !== undefined ? `${selectedUser.age} yrs` : "N/A"}
                      {selectedUser.dateOfBirth && (
                        <span className="text-[10px] text-text-secondary block">
                          {new Date(selectedUser.dateOfBirth).toLocaleDateString()}
                        </span>
                      )}
                    </div>
                  </div>
                  <div>
                    <div className="text-[11px] text-text-secondary">Gender</div>
                    <div className="mt-1 font-medium text-text-primary">
                      {selectedUser.gender && selectedUser.gender !== "NOT_SPECIFIED" ? selectedUser.gender : "Not Specified"}
                    </div>
                  </div>
                  <div>
                    <div className="text-[11px] text-text-secondary">Username Handle</div>
                    <div className="mt-1 font-mono text-xs text-primary font-semibold truncate">
                      {selectedUser.username ? `@${selectedUser.username}` : "None"}
                    </div>
                  </div>
                </div>

                {/* Classification Tags */}
                <div className="p-3 rounded-xl bg-surface border border-border space-y-2">
                  <div className="text-[11px] font-semibold text-text-secondary uppercase tracking-wider flex items-center space-x-1">
                    <TagIcon className="w-3 h-3 text-primary" />
                    <span>Classification Tags ({selectedUser.tags?.length || 0})</span>
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {selectedUser.tags && selectedUser.tags.length > 0 ? (
                      selectedUser.tags.map((t) => (
                        <span
                          key={t.id}
                          style={{
                            backgroundColor: `${t.color || "#06B6D4"}18`,
                            borderColor: `${t.color || "#06B6D4"}40`,
                            color: t.color || "#06B6D4",
                          }}
                          className="px-2.5 py-0.5 rounded-md text-xs font-semibold border"
                        >
                          {t.name}
                        </span>
                      ))
                    ) : (
                      <span className="text-text-secondary italic">No tags assigned</span>
                    )}
                  </div>
                </div>

                {/* Doctor details if applicable */}
                {selectedUser.doctorProfile && (
                  <div className="p-3 rounded-xl bg-surface border border-border space-y-2">
                    <div className="text-[11px] font-semibold text-cyan-400 uppercase tracking-wider">
                      Doctor Profile
                    </div>
                    <div className="grid grid-cols-2 gap-2 text-[11px]">
                      <div>
                        <span className="text-text-secondary">Specialization: </span>
                        <span className="font-semibold text-text-primary">
                          {selectedUser.doctorProfile.specialization}
                        </span>
                      </div>
                      <div>
                        <span className="text-text-secondary">Reg No: </span>
                        <span className="font-semibold text-text-primary">
                          {selectedUser.doctorProfile.registrationNumber}
                        </span>
                      </div>
                      <div>
                        <span className="text-text-secondary">Fee: </span>
                        <span className="font-semibold text-text-primary">
                          ₹{selectedUser.doctorProfile.consultationFee}
                        </span>
                      </div>
                    </div>
                  </div>
                )}

                {/* Staff details if applicable */}
                {selectedUser.staffProfile && (
                  <div className="p-3 rounded-xl bg-surface border border-border space-y-2">
                    <div className="text-[11px] font-semibold text-emerald-400 uppercase tracking-wider">
                      Staff Profile
                    </div>
                    <div className="grid grid-cols-2 gap-2 text-[11px]">
                      <div>
                        <span className="text-text-secondary">Department: </span>
                        <span className="font-semibold text-text-primary">
                          {selectedUser.staffProfile.department}
                        </span>
                      </div>
                      <div>
                        <span className="text-text-secondary">Job Title: </span>
                        <span className="font-semibold text-text-primary">
                          {selectedUser.staffProfile.jobTitle}
                        </span>
                      </div>
                    </div>
                  </div>
                )}

                {/* Timestamp */}
                <div className="text-[11px] text-text-secondary text-right pt-2 border-t border-border/60">
                  Registered: {new Date(selectedUser.createdAt).toLocaleDateString()}
                </div>
              </div>

              <div className="flex justify-end pt-2">
                <button
                  type="button"
                  onClick={() => setShowViewModal(false)}
                  className="px-4 py-2 bg-surface hover:bg-surface/80 border border-border text-text-primary rounded-xl text-xs font-semibold transition-colors cursor-pointer"
                >
                  Close
                </button>
              </div>
            </div>
          </div>
        )}

        {/* =========================================================================
            FORCE PASSWORD RESET MODAL
        ========================================================================= */}
        {showPasswordModal && selectedUser && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm animate-fade-in">
            <div className="w-full max-w-md glass-card rounded-2xl border border-border p-6 space-y-4">
              <div className="flex items-center justify-between pb-3 border-b border-border">
                <div className="flex items-center space-x-2.5">
                  <div className="p-2 rounded-lg bg-amber-500/10 text-amber-500">
                    <KeyRound className="w-5 h-5" />
                  </div>
                  <div>
                    <h2 className="text-base font-bold text-text-primary">Reset User Password</h2>
                    <p className="text-xs text-text-secondary">{selectedUser.email}</p>
                  </div>
                </div>
                <button
                  onClick={() => setShowPasswordModal(false)}
                  className="p-1.5 text-text-secondary hover:text-text-primary rounded-lg transition-colors cursor-pointer"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              <form onSubmit={handleForceResetPassword} className="space-y-4">
                <div className="p-3 rounded-xl bg-amber-500/10 border border-amber-500/20 text-xs text-amber-300">
                  <span className="font-bold">Warning:</span> Overriding the password revokes all active sessions and refresh tokens for this user.
                </div>

                <div className="space-y-1.5">
                  <label className="text-xs font-semibold text-text-secondary uppercase tracking-wider">
                    New Temporary / Permanent Password
                  </label>
                  <div className="relative">
                    <input
                      type={showResetPassword ? "text" : "password"}
                      placeholder="••••••••"
                      value={resetPasswordValue}
                      onChange={(e) => setResetPasswordValue(e.target.value)}
                      className="w-full px-3 py-2 pr-10 bg-surface border border-border rounded-xl text-sm text-text-primary outline-none focus:border-primary"
                      required
                      minLength={6}
                    />
                    <button
                      type="button"
                      onClick={() => setShowResetPassword(!showResetPassword)}
                      tabIndex={-1}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-text-secondary hover:text-text-primary p-1 rounded-md transition-colors cursor-pointer"
                      aria-label={showResetPassword ? "Hide password" : "Show password"}
                    >
                      {showResetPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                  </div>
                  <p className="text-[11px] text-text-secondary">Minimum 6 characters.</p>
                </div>

                <div className="flex items-center justify-end space-x-2 pt-2 border-t border-border">
                  <button
                    type="button"
                    onClick={() => setShowPasswordModal(false)}
                    className="px-4 py-2 border border-border hover:bg-surface text-text-secondary rounded-xl text-sm font-medium transition-colors cursor-pointer"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={isSubmitting || resetPasswordValue.length < 6}
                    className="px-4 py-2 bg-amber-500 hover:bg-amber-600 text-white rounded-xl text-sm font-semibold transition-all disabled:opacity-50 flex items-center space-x-1.5 cursor-pointer"
                  >
                    {isSubmitting ? (
                      <>
                        <Loader2 className="w-4 h-4 animate-spin" />
                        <span>Updating...</span>
                      </>
                    ) : (
                      <span>Reset Password</span>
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
