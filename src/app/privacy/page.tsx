/**
 * File: src/app/privacy/page.tsx
 *
 * Purpose:
 * Official Public Privacy Policy for Anan HMS web application and Android mobile client.
 *
 * Why this file exists:
 * Complies with Google Play Console Developer Policies, Apple App Store Guidelines,
 * and Indian healthcare regulatory standards (DISHA, ABDM, and Digital Personal Data Protection Act - DPDP).
 * Provides full transparency on clinical data handling, encryption standards, user rights, and contact details.
 *
 * Important:
 * - Hosted on a publicly accessible SSL URL (https://anan-hms.vercel.app/privacy) without login barriers.
 * - Explicitly lists package com.clinicmanagement.clinic_app and cloud storage safeguards.
 *
 * Related features:
 * Google Play Console verification, ABDM compliance, User authentication, Data protection.
 */

import React from "react";
import Link from "next/link";
import { HeartPulse, ArrowLeft, Shield, Lock, Eye, Database, FileText, CheckCircle2 } from "lucide-react";

export const metadata = {
  title: "Privacy Policy | Anan HMS",
  description: "Official Privacy Policy for Anan HMS Healthcare Management System and Mobile Applications.",
};

export default function PrivacyPolicyPage() {
  return (
    <div className="min-h-screen bg-slate-50 text-slate-800">
      {/* Top Header */}
      <header className="sticky top-0 z-40 bg-white/90 backdrop-blur-md border-b border-slate-200">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between">
          <Link href="/" className="flex items-center gap-2 text-slate-900 font-extrabold text-lg">
            <HeartPulse className="w-6 h-6 text-sky-600" />
            <span>Anan HMS</span>
          </Link>
          <Link
            href="/"
            className="inline-flex items-center gap-1.5 text-xs sm:text-sm font-semibold text-slate-600 hover:text-sky-600 transition"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Back to Home</span>
          </Link>
        </div>
      </header>

      {/* Main Content */}
      <main className="max-w-4xl mx-auto px-4 sm:px-6 py-10 sm:py-16">
        <div className="bg-white rounded-3xl border border-slate-200 p-6 sm:p-10 md:p-12 shadow-sm space-y-8">
          {/* Document Header */}
          <div className="border-b border-slate-200 pb-6">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full text-xs font-bold bg-sky-50 text-sky-700 border border-sky-200 mb-3">
              <Shield className="w-3.5 h-3.5" />
              <span>Official Regulatory Document</span>
            </div>
            <h1 className="text-3xl sm:text-4xl font-black text-slate-900 tracking-tight">
              Privacy Policy
            </h1>
            <p className="text-sm text-slate-500 mt-2">
              Last Updated &amp; Effective Date: November 10, 2026 · Applies to <strong>Anan HMS Web &amp; Android App (com.clinicmanagement.clinic_app)</strong>
            </p>
          </div>

          {/* Section 1: Introduction */}
          <section className="space-y-3">
            <h2 className="text-xl font-bold text-slate-900 flex items-center gap-2">
              <span>1. Introduction</span>
            </h2>
            <p className="text-sm sm:text-base text-slate-600 leading-relaxed">
              Anan Healthcare Technologies (&quot;Anan HMS&quot;, &quot;we&quot;, &quot;our&quot;, or &quot;us&quot;) operates the Anan HMS hospital management software, web portals, and the official Android mobile application (Package ID: <code className="px-2 py-0.5 rounded bg-slate-100 text-sky-700 font-mono text-xs">com.clinicmanagement.clinic_app</code>).
            </p>
            <p className="text-sm sm:text-base text-slate-600 leading-relaxed">
              We are committed to respecting and protecting the privacy of healthcare providers, clinical staff, patients, and administrators. This Privacy Policy discloses our practices concerning data collection, processing, and protection in compliance with the Digital Personal Data Protection Act (DPDP), Ayushman Bharat Digital Mission (ABDM) standards, and applicable global data protection norms.
            </p>
          </section>

          {/* Section 2: Information We Collect */}
          <section className="space-y-3">
            <h2 className="text-xl font-bold text-slate-900 flex items-center gap-2">
              <Database className="w-5 h-5 text-sky-600" />
              <span>2. Information We Collect</span>
            </h2>
            <p className="text-sm sm:text-base text-slate-600 leading-relaxed">
              To deliver clinical management, queue tracking, EMR documentation, and pharmacy inventory services, we process the following categories of information:
            </p>
            <ul className="space-y-2 text-sm sm:text-base text-slate-700">
              <li className="flex items-start gap-2.5">
                <CheckCircle2 className="w-4 h-4 text-sky-600 shrink-0 mt-1" />
                <span><strong>Provider &amp; Staff Account Details:</strong> Name, work email address, telephone number, hospital role, and encrypted authentication tokens.</span>
              </li>
              <li className="flex items-start gap-2.5">
                <CheckCircle2 className="w-4 h-4 text-sky-600 shrink-0 mt-1" />
                <span><strong>Patient Clinical &amp; Administrative Records:</strong> Patient name, age, gender, contact number, clinical consultation notes, prescriptions, laboratory test results, and admission records recorded by authorized doctors.</span>
              </li>
              <li className="flex items-start gap-2.5">
                <CheckCircle2 className="w-4 h-4 text-sky-600 shrink-0 mt-1" />
                <span><strong>Device &amp; Telemetry Data:</strong> IP address, device model, operating system version, and app performance logs collected strictly for security audit logging and fault resolution.</span>
              </li>
            </ul>
          </section>

          {/* Section 3: How We Use Your Data */}
          <section className="space-y-3">
            <h2 className="text-xl font-bold text-slate-900 flex items-center gap-2">
              <Eye className="w-5 h-5 text-sky-600" />
              <span>3. How We Use the Information</span>
            </h2>
            <p className="text-sm sm:text-base text-slate-600 leading-relaxed">
              Collected information is utilized strictly to provide clinical operations:
            </p>
            <ul className="space-y-2 text-sm sm:text-base text-slate-700">
              <li className="flex items-start gap-2.5">
                <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-1" />
                <span>Facilitating hospital queue management, doctor appointment bookings, and outpatient consultations.</span>
              </li>
              <li className="flex items-start gap-2.5">
                <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-1" />
                <span>Issuing digital prescriptions, pharmacy dispensing logs, and diagnostic lab investigation reports.</span>
              </li>
              <li className="flex items-start gap-2.5">
                <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-1" />
                <span>Maintaining immutable clinical access logs required for NABH hospital accreditation audits.</span>
              </li>
              <li className="flex items-start gap-2.5">
                <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-1" />
                <span>Preventing unauthorized login attempts and safeguarding patient records.</span>
              </li>
            </ul>
          </section>

          {/* Section 4: Data Security and Storage */}
          <section className="space-y-3">
            <h2 className="text-xl font-bold text-slate-900 flex items-center gap-2">
              <Lock className="w-5 h-5 text-sky-600" />
              <span>4. Data Security &amp; Encryption</span>
            </h2>
            <p className="text-sm sm:text-base text-slate-600 leading-relaxed">
              We employ military-grade security safeguards to prevent unauthorized access or disclosure:
            </p>
            <div className="grid sm:grid-cols-2 gap-4 mt-3">
              <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200">
                <h3 className="font-bold text-slate-900 text-sm">In-Transit Encryption</h3>
                <p className="text-xs sm:text-sm text-slate-600 mt-1">All network communications are secured using TLS 1.3 / HTTPS encryption protocols.</p>
              </div>
              <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200">
                <h3 className="font-bold text-slate-900 text-sm">At-Rest Encryption</h3>
                <p className="text-xs sm:text-sm text-slate-600 mt-1">Sensitive databases and user credentials are encrypted with AES-256 and salted bcrypt hashing.</p>
              </div>
            </div>
          </section>

          {/* Section 5: Third-Party Sharing & Advertising */}
          <section className="space-y-3">
            <h2 className="text-xl font-bold text-slate-900 flex items-center gap-2">
              <FileText className="w-5 h-5 text-sky-600" />
              <span>5. Third-Party Sharing &amp; No-Advertising Guarantee</span>
            </h2>
            <p className="text-sm sm:text-base text-slate-600 leading-relaxed">
              <strong>We do NOT sell, rent, monetize, or trade patient or clinical data to any advertisers, data brokers, or third parties under any circumstances.</strong>
            </p>
            <p className="text-sm sm:text-base text-slate-600 leading-relaxed">
              Data is only exchanged with authorized healthcare integrations (such as verified ABDM gateways or hospital-selected SMS/WhatsApp notification channels) under explicit hospital administration instructions.
            </p>
          </section>

          {/* Section 6: Children's Privacy */}
          <section className="space-y-3">
            <h2 className="text-xl font-bold text-slate-900">6. Children&apos;s Privacy</h2>
            <p className="text-sm sm:text-base text-slate-600 leading-relaxed">
              Our service is intended for healthcare institutions and medical professionals. Paediatric patient records are created and managed strictly under the supervision and lawful consent of parents or legal guardians by qualified healthcare practitioners.
            </p>
          </section>

          {/* Section 7: User Rights and Data Deletion */}
          <section className="space-y-3">
            <h2 className="text-xl font-bold text-slate-900">7. Your Rights &amp; Data Deletion Requests</h2>
            <p className="text-sm sm:text-base text-slate-600 leading-relaxed">
              Users and clinical administrators have the right to inspect, update, or request the deletion of their accounts and associated personal data, subject to statutory healthcare record retention laws.
            </p>
            <p className="text-sm sm:text-base text-slate-600 leading-relaxed">
              To request account or data removal, please contact our Data Protection Officer at <a href="mailto:admin.anan.hms@gmail.com" className="text-sky-600 font-bold hover:underline">admin.anan.hms@gmail.com</a>.
            </p>
          </section>

          {/* Section 8: Contact Information */}
          <section className="border-t border-slate-200 pt-6 space-y-2">
            <h2 className="text-xl font-bold text-slate-900">8. Contact Information</h2>
            <p className="text-sm sm:text-base text-slate-600 leading-relaxed">
              If you have any questions, regulatory inquiries, or feedback regarding this Privacy Policy, please reach out to us:
            </p>
            <div className="p-4 rounded-2xl bg-sky-50 border border-sky-200 text-sm text-slate-800 space-y-1">
              <p><strong>Organization:</strong> Anan Healthcare Technologies</p>
              <p><strong>Email:</strong> <a href="mailto:admin.anan.hms@gmail.com" className="text-sky-700 underline font-medium">admin.anan.hms@gmail.com</a></p>
              <p><strong>Direct Hotline:</strong> <a href="tel:+918828056288" className="text-sky-700 underline font-medium">+91 88280 56288</a></p>
              <p><strong>Website:</strong> <a href="https://anan-hms.vercel.app" target="_blank" rel="noopener noreferrer" className="text-sky-700 underline font-medium">https://anan-hms.vercel.app</a></p>
            </div>
          </section>
        </div>
      </main>
    </div>
  );
}

