/**
 * File: page.tsx
 *
 * Purpose:
 * User Self-Service Profile Management view providing access to personal details,
 * read-only account governance metadata, and password updates.
 *
 * Why this file exists:
 * Delivers a unified, lightweight, common utility page for all authenticated users
 * (Super Admin, Clinic Admin, Doctor, Receptionist, Lab Staff, Patient) to manage
 * their own personal identity and credentials independently without administrative bloat.
 *
 * Important:
 * - Users can only view and edit their own personal data.
 * - Account parameters (Email, System Role, Clinic association, Status) are strictly read-only.
 * - Passwords require validation of current password and minimum length requirements.
 *
 * Related features:
 * User Authentication, Header User Menu, Sidebar Profile Link, Audit Logs.
 */
"use client";

import React, { useState, useEffect, useCallback } from "react";
import { useRouter } from "next/navigation";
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
  KeyRound,
  Shield,
  Eye,
  EyeOff,
  MapPin,
  CheckCircle2,
} from "lucide-react";

export default function ProfilePage() {
  const { user: authUser, role: authRole, logout } = useAuth();
  const router = useRouter();
  const [profile, setProfile] = useState<UserProfileDetails | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isEditing, setIsEditing] = useState(false);
  const [isSaving, setIsSaving] = useState(false);

  // Edit form state for Personal Information
  const [formData, setFormData] = useState<UpdateUserProfileDto>({
    firstName: "",
    lastName: "",
    phone: "",
    address: "",
    avatarUrl: "",
  });

  // Password state for Security
  const [passwordForm, setPasswordForm] = useState({
    oldPassword: "",
    newPassword: "",
    confirmPassword: "",
  });
  const [showOldPass, setShowOldPass] = useState(false);
  const [showNewPass, setShowNewPass] = useState(false);
  const [showConfirmPass, setShowConfirmPass] = useState(false);
  const [isChangingPass, setIsChangingPass] = useState(false);
  const [passwordError, setPasswordError] = useState<string | null>(null);
  const [passwordSuccess, setPasswordSuccess] = useState<string | null>(null);

  // Avatar modal state
  const [showAvatarModal, setShowAvatarModal] = useState(false);
  const [customAvatarUrl, setCustomAvatarUrl] = useState("");

  // Toast / alert state
  const [statusMessage, setStatusMessage] = useState<{
    type: "success" | "error";
    text: string;
  } | null>(null);

  /**
   * Function: fetchProfile
   *
   * Why:
   * Retrieves the current user's personal details and account metadata from the backend.
   *
   * Business rule:
   * Queries `/users/profile/me` using the authenticated caller's JWT token.
   */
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
          address: res.data.address || "",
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

  /**
   * Function: handleSavePersonal
   *
   * Why:
   * Persists personal information changes (Name, Phone, Address) to the backend.
   *
   * Business rule:
   * Validates required name fields and saves only permitted personal fields.
   */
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

  /**
   * Function: handleUpdateAvatar
   *
   * Why:
   * Sets or removes the user's avatar photo.
   */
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
          text: url ? "Profile photo updated successfully." : "Profile photo removed.",
        });
      }
    } catch (err: unknown) {
      const errorMsg = err instanceof Error ? err.message : "Failed to update profile photo.";
      setStatusMessage({ type: "error", text: errorMsg });
    } finally {
      setIsSaving(false);
    }
  };

  /**
   * Function: handleChangePassword
   *
   * Why:
   * Validates and submits password change requests.
   *
   * Business rule:
   * Requires valid old password, matching confirmation, and minimum 6 characters.
   */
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
      // WHY: Business rule requires re-authentication immediately after password update
      // to ensure all active sessions verify new credentials securely.
      setPasswordSuccess("Password changed successfully! Signing you out so you can sign in with your new password...");
      setPasswordForm({ oldPassword: "", newPassword: "", confirmPassword: "" });
      setTimeout(async () => {
        await logout();
        router.push("/login?notice=password_changed");
      }, 1200);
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
          <p className="text-sm font-semibold text-text-muted">Loading profile...</p>
        </div>
      </div>
    );
  }

  const roleName = profile?.role || authRole || "USER";
  const fullName = profile ? `${profile.firstName} ${profile.lastName}` : authUser?.firstName || "User";

  return (
    <div className="max-w-5xl mx-auto space-y-8 pb-16">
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
            aria-label="Dismiss alert"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Hero Header & Quick Summary */}
      <div className="card p-6 md:p-8 relative overflow-hidden bg-gradient-to-r from-surface to-surface/80 border border-border">
        <div className="flex flex-col md:flex-row items-center md:items-start space-y-6 md:space-y-0 md:space-x-8 relative z-10">
          {/* Avatar with Clickable Change Button */}
          <div className="relative group">
            <div className="w-24 h-24 md:w-28 md:h-28 rounded-2xl overflow-hidden border-2 border-primary/30 shadow-xl bg-surface flex items-center justify-center">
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
              <Camera className="w-5 h-5" />
              <span>Change</span>
            </button>
          </div>

          {/* User Details Headline */}
          <div className="flex-1 text-center md:text-left space-y-2">
            <div className="flex flex-col md:flex-row md:items-center space-y-2 md:space-y-0 md:space-x-4">
              <h1 className="text-2xl md:text-3xl font-bold text-text-primary tracking-tight">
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
          </div>

          {/* Edit Profile Toggle Button */}
          <div>
            {!isEditing && (
              <button
                onClick={() => setIsEditing(true)}
                className="btn btn-primary flex items-center space-x-2 text-xs md:text-sm"
              >
                <Edit3 className="w-4 h-4" />
                <span>Edit Profile</span>
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Main 3 Sections Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        
        {/* SECTION 1: PERSONAL INFORMATION (2 Columns on large screens) */}
        <div className="lg:col-span-2 space-y-8">
          <div className="card p-6 space-y-6">
            <div className="flex items-center justify-between border-b border-border pb-4">
              <div>
                <h2 className="text-base font-bold text-text-primary flex items-center space-x-2">
                  <User className="w-4 h-4 text-primary" />
                  <span>1. Personal Information</span>
                </h2>
                <p className="text-xs text-text-muted mt-0.5">
                  {isEditing
                    ? "Update your personal details below and click Save."
                    : "Your personal details and contact information."}
                </p>
              </div>

              {!isEditing ? (
                <button
                  onClick={() => setIsEditing(true)}
                  className="btn btn-secondary text-xs py-1.5 px-3 flex items-center space-x-1.5"
                >
                  <Edit3 className="w-3.5 h-3.5" />
                  <span>Edit</span>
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
              /* PERSONAL INFO: VIEW MODE */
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
                  <span className="text-xs text-text-muted uppercase font-semibold">Phone Number</span>
                  <p className="font-semibold text-text-primary">{profile?.phone || "Not set"}</p>
                </div>

                <div className="space-y-1">
                  <span className="text-xs text-text-muted uppercase font-semibold">Profile Photo</span>
                  <p className="font-semibold text-text-primary flex items-center space-x-2">
                    {profile?.avatarUrl ? (
                      <span className="text-xs text-emerald-500 font-medium flex items-center gap-1">
                        <CheckCircle2 className="w-3.5 h-3.5" /> Photo set
                      </span>
                    ) : (
                      <span className="text-xs text-text-muted">Default avatar</span>
                    )}
                  </p>
                </div>

                <div className="space-y-1 md:col-span-2">
                  <span className="text-xs text-text-muted uppercase font-semibold flex items-center space-x-1">
                    <MapPin className="w-3.5 h-3.5 text-primary" />
                    <span>Residential Address</span>
                  </span>
                  <p className="font-semibold text-text-primary">{profile?.address || "Not set"}</p>
                </div>
              </div>
            ) : (
              /* PERSONAL INFO: EDIT MODE */
              <form onSubmit={handleSavePersonal} className="space-y-4">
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
                      className="input w-full text-sm"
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
                      className="input w-full text-sm"
                      placeholder="e.g. Patel"
                    />
                  </div>

                  <div className="space-y-1.5 md:col-span-2">
                    <label className="text-xs font-semibold text-text-secondary">
                      Phone Number
                    </label>
                    <input
                      type="tel"
                      value={formData.phone || ""}
                      onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                      className="input w-full text-sm"
                      placeholder="e.g. +91 98765 43210"
                    />
                  </div>

                  <div className="space-y-1.5 md:col-span-2">
                    <label className="text-xs font-semibold text-text-secondary">
                      Residential Address
                    </label>
                    <textarea
                      rows={2}
                      value={formData.address || ""}
                      onChange={(e) => setFormData({ ...formData, address: e.target.value })}
                      className="input w-full text-sm resize-none"
                      placeholder="Enter street, city, state and postal code..."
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

          {/* SECTION 3: SECURITY (CHANGE PASSWORD) */}
          <div className="card p-6 space-y-6">
            <div className="border-b border-border pb-4">
              <h2 className="text-base font-bold text-text-primary flex items-center space-x-2">
                <Lock className="w-4 h-4 text-primary" />
                <span>3. Security (Change Password)</span>
              </h2>
              <p className="text-xs text-text-muted mt-0.5">
                Update your account password securely.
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
                    className="input w-full pr-10 text-sm"
                    placeholder="Enter your current password"
                  />
                  <button
                    type="button"
                    onClick={() => setShowOldPass(!showOldPass)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-text-muted hover:text-text-primary"
                    aria-label="Toggle current password visibility"
                  >
                    {showOldPass ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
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
                      className="input w-full pr-10 text-sm"
                      placeholder="Minimum 6 characters"
                    />
                    <button
                      type="button"
                      onClick={() => setShowNewPass(!showNewPass)}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-text-muted hover:text-text-primary"
                      aria-label="Toggle new password visibility"
                    >
                      {showNewPass ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                  </div>
                </div>

                <div className="space-y-1.5">
                  <label className="text-xs font-semibold text-text-secondary">
                    Confirm New Password <span className="text-rose-500">*</span>
                  </label>
                  <div className="relative">
                    <input
                      type={showConfirmPass ? "text" : "password"}
                      required
                      value={passwordForm.confirmPassword}
                      onChange={(e) =>
                        setPasswordForm({ ...passwordForm, confirmPassword: e.target.value })
                      }
                      className="input w-full pr-10 text-sm"
                      placeholder="Re-enter new password"
                    />
                    <button
                      type="button"
                      onClick={() => setShowConfirmPass(!showConfirmPass)}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-text-muted hover:text-text-primary"
                      aria-label="Toggle confirm password visibility"
                    >
                      {showConfirmPass ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                  </div>
                </div>
              </div>

              <div className="pt-4 border-t border-border flex items-center justify-between">
                <span className="text-xxs text-text-muted">
                  Passwords are encrypted and never stored in plain text.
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
                  <span>Save Password</span>
                </button>
              </div>
            </form>
          </div>
        </div>

        {/* SECTION 2: ACCOUNT INFORMATION (READ-ONLY) */}
        <div className="space-y-6">
          <div className="card p-6 space-y-6">
            <div className="border-b border-border pb-3">
              <h2 className="text-base font-bold text-text-primary flex items-center space-x-2">
                <Shield className="w-4 h-4 text-primary" />
                <span>2. Account Information</span>
              </h2>
              <p className="text-xs text-text-muted mt-0.5">
                Protected system properties (Read-only).
              </p>
            </div>

            <div className="space-y-4 text-xs">
              <div className="p-3.5 rounded-xl bg-surface-hover/50 border border-border space-y-1">
                <span className="text-text-muted font-semibold block uppercase text-[10px]">Email Address</span>
                <div className="flex items-center justify-between">
                  <span className="font-bold text-text-primary truncate">{profile?.email}</span>
                  <span className="text-xxs px-2 py-0.5 rounded-full bg-emerald-500/10 text-emerald-500 font-bold flex-shrink-0">
                    Verified
                  </span>
                </div>
              </div>

              <div className="p-3.5 rounded-xl bg-surface-hover/50 border border-border space-y-1">
                <span className="text-text-muted font-semibold block uppercase text-[10px]">System Role</span>
                <div className="flex items-center justify-between">
                  <span className="font-bold text-text-primary">{roleName.replace("_", " ")}</span>
                  <span className="text-xxs px-2 py-0.5 bg-primary/10 text-primary font-bold rounded-full">
                    Read-only
                  </span>
                </div>
              </div>

              <div className="p-3.5 rounded-xl bg-surface-hover/50 border border-border space-y-1">
                <span className="text-text-muted font-semibold block uppercase text-[10px]">Clinic Association</span>
                <span className="font-bold text-text-primary block">
                  {profile?.clinic?.name || "Global / Unassigned"}
                </span>
                {profile?.clinic?.address && (
                  <span className="text-xxs text-text-muted block mt-0.5">{profile.clinic.address}</span>
                )}
              </div>

              <div className="p-3.5 rounded-xl bg-surface-hover/50 border border-border space-y-1">
                <span className="text-text-muted font-semibold block uppercase text-[10px]">Account Status</span>
                <div className="flex items-center space-x-2">
                  <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse"></span>
                  <span className="font-bold text-emerald-500">
                    {profile?.isActive ? "Active Account" : "Inactive"}
                  </span>
                </div>
              </div>
            </div>

            <div className="p-3.5 rounded-xl bg-primary/5 border border-primary/20 text-xxs text-text-secondary leading-relaxed">
              Account governance fields (Role, Clinic, Status, Email) are managed by clinic administrators through Staff and Role Management.
            </div>
          </div>
        </div>
      </div>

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
                aria-label="Close modal"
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
                Remove photo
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
