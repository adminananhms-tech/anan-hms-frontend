"use client";

import React, { useState, useEffect, useCallback } from "react";
import { useAuth } from "@/context/AuthContext";
import { api } from "@/services/api-client";
import { UserProfileDetails, UpdateUserProfileDto } from "@/types";
import {
  User,
  ShieldCheck,
  Building2,
  Phone,
  Mail,
  Lock,
  Edit3,
  Check,
  X,
  Camera,
  AlertCircle,
  Sparkles,
  Stethoscope,
  Briefcase,
  KeyRound,
  Shield,
  Eye,
  EyeOff,
} from "lucide-react";

export default function ProfilePage() {
  const { user: authUser, role: authRole } = useAuth();
  const [profile, setProfile] = useState<UserProfileDetails | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isEditing, setIsEditing] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [activeTab, setActiveTab] = useState<"personal" | "security" | "professional">("personal");

  // Edit form state
  const [formData, setFormData] = useState<UpdateUserProfileDto>({
    firstName: "",
    lastName: "",
    phone: "",
    gender: "",
    address: "",
    dateOfBirth: "",
    avatarUrl: "",
  });

  // Password state
  const [passwordForm, setPasswordForm] = useState({
    oldPassword: "",
    newPassword: "",
    confirmPassword: "",
  });
  const [showOldPass, setShowOldPass] = useState(false);
  const [showNewPass, setShowNewPass] = useState(false);
  const [isChangingPass, setIsChangingPass] = useState(false);
  const [passwordError, setPasswordError] = useState<string | null>(null);
  const [passwordSuccess, setPasswordSuccess] = useState<string | null>(null);

  // Avatar modal / editor state
  const [showAvatarModal, setShowAvatarModal] = useState(false);
  const [customAvatarUrl, setCustomAvatarUrl] = useState("");

  // Toast / alert state
  const [statusMessage, setStatusMessage] = useState<{
    type: "success" | "error";
    text: string;
  } | null>(null);

  const fetchProfile = useCallback(async () => {
    try {
      setIsLoading(true);
      const res = await api.get<UserProfileDetails>("users/profile/me");
      if (res.data) {
        setProfile(res.data);
        setFormData({
          firstName: res.data.firstName || "",
          lastName: res.data.lastName || "",
          phone: res.data.phone || "",
          gender: res.data.gender || "",
          address: res.data.address || "",
          dateOfBirth: res.data.dateOfBirth
            ? new Date(res.data.dateOfBirth).toISOString().split("T")[0]
            : "",
          avatarUrl: res.data.avatarUrl || "",
        });
      }
    } catch (err: unknown) {
      const errorMsg = err instanceof Error ? err.message : "Failed to load profile.";
      setStatusMessage({ type: "error", text: errorMsg });
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchProfile();
  }, [fetchProfile]);

  const handleSavePersonal = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSaving(true);
    setStatusMessage(null);
    try {
      const res = await api.put<UserProfileDetails>("users/profile/me", formData);
      if (res.data) {
        setProfile(res.data);
        setIsEditing(false);
        setStatusMessage({
          type: "success",
          text: "Profile updated successfully.",
        });
      }
    } catch (err: unknown) {
      const errorMsg = err instanceof Error ? err.message : "Unable to update profile.";
      setStatusMessage({ type: "error", text: errorMsg });
    } finally {
      setIsSaving(false);
    }
  };

  const handleUpdateAvatar = async (url: string | null) => {
    setIsSaving(true);
    setStatusMessage(null);
    try {
      const res = await api.post<UserProfileDetails>("users/profile/photo", {
        avatarUrl: url || "",
      });
      if (res.data) {
        setProfile(res.data);
        setFormData((prev) => ({ ...prev, avatarUrl: url || "" }));
        setShowAvatarModal(false);
        setStatusMessage({
          type: "success",
          text: url ? "Profile photo updated." : "Profile photo removed.",
        });
      }
    } catch (err: unknown) {
      const errorMsg = err instanceof Error ? err.message : "Failed to update profile photo.";
      setStatusMessage({ type: "error", text: errorMsg });
    } finally {
      setIsSaving(false);
    }
  };

  const handleChangePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setPasswordError(null);
    setPasswordSuccess(null);

    if (passwordForm.newPassword.length < 6) {
      setPasswordError("New password must be at least 6 characters long.");
      return;
    }

    if (passwordForm.newPassword !== passwordForm.confirmPassword) {
      setPasswordError("New password and confirm password do not match.");
      return;
    }

    setIsChangingPass(true);
    try {
      await api.post("auth/change-password", {
        oldPassword: passwordForm.oldPassword,
        newPassword: passwordForm.newPassword,
      });
      setPasswordSuccess("Password changed successfully. Your account is secured.");
      setPasswordForm({ oldPassword: "", newPassword: "", confirmPassword: "" });
    } catch (err: unknown) {
      const errorMsg = err instanceof Error ? err.message : "Invalid current password.";
      setPasswordError(errorMsg);
    } finally {
      setIsChangingPass(false);
    }
  };

  const PRESET_AVATARS = [
    "https://images.unsplash.com/photo-1559839734-2b71ea197ec2?w=150&auto=format&fit=crop&q=80",
    "https://images.unsplash.com/photo-1622253692010-333f2da6031d?w=150&auto=format&fit=crop&q=80",
    "https://images.unsplash.com/photo-1594824813587-74274971c6d3?w=150&auto=format&fit=crop&q=80",
    "https://images.unsplash.com/photo-1537368910025-700350fe46c7?w=150&auto=format&fit=crop&q=80",
    "https://images.unsplash.com/photo-1582750433449-648ed127bb54?w=150&auto=format&fit=crop&q=80",
    "https://images.unsplash.com/photo-1612349317150-e413f6a5b16d?w=150&auto=format&fit=crop&q=80",
  ];

  if (isLoading) {
    return (
      <div className="flex items-center justify-center min-h-[60vh]">
        <div className="flex flex-col items-center space-y-3">
          <div className="w-10 h-10 border-4 border-primary border-t-transparent rounded-full animate-spin"></div>
          <p className="text-sm font-semibold text-text-muted">Loading your profile...</p>
        </div>
      </div>
    );
  }

  const roleName = profile?.role || authRole || "USER";
  const fullName = profile ? `${profile.firstName} ${profile.lastName}` : authUser?.firstName || "User";

  return (
    <div className="max-w-6xl mx-auto space-y-8 pb-16">
      {/* Toast Alert */}
      {statusMessage && (
        <div
          className={`p-4 rounded-xl border flex items-center justify-between transition-all duration-300 ${
            statusMessage.type === "success"
              ? "bg-emerald-500/10 border-emerald-500/20 text-emerald-600 dark:text-emerald-400"
              : "bg-rose-500/10 border-rose-500/20 text-rose-600 dark:text-rose-400"
          }`}
        >
          <div className="flex items-center space-x-3">
            {statusMessage.type === "success" ? (
              <Check className="w-5 h-5 flex-shrink-0" />
            ) : (
              <AlertCircle className="w-5 h-5 flex-shrink-0" />
            )}
            <span className="text-sm font-medium">{statusMessage.text}</span>
          </div>
          <button
            onClick={() => setStatusMessage(null)}
            className="p-1 hover:opacity-75 rounded transition-opacity"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Hero Header & Profile Summary Card */}
      <div className="card p-8 relative overflow-hidden bg-gradient-to-r from-surface to-surface/80">
        <div className="absolute top-0 right-0 w-96 h-96 bg-primary/5 rounded-full blur-3xl -mr-20 -mt-20 pointer-events-none"></div>

        <div className="flex flex-col md:flex-row items-center md:items-start space-y-6 md:space-y-0 md:space-x-8 relative z-10">
          {/* Avatar with Overlay Button */}
          <div className="relative group">
            <div className="w-28 h-28 rounded-2xl overflow-hidden border-2 border-primary/30 shadow-xl bg-surface flex items-center justify-center">
              {profile?.avatarUrl ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={profile.avatarUrl}
                  alt={fullName}
                  className="w-full h-full object-cover"
                />
              ) : (
                <div className="w-full h-full bg-primary/10 flex items-center justify-center text-primary font-bold text-3xl">
                  {profile?.firstName?.[0] || authUser?.firstName?.[0] || "U"}
                  {profile?.lastName?.[0] || authUser?.lastName?.[0] || ""}
                </div>
              )}
            </div>

            <button
              onClick={() => setShowAvatarModal(true)}
              className="absolute inset-0 bg-black/60 rounded-2xl opacity-0 group-hover:opacity-100 transition-opacity flex flex-col items-center justify-center text-white text-xs font-semibold space-y-1"
              title="Change profile photo"
            >
              <Camera className="w-6 h-6" />
              <span>Change</span>
            </button>
          </div>

          {/* User Headline & Core Metadata */}
          <div className="flex-1 text-center md:text-left space-y-2">
            <div className="flex flex-col md:flex-row md:items-center space-y-2 md:space-y-0 md:space-x-4">
              <h1 className="text-2xl md:text-3xl font-bold text-text-primary tracking-tight font-sans">
                {fullName}
              </h1>
              <span className="inline-flex items-center px-3 py-1 rounded-full text-xs font-bold uppercase tracking-wider bg-primary/10 text-primary border border-primary/20 self-center md:self-auto">
                <ShieldCheck className="w-3.5 h-3.5 mr-1.5" />
                {roleName.replace("_", " ")}
              </span>
            </div>

            <div className="flex flex-wrap items-center justify-center md:justify-start gap-4 text-xs text-text-muted pt-1">
              <span className="flex items-center space-x-1.5">
                <Mail className="w-3.5 h-3.5 text-primary" />
                <span>{profile?.email || authUser?.email}</span>
              </span>

              {profile?.phone && (
                <span className="flex items-center space-x-1.5">
                  <Phone className="w-3.5 h-3.5 text-primary" />
                  <span>{profile.phone}</span>
                </span>
              )}

              {profile?.clinic && (
                <span className="flex items-center space-x-1.5">
                  <Building2 className="w-3.5 h-3.5 text-primary" />
                  <span className="font-semibold text-text-secondary">
                    {profile.clinic.name}
                  </span>
                </span>
              )}
            </div>

            <p className="text-xs text-text-muted pt-2">
              Every user has full permission to manage their personal information and password independently.
            </p>
          </div>

          {/* Quick Action Button */}
          <div>
            {!isEditing && activeTab === "personal" && (
              <button
                onClick={() => setIsEditing(true)}
                className="btn btn-primary flex items-center space-x-2"
              >
                <Edit3 className="w-4 h-4" />
                <span>Edit Profile</span>
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Profile Section Tabs */}
      <div className="flex border-b border-border space-x-8">
        <button
          onClick={() => {
            setActiveTab("personal");
            setIsEditing(false);
          }}
          className={`pb-3 text-sm font-semibold flex items-center space-x-2 border-b-2 transition-all duration-200 ${
            activeTab === "personal"
              ? "border-primary text-primary"
              : "border-transparent text-text-muted hover:text-text-primary"
          }`}
        >
          <User className="w-4 h-4" />
          <span>Personal Information</span>
        </button>

        <button
          onClick={() => {
            setActiveTab("security");
            setIsEditing(false);
          }}
          className={`pb-3 text-sm font-semibold flex items-center space-x-2 border-b-2 transition-all duration-200 ${
            activeTab === "security"
              ? "border-primary text-primary"
              : "border-transparent text-text-muted hover:text-text-primary"
          }`}
        >
          <KeyRound className="w-4 h-4" />
          <span>Security & Password</span>
        </button>

        {(profile?.doctorProfile || profile?.staffProfile) && (
          <button
            onClick={() => {
              setActiveTab("professional");
              setIsEditing(false);
            }}
            className={`pb-3 text-sm font-semibold flex items-center space-x-2 border-b-2 transition-all duration-200 ${
              activeTab === "professional"
                ? "border-primary text-primary"
                : "border-transparent text-text-muted hover:text-text-primary"
            }`}
          >
            <Stethoscope className="w-4 h-4" />
            <span>Professional Details</span>
          </button>
        )}
      </div>

      {/* TAB 1: PERSONAL INFORMATION */}
      {activeTab === "personal" && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          {/* Main Info Card (View Mode / Edit Mode) */}
          <div className="lg:col-span-2 card p-6 space-y-6">
            <div className="flex items-center justify-between border-b border-border pb-4">
              <div>
                <h2 className="text-base font-bold text-text-primary">
                  {isEditing ? "Edit Personal Information" : "Personal Information"}
                </h2>
                <p className="text-xs text-text-muted">
                  {isEditing
                    ? "Update your personal details below and click Save."
                    : "Your personal contact and demographic information."}
                </p>
              </div>

              {!isEditing ? (
                <button
                  onClick={() => setIsEditing(true)}
                  className="btn btn-secondary text-xs py-1.5 px-3 flex items-center space-x-1.5"
                >
                  <Edit3 className="w-3.5 h-3.5" />
                  <span>Edit Details</span>
                </button>
              ) : (
                <button
                  onClick={() => setIsEditing(false)}
                  className="p-1.5 text-text-muted hover:text-text-primary rounded-lg"
                  title="Cancel editing"
                >
                  <X className="w-5 h-5" />
                </button>
              )}
            </div>

            {!isEditing ? (
              /* VIEW MODE */
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6 text-sm">
                <div className="space-y-1">
                  <span className="text-xs text-text-muted uppercase font-semibold">First Name</span>
                  <p className="font-semibold text-text-primary">{profile?.firstName || "—"}</p>
                </div>

                <div className="space-y-1">
                  <span className="text-xs text-text-muted uppercase font-semibold">Last Name</span>
                  <p className="font-semibold text-text-primary">{profile?.lastName || "—"}</p>
                </div>

                <div className="space-y-1">
                  <span className="text-xs text-text-muted uppercase font-semibold">Email Address</span>
                  <p className="font-semibold text-text-primary flex items-center space-x-1.5">
                    <span>{profile?.email || "—"}</span>
                    <span className="text-xxs px-2 py-0.5 rounded-full bg-emerald-500/10 text-emerald-500 font-bold">
                      Verified
                    </span>
                  </p>
                </div>

                <div className="space-y-1">
                  <span className="text-xs text-text-muted uppercase font-semibold">Phone Number</span>
                  <p className="font-semibold text-text-primary">{profile?.phone || "Not set"}</p>
                </div>

                <div className="space-y-1">
                  <span className="text-xs text-text-muted uppercase font-semibold">Date of Birth</span>
                  <p className="font-semibold text-text-primary">
                    {profile?.dateOfBirth
                      ? new Date(profile.dateOfBirth).toLocaleDateString(undefined, {
                          year: "numeric",
                          month: "long",
                          day: "numeric",
                        })
                      : "Not set"}
                  </p>
                </div>

                <div className="space-y-1">
                  <span className="text-xs text-text-muted uppercase font-semibold">Gender</span>
                  <p className="font-semibold text-text-primary capitalize">{profile?.gender || "Not set"}</p>
                </div>

                <div className="space-y-1 md:col-span-2">
                  <span className="text-xs text-text-muted uppercase font-semibold">Residential Address</span>
                  <p className="font-semibold text-text-primary">{profile?.address || "Not set"}</p>
                </div>
              </div>
            ) : (
              /* EDIT MODE */
              <form onSubmit={handleSavePersonal} className="space-y-6">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="space-y-1.5">
                    <label className="text-xs font-semibold text-text-secondary">
                      First Name <span className="text-rose-500">*</span>
                    </label>
                    <input
                      type="text"
                      required
                      value={formData.firstName || ""}
                      onChange={(e) => setFormData({ ...formData, firstName: e.target.value })}
                      className="input w-full"
                      placeholder="e.g. Sarah"
                    />
                  </div>

                  <div className="space-y-1.5">
                    <label className="text-xs font-semibold text-text-secondary">
                      Last Name <span className="text-rose-500">*</span>
                    </label>
                    <input
                      type="text"
                      required
                      value={formData.lastName || ""}
                      onChange={(e) => setFormData({ ...formData, lastName: e.target.value })}
                      className="input w-full"
                      placeholder="e.g. Patel"
                    />
                  </div>

                  <div className="space-y-1.5">
                    <label className="text-xs font-semibold text-text-secondary">
                      Email Address
                    </label>
                    <input
                      type="email"
                      disabled
                      value={profile?.email || ""}
                      className="input w-full bg-surface-hover opacity-75 cursor-not-allowed"
                      title="Email address is governed by account verification"
                    />
                    <span className="text-xxs text-text-muted block">
                      Email address changes require official verification.
                    </span>
                  </div>

                  <div className="space-y-1.5">
                    <label className="text-xs font-semibold text-text-secondary">
                      Phone Number
                    </label>
                    <input
                      type="tel"
                      value={formData.phone || ""}
                      onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                      className="input w-full"
                      placeholder="e.g. +1 555-0199"
                    />
                  </div>

                  <div className="space-y-1.5">
                    <label className="text-xs font-semibold text-text-secondary">
                      Date of Birth
                    </label>
                    <input
                      type="date"
                      value={formData.dateOfBirth || ""}
                      onChange={(e) => setFormData({ ...formData, dateOfBirth: e.target.value })}
                      className="input w-full"
                    />
                  </div>

                  <div className="space-y-1.5">
                    <label className="text-xs font-semibold text-text-secondary">
                      Gender
                    </label>
                    <select
                      value={formData.gender || ""}
                      onChange={(e) => setFormData({ ...formData, gender: e.target.value })}
                      className="input w-full"
                    >
                      <option value="">Select Gender</option>
                      <option value="Male">Male</option>
                      <option value="Female">Female</option>
                      <option value="Non-Binary">Non-Binary</option>
                      <option value="Prefer not to say">Prefer not to say</option>
                    </select>
                  </div>

                  <div className="space-y-1.5 md:col-span-2">
                    <label className="text-xs font-semibold text-text-secondary">
                      Residential Address
                    </label>
                    <textarea
                      rows={2}
                      value={formData.address || ""}
                      onChange={(e) => setFormData({ ...formData, address: e.target.value })}
                      className="input w-full resize-none"
                      placeholder="Enter your street address, suite, city, state and postal code..."
                    />
                  </div>
                </div>

                <div className="flex items-center justify-end space-x-3 pt-4 border-t border-border">
                  <button
                    type="button"
                    onClick={() => setIsEditing(false)}
                    disabled={isSaving}
                    className="btn btn-secondary text-xs"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={isSaving}
                    className="btn btn-primary text-xs flex items-center space-x-2"
                  >
                    {isSaving ? (
                      <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                    ) : (
                      <Check className="w-4 h-4" />
                    )}
                    <span>Save Changes</span>
                  </button>
                </div>
              </form>
            )}
          </div>

          {/* Account & Security Governance Card (Strictly Read-Only) */}
          <div className="card p-6 space-y-6">
            <div className="border-b border-border pb-3">
              <h2 className="text-base font-bold text-text-primary flex items-center space-x-2">
                <Shield className="w-4 h-4 text-primary" />
                <span>Account Governance</span>
              </h2>
              <p className="text-xs text-text-muted mt-0.5">
                Protected system properties managed by clinic administration.
              </p>
            </div>

            <div className="space-y-4 text-xs">
              <div className="p-3 rounded-lg bg-surface-hover/50 border border-border space-y-1">
                <span className="text-text-muted font-semibold block">System Role</span>
                <div className="flex items-center justify-between">
                  <span className="font-bold text-text-primary">{roleName.replace("_", " ")}</span>
                  <span className="text-xxs px-2 py-0.5 bg-primary/10 text-primary font-bold rounded-full">
                    Fixed
                  </span>
                </div>
                <p className="text-xxs text-text-muted">
                  Role assignments and permission scopes are controlled via Role & Permission Management.
                </p>
              </div>

              <div className="p-3 rounded-lg bg-surface-hover/50 border border-border space-y-1">
                <span className="text-text-muted font-semibold block">Clinic Association</span>
                <span className="font-bold text-text-primary block">
                  {profile?.clinic?.name || "Global / Unassigned"}
                </span>
                {profile?.clinic?.address && (
                  <span className="text-xxs text-text-muted block">{profile.clinic.address}</span>
                )}
              </div>

              <div className="p-3 rounded-lg bg-surface-hover/50 border border-border space-y-1">
                <span className="text-text-muted font-semibold block">Account Status</span>
                <div className="flex items-center space-x-2">
                  <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse"></span>
                  <span className="font-bold text-emerald-500">
                    {profile?.isActive ? "Active Account" : "Inactive"}
                  </span>
                </div>
              </div>

              <div className="p-3 rounded-lg bg-surface-hover/50 border border-border space-y-1">
                <span className="text-text-muted font-semibold block">User ID</span>
                <code className="text-xxs font-mono text-text-secondary break-all block">
                  {profile?.id}
                </code>
              </div>

              <div className="p-3 rounded-lg bg-surface-hover/50 border border-border space-y-1">
                <span className="text-text-muted font-semibold block">Joined Date</span>
                <span className="font-medium text-text-primary block">
                  {profile?.createdAt
                    ? new Date(profile.createdAt).toLocaleDateString(undefined, {
                        year: "numeric",
                        month: "long",
                        day: "numeric",
                      })
                    : "—"}
                </span>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* TAB 2: SECURITY & PASSWORD */}
      {activeTab === "security" && (
        <div className="max-w-2xl mx-auto card p-6 space-y-6">
          <div className="border-b border-border pb-4">
            <h2 className="text-base font-bold text-text-primary flex items-center space-x-2">
              <Lock className="w-4 h-4 text-primary" />
              <span>Change Password</span>
            </h2>
            <p className="text-xs text-text-muted mt-0.5">
              Ensure your account is using a long, random password to stay secure.
            </p>
          </div>

          {passwordSuccess && (
            <div className="p-4 rounded-xl bg-emerald-500/10 border border-emerald-500/20 text-emerald-600 dark:text-emerald-400 text-xs flex items-center space-x-2">
              <Check className="w-4 h-4 flex-shrink-0" />
              <span>{passwordSuccess}</span>
            </div>
          )}

          {passwordError && (
            <div className="p-4 rounded-xl bg-rose-500/10 border border-rose-500/20 text-rose-600 dark:text-rose-400 text-xs flex items-center space-x-2">
              <AlertCircle className="w-4 h-4 flex-shrink-0" />
              <span>{passwordError}</span>
            </div>
          )}

          <form onSubmit={handleChangePassword} className="space-y-4">
            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-text-secondary">
                Current Password <span className="text-rose-500">*</span>
              </label>
              <div className="relative">
                <input
                  type={showOldPass ? "text" : "password"}
                  required
                  value={passwordForm.oldPassword}
                  onChange={(e) =>
                    setPasswordForm({ ...passwordForm, oldPassword: e.target.value })
                  }
                  className="input w-full pr-10"
                  placeholder="Enter your current password"
                />
                <button
                  type="button"
                  onClick={() => setShowOldPass(!showOldPass)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-text-muted hover:text-text-primary"
                >
                  {showOldPass ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-text-secondary">
                New Password <span className="text-rose-500">*</span>
              </label>
              <div className="relative">
                <input
                  type={showNewPass ? "text" : "password"}
                  required
                  value={passwordForm.newPassword}
                  onChange={(e) =>
                    setPasswordForm({ ...passwordForm, newPassword: e.target.value })
                  }
                  className="input w-full pr-10"
                  placeholder="Minimum 6 characters"
                />
                <button
                  type="button"
                  onClick={() => setShowNewPass(!showNewPass)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-text-muted hover:text-text-primary"
                >
                  {showNewPass ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-text-secondary">
                Confirm New Password <span className="text-rose-500">*</span>
              </label>
              <input
                type="password"
                required
                value={passwordForm.confirmPassword}
                onChange={(e) =>
                  setPasswordForm({ ...passwordForm, confirmPassword: e.target.value })
                }
                className="input w-full"
                placeholder="Re-enter your new password"
              />
            </div>

            <div className="pt-4 border-t border-border flex items-center justify-between">
              <span className="text-xxs text-text-muted">
                Passwords are never stored in plain text or audit records.
              </span>
              <button
                type="submit"
                disabled={isChangingPass}
                className="btn btn-primary text-xs flex items-center space-x-2"
              >
                {isChangingPass ? (
                  <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                ) : (
                  <KeyRound className="w-4 h-4" />
                )}
                <span>Update Password</span>
              </button>
            </div>
          </form>
        </div>
      )}

      {/* TAB 3: PROFESSIONAL DETAILS (Role specific) */}
      {activeTab === "professional" && (
        <div className="max-w-3xl mx-auto card p-6 space-y-6">
          <div className="border-b border-border pb-4">
            <h2 className="text-base font-bold text-text-primary flex items-center space-x-2">
              <Briefcase className="w-4 h-4 text-primary" />
              <span>Professional Configuration</span>
            </h2>
            <p className="text-xs text-text-muted mt-0.5">
              Role-specific credentials and clinical consultation profiles.
            </p>
          </div>

          {profile?.doctorProfile && (
            <div className="space-y-6">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
                <div className="p-4 rounded-xl bg-surface-hover/50 border border-border space-y-1">
                  <span className="text-text-muted uppercase font-semibold">Specialization</span>
                  <p className="text-sm font-bold text-text-primary">
                    {profile.doctorProfile.specialization || "General Practice"}
                  </p>
                </div>

                <div className="p-4 rounded-xl bg-surface-hover/50 border border-border space-y-1">
                  <span className="text-text-muted uppercase font-semibold">Medical Registration No.</span>
                  <p className="text-sm font-bold text-text-primary font-mono">
                    {profile.doctorProfile.registrationNumber || "PENDING"}
                  </p>
                </div>

                <div className="p-4 rounded-xl bg-surface-hover/50 border border-border space-y-1">
                  <span className="text-text-muted uppercase font-semibold">Qualification</span>
                  <p className="text-sm font-bold text-text-primary">
                    {profile.doctorProfile.qualification || "MBBS"}
                  </p>
                </div>

                <div className="p-4 rounded-xl bg-surface-hover/50 border border-border space-y-1">
                  <span className="text-text-muted uppercase font-semibold">Consultation Fee</span>
                  <p className="text-sm font-bold text-primary">
                    ${profile.doctorProfile.consultationFee?.toFixed(2) || "0.00"}
                  </p>
                </div>
              </div>

              <div className="p-4 rounded-xl bg-primary/5 border border-primary/20 text-xs text-text-secondary flex items-start space-x-3">
                <Sparkles className="w-4 h-4 text-primary flex-shrink-0 mt-0.5" />
                <p>
                  Professional parameters (specialization, fee schedules, and availability hours) are governed by Clinic Administration. To update these parameters, please contact your Clinic Administrator.
                </p>
              </div>
            </div>
          )}

          {profile?.staffProfile && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
              <div className="p-4 rounded-xl bg-surface-hover/50 border border-border space-y-1">
                <span className="text-text-muted uppercase font-semibold">Assigned Department</span>
                <p className="text-sm font-bold text-text-primary">
                  {profile.staffProfile.department || "General Administration"}
                </p>
              </div>

              <div className="p-4 rounded-xl bg-surface-hover/50 border border-border space-y-1">
                <span className="text-text-muted uppercase font-semibold">Official Job Title</span>
                <p className="text-sm font-bold text-text-primary">
                  {profile.staffProfile.jobTitle || roleName.replace("_", " ")}
                </p>
              </div>
            </div>
          )}
        </div>
      )}

      {/* AVATAR SELECTOR MODAL */}
      {showAvatarModal && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-surface border border-border rounded-2xl p-6 max-w-md w-full space-y-6 shadow-2xl animate-scale-in">
            <div className="flex items-center justify-between border-b border-border pb-3">
              <h3 className="text-base font-bold text-text-primary flex items-center space-x-2">
                <Camera className="w-4 h-4 text-primary" />
                <span>Update Profile Photo</span>
              </h3>
              <button
                onClick={() => setShowAvatarModal(false)}
                className="p-1 text-text-muted hover:text-text-primary rounded-lg"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Presets */}
            <div className="space-y-3">
              <span className="text-xs font-semibold text-text-secondary">Choose a preset avatar</span>
              <div className="grid grid-cols-3 gap-3">
                {PRESET_AVATARS.map((url, index) => (
                  <button
                    key={index}
                    onClick={() => handleUpdateAvatar(url)}
                    className="relative rounded-xl overflow-hidden border-2 border-transparent hover:border-primary transition-all duration-200 aspect-square group"
                  >
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={url}
                      alt={`Preset ${index + 1}`}
                      className="w-full h-full object-cover group-hover:scale-105 transition-transform"
                    />
                  </button>
                ))}
              </div>
            </div>

            {/* Custom URL Input */}
            <div className="space-y-2">
              <span className="text-xs font-semibold text-text-secondary">Or paste an image URL</span>
              <div className="flex space-x-2">
                <input
                  type="url"
                  value={customAvatarUrl}
                  onChange={(e) => setCustomAvatarUrl(e.target.value)}
                  placeholder="https://example.com/photo.jpg"
                  className="input flex-1 text-xs"
                />
                <button
                  type="button"
                  onClick={() => customAvatarUrl && handleUpdateAvatar(customAvatarUrl)}
                  disabled={!customAvatarUrl || isSaving}
                  className="btn btn-primary text-xs"
                >
                  Apply
                </button>
              </div>
            </div>

            {/* Remove / Reset to default */}
            <div className="pt-3 border-t border-border flex items-center justify-between">
              <button
                type="button"
                onClick={() => handleUpdateAvatar(null)}
                disabled={isSaving}
                className="text-xs text-rose-500 hover:underline font-semibold"
              >
                Remove photo & restore default
              </button>

              <button
                type="button"
                onClick={() => setShowAvatarModal(false)}
                className="btn btn-secondary text-xs"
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
