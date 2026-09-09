"use client";

import React, { useState } from "react";
import Link from "next/link";
import { api } from "@/services/api-client";
import {
  Stethoscope,
  AlertCircle,
  CheckCircle2,
  ArrowLeft,
  Key,
} from "lucide-react";

export default function ForgotPasswordPage() {
  const [email, setEmail] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);
  const [resetToken, setResetToken] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSuccessMsg(null);
    setResetToken(null);

    if (!email) {
      setError("Please enter your email address.");
      return;
    }

    setIsLoading(true);

    try {
      const response = await api.post<{ message: string; token?: string }>(
        "auth/forgot-password",
        { email },
      );
      setSuccessMsg(
        response.data?.message ||
          "If this matches an active email account, a reset code was sent.",
      );
      if (response.data?.token) {
        setResetToken(response.data.token);
      }
    } catch (err: unknown) {
      const errorMsg =
        err instanceof Error
          ? err.message
          : "Error occurred requesting reset link.";
      setError(errorMsg);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-background flex items-center justify-center p-4">
      <div className="absolute top-1/4 left-1/4 w-96 h-96 bg-primary/10 rounded-full filter blur-[100px] pointer-events-none"></div>

      <div className="w-full max-w-md glass-card p-8 space-y-8 z-10">
        <div className="flex flex-col items-center text-center space-y-2.5">
          <div className="p-3 bg-primary/10 border border-primary/20 rounded-2xl glow-btn">
            <Stethoscope className="w-9 h-9 text-primary" />
          </div>
          <h1 className="text-2xl font-bold text-text-primary tracking-tight font-sans">
            Reset Password
          </h1>
          <p className="text-sm text-text-secondary">
            Enter your registration email to retrieve a security reset token
          </p>
        </div>

        {error && (
          <div className="flex items-start space-x-3 p-3 bg-error/10 border border-error/20 rounded-lg text-error text-sm animate-fade-in">
            <AlertCircle className="w-5 h-5 flex-shrink-0 mt-0.5" />
            <span>{error}</span>
          </div>
        )}

        {successMsg && (
          <div className="flex items-start space-x-3 p-3 bg-success/15 border border-success/20 rounded-lg text-success text-sm animate-fade-in">
            <CheckCircle2 className="w-5 h-5 flex-shrink-0 mt-0.5" />
            <span>{successMsg}</span>
          </div>
        )}

        {/* Generated Token Showcase (Developer / Manual Verification mode) */}
        {resetToken && (
          <div className="p-4 bg-primary/5 border border-primary/15 rounded-lg space-y-3 animate-fade-in">
            <div className="flex items-center space-x-2 text-xs font-semibold text-primary uppercase">
              <Key className="w-4 h-4" />
              <span>Development Reset Token</span>
            </div>
            <p className="text-xs text-text-secondary leading-relaxed">
              Use the following token to reset credentials, or click the direct
              recovery link below:
            </p>
            <div className="bg-background border border-border p-2 rounded text-[11px] font-mono text-text-primary break-all select-all">
              {resetToken}
            </div>
            <Link
              href={`/login/reset-password?token=${resetToken}`}
              className="block text-center text-xs font-semibold text-primary hover:underline"
            >
              Reset Credentials Page Link →
            </Link>
          </div>
        )}

        {!resetToken && (
          <form className="space-y-6" onSubmit={handleSubmit}>
            <div className="space-y-2">
              <label className="text-xs font-semibold text-text-secondary uppercase tracking-wider">
                Email Address
              </label>
              <input
                type="email"
                placeholder="doctor@apex.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                disabled={isLoading}
                className="w-full bg-surface border border-border focus:border-primary px-4 py-2.5 text-sm rounded-lg text-text-primary outline-none transition-colors duration-150"
                required
              />
            </div>

            <button
              type="submit"
              disabled={isLoading}
              className="w-full flex items-center justify-center space-x-2 px-4 py-3 bg-primary hover:bg-primary-hover disabled:bg-primary/50 text-background rounded-lg font-bold text-sm transition-all duration-200"
            >
              {isLoading ? "Requesting reset token..." : "Send Recovery Token"}
            </button>
          </form>
        )}

        <div className="text-center pt-2">
          <Link
            href="/login"
            className="inline-flex items-center space-x-2 text-sm text-text-secondary hover:text-text-primary transition-colors"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Back to Sign In</span>
          </Link>
        </div>
      </div>
    </div>
  );
}
