"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useAuth } from "@/context/AuthContext";
import { Stethoscope, AlertCircle, Loader2, ShieldAlert } from "lucide-react";

export default function RegisterPage() {
  const { registerClinic, error, clearError } = useAuth();
  const [clinicName, setClinicName] = useState("");
  const [adminEmail, setAdminEmail] = useState("");
  const [adminPassword, setAdminPassword] = useState("");
  const [firstName, setFirstName] = useState("");
  const [lastName, setLastName] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);
    clearError();

    if (
      !clinicName ||
      !adminEmail ||
      !adminPassword ||
      !firstName ||
      !lastName
    ) {
      setFormError("Please fill in all fields.");
      return;
    }

    if (adminPassword.length < 6) {
      setFormError("Password must be at least 6 characters.");
      return;
    }

    setIsLoading(true);

    try {
      await registerClinic({
        clinicName,
        adminEmail,
        adminPassword,
        firstName,
        lastName,
      });
    } catch {
      // Error is stored in AuthContext and rendered
    } finally {
      setIsLoading(false);
    }
  };

  const renderError = formError || error;

  return (
    <div className="min-h-screen bg-background flex items-center justify-center p-4">
      {/* Background decoration */}
      <div className="absolute top-1/4 left-1/4 w-96 h-96 bg-primary/10 rounded-full filter blur-[100px] pointer-events-none"></div>

      <div className="w-full max-w-lg glass-card p-5 sm:p-8 space-y-6 z-10">
        <div className="flex flex-col items-center text-center space-y-2">
          <div className="p-3 bg-primary/10 border border-primary/20 rounded-2xl glow-btn">
            <Stethoscope className="w-9 h-9 text-primary" />
          </div>
          <h1 className="text-2xl font-bold text-text-primary tracking-tight font-sans">
            Clinic Platform Registration
          </h1>
          <p className="text-sm text-text-secondary">
            Set up your clinical instance and administrator account
          </p>
        </div>

        {renderError && (
          <div className="flex items-start space-x-3 p-3 bg-error/10 border border-error/20 rounded-lg text-error text-sm">
            <AlertCircle className="w-5 h-5 flex-shrink-0 mt-0.5" />
            <span>{renderError}</span>
          </div>
        )}

        <form className="space-y-4" onSubmit={handleSubmit}>
          {/* Clinic Name */}
          <div className="space-y-1.5">
            <label className="text-xs font-semibold text-text-secondary uppercase tracking-wider">
              Clinic / Workspace Name
            </label>
            <input
              type="text"
              placeholder="e.g. Apex Health Center"
              value={clinicName}
              onChange={(e) => setClinicName(e.target.value)}
              disabled={isLoading}
              className="w-full bg-surface border border-border focus:border-primary px-4 py-2 text-sm rounded-lg text-text-primary outline-none transition-colors duration-150"
              required
            />
          </div>

          {/* First Name & Last Name */}
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-text-secondary uppercase tracking-wider">
                Admin First Name
              </label>
              <input
                type="text"
                placeholder="John"
                value={firstName}
                onChange={(e) => setFirstName(e.target.value)}
                disabled={isLoading}
                className="w-full bg-surface border border-border focus:border-primary px-4 py-2 text-sm rounded-lg text-text-primary outline-none transition-colors duration-150"
                required
              />
            </div>
            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-text-secondary uppercase tracking-wider">
                Admin Last Name
              </label>
              <input
                type="text"
                placeholder="Doe"
                value={lastName}
                onChange={(e) => setLastName(e.target.value)}
                disabled={isLoading}
                className="w-full bg-surface border border-border focus:border-primary px-4 py-2 text-sm rounded-lg text-text-primary outline-none transition-colors duration-150"
                required
              />
            </div>
          </div>

          {/* Email */}
          <div className="space-y-1.5">
            <label className="text-xs font-semibold text-text-secondary uppercase tracking-wider">
              Administrator Email
            </label>
            <input
              type="email"
              placeholder="admin@apexhealth.com"
              value={adminEmail}
              onChange={(e) => setAdminEmail(e.target.value)}
              disabled={isLoading}
              className="w-full bg-surface border border-border focus:border-primary px-4 py-2 text-sm rounded-lg text-text-primary outline-none transition-colors duration-150"
              required
            />
          </div>

          {/* Password */}
          <div className="space-y-1.5">
            <label className="text-xs font-semibold text-text-secondary uppercase tracking-wider">
              Define Password
            </label>
            <input
              type="password"
              placeholder="Minimum 6 characters"
              value={adminPassword}
              onChange={(e) => setAdminPassword(e.target.value)}
              disabled={isLoading}
              className="w-full bg-surface border border-border focus:border-primary px-4 py-2 text-sm rounded-lg text-text-primary outline-none transition-colors duration-150"
              required
            />
          </div>

          {/* Submit */}
          <button
            type="submit"
            disabled={isLoading}
            className="w-full flex items-center justify-center space-x-2 px-4 py-2.5 bg-primary hover:bg-primary-hover disabled:bg-primary/50 text-background rounded-lg font-bold text-sm transition-all duration-200 mt-2"
          >
            {isLoading ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                <span>Creating workspace instance...</span>
              </>
            ) : (
              <>
                <ShieldAlert className="w-4 h-4" />
                <span>Register Clinic</span>
              </>
            )}
          </button>
        </form>

        <div className="text-center pt-2 text-sm text-text-secondary">
          <span>Already have a workspace? </span>
          <Link
            href="/login"
            className="text-primary font-semibold hover:underline"
          >
            Sign In
          </Link>
        </div>
      </div>
    </div>
  );
}
