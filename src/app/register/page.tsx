/**
 * File: page.tsx (register)
 *
 * Purpose:
 * Informs visitors and clinicians that public self-registration is permanently disabled.
 *
 * Why this file exists:
 * Enforces healthcare security compliance and multi-tenant integrity. User accounts and
 * clinical instances cannot be created publicly and must be provisioned by authorized administrators.
 *
 * Important:
 * - Redirects users to the login screen or administrative contact channels.
 * - Prevents unvetted accounts from entering the system.
 *
 * Related features:
 * Authentication, Multi-Tenancy, User Provisioning.
 */
"use client";

import React from "react";
import Link from "next/link";
import { ShieldAlert, ArrowLeft, Lock, Building2 } from "lucide-react";

export default function RegisterPage() {
  return (
    <div className="min-h-screen bg-background flex items-center justify-center p-4">
      {/* Background decoration */}
      <div className="absolute top-1/4 left-1/4 w-96 h-96 bg-primary/10 rounded-full filter blur-[100px] pointer-events-none"></div>

      <div className="w-full max-w-lg glass-card p-6 sm:p-8 space-y-6 z-10 text-center">
        <div className="flex flex-col items-center space-y-3">
          <div className="p-3 bg-amber-500/10 border border-amber-500/20 rounded-2xl glow-btn">
            <ShieldAlert className="w-10 h-10 text-amber-500" />
          </div>
          <h1 className="text-2xl font-bold text-text-primary tracking-tight font-sans">
            Self-Registration Disabled
          </h1>
          <p className="text-sm text-text-secondary leading-relaxed">
            Public user registration is disabled for security and regulatory compliance.
            Clinical instances and staff user accounts are provisioned exclusively by authorized
            Platform Super Administrators and Clinic Heads.
          </p>
        </div>

        <div className="p-4 bg-surface border border-border rounded-xl text-left space-y-2 text-xs text-text-secondary">
          <div className="flex items-center space-x-2 font-semibold text-text-primary">
            <Building2 className="w-4 h-4 text-primary" />
            <span>How to access your workspace:</span>
          </div>
          <ul className="list-disc list-inside space-y-1 pl-1">
            <li>If you are a practitioner or staff member, contact your Clinic Head.</li>
            <li>If you are requesting a new clinic instance, contact your organization&apos;s Super Admin.</li>
            <li>If you already have credentials, please sign in below.</li>
          </ul>
        </div>

        <div className="pt-2 flex flex-col sm:flex-row gap-3">
          <Link
            href="/login"
            className="flex-1 flex items-center justify-center space-x-2 px-4 py-2.5 rounded-lg bg-primary hover:bg-primary-hover text-white font-semibold text-sm transition-colors shadow-lg shadow-primary/20"
          >
            <Lock className="w-4 h-4" />
            <span>Go to Staff Sign In</span>
          </Link>
          <Link
            href="/"
            className="px-4 py-2.5 rounded-lg border border-border hover:bg-surface text-text-secondary hover:text-text-primary font-medium text-sm transition-colors flex items-center justify-center space-x-1"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Home</span>
          </Link>
        </div>
      </div>
    </div>
  );
}
