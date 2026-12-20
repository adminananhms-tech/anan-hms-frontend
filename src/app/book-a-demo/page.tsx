/**
 * File: src/app/book-a-demo/page.tsx
 *
 * Purpose:
 * Dedicated, high-converting "Book a Demo" page for Anan HMS modeled after modern
 * enterprise health-tech booking experiences (clean 2-column split with walkthrough
 * expectations, module selector, deployment options, and frictionless scheduling form).
 *
 * Why this file exists:
 * Separating demo scheduling from a crowded popup modal into a dedicated `/book-a-demo`
 * route gives prospective hospital directors, medical superintendents, and clinic owners
 * clear context on what their 30-minute personalized session covers while keeping the
 * main landing page clean and uncluttered.
 *
 * Important:
 * - Submits directly to `POST /api/book-demo` (AWS SES transactional email pipeline).
 * - Uses the standardized Classic Medical White & Light Blue (`sky-*` / `slate-*`) palette.
 *
 * Related features:
 * - Demo booking API (/api/book-demo)
 * - Main landing page (/hospital-management-software and /)
 */

"use client";

import React, { useState } from "react";
import Link from "next/link";
import {
  HeartPulse,
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  Clock,
  ShieldCheck,
  Cloud,
  Server,
  Calendar,
  Mail,
  Sparkles,
  Loader2,
  AlertCircle,
  Building2,
  Stethoscope,
} from "lucide-react";

const MODULE_OPTIONS = [
  "Smart OPD & Queue",
  "IPD & ICU Bed Matrix",
  "Modular OT Scheduling",
  "LIS Lab & Analyzers",
  "Pharmacy ERP & FEFO",
  "Billing & Cashless TPA",
  "ABDM M1–M3 Health ID",
  "Multi-Clinic Command HQ",
];

const FACILITY_TYPES = [
  "Polyclinic / OPD Center",
  "10–30 Bed Nursing Home",
  "31–100 Bed Multispecialty",
  "100+ Bed Hospital",
  "Diagnostic & Pathology Lab",
];

const TIME_SLOTS = [
  "10:00 AM – 12:00 PM IST",
  "12:00 PM – 03:00 PM IST",
  "03:00 PM – 06:00 PM IST",
  "06:00 PM – 08:00 PM IST",
];

/**
 * Function: BookDemoPage
 *
 * Why:
 * Renders the dedicated `/book-a-demo` page with a spacious 2-column layout:
 * session agenda & deployment overview on the left, interactive scheduling form on the right.
 *
 * Business rule:
 * Requires fullName, email, phone, and hospitalName before dispatching to `/api/book-demo`.
 *
 * Side effects / Dependencies:
 * Posts JSON payload to `/api/book-demo` and renders confirmation state upon 200 OK.
 */
export default function BookDemoPage() {
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [hospitalName, setHospitalName] = useState("");
  const [city, setCity] = useState("");
  const [facilityType, setFacilityType] = useState(FACILITY_TYPES[1]);
  const [doctorsCount, setDoctorsCount] = useState("5–15 Doctors");
  const [preferredDate, setPreferredDate] = useState("");
  const [preferredTime, setPreferredTime] = useState(TIME_SLOTS[0]);
  const [selectedModules, setSelectedModules] = useState<string[]>([
    "Smart OPD & Queue",
    "Billing & Cashless TPA",
  ]);
  const [notes, setNotes] = useState("");

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isSuccess, setIsSuccess] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  /**
   * Function: toggleModule
   * Adds or removes a clinical module from the prospect's demo walkthrough checklist.
   */
  const toggleModule = (mod: string) => {
    setSelectedModules((prev) =>
      prev.includes(mod) ? prev.filter((item) => item !== mod) : [...prev, mod]
    );
  };

  /**
   * Function: handleSubmit
   * Validates required fields and submits the demo booking payload to `/api/book-demo`.
   */
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);

    if (!fullName.trim() || !email.trim() || !phone.trim() || !hospitalName.trim()) {
      setErrorMessage("Please fill in your name, email, phone number, and hospital/clinic name.");
      return;
    }

    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(email.trim())) {
      setErrorMessage("Please enter a valid work email address.");
      return;
    }

    const phoneDigits = phone.replace(/\D/g, "");
    if (phoneDigits.length < 10 || phoneDigits.length > 15) {
      setErrorMessage("Please enter a valid 10-digit phone or WhatsApp number.");
      return;
    }

    setIsSubmitting(true);
    try {
      const res = await fetch("/api/book-demo", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          fullName: fullName.trim(),
          email: email.trim(),
          phone: phone.trim(),
          hospitalName: hospitalName.trim(),
          city: city.trim() || "India",
          bedsCount: facilityType,
          facilityType,
          doctorsCount,
          preferredDate,
          preferredTime,
          modules: selectedModules,
          notes: notes.trim(),
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "Unable to schedule demo right now. Please try again.");
      }

      setIsSuccess(true);
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "Something went wrong. Please try again.";
      setErrorMessage(msg);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 font-sans overflow-x-hidden">
      {/* Clean Minimal Top Bar */}
      <header className="sticky top-0 z-40 bg-white/95 backdrop-blur-md border-b border-slate-200/80">
        <div className="mx-auto max-w-7xl px-4 sm:px-8 py-3.5 sm:py-4 flex items-center justify-between gap-3">
          <Link href="/" className="flex items-center gap-2 group shrink-0">
            <div className="w-8 h-8 sm:w-9 sm:h-9 rounded-xl bg-gradient-to-tr from-sky-600 to-sky-400 flex items-center justify-center text-white shadow-sm group-hover:scale-105 transition-transform">
              <HeartPulse className="w-4 h-4 sm:w-5 sm:h-5" />
            </div>
            <span className="text-base sm:text-lg font-black tracking-tight text-slate-900">
              Anan<span className="text-sky-600">HMS</span>
            </span>
          </Link>

          <div className="flex items-center gap-2.5 sm:gap-4 shrink-0">
            <Link
              href="/"
              className="inline-flex items-center gap-1.5 text-xs sm:text-sm font-semibold text-slate-600 hover:text-sky-600 transition-colors"
            >
              <ArrowLeft className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
              <span className="hidden sm:inline">Back to Home</span>
              <span className="sm:hidden">Home</span>
            </Link>
            <Link
              href="/login"
              className="px-3 sm:px-4 py-1.5 sm:py-2 rounded-xl text-xs sm:text-sm font-semibold text-sky-700 bg-sky-50 hover:bg-sky-100 border border-sky-200/80 transition-colors"
            >
              Sign In
            </Link>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="mx-auto max-w-7xl px-4 sm:px-8 py-8 sm:py-12 lg:py-20">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 sm:gap-12 lg:gap-16 items-start">
          {/* LEFT COLUMN: Value Prop & Session Agenda */}
          <div className="lg:col-span-5 min-w-0 space-y-8 sm:space-y-10">
            <div className="space-y-4 sm:space-y-5">
              <div className="inline-flex items-center gap-2 rounded-full bg-sky-50 border border-sky-200 px-3 py-1.5 text-[11px] sm:text-xs font-bold text-sky-700">
                <Sparkles className="w-3.5 h-3.5 text-sky-600 shrink-0" />
                <span>30-Minute Personalized Walkthrough</span>
              </div>

              <h1 className="text-2xl sm:text-4xl lg:text-5xl font-extrabold tracking-tight text-slate-900 leading-[1.15]">
                See Anan HMS built around{" "}
                <span className="text-sky-600">your hospital workflow.</span>
              </h1>

              <p className="text-sm sm:text-base lg:text-lg text-slate-600 leading-relaxed">
                No generic slide decks. Our healthcare solutions specialist will configure a live
                walkthrough tailored to your OPD volume, bed count, lab integrations, and billing setup.
              </p>

              {/* Mobile-only quick jump to form so mweb users reach the booking form in 1 tap */}
              <div className="pt-1 lg:hidden">
                <a
                  href="#demo-form"
                  className="inline-flex w-full sm:w-auto items-center justify-center gap-2 px-5 py-3 rounded-xl bg-sky-600 hover:bg-sky-700 text-white text-sm font-bold shadow-md shadow-sky-600/20 transition-colors"
                >
                  <span>Book Your Demo Slot</span>
                  <ArrowRight className="w-4 h-4" />
                </a>
              </div>
            </div>

            {/* What Happens in the Session */}
            <div className="space-y-5">
              <h2 className="text-xs font-bold uppercase tracking-widest text-slate-400">
                What to expect in your session
              </h2>

              <div className="space-y-4">
                <div className="flex items-start gap-4 p-4 rounded-2xl bg-white border border-slate-200/80 shadow-xs">
                  <div className="w-10 h-10 rounded-xl bg-sky-50 border border-sky-100 flex items-center justify-center text-sky-600 shrink-0">
                    <Stethoscope className="w-5 h-5" />
                  </div>
                  <div>
                    <h3 className="text-sm font-bold text-slate-900">1. Custom Workflow Mapping</h3>
                    <p className="text-sm text-slate-600 mt-1 leading-relaxed">
                      We walk through your exact OPD intake, doctor consultation templates, and IPD ward flow.
                    </p>
                  </div>
                </div>

                <div className="flex items-start gap-4 p-4 rounded-2xl bg-white border border-slate-200/80 shadow-xs">
                  <div className="w-10 h-10 rounded-xl bg-sky-50 border border-sky-100 flex items-center justify-center text-sky-600 shrink-0">
                    <Building2 className="w-5 h-5" />
                  </div>
                  <div>
                    <h3 className="text-sm font-bold text-slate-900">2. Live Module Preview</h3>
                    <p className="text-sm text-slate-600 mt-1 leading-relaxed">
                      Test smart queues, LIS diagnostics, pharmacy FEFO stock, and GST/TPA billing live.
                    </p>
                  </div>
                </div>

                <div className="flex items-start gap-4 p-4 rounded-2xl bg-white border border-slate-200/80 shadow-xs">
                  <div className="w-10 h-10 rounded-xl bg-sky-50 border border-sky-100 flex items-center justify-center text-sky-600 shrink-0">
                    <Clock className="w-5 h-5" />
                  </div>
                  <div>
                    <h3 className="text-sm font-bold text-slate-900">3. 48-Hour Rollout & Pricing</h3>
                    <p className="text-sm text-slate-600 mt-1 leading-relaxed">
                      Get a clear data migration timeline and flat facility pricing with zero per-user fees.
                    </p>
                  </div>
                </div>
              </div>
            </div>

            {/* Deployment & Compliance Highlights */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="p-4 rounded-2xl bg-white border border-slate-200/80 space-y-1.5">
                <Cloud className="w-5 h-5 text-sky-600" />
                <p className="text-sm font-bold text-slate-900">Cloud SaaS</p>
                <p className="text-xs text-slate-500">Instant launch, zero server hardware needed</p>
              </div>
              <div className="p-4 rounded-2xl bg-white border border-slate-200/80 space-y-1.5">
                <Server className="w-5 h-5 text-sky-600" />
                <p className="text-sm font-bold text-slate-900">Dedicated Private</p>
                <p className="text-xs text-slate-500">Isolated DB &amp; ABDM / NABH compliance</p>
              </div>
            </div>

            {/* Direct Contact */}
            <div className="pt-4 border-t border-slate-200/80 flex flex-wrap items-center gap-4 sm:gap-6 text-xs text-slate-500">
              <div className="flex items-center gap-2 min-w-0">
                <Mail className="w-4 h-4 text-sky-600 shrink-0" />
                <span className="font-medium text-slate-700 truncate">admin.anan.hms@gmail.com</span>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <ShieldCheck className="w-4 h-4 text-emerald-600 shrink-0" />
                <span className="font-medium text-slate-700">Response within 2 hours</span>
              </div>
            </div>
          </div>

          {/* RIGHT COLUMN: Booking Form Card */}
          <div id="demo-form" className="lg:col-span-7 min-w-0 scroll-mt-24">
            <div className="bg-white border border-slate-200/90 rounded-2xl sm:rounded-3xl shadow-xl shadow-slate-900/5 p-5 sm:p-8 lg:p-10">
              {isSuccess ? (
                <div className="py-10 text-center space-y-5">
                  <div className="w-16 h-16 rounded-2xl bg-emerald-50 border border-emerald-200 text-emerald-600 flex items-center justify-center mx-auto">
                    <CheckCircle2 className="w-9 h-9" />
                  </div>
                  <div className="space-y-2 max-w-md mx-auto">
                    <h2 className="text-2xl font-extrabold text-slate-900">
                      Demo Request Confirmed!
                    </h2>
                    <p className="text-sm text-slate-600 leading-relaxed">
                      Thank you, <span className="font-semibold text-slate-900">{fullName}</span>.
                      Our team has received your request for{" "}
                      <span className="font-semibold text-slate-900">{hospitalName}</span> and will
                      reach out to <span className="font-semibold text-sky-700">{email}</span> shortly.
                    </p>
                  </div>
                  <div className="pt-4 flex flex-wrap items-center justify-center gap-3">
                    <Link
                      href="/"
                      className="px-6 py-3 rounded-xl bg-sky-600 hover:bg-sky-700 text-white text-sm font-bold transition-colors"
                    >
                      Return to Homepage
                    </Link>
                    <button
                      type="button"
                      onClick={() => {
                        setIsSuccess(false);
                        setNotes("");
                      }}
                      className="px-6 py-3 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-sm font-semibold transition-colors"
                    >
                      Book Another Session
                    </button>
                  </div>
                </div>
              ) : (
                <form onSubmit={handleSubmit} className="space-y-6">
                  <div className="space-y-1 pb-2 border-b border-slate-100">
                    <h2 className="text-xl font-extrabold text-slate-900">
                      Schedule Your Live Demo
                    </h2>
                    <p className="text-xs text-slate-500">
                      Fill in your facility details and pick the modules you want to see.
                    </p>
                  </div>

                  {errorMessage && (
                    <div className="p-3.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs font-medium flex items-center gap-2.5">
                      <AlertCircle className="w-4 h-4 shrink-0" />
                      <span>{errorMessage}</span>
                    </div>
                  )}

                  {/* Row 1: Name & Email */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div className="space-y-1.5">
                      <label className="text-xs font-semibold text-slate-700">
                        Full Name <span className="text-rose-500">*</span>
                      </label>
                      <input
                        type="text"
                        required
                        placeholder="Dr. Rajesh Sharma"
                        value={fullName}
                        onChange={(e) => setFullName(e.target.value)}
                        className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-slate-50/50 focus:bg-white focus:border-sky-500 focus:ring-2 focus:ring-sky-500/15 text-sm text-slate-900 outline-none transition-all"
                      />
                    </div>
                    <div className="space-y-1.5">
                      <label className="text-xs font-semibold text-slate-700">
                        Work Email <span className="text-rose-500">*</span>
                      </label>
                      <input
                        type="email"
                        required
                        placeholder="director@hospital.com"
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-slate-50/50 focus:bg-white focus:border-sky-500 focus:ring-2 focus:ring-sky-500/15 text-sm text-slate-900 outline-none transition-all"
                      />
                    </div>
                  </div>

                  {/* Row 2: Phone & Hospital Name */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div className="space-y-1.5">
                      <label className="text-xs font-semibold text-slate-700">
                        Phone / WhatsApp <span className="text-rose-500">*</span>
                      </label>
                      <input
                        type="tel"
                        required
                        placeholder="+91 98765 43210"
                        value={phone}
                        onChange={(e) => setPhone(e.target.value)}
                        className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-slate-50/50 focus:bg-white focus:border-sky-500 focus:ring-2 focus:ring-sky-500/15 text-sm text-slate-900 outline-none transition-all"
                      />
                    </div>
                    <div className="space-y-1.5">
                      <label className="text-xs font-semibold text-slate-700">
                        Hospital / Clinic Name <span className="text-rose-500">*</span>
                      </label>
                      <input
                        type="text"
                        required
                        placeholder="Apex Multispecialty Hospital"
                        value={hospitalName}
                        onChange={(e) => setHospitalName(e.target.value)}
                        className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-slate-50/50 focus:bg-white focus:border-sky-500 focus:ring-2 focus:ring-sky-500/15 text-sm text-slate-900 outline-none transition-all"
                      />
                    </div>
                  </div>

                  {/* Row 3: City, Facility Size, Doctors */}
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                    <div className="space-y-1.5">
                      <label className="text-xs font-semibold text-slate-700">City</label>
                      <input
                        type="text"
                        placeholder="e.g. Pune, Delhi"
                        value={city}
                        onChange={(e) => setCity(e.target.value)}
                        className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-slate-50/50 focus:bg-white focus:border-sky-500 focus:ring-2 focus:ring-sky-500/15 text-sm text-slate-900 outline-none transition-all"
                      />
                    </div>
                    <div className="space-y-1.5">
                      <label className="text-xs font-semibold text-slate-700">Facility Type</label>
                      <select
                        value={facilityType}
                        onChange={(e) => setFacilityType(e.target.value)}
                        className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-slate-50/50 focus:bg-white focus:border-sky-500 text-sm text-slate-900 outline-none transition-all"
                      >
                        {FACILITY_TYPES.map((t) => (
                          <option key={t} value={t}>
                            {t}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div className="space-y-1.5">
                      <label className="text-xs font-semibold text-slate-700">Doctors Count</label>
                      <select
                        value={doctorsCount}
                        onChange={(e) => setDoctorsCount(e.target.value)}
                        className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-slate-50/50 focus:bg-white focus:border-sky-500 text-sm text-slate-900 outline-none transition-all"
                      >
                        <option value="1–4 Doctors">1–4 Doctors</option>
                        <option value="5–15 Doctors">5–15 Doctors</option>
                        <option value="16–40 Doctors">16–40 Doctors</option>
                        <option value="40+ Doctors">40+ Doctors</option>
                      </select>
                    </div>
                  </div>

                  {/* Row 4: Preferred Date & Time */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div className="space-y-1.5">
                      <label className="text-xs font-semibold text-slate-700 flex items-center gap-1.5">
                        <Calendar className="w-3.5 h-3.5 text-sky-600" />
                        <span>Preferred Date</span>
                      </label>
                      <input
                        type="date"
                        min={new Date().toISOString().split("T")[0]}
                        value={preferredDate}
                        onChange={(e) => setPreferredDate(e.target.value)}
                        className="w-full min-w-0 px-3.5 py-2.5 rounded-xl border border-slate-200 bg-slate-50/50 focus:bg-white focus:border-sky-500 text-sm text-slate-900 outline-none transition-all"
                      />
                    </div>
                    <div className="space-y-1.5">
                      <label className="text-xs font-semibold text-slate-700 flex items-center gap-1.5">
                        <Clock className="w-3.5 h-3.5 text-sky-600" />
                        <span>Preferred Time Slot</span>
                      </label>
                      <select
                        value={preferredTime}
                        onChange={(e) => setPreferredTime(e.target.value)}
                        className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-slate-50/50 focus:bg-white focus:border-sky-500 text-sm text-slate-900 outline-none transition-all"
                      >
                        {TIME_SLOTS.map((slot) => (
                          <option key={slot} value={slot}>
                            {slot}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>

                  {/* Modules of Interest */}
                  <div className="space-y-2.5">
                    <label className="text-xs font-semibold text-slate-700 block">
                      Modules You Want to Preview
                    </label>
                    <div className="flex flex-wrap gap-2">
                      {MODULE_OPTIONS.map((mod) => {
                        const active = selectedModules.includes(mod);
                        return (
                          <button
                            key={mod}
                            type="button"
                            onClick={() => toggleModule(mod)}
                            className={`px-3 py-1.5 rounded-lg text-xs font-semibold border transition-all ${
                              active
                                ? "bg-sky-50 border-sky-500 text-sky-700 shadow-xs"
                                : "bg-white border-slate-200 text-slate-600 hover:border-slate-300"
                            }`}
                          >
                            {active ? "✓ " : ""}
                            {mod}
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {/* Notes */}
                  <div className="space-y-1.5">
                    <label className="text-xs font-semibold text-slate-700">
                      Specific Workflow or Migration Notes (Optional)
                    </label>
                    <textarea
                      rows={2}
                      placeholder="Tell us about your current software or specific priorities..."
                      value={notes}
                      onChange={(e) => setNotes(e.target.value)}
                      className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-slate-50/50 focus:bg-white focus:border-sky-500 focus:ring-2 focus:ring-sky-500/15 text-sm text-slate-900 outline-none transition-all resize-none"
                    />
                  </div>

                  <button
                    type="submit"
                    disabled={isSubmitting}
                    className="w-full py-3.5 px-6 rounded-xl bg-sky-600 hover:bg-sky-700 text-white font-bold text-sm sm:text-base shadow-lg shadow-sky-600/20 flex items-center justify-center gap-2 transition-all disabled:opacity-60"
                  >
                    {isSubmitting ? (
                      <>
                        <Loader2 className="w-4 h-4 animate-spin" />
                        <span>Scheduling Demo...</span>
                      </>
                    ) : (
                      <>
                        <span>Schedule My 1-on-1 Demo</span>
                        <ArrowRight className="w-4 h-4" />
                      </>
                    )}
                  </button>
                </form>
              )}
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}
