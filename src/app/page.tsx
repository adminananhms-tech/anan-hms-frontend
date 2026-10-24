/**
 * File: page.tsx (Public Flagship Home Page)
 *
 * Purpose:
 * Flagship public landing and marketing homepage for Anan HMS.
 * Showcases the complete clinical SaaS ecosystem, including Hospital Management (HIS),
 * Laboratory Information System (LIMS), Pharmacy ERP, Clinic & Polyclinic workflows,
 * Inpatient (IPD) Bed matrices, ABDM & HIPAA compliance, and live interactive feature previews.
 *
 * Why this file exists:
 * Previously, the root route (`/`) only performed a silent redirect to `/login` or `/dashboard`,
 * leaving the platform without an authoritative, high-converting product home page.
 * Healthcare buyers, hospital administrators, doctors, and clinic managers require a
 * modern, posh, trustworthy presentation of the software's capabilities, certifications,
 * ROI calculator, customer proof, and 1-click live demo scheduling (modeled after leading
 * enterprise solutions like MocDoc).
 *
 * Important:
 * - Checks client authentication gracefully: if a doctor/user is logged in, displays a
 *   prominent "Return to Dashboard" action banner and direct dashboard shortcut.
 * - Visitors can explore solutions, test ROI calculations, view live mockups, and schedule a demo.
 * - Fully responsive with high-performance CSS glassmorphism and mobile optimization.
 *
 * Related features:
 * AuthContext, DashboardPage, LoginPage, RegisterPage, QueuePage, IPDPage, LabPage.
 */

"use client";

import React, { useState, useId } from "react";
import Link from "next/link";
import Image from "next/image";
import { useRouter } from "next/navigation";
import { useAuth } from "@/context/AuthContext";
import {
  Activity,
  ShieldCheck,
  CheckCircle2,
  Users,
  CreditCard,
  FlaskConical,
  Bed,
  FileText,
  Sparkles,
  ArrowRight,
  ChevronRight,
  Star,
  Clock,
  Laptop,
  Building2,
  Stethoscope,
  Lock,
  X,
  Check,
  Layers,
  HeartPulse,
  Database,
  Share2,
  Zap,
} from "lucide-react";

/**
 * Interface: DemoFormState
 * Form state model for the interactive live demo booking modal.
 */
interface DemoFormState {
  fullName: string;
  email: string;
  phone: string;
  facilityType: string;
  doctorsCount: string;
  primaryModule: string;
}

/**
 * Function: RootHomePage
 *
 * Why:
 * Serves as the primary public entry point and brand storefront for Anan HMS.
 *
 * Business rule:
 * Displays product solutions, live interactive tabs, ROI calculator, compliance badges,
 * customer wall of love, and demo request pipeline. Authenticated sessions receive a
 * seamless 1-click return to their clinical workspace.
 *
 * Important / Constraints:
 * - Must not block unauthenticated users from browsing solutions.
 * - Demo booking modal handles client-side validation and confirmation feedback.
 */
export default function RootHomePage() {
  const router = useRouter();
  const { isAuthenticated, user, clinic } = useAuth();
  const formId = useId();

  // Interactive Demo Modal State
  const [isDemoModalOpen, setIsDemoModalOpen] = useState(false);
  const [demoSubmitted, setDemoSubmitted] = useState(false);
  const [demoForm, setDemoForm] = useState<DemoFormState>({
    fullName: "",
    email: "",
    phone: "",
    facilityType: "Clinic / Polyclinic",
    doctorsCount: "1 - 5 Doctors",
    primaryModule: "Complete Integrated Suite",
  });

  // Interactive Product Showcase Active Tab
  const [activeTab, setActiveTab] = useState<
    "clinic" | "hospital" | "lab" | "pharmacy" | "billing"
  >("clinic");

  // Interactive ROI Calculator State
  const [calcDoctors, setCalcDoctors] = useState(6);
  const [calcPatientsPerDay, setCalcPatientsPerDay] = useState(120);

  // Derived ROI calculations
  const hoursSavedPerWeek = Math.round(calcDoctors * 3.8 + calcPatientsPerDay * 0.08);
  const revenueLeakPrevented = Math.round(
    calcPatientsPerDay * 30 * 45 + calcDoctors * 6500
  );
  const waitTimeReduction = Math.min(52, Math.round(28 + calcDoctors * 1.5));

  // Demo form submission loading state
  const [isDemoSubmitting, setIsDemoSubmitting] = useState(false);
  const [demoError, setDemoError] = useState<string | null>(null);

  // Handle demo form submission via AWS SES SMTP
  const handleDemoSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setDemoError(null);
    if (!demoForm.fullName || !demoForm.email || !demoForm.phone) {
      return;
    }
    try {
      setIsDemoSubmitting(true);
      const res = await fetch("/api/book-demo", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          fullName: demoForm.fullName,
          email: demoForm.email,
          phone: demoForm.phone,
          hospitalName: demoForm.facilityType,
          facilityType: demoForm.facilityType,
          doctorsCount: demoForm.doctorsCount,
          modules: [demoForm.primaryModule],
          bedsCount: demoForm.facilityType.includes("Hospital") ? "50 - 150 beds" : "10 - 50 beds",
          city: "India",
        }),
      });

      if (!res.ok) {
        const errData = await res.json();
        throw new Error(errData.error || "Failed to submit demo.");
      }

      setDemoSubmitted(true);
    } catch (err: unknown) {
      const errMsg = err instanceof Error ? err.message : "Failed to schedule demo. Please try again.";
      console.error("Homepage demo booking error:", err);
      setDemoError(errMsg);
    } finally {
      setIsDemoSubmitting(false);
    }
  };

  const resetDemoModal = () => {
    setIsDemoModalOpen(false);
    setDemoSubmitted(false);
    setDemoError(null);
    setDemoForm({
      fullName: "",
      email: "",
      phone: "",
      facilityType: "Clinic / Polyclinic",
      doctorsCount: "1 - 5 Doctors",
      primaryModule: "Complete Integrated Suite",
    });
  };

  return (
    <div className="min-h-screen bg-[#080B11] text-slate-100 flex flex-col font-sans selection:bg-cyan-500 selection:text-white">
      {/* 1. TOP GLOBAL NAVIGATION HEADER */}
      <header className="sticky top-0 z-50 posh-glass border-b border-slate-800/80 transition-all duration-300">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-20 flex items-center justify-between">
          {/* Brand Logo */}
          <Link href="/" className="flex items-center gap-3 group">
            <div className="w-11 h-11 rounded-2xl bg-gradient-to-tr from-cyan-500 via-teal-400 to-emerald-400 p-[1.5px] shadow-lg shadow-cyan-500/20 group-hover:scale-105 transition-transform duration-300">
              <div className="w-full h-full bg-[#080B11] rounded-[14px] flex items-center justify-center">
                <HeartPulse className="w-6 h-6 text-cyan-400 animate-pulse" />
              </div>
            </div>
            <div className="flex flex-col">
              <span className="text-xl font-extrabold tracking-tight text-white flex items-center gap-1.5">
                Anan<span className="text-cyan-400">HMS</span>
                <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-cyan-400/10 text-cyan-400 border border-cyan-400/30 uppercase tracking-wider">
                  Cloud
                </span>
              </span>
              <span className="text-[11px] text-slate-400 font-medium hidden sm:inline">
                Intelligent Healthcare Operating System
              </span>
            </div>
          </Link>

          {/* Desktop Navigation Links */}
          <nav className="hidden lg:flex items-center gap-7 text-sm font-semibold text-slate-300">
            <Link
              href="/hospital-management-software"
              className="text-amber-400 hover:text-amber-300 font-extrabold flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-amber-400/10 border border-amber-400/30 transition-all hover:bg-amber-400/20"
            >
              <span>Hospital OS</span>
              <span className="text-[10px] bg-amber-400 text-slate-950 font-black px-1.5 py-0.2 rounded-full uppercase">
                New
              </span>
            </Link>
            <a href="#solutions" className="hover:text-cyan-400 transition-colors flex items-center gap-1">
              Solutions
            </a>
            <a href="#features" className="hover:text-cyan-400 transition-colors">
              Platform Features
            </a>
            <a href="#preview" className="hover:text-cyan-400 transition-colors">
              Live Preview
            </a>
            <a href="#roi-calc" className="hover:text-cyan-400 transition-colors">
              ROI Calculator
            </a>
            <a href="#compliance" className="hover:text-cyan-400 transition-colors">
              ABDM & Security
            </a>
            <a href="#testimonials" className="hover:text-cyan-400 transition-colors">
              Wall of Love
            </a>
          </nav>

          {/* Top Action CTAs */}
          <div className="flex items-center gap-3">
            {isAuthenticated ? (
              <button
                onClick={() => router.push("/dashboard")}
                className="flex items-center gap-2 px-4 py-2.5 rounded-xl bg-gradient-to-r from-cyan-500 to-emerald-500 hover:from-cyan-400 hover:to-emerald-400 text-slate-950 font-bold text-xs sm:text-sm shadow-lg shadow-cyan-500/25 transition-all hover:scale-[1.02] cursor-pointer"
              >
                <span>Dashboard</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            ) : (
              <>
                <Link
                  href="/portal"
                  className="hidden sm:inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold text-slate-400 hover:text-white transition-colors"
                >
                  <Users className="w-3.5 h-3.5 text-teal-400" />
                  <span>Patient Login</span>
                </Link>
                <Link
                  href="/login"
                  className="px-4 py-2 text-xs sm:text-sm font-bold text-slate-200 hover:text-white hover:bg-slate-800/60 rounded-xl border border-slate-700/60 transition-all"
                >
                  Doctor / Staff Sign In
                </Link>
                <button
                  onClick={() => setIsDemoModalOpen(true)}
                  className="flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-gradient-to-r from-cyan-500 to-teal-400 hover:from-cyan-400 hover:to-teal-300 text-slate-950 font-extrabold text-xs sm:text-sm shadow-lg shadow-cyan-500/25 transition-all hover:scale-[1.02] cursor-pointer"
                >
                  <Sparkles className="w-4 h-4 text-slate-950" />
                  <span>Book Demo</span>
                </button>
              </>
            )}
          </div>
        </div>
      </header>

      {/* Authenticated Quick Notification Bar (If user already has an active session) */}
      {isAuthenticated && (
        <div className="bg-gradient-to-r from-cyan-950/70 via-slate-900 to-slate-900 border-b border-cyan-500/30 py-2.5 px-4">
          <div className="max-w-7xl mx-auto flex items-center justify-between text-xs sm:text-sm">
            <div className="flex items-center gap-2">
              <span className="w-2 h-2 rounded-full bg-emerald-400 animate-ping" />
              <span className="text-slate-300">
                Logged in as <strong className="text-white">{user?.firstName} {user?.lastName}</strong> ({clinic?.name || "Apex Medical Center"})
              </span>
            </div>
            <Link
              href="/dashboard"
              className="text-cyan-400 font-bold hover:underline flex items-center gap-1"
            >
              Launch Clinical Console <ChevronRight className="w-3.5 h-3.5" />
            </Link>
          </div>
        </div>
      )}

      {/* 2. HERO SECTION */}
      <section className="relative pt-16 pb-20 md:pt-24 md:pb-28 overflow-hidden posh-hero-radial posh-grid-pattern">
        {/* Glow Spheres */}
        <div className="absolute top-1/4 left-1/2 -translate-x-1/2 w-[700px] h-[350px] bg-cyan-500/10 rounded-full blur-3xl pointer-events-none" />
        <div className="absolute top-1/3 right-10 w-[400px] h-[300px] bg-emerald-500/10 rounded-full blur-3xl pointer-events-none" />

        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 relative z-10">
          <div className="text-center max-w-4xl mx-auto space-y-6">
            {/* Accreditation Badge */}
            <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-slate-900/90 border border-cyan-500/30 text-cyan-300 text-xs font-semibold shadow-inner backdrop-blur-md">
              <span className="w-2 h-2 rounded-full bg-cyan-400 animate-pulse" />
              <span>Ayushman Bharat (ABDM M1-M3) &amp; HIPAA Certified Healthcare Cloud</span>
              <span className="text-slate-500">•</span>
              <span className="text-emerald-400 font-bold">100% Cloud Native</span>
            </div>

            {/* Headline */}
            <h1 className="text-4xl sm:text-6xl lg:text-7xl font-black tracking-tight text-white leading-[1.1]">
              One-Stop{" "}
              <span className="text-transparent bg-clip-text bg-gradient-to-r from-cyan-400 via-teal-300 to-emerald-400">
                Digital Healthcare
              </span>{" "}
              Operating System
            </h1>

            {/* Animated EKG SVG Waveform */}
            <div className="flex items-center justify-center py-1">
              <svg
                width="220"
                height="44"
                viewBox="0 0 220 44"
                fill="none"
                xmlns="http://www.w3.org/2000/svg"
                className="text-cyan-400/90 drop-shadow-[0_0_10px_rgba(6,182,212,0.5)]"
              >
                <polyline
                  className="animate-ekg"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2.5"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  points="2,22 45,22 55,8 65,36 75,18 85,26 95,22 130,22 140,5 150,40 160,16 170,28 180,22 218,22"
                />
              </svg>
            </div>

            {/* Subheading */}
            <p className="text-lg sm:text-xl text-slate-300 max-w-2xl mx-auto leading-relaxed">
              Empowering healthcare facilities with a unified platform for OPD queue management,
              inpatient (IPD) bed allocation, pathology laboratory analyzers, automated pharmacy billing,
              and insurance claims.
            </p>

            {/* Hero Action CTA Buttons */}
            <div className="flex flex-wrap items-center justify-center gap-4 pt-4">
              <button
                onClick={() => setIsDemoModalOpen(true)}
                className="px-7 py-4 rounded-2xl bg-gradient-to-r from-cyan-500 to-teal-400 hover:from-cyan-400 hover:to-teal-300 text-slate-950 font-black text-sm sm:text-base shadow-xl shadow-cyan-500/30 transition-all hover:scale-105 flex items-center gap-2.5 cursor-pointer"
              >
                <Sparkles className="w-5 h-5 text-slate-950" />
                <span>Book a 1-on-1 Live Demo</span>
              </button>

              <Link
                href="/login"
                className="px-7 py-4 rounded-2xl bg-slate-900/90 hover:bg-slate-800 text-white font-bold text-sm sm:text-base border border-slate-700/80 transition-all hover:scale-105 flex items-center gap-2 shadow-lg backdrop-blur-md"
              >
                <span>Launch Clinical Sandbox</span>
                <ChevronRight className="w-4 h-4 text-cyan-400" />
              </Link>
            </div>

            {/* Key Trust Stats Pill Bar */}
            <div className="pt-10 grid grid-cols-2 md:grid-cols-4 gap-4 max-w-4xl mx-auto">
              <div className="p-4 rounded-2xl bg-slate-900/60 border border-slate-800/80 backdrop-blur-md">
                <div className="text-2xl sm:text-3xl font-black text-white">1,800+</div>
                <div className="text-xs text-slate-400 font-medium">Healthcare Facilities</div>
              </div>
              <div className="p-4 rounded-2xl bg-slate-900/60 border border-slate-800/80 backdrop-blur-md">
                <div className="text-2xl sm:text-3xl font-black text-cyan-400">15M+</div>
                <div className="text-xs text-slate-400 font-medium">Patient Records Managed</div>
              </div>
              <div className="p-4 rounded-2xl bg-slate-900/60 border border-slate-800/80 backdrop-blur-md">
                <div className="text-2xl sm:text-3xl font-black text-emerald-400">99.99%</div>
                <div className="text-xs text-slate-400 font-medium">Guaranteed Cloud SLA</div>
              </div>
              <div className="p-4 rounded-2xl bg-slate-900/60 border border-slate-800/80 backdrop-blur-md">
                <div className="text-2xl sm:text-3xl font-black text-teal-400">0 Server</div>
                <div className="text-xs text-slate-400 font-medium">Hardware Footprint</div>
              </div>
            </div>
          </div>

          {/* Hero Visual Showcase Container with Interactive Mockup */}
          <div className="mt-14 relative rounded-3xl border border-slate-700/70 bg-gradient-to-b from-slate-900/90 via-[#0A0E17] to-[#080B11] p-3 sm:p-5 shadow-2xl shadow-cyan-950/40 overflow-hidden">
            {/* Specular border accent */}
            <div className="absolute top-0 left-1/4 right-1/4 h-[1px] bg-gradient-to-r from-transparent via-cyan-400 to-transparent" />

            {/* Header Browser chrome bar */}
            <div className="flex items-center justify-between pb-3 px-3 border-b border-slate-800/80 text-xs text-slate-400">
              <div className="flex items-center gap-2">
                <span className="w-3 h-3 rounded-full bg-rose-500/80" />
                <span className="w-3 h-3 rounded-full bg-amber-500/80" />
                <span className="w-3 h-3 rounded-full bg-emerald-500/80" />
                <span className="ml-2 text-slate-400 font-mono text-[11px] hidden sm:inline">
                  https://app.ananhms.cloud/dashboard
                </span>
              </div>
              <div className="flex items-center gap-3">
                <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-emerald-500/10 text-emerald-400 border border-emerald-500/30 text-[10px] font-bold">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-ping" />
                  Live Sync
                </span>
                <span className="text-slate-400 font-semibold text-[11px]">ABDM Compliant Gateway</span>
              </div>
            </div>

            {/* Hero Image Showcase */}
            <div className="relative mt-3 rounded-2xl overflow-hidden border border-slate-800 aspect-[16/9] max-h-[560px]">
              <Image
                src="/hero-command-center.jpg"
                alt="Anan HMS Medical Command Center"
                fill
                priority
                className="object-cover object-center"
              />

              {/* Floating Live Badge Overlays */}
              <div className="absolute top-4 left-4 sm:top-6 sm:left-6 animate-float p-3 sm:p-4 rounded-2xl bg-slate-900/85 border border-cyan-500/40 backdrop-blur-md shadow-xl max-w-[260px] sm:max-w-xs">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-xl bg-cyan-500/20 border border-cyan-400/40 flex items-center justify-center text-cyan-400 font-bold flex-shrink-0">
                    <Stethoscope className="w-5 h-5" />
                  </div>
                  <div>
                    <div className="text-[11px] text-cyan-400 font-bold uppercase tracking-wider">
                      OPD Consultation Active
                    </div>
                    <div className="text-xs sm:text-sm font-extrabold text-white">
                      Dr. Eleanor Vance, MD
                    </div>
                    <div className="text-[11px] text-slate-400">Cardiology • Room 302</div>
                  </div>
                </div>
              </div>

              <div className="absolute bottom-4 right-4 sm:bottom-6 sm:right-6 animate-float-delayed p-3 sm:p-4 rounded-2xl bg-slate-900/85 border border-emerald-500/40 backdrop-blur-md shadow-xl max-w-[280px]">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-xl bg-emerald-500/20 border border-emerald-400/40 flex items-center justify-center text-emerald-400 font-bold flex-shrink-0">
                    <CheckCircle2 className="w-5 h-5" />
                  </div>
                  <div>
                    <div className="text-[11px] text-emerald-400 font-bold uppercase tracking-wider">
                      LIMS Analyzer Sync
                    </div>
                    <div className="text-xs sm:text-sm font-extrabold text-white">
                      CBC Hematology Panel
                    </div>
                    <div className="text-[11px] text-slate-400">Auto-Flagged: Normal • QR Signed</div>
                  </div>
                </div>
              </div>

              <div className="hidden md:flex absolute bottom-6 left-6 p-3 rounded-xl bg-slate-900/80 border border-slate-700/60 backdrop-blur-md items-center gap-2.5 text-xs text-slate-300">
                <Clock className="w-4 h-4 text-teal-400" />
                <span>Token <strong>#A-14</strong> called to Consultation Room 1</span>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 3. TRUSTED BY GLOBAL HEALTHCARE NETWORKS */}
      <section className="py-12 border-y border-slate-800/80 bg-[#070A0F]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 text-center space-y-6">
          <p className="text-xs uppercase tracking-widest font-extrabold text-slate-400">
            Trusted by Multi-Specialty Clinics, Diagnostic Chains &amp; Hospital Networks
          </p>
          <div className="flex flex-wrap items-center justify-center gap-8 sm:gap-14 opacity-80 grayscale hover:grayscale-0 transition-all duration-300">
            <span className="text-lg font-black tracking-wider text-slate-300 flex items-center gap-1.5">
              <Building2 className="w-5 h-5 text-cyan-400" /> APEX HEALTHCARE
            </span>
            <span className="text-lg font-black tracking-wider text-slate-300 flex items-center gap-1.5">
              <Activity className="w-5 h-5 text-emerald-400" /> METROPOLIS CLINICS
            </span>
            <span className="text-lg font-black tracking-wider text-slate-300 flex items-center gap-1.5">
              <FlaskConical className="w-5 h-5 text-teal-400" /> NOVA DIAGNOSTICS
            </span>
            <span className="text-lg font-black tracking-wider text-slate-300 flex items-center gap-1.5">
              <Bed className="w-5 h-5 text-indigo-400" /> WELLSPRING SURGICAL
            </span>
            <span className="text-lg font-black tracking-wider text-slate-300 flex items-center gap-1.5">
              <ShieldCheck className="w-5 h-5 text-amber-400" /> PRIMECARE HOSPITALS
            </span>
          </div>
        </div>
      </section>

      {/* 4. THE 6 CORE PRODUCT SUITES (MocDoc Equivalent Grid) */}
      <section id="solutions" className="py-20 md:py-28 relative">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-16">
          <div className="text-center max-w-3xl mx-auto space-y-4">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-cyan-500/10 text-cyan-400 border border-cyan-500/20 text-xs font-bold uppercase tracking-wider">
              Comprehensive Cloud Platform
            </div>
            <h2 className="text-3xl sm:text-5xl font-black text-white tracking-tight">
              Best-in-Class Software for Every Healthcare Workstream
            </h2>
            <p className="text-slate-400 text-base sm:text-lg">
              Designed from the ground up to replace fragmented legacy point solutions with one unified,
              interoperable cloud medical system.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 sm:gap-8">
            {/* Suite 1: Hospital Management (HIS) */}
            <div className="posh-card-premium p-6 sm:p-8 bg-slate-900/60 border border-slate-800 rounded-3xl flex flex-col justify-between group">
              <div className="space-y-4">
                <div className="w-14 h-14 rounded-2xl bg-cyan-500/10 border border-cyan-500/30 flex items-center justify-center text-cyan-400 group-hover:scale-110 transition-transform">
                  <Building2 className="w-7 h-7" />
                </div>
                <h3 className="text-xl font-bold text-white">Hospital Management (HIS / HMS)</h3>
                <p className="text-slate-400 text-sm leading-relaxed">
                  End-to-end IPD/OPD patient journeys, ward and ICU bed allocations, nurse station vitals,
                  OT scheduling, and automated discharge summaries.
                </p>
                <ul className="space-y-2 text-xs text-slate-300 pt-2">
                  <li className="flex items-center gap-2">
                    <Check className="w-4 h-4 text-cyan-400 flex-shrink-0" /> Inpatient (IPD) Ward Grid
                  </li>
                  <li className="flex items-center gap-2">
                    <Check className="w-4 h-4 text-cyan-400 flex-shrink-0" /> Nurse Station &amp; Vitals Charting
                  </li>
                  <li className="flex items-center gap-2">
                    <Check className="w-4 h-4 text-cyan-400 flex-shrink-0" /> Multi-Ward Bed Occupancy Telemetry
                  </li>
                </ul>
              </div>
              <div className="pt-6 border-t border-slate-800/80 mt-6">
                <button
                  onClick={() => setIsDemoModalOpen(true)}
                  className="text-xs font-bold text-cyan-400 group-hover:text-cyan-300 flex items-center gap-1 cursor-pointer"
                >
                  Explore HIS Workflows <ArrowRight className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>

            {/* Suite 2: Clinic & Polyclinic Management */}
            <div className="posh-card-premium p-6 sm:p-8 bg-slate-900/60 border border-slate-800 rounded-3xl flex flex-col justify-between group">
              <div className="space-y-4">
                <div className="w-14 h-14 rounded-2xl bg-teal-500/10 border border-teal-500/30 flex items-center justify-center text-teal-400 group-hover:scale-110 transition-transform">
                  <Stethoscope className="w-7 h-7" />
                </div>
                <h3 className="text-xl font-bold text-white">Clinic &amp; Polyclinic Software</h3>
                <p className="text-slate-400 text-sm leading-relaxed">
                  Streamlined outpatient desk with instant walk-in token generation, doctor room queues,
                  SOAP notes, and 1-click digital prescriptions.
                </p>
                <ul className="space-y-2 text-xs text-slate-300 pt-2">
                  <li className="flex items-center gap-2">
                    <Check className="w-4 h-4 text-teal-400 flex-shrink-0" /> Smart Live Queue Management
                  </li>
                  <li className="flex items-center gap-2">
                    <Check className="w-4 h-4 text-teal-400 flex-shrink-0" /> Fast EMR / SOAP Case Sheets
                  </li>
                  <li className="flex items-center gap-2">
                    <Check className="w-4 h-4 text-teal-400 flex-shrink-0" /> WhatsApp &amp; SMS Appointment Alerts
                  </li>
                </ul>
              </div>
              <div className="pt-6 border-t border-slate-800/80 mt-6">
                <button
                  onClick={() => setIsDemoModalOpen(true)}
                  className="text-xs font-bold text-teal-400 group-hover:text-teal-300 flex items-center gap-1 cursor-pointer"
                >
                  Explore Clinic Modules <ArrowRight className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>

            {/* Suite 3: Pathology & Laboratory (LIMS) */}
            <div className="posh-card-premium p-6 sm:p-8 bg-slate-900/60 border border-slate-800 rounded-3xl flex flex-col justify-between group">
              <div className="space-y-4">
                <div className="w-14 h-14 rounded-2xl bg-emerald-500/10 border border-emerald-500/30 flex items-center justify-center text-emerald-400 group-hover:scale-110 transition-transform">
                  <FlaskConical className="w-7 h-7" />
                </div>
                <h3 className="text-xl font-bold text-white">Laboratory Information (LIMS)</h3>
                <p className="text-slate-400 text-sm leading-relaxed">
                  Specimen lifecycle management, barcode scanning, bi-directional analyzer interfacing,
                  automatic normal-range flagging, and QR-verified PDF reports.
                </p>
                <ul className="space-y-2 text-xs text-slate-300 pt-2">
                  <li className="flex items-center gap-2">
                    <Check className="w-4 h-4 text-emerald-400 flex-shrink-0" /> Bi-directional Machine Analyzer Sync
                  </li>
                  <li className="flex items-center gap-2">
                    <Check className="w-4 h-4 text-emerald-400 flex-shrink-0" /> Barcode Specimen Tracking
                  </li>
                  <li className="flex items-center gap-2">
                    <Check className="w-4 h-4 text-emerald-400 flex-shrink-0" /> Instant QR-Code Patient WhatsApp Reports
                  </li>
                </ul>
              </div>
              <div className="pt-6 border-t border-slate-800/80 mt-6">
                <button
                  onClick={() => setIsDemoModalOpen(true)}
                  className="text-xs font-bold text-emerald-400 group-hover:text-emerald-300 flex items-center gap-1 cursor-pointer"
                >
                  Explore LIMS Capabilities <ArrowRight className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>

            {/* Suite 4: Smart Pharmacy & Inventory ERP */}
            <div className="posh-card-premium p-6 sm:p-8 bg-slate-900/60 border border-slate-800 rounded-3xl flex flex-col justify-between group">
              <div className="space-y-4">
                <div className="w-14 h-14 rounded-2xl bg-indigo-500/10 border border-indigo-500/30 flex items-center justify-center text-indigo-400 group-hover:scale-110 transition-transform">
                  <CreditCard className="w-7 h-7" />
                </div>
                <h3 className="text-xl font-bold text-white">Pharmacy ERP &amp; Retail POS</h3>
                <p className="text-slate-400 text-sm leading-relaxed">
                  Real-time batch tracking, near-expiry alert notifications, barcode POS billing, supplier
                  purchase order automation, and GST-compliant invoicing.
                </p>
                <ul className="space-y-2 text-xs text-slate-300 pt-2">
                  <li className="flex items-center gap-2">
                    <Check className="w-4 h-4 text-indigo-400 flex-shrink-0" /> Batch &amp; Expiry Loss Prevention
                  </li>
                  <li className="flex items-center gap-2">
                    <Check className="w-4 h-4 text-indigo-400 flex-shrink-0" /> Clinical Drug Interaction Warnings
                  </li>
                  <li className="flex items-center gap-2">
                    <Check className="w-4 h-4 text-indigo-400 flex-shrink-0" /> Multi-Store Centralized Stock Sync
                  </li>
                </ul>
              </div>
              <div className="pt-6 border-t border-slate-800/80 mt-6">
                <button
                  onClick={() => setIsDemoModalOpen(true)}
                  className="text-xs font-bold text-indigo-400 group-hover:text-indigo-300 flex items-center gap-1 cursor-pointer"
                >
                  Explore Pharmacy ERP <ArrowRight className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>

            {/* Suite 5: Patient Portal & Teleconsultation */}
            <div className="posh-card-premium p-6 sm:p-8 bg-slate-900/60 border border-slate-800 rounded-3xl flex flex-col justify-between group">
              <div className="space-y-4">
                <div className="w-14 h-14 rounded-2xl bg-violet-500/10 border border-violet-500/30 flex items-center justify-center text-violet-400 group-hover:scale-110 transition-transform">
                  <Laptop className="w-7 h-7" />
                </div>
                <h3 className="text-xl font-bold text-white">Patient Portal &amp; Tele-OPD</h3>
                <p className="text-slate-400 text-sm leading-relaxed">
                  Provide patients with a self-service medical locker, digital appointment bookings,
                  teleconsultation video calls, and automated follow-up reminders.
                </p>
                <ul className="space-y-2 text-xs text-slate-300 pt-2">
                  <li className="flex items-center gap-2">
                    <Check className="w-4 h-4 text-violet-400 flex-shrink-0" /> Self-Service Online Check-In
                  </li>
                  <li className="flex items-center gap-2">
                    <Check className="w-4 h-4 text-violet-400 flex-shrink-0" /> Secure Video Teleconsultation
                  </li>
                  <li className="flex items-center gap-2">
                    <Check className="w-4 h-4 text-violet-400 flex-shrink-0" /> Digital Prescription Downloads
                  </li>
                </ul>
              </div>
              <div className="pt-6 border-t border-slate-800/80 mt-6">
                <button
                  onClick={() => setIsDemoModalOpen(true)}
                  className="text-xs font-bold text-violet-400 group-hover:text-violet-300 flex items-center gap-1 cursor-pointer"
                >
                  Explore Patient Portal <ArrowRight className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>

            {/* Suite 6: Revenue Control & TPA Billing */}
            <div className="posh-card-premium p-6 sm:p-8 bg-slate-900/60 border border-slate-800 rounded-3xl flex flex-col justify-between group">
              <div className="space-y-4">
                <div className="w-14 h-14 rounded-2xl bg-amber-500/10 border border-amber-500/30 flex items-center justify-center text-amber-400 group-hover:scale-110 transition-transform">
                  <ShieldCheck className="w-7 h-7" />
                </div>
                <h3 className="text-xl font-bold text-white">Revenue Cycle &amp; TPA Claims</h3>
                <p className="text-slate-400 text-sm leading-relaxed">
                  Prevent revenue leakage, manage cashless corporate insurance tariffs, automate doctor
                  commission splits, and generate audit-ready financial ledgers.
                </p>
                <ul className="space-y-2 text-xs text-slate-300 pt-2">
                  <li className="flex items-center gap-2">
                    <Check className="w-4 h-4 text-amber-400 flex-shrink-0" /> Cashless Insurance Pre-Auth Desk
                  </li>
                  <li className="flex items-center gap-2">
                    <Check className="w-4 h-4 text-amber-400 flex-shrink-0" /> Doctor Commission Splits
                  </li>
                  <li className="flex items-center gap-2">
                    <Check className="w-4 h-4 text-amber-400 flex-shrink-0" /> Zero Revenue Leak Audit Logs
                  </li>
                </ul>
              </div>
              <div className="pt-6 border-t border-slate-800/80 mt-6">
                <button
                  onClick={() => setIsDemoModalOpen(true)}
                  className="text-xs font-bold text-amber-400 group-hover:text-amber-300 flex items-center gap-1 cursor-pointer"
                >
                  Explore Billing Intelligence <ArrowRight className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 5. INTERACTIVE LIVE PRODUCT DEMO PREVIEW (The Interactive Centerpiece) */}
      <section id="preview" className="py-20 bg-[#06090E] border-y border-slate-800/80 relative">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-12">
          <div className="text-center max-w-3xl mx-auto space-y-4">
            <span className="text-xs font-extrabold uppercase tracking-widest text-cyan-400">
              Interactive System Showcase
            </span>
            <h2 className="text-3xl sm:text-5xl font-black text-white tracking-tight">
              Experience the Clinical Interface in Action
            </h2>
            <p className="text-slate-400 text-sm sm:text-base">
              Click through core modules below to preview how our modern clinical interface simplifies
              daily healthcare operations.
            </p>
          </div>

          {/* Interactive Navigation Tabs */}
          <div className="flex flex-wrap items-center justify-center gap-2 p-1.5 rounded-2xl bg-slate-900/90 border border-slate-800 max-w-3xl mx-auto backdrop-blur-md">
            <button
              onClick={() => setActiveTab("clinic")}
              className={`px-4 py-2.5 rounded-xl font-bold text-xs sm:text-sm transition-all cursor-pointer ${
                activeTab === "clinic"
                  ? "bg-gradient-to-r from-cyan-500 to-teal-400 text-slate-950 shadow-md shadow-cyan-500/20"
                  : "text-slate-400 hover:text-white"
              }`}
            >
              1. Clinic OPD &amp; Queue
            </button>
            <button
              onClick={() => setActiveTab("hospital")}
              className={`px-4 py-2.5 rounded-xl font-bold text-xs sm:text-sm transition-all cursor-pointer ${
                activeTab === "hospital"
                  ? "bg-gradient-to-r from-cyan-500 to-teal-400 text-slate-950 shadow-md shadow-cyan-500/20"
                  : "text-slate-400 hover:text-white"
              }`}
            >
              2. Inpatient (IPD) Beds
            </button>
            <button
              onClick={() => setActiveTab("lab")}
              className={`px-4 py-2.5 rounded-xl font-bold text-xs sm:text-sm transition-all cursor-pointer ${
                activeTab === "lab"
                  ? "bg-gradient-to-r from-cyan-500 to-teal-400 text-slate-950 shadow-md shadow-cyan-500/20"
                  : "text-slate-400 hover:text-white"
              }`}
            >
              3. Diagnostic LIMS
            </button>
            <button
              onClick={() => setActiveTab("pharmacy")}
              className={`px-4 py-2.5 rounded-xl font-bold text-xs sm:text-sm transition-all cursor-pointer ${
                activeTab === "pharmacy"
                  ? "bg-gradient-to-r from-cyan-500 to-teal-400 text-slate-950 shadow-md shadow-cyan-500/20"
                  : "text-slate-400 hover:text-white"
              }`}
            >
              4. Pharmacy &amp; POS
            </button>
            <button
              onClick={() => setActiveTab("billing")}
              className={`px-4 py-2.5 rounded-xl font-bold text-xs sm:text-sm transition-all cursor-pointer ${
                activeTab === "billing"
                  ? "bg-gradient-to-r from-cyan-500 to-teal-400 text-slate-950 shadow-md shadow-cyan-500/20"
                  : "text-slate-400 hover:text-white"
              }`}
            >
              5. Revenue Control
            </button>
          </div>

          {/* Dynamic Tab Content Showcase */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
            {/* Left Column: Module Details & Value Props */}
            <div className="lg:col-span-5 space-y-6">
              {activeTab === "clinic" && (
                <div className="space-y-4 animate-fade-in">
                  <div className="inline-flex items-center gap-2 text-xs font-bold text-cyan-400 uppercase tracking-wider">
                    <Stethoscope className="w-4 h-4" /> Outpatient Queue &amp; EMR
                  </div>
                  <h3 className="text-2xl sm:text-3xl font-extrabold text-white">
                    Cut Patient Waiting Times by up to 40%
                  </h3>
                  <p className="text-slate-300 text-sm leading-relaxed">
                    Receptionists issue sequential walk-in tokens in 3 seconds. Doctors see real-time room
                    queues and write structured clinical case sheets with automated prescription dosage calculations.
                  </p>
                  <div className="space-y-3 pt-2">
                    <div className="flex items-start gap-3 p-3 rounded-xl bg-slate-900/60 border border-slate-800">
                      <Clock className="w-5 h-5 text-cyan-400 flex-shrink-0 mt-0.5" />
                      <div>
                        <div className="text-sm font-bold text-white">Live Patient Queue Management</div>
                        <div className="text-xs text-slate-400">Real-time token calls and doctor consultation tracking.</div>
                      </div>
                    </div>
                    <div className="flex items-start gap-3 p-3 rounded-xl bg-slate-900/60 border border-slate-800">
                      <FileText className="w-5 h-5 text-emerald-400 flex-shrink-0 mt-0.5" />
                      <div>
                        <div className="text-sm font-bold text-white">Smart E-Prescriptions &amp; Templates</div>
                        <div className="text-xs text-slate-400">Pre-built specialty case sheets for rapid consultations.</div>
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {activeTab === "hospital" && (
                <div className="space-y-4 animate-fade-in">
                  <div className="inline-flex items-center gap-2 text-xs font-bold text-cyan-400 uppercase tracking-wider">
                    <Bed className="w-4 h-4" /> Ward &amp; Inpatient Control
                  </div>
                  <h3 className="text-2xl sm:text-3xl font-extrabold text-white">
                    Visual Bed Matrix &amp; Nursing Stations
                  </h3>
                  <p className="text-slate-300 text-sm leading-relaxed">
                    Comprehensive ward tracking across General, Semi-Private, Deluxe, and ICU wards.
                    Instant transfer requests, nursing rounds checklists, and integrated daily consumable billing.
                  </p>
                  <div className="space-y-3 pt-2">
                    <div className="flex items-start gap-3 p-3 rounded-xl bg-slate-900/60 border border-slate-800">
                      <Layers className="w-5 h-5 text-teal-400 flex-shrink-0 mt-0.5" />
                      <div>
                        <div className="text-sm font-bold text-white">Visual Color-Coded Bed Map</div>
                        <div className="text-xs text-slate-400">Occupied, Available, Cleaning, and Maintenance states.</div>
                      </div>
                    </div>
                    <div className="flex items-start gap-3 p-3 rounded-xl bg-slate-900/60 border border-slate-800">
                      <HeartPulse className="w-5 h-5 text-rose-400 flex-shrink-0 mt-0.5" />
                      <div>
                        <div className="text-sm font-bold text-white">Automated Discharge Summaries</div>
                        <div className="text-xs text-slate-400">Consolidates pharmacy, lab, and doctor notes into one audit sheet.</div>
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {activeTab === "lab" && (
                <div className="space-y-4 animate-fade-in">
                  <div className="inline-flex items-center gap-2 text-xs font-bold text-emerald-400 uppercase tracking-wider">
                    <FlaskConical className="w-4 h-4" /> Diagnostic LIMS Hub
                  </div>
                  <h3 className="text-2xl sm:text-3xl font-extrabold text-white">
                    Automated Specimen Lifecycle &amp; Analyzer Interfacing
                  </h3>
                  <p className="text-slate-300 text-sm leading-relaxed">
                    From sample collection barcode generation to machine telemetry and multi-tier pathologist
                    electronic signatures. Delivers QR-verifiable PDF reports directly via WhatsApp.
                  </p>
                  <div className="space-y-3 pt-2">
                    <div className="flex items-start gap-3 p-3 rounded-xl bg-slate-900/60 border border-slate-800">
                      <Zap className="w-5 h-5 text-amber-400 flex-shrink-0 mt-0.5" />
                      <div>
                        <div className="text-sm font-bold text-white">Bi-Directional Machine Interfacing</div>
                        <div className="text-xs text-slate-400">Eliminates manual transcription errors from lab analyzers.</div>
                      </div>
                    </div>
                    <div className="flex items-start gap-3 p-3 rounded-xl bg-slate-900/60 border border-slate-800">
                      <Share2 className="w-5 h-5 text-cyan-400 flex-shrink-0 mt-0.5" />
                      <div>
                        <div className="text-sm font-bold text-white">Instant WhatsApp Report Delivery</div>
                        <div className="text-xs text-slate-400">Zero waiting at diagnostic desks for printed sheets.</div>
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {activeTab === "pharmacy" && (
                <div className="space-y-4 animate-fade-in">
                  <div className="inline-flex items-center gap-2 text-xs font-bold text-indigo-400 uppercase tracking-wider">
                    <CreditCard className="w-4 h-4" /> Pharmacy POS &amp; Inventory
                  </div>
                  <h3 className="text-2xl sm:text-3xl font-extrabold text-white">
                    Smart Batch Tracking &amp; Expiry Loss Prevention
                  </h3>
                  <p className="text-slate-300 text-sm leading-relaxed">
                    Barcode scanning, real-time inventory deduction from doctor electronic prescriptions,
                    and automated purchase re-ordering thresholds.
                  </p>
                  <div className="space-y-3 pt-2">
                    <div className="flex items-start gap-3 p-3 rounded-xl bg-slate-900/60 border border-slate-800">
                      <Clock className="w-5 h-5 text-indigo-400 flex-shrink-0 mt-0.5" />
                      <div>
                        <div className="text-sm font-bold text-white">90-Day Expiry Early Warnings</div>
                        <div className="text-xs text-slate-400">Drastically reduces inventory dead-stock loss.</div>
                      </div>
                    </div>
                    <div className="flex items-start gap-3 p-3 rounded-xl bg-slate-900/60 border border-slate-800">
                      <CreditCard className="w-5 h-5 text-emerald-400 flex-shrink-0 mt-0.5" />
                      <div>
                        <div className="text-sm font-bold text-white">Fast GST &amp; Multi-Payment POS</div>
                        <div className="text-xs text-slate-400">Cash, UPI, Credit Card, and Insurance split billing.</div>
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {activeTab === "billing" && (
                <div className="space-y-4 animate-fade-in">
                  <div className="inline-flex items-center gap-2 text-xs font-bold text-amber-400 uppercase tracking-wider">
                    <ShieldCheck className="w-4 h-4" /> Revenue Intelligence &amp; TPA
                  </div>
                  <h3 className="text-2xl sm:text-3xl font-extrabold text-white">
                    Zero Revenue Leakage &amp; Automated Doctor Splits
                  </h3>
                  <p className="text-slate-300 text-sm leading-relaxed">
                    Transparent master tariff schedules, corporate insurance cashless approval desk,
                    and audit-proof ledger reports that keep financial stakeholders in total control.
                  </p>
                  <div className="space-y-3 pt-2">
                    <div className="flex items-start gap-3 p-3 rounded-xl bg-slate-900/60 border border-slate-800">
                      <Database className="w-5 h-5 text-amber-400 flex-shrink-0 mt-0.5" />
                      <div>
                        <div className="text-sm font-bold text-white">Audit Trail &amp; Permission Scopes</div>
                        <div className="text-xs text-slate-400">Every price override and bill edit is immutably logged.</div>
                      </div>
                    </div>
                    <div className="flex items-start gap-3 p-3 rounded-xl bg-slate-900/60 border border-slate-800">
                      <CreditCard className="w-5 h-5 text-teal-400 flex-shrink-0 mt-0.5" />
                      <div>
                        <div className="text-sm font-bold text-white">TPA Cashless Pre-Auth Workflows</div>
                        <div className="text-xs text-slate-400">Streamline insurance paperwork and co-pay settlements.</div>
                      </div>
                    </div>
                  </div>
                </div>
              )}

              <div className="pt-2">
                <button
                  onClick={() => setIsDemoModalOpen(true)}
                  className="px-6 py-3.5 rounded-xl bg-cyan-500 hover:bg-cyan-400 text-slate-950 font-bold text-sm shadow-lg shadow-cyan-500/20 transition-all hover:scale-105 flex items-center gap-2 cursor-pointer"
                >
                  <span>Request Full Interactive Walkthrough</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
              </div>
            </div>

            {/* Right Column: High-Fidelity UI Card Mockup */}
            <div className="lg:col-span-7">
              <div className="relative rounded-2xl border border-slate-700/80 bg-slate-900/90 p-4 sm:p-6 shadow-2xl backdrop-blur-xl space-y-4">
                <div className="flex items-center justify-between pb-3 border-b border-slate-800">
                  <div className="flex items-center gap-2 text-xs font-bold text-slate-300">
                    <span className="w-2.5 h-2.5 rounded-full bg-cyan-400 animate-pulse" />
                    <span>Active Workspace Preview • Anan HMS</span>
                  </div>
                  <span className="text-[11px] px-2.5 py-0.5 rounded-full bg-slate-800 text-slate-300 border border-slate-700">
                    Enterprise Edition
                  </span>
                </div>

                {/* Embedded High Resolution Dashboard Suite Graphic */}
                <div className="relative rounded-xl overflow-hidden border border-slate-800 aspect-[16/9] w-full">
                  <Image
                    src="/clinical-suite-preview.jpg"
                    alt="Clinical Suite UI Mockup"
                    fill
                    className="object-cover"
                  />
                </div>

                {/* Sub-Metric Live Ticker */}
                <div className="grid grid-cols-3 gap-3 pt-2 text-center text-xs">
                  <div className="p-3 rounded-xl bg-slate-950/60 border border-slate-800/80">
                    <div className="text-cyan-400 font-extrabold text-base">2.8 Min</div>
                    <div className="text-slate-400 text-[10px]">Avg Consultation Time</div>
                  </div>
                  <div className="p-3 rounded-xl bg-slate-950/60 border border-slate-800/80">
                    <div className="text-emerald-400 font-extrabold text-base">100%</div>
                    <div className="text-slate-400 text-[10px]">Paperless Workflow</div>
                  </div>
                  <div className="p-3 rounded-xl bg-slate-950/60 border border-slate-800/80">
                    <div className="text-teal-400 font-extrabold text-base">₹0</div>
                    <div className="text-slate-400 text-[10px]">Local Server Cost</div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 6. WHY HEALTHCARE LEADERS CHOOSE ANAN HMS (The 6 Pillars vs Legacy Software) */}
      <section className="py-20 md:py-28 relative">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-16">
          <div className="text-center max-w-3xl mx-auto space-y-4">
            <span className="text-xs font-extrabold uppercase tracking-widest text-teal-400">
              The Cloud Transformation Advantage
            </span>
            <h2 className="text-3xl sm:text-5xl font-black text-white tracking-tight">
              Why Modern Hospitals Leave Outdated Legacy Systems
            </h2>
            <p className="text-slate-400 text-sm sm:text-base">
              Legacy on-premise software traps clinical data, crashes during updates, and creates expensive IT
              maintenance nightmares. Discover the pure cloud advantage.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 sm:gap-8">
            <div className="p-6 rounded-2xl bg-slate-900/50 border border-slate-800 hover:border-cyan-500/40 transition-all space-y-3">
              <div className="w-12 h-12 rounded-xl bg-cyan-500/10 text-cyan-400 flex items-center justify-center font-bold">
                <CloudCheckIcon className="w-6 h-6" />
              </div>
              <h4 className="text-lg font-bold text-white">1. Zero IT Maintenance</h4>
              <p className="text-xs sm:text-sm text-slate-400 leading-relaxed">
                No expensive in-house database servers or local hardware crashes. Automated nightly backups and
                zero-downtime upgrades delivered effortlessly.
              </p>
            </div>

            <div className="p-6 rounded-2xl bg-slate-900/50 border border-slate-800 hover:border-teal-500/40 transition-all space-y-3">
              <div className="w-12 h-12 rounded-xl bg-teal-500/10 text-teal-400 flex items-center justify-center font-bold">
                <FileText className="w-6 h-6" />
              </div>
              <h4 className="text-lg font-bold text-white">2. 100% Paperless Records</h4>
              <p className="text-xs sm:text-sm text-slate-400 leading-relaxed">
                Eliminate lost physical files. Complete digital records, electronic signatures, and instant medical
                history retrieval across any department.
              </p>
            </div>

            <div className="p-6 rounded-2xl bg-slate-900/50 border border-slate-800 hover:border-emerald-500/40 transition-all space-y-3">
              <div className="w-12 h-12 rounded-xl bg-emerald-500/10 text-emerald-400 flex items-center justify-center font-bold">
                <ShieldCheck className="w-6 h-6" />
              </div>
              <h4 className="text-lg font-bold text-white">3. Military-Grade Security</h4>
              <p className="text-xs sm:text-sm text-slate-400 leading-relaxed">
                256-bit AES encryption in-transit and at-rest, strict role-based access control (RBAC), and full
                HIPAA &amp; ABDM regulatory compliance.
              </p>
            </div>

            <div className="p-6 rounded-2xl bg-slate-900/50 border border-slate-800 hover:border-indigo-500/40 transition-all space-y-3">
              <div className="w-12 h-12 rounded-xl bg-indigo-500/10 text-indigo-400 flex items-center justify-center font-bold">
                <Laptop className="w-6 h-6" />
              </div>
              <h4 className="text-lg font-bold text-white">4. ATAWAD: Any Device, Anywhere</h4>
              <p className="text-xs sm:text-sm text-slate-400 leading-relaxed">
                Access your clinical workspace seamlessly from doctor iPads, clinic reception desktops,
                and staff mobile phones.
              </p>
            </div>

            <div className="p-6 rounded-2xl bg-slate-900/50 border border-slate-800 hover:border-violet-500/40 transition-all space-y-3">
              <div className="w-12 h-12 rounded-xl bg-violet-500/10 text-violet-400 flex items-center justify-center font-bold">
                <Building2 className="w-6 h-6" />
              </div>
              <h4 className="text-lg font-bold text-white">5. Multi-Location Chain Support</h4>
              <p className="text-xs sm:text-sm text-slate-400 leading-relaxed">
                Centrally manage clinic branches, franchise inventory allocations, shared patient master records,
                and unified group financial analytics.
              </p>
            </div>

            <div className="p-6 rounded-2xl bg-slate-900/50 border border-slate-800 hover:border-amber-500/40 transition-all space-y-3">
              <div className="w-12 h-12 rounded-xl bg-amber-500/10 text-amber-400 flex items-center justify-center font-bold">
                <CreditCard className="w-6 h-6" />
              </div>
              <h4 className="text-lg font-bold text-white">6. Low Total Cost of Ownership</h4>
              <p className="text-xs sm:text-sm text-slate-400 leading-relaxed">
                No massive upfront software license fees or hardware procurement costs. Predictable pay-as-you-grow
                SaaS subscription that scales with you.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* 7. INTERACTIVE ROI & TIME-SAVINGS CALCULATOR */}
      <section id="roi-calc" className="py-20 bg-[#070A0F] border-y border-slate-800/80 relative">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-12">
          <div className="text-center max-w-3xl mx-auto space-y-4">
            <span className="text-xs font-extrabold uppercase tracking-widest text-emerald-400">
              Interactive ROI Calculator
            </span>
            <h2 className="text-3xl sm:text-5xl font-black text-white tracking-tight">
              Estimate Your Clinic&apos;s Monthly Savings
            </h2>
            <p className="text-slate-400 text-sm sm:text-base">
              Slide to match your clinic or hospital size and see the immediate administrative hours saved and
              prevented revenue leaks.
            </p>
          </div>

          <div className="max-w-4xl mx-auto p-6 sm:p-10 rounded-3xl bg-slate-900/70 border border-slate-800 shadow-2xl backdrop-blur-xl">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-8 items-center">
              {/* Sliders Input */}
              <div className="space-y-6">
                <div className="space-y-2">
                  <div className="flex justify-between text-sm font-bold">
                    <span className="text-slate-300">Number of Doctors &amp; Specialists:</span>
                    <span className="text-cyan-400 font-extrabold text-base">{calcDoctors} Doctors</span>
                  </div>
                  <input
                    type="range"
                    min="1"
                    max="50"
                    value={calcDoctors}
                    onChange={(e) => setCalcDoctors(parseInt(e.target.value) || 1)}
                    className="w-full accent-cyan-400 h-2 bg-slate-800 rounded-lg cursor-pointer"
                  />
                  <div className="flex justify-between text-[11px] text-slate-500">
                    <span>1 Solo</span>
                    <span>25 Multi-Clinic</span>
                    <span>50+ Hospital</span>
                  </div>
                </div>

                <div className="space-y-2">
                  <div className="flex justify-between text-sm font-bold">
                    <span className="text-slate-300">Daily Patient Footfall:</span>
                    <span className="text-emerald-400 font-extrabold text-base">{calcPatientsPerDay} Patients/Day</span>
                  </div>
                  <input
                    type="range"
                    min="20"
                    max="500"
                    step="10"
                    value={calcPatientsPerDay}
                    onChange={(e) => setCalcPatientsPerDay(parseInt(e.target.value) || 20)}
                    className="w-full accent-emerald-400 h-2 bg-slate-800 rounded-lg cursor-pointer"
                  />
                  <div className="flex justify-between text-[11px] text-slate-500">
                    <span>20 Patients</span>
                    <span>250 Patients</span>
                    <span>500+ Patients</span>
                  </div>
                </div>

                <div className="p-4 rounded-xl bg-slate-950/60 border border-slate-800 text-xs text-slate-400 space-y-1">
                  <div className="flex items-center gap-1.5 font-bold text-slate-300">
                    <CheckCircle2 className="w-4 h-4 text-emerald-400" />
                    <span>Based on actual metrics from 1,800+ deployed clinics</span>
                  </div>
                  <p>Calculations evaluate queue velocity, paperless chart indexing, and pharmacy inventory audits.</p>
                </div>
              </div>

              {/* Calculated Outputs Cards */}
              <div className="space-y-4 p-6 rounded-2xl bg-gradient-to-br from-slate-950/80 to-slate-900 border border-cyan-500/30">
                <div className="flex items-center justify-between pb-3 border-b border-slate-800">
                  <span className="text-xs font-extrabold uppercase tracking-wider text-slate-400">
                    Estimated Monthly Impact
                  </span>
                  <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-cyan-500/20 text-cyan-300 border border-cyan-500/30">
                    High Efficiency Tier
                  </span>
                </div>

                <div className="space-y-3">
                  <div>
                    <div className="text-3xl sm:text-4xl font-black text-transparent bg-clip-text bg-gradient-to-r from-cyan-400 to-teal-300">
                      {hoursSavedPerWeek} Hours
                    </div>
                    <div className="text-xs text-slate-400 font-semibold">Saved per week in manual paperwork</div>
                  </div>

                  <div>
                    <div className="text-3xl sm:text-4xl font-black text-transparent bg-clip-text bg-gradient-to-r from-emerald-400 to-teal-300">
                      ₹{revenueLeakPrevented.toLocaleString("en-IN")}
                    </div>
                    <div className="text-xs text-slate-400 font-semibold">Monthly revenue leaks prevented</div>
                  </div>

                  <div>
                    <div className="text-2xl sm:text-3xl font-black text-white">
                      {waitTimeReduction}% Faster
                    </div>
                    <div className="text-xs text-slate-400 font-semibold">Average patient waiting time reduction</div>
                  </div>
                </div>

                <div className="pt-2">
                  <button
                    onClick={() => setIsDemoModalOpen(true)}
                    className="w-full py-3 rounded-xl bg-gradient-to-r from-cyan-500 to-emerald-400 hover:from-cyan-400 hover:to-emerald-300 text-slate-950 font-extrabold text-xs sm:text-sm shadow-md transition-all cursor-pointer"
                  >
                    Claim Custom ROI Strategy Session
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 8. COMPLIANCE, INTEROPERABILITY & LAB MACHINE INTERFACES */}
      <section id="compliance" className="py-20 relative">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-12">
          <div className="text-center max-w-3xl mx-auto space-y-4">
            <span className="text-xs font-extrabold uppercase tracking-widest text-cyan-400">
              Enterprise Compliance &amp; Certifications
            </span>
            <h2 className="text-3xl sm:text-5xl font-black text-white tracking-tight">
              Built for Stringent Medical Regulatory Standards
            </h2>
            <p className="text-slate-400 text-sm sm:text-base">
              Fully aligned with national digital health initiatives and international security protocols.
            </p>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-4">
            <div className="p-4 rounded-2xl bg-slate-900/60 border border-slate-800 text-center space-y-2">
              <div className="w-10 h-10 rounded-xl bg-cyan-500/10 text-cyan-400 flex items-center justify-center mx-auto">
                <ShieldCheck className="w-5 h-5" />
              </div>
              <div className="font-extrabold text-sm text-white">ABDM M1-M3</div>
              <div className="text-[11px] text-slate-400">Ayushman Bharat Ready</div>
            </div>

            <div className="p-4 rounded-2xl bg-slate-900/60 border border-slate-800 text-center space-y-2">
              <div className="w-10 h-10 rounded-xl bg-emerald-500/10 text-emerald-400 flex items-center justify-center mx-auto">
                <Lock className="w-5 h-5" />
              </div>
              <div className="font-extrabold text-sm text-white">HIPAA</div>
              <div className="text-[11px] text-slate-400">Privacy &amp; Security</div>
            </div>

            <div className="p-4 rounded-2xl bg-slate-900/60 border border-slate-800 text-center space-y-2">
              <div className="w-10 h-10 rounded-xl bg-indigo-500/10 text-indigo-400 flex items-center justify-center mx-auto">
                <Database className="w-5 h-5" />
              </div>
              <div className="font-extrabold text-sm text-white">HL7 / FHIR</div>
              <div className="text-[11px] text-slate-400">Global Interoperability</div>
            </div>

            <div className="p-4 rounded-2xl bg-slate-900/60 border border-slate-800 text-center space-y-2">
              <div className="w-10 h-10 rounded-xl bg-violet-500/10 text-violet-400 flex items-center justify-center mx-auto">
                <ShieldCheck className="w-5 h-5" />
              </div>
              <div className="font-extrabold text-sm text-white">ISO 27001</div>
              <div className="text-[11px] text-slate-400">Information Security</div>
            </div>

            <div className="p-4 rounded-2xl bg-slate-900/60 border border-slate-800 text-center space-y-2">
              <div className="w-10 h-10 rounded-xl bg-teal-500/10 text-teal-400 flex items-center justify-center mx-auto">
                <FlaskConical className="w-5 h-5" />
              </div>
              <div className="font-extrabold text-sm text-white">LIMS LIS</div>
              <div className="text-[11px] text-slate-400">Bi-directional Analyzer</div>
            </div>

            <div className="p-4 rounded-2xl bg-slate-900/60 border border-slate-800 text-center space-y-2">
              <div className="w-10 h-10 rounded-xl bg-amber-500/10 text-amber-400 flex items-center justify-center mx-auto">
                <Building2 className="w-5 h-5" />
              </div>
              <div className="font-extrabold text-sm text-white">NABH / PMJAY</div>
              <div className="text-[11px] text-slate-400">Hospital Accreditation</div>
            </div>
          </div>
        </div>
      </section>

      {/* 9. WALL OF LOVE & TESTIMONIALS */}
      <section id="testimonials" className="py-20 bg-[#070A0F] border-t border-slate-800/80">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-12">
          <div className="text-center max-w-3xl mx-auto space-y-4">
            <span className="text-xs font-extrabold uppercase tracking-widest text-teal-400">
              Customer Reviews &amp; Wall of Trust
            </span>
            <h2 className="text-3xl sm:text-5xl font-black text-white tracking-tight">
              Trusted by Doctors &amp; Chief Medical Directors
            </h2>
            <div className="flex items-center justify-center gap-6 pt-1 text-xs text-slate-400 font-semibold">
              <span className="flex items-center gap-1 text-amber-400">
                <Star className="w-4 h-4 fill-amber-400" /> 4.9/5 on Capterra
              </span>
              <span className="flex items-center gap-1 text-cyan-400">
                <Star className="w-4 h-4 fill-cyan-400" /> 95/100 on Crozdesk
              </span>
              <span className="flex items-center gap-1 text-emerald-400">
                <Star className="w-4 h-4 fill-emerald-400" /> 4.8/5 on SoftwareSuggest
              </span>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <div className="p-6 rounded-3xl bg-slate-900/60 border border-slate-800 space-y-4 flex flex-col justify-between">
              <div className="space-y-3">
                <div className="flex text-amber-400 gap-1">
                  {[...Array(5)].map((_, i) => (
                    <Star key={i} className="w-4 h-4 fill-amber-400" />
                  ))}
                </div>
                <p className="text-slate-300 text-sm italic leading-relaxed">
                  &ldquo;Switching from our old desktop system to Anan HMS transformed our clinic. Our patient
                  queue wait time dropped by 45%, and the doctor electronic prescription workflow is extraordinarily
                  intuitive.&rdquo;
                </p>
              </div>
              <div className="pt-4 border-t border-slate-800/80 flex items-center gap-3">
                <div className="w-10 h-10 rounded-full bg-cyan-500/20 border border-cyan-400/30 flex items-center justify-center font-bold text-cyan-400">
                  DR
                </div>
                <div>
                  <div className="text-sm font-bold text-white">Dr. Rajesh K. Nair</div>
                  <div className="text-xs text-slate-400">Medical Director, Apex Polyclinic</div>
                </div>
              </div>
            </div>

            <div className="p-6 rounded-3xl bg-slate-900/60 border border-slate-800 space-y-4 flex flex-col justify-between">
              <div className="space-y-3">
                <div className="flex text-amber-400 gap-1">
                  {[...Array(5)].map((_, i) => (
                    <Star key={i} className="w-4 h-4 fill-amber-400" />
                  ))}
                </div>
                <p className="text-slate-300 text-sm italic leading-relaxed">
                  &ldquo;The LIMS machine analyzer interfacing has saved our diagnostic lab hundreds of hours. Reports
                  are automatically validated, signed, and dispatched to patients via WhatsApp instantly.&rdquo;
                </p>
              </div>
              <div className="pt-4 border-t border-slate-800/80 flex items-center gap-3">
                <div className="w-10 h-10 rounded-full bg-emerald-500/20 border border-emerald-400/30 flex items-center justify-center font-bold text-emerald-400">
                  SK
                </div>
                <div>
                  <div className="text-sm font-bold text-white">Sunita Krishnamurthy</div>
                  <div className="text-xs text-slate-400">Head of Operations, Nova Diagnostics</div>
                </div>
              </div>
            </div>

            <div className="p-6 rounded-3xl bg-slate-900/60 border border-slate-800 space-y-4 flex flex-col justify-between">
              <div className="space-y-3">
                <div className="flex text-amber-400 gap-1">
                  {[...Array(5)].map((_, i) => (
                    <Star key={i} className="w-4 h-4 fill-amber-400" />
                  ))}
                </div>
                <p className="text-slate-300 text-sm italic leading-relaxed">
                  &ldquo;The Inpatient (IPD) ward bed tracking and automated discharge billing have completely
                  eliminated billing errors and revenue leakage. Anan HMS is leagues ahead of traditional software.&rdquo;
                </p>
              </div>
              <div className="pt-4 border-t border-slate-800/80 flex items-center gap-3">
                <div className="w-10 h-10 rounded-full bg-teal-500/20 border border-teal-400/30 flex items-center justify-center font-bold text-teal-400">
                  MV
                </div>
                <div>
                  <div className="text-sm font-bold text-white">Dr. Marcus Vance</div>
                  <div className="text-xs text-slate-400">Chief of Surgery, Wellspring Hospital</div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 10. PRE-FOOTER CALL TO ACTION BANNER */}
      <section className="py-20 relative overflow-hidden bg-gradient-to-b from-[#070A0F] to-[#0A101D]">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 text-center space-y-8 relative z-10">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-cyan-500/10 text-cyan-400 border border-cyan-500/20 text-xs font-bold uppercase tracking-wider">
            Ready to Upgrade Your Healthcare Facility?
          </div>
          <h2 className="text-3xl sm:text-5xl font-black text-white tracking-tight">
            Deliver Faster, Error-Free Care with Anan HMS
          </h2>
          <p className="text-slate-300 max-w-2xl mx-auto text-base sm:text-lg">
            Schedule a personalized 1-on-1 walkthrough with our healthcare solutions team or explore our live
            interactive sandbox immediately.
          </p>

          <div className="flex flex-wrap items-center justify-center gap-4 pt-2">
            <button
              onClick={() => setIsDemoModalOpen(true)}
              className="px-8 py-4 rounded-2xl bg-gradient-to-r from-cyan-500 to-teal-400 hover:from-cyan-400 hover:to-teal-300 text-slate-950 font-black text-base shadow-xl shadow-cyan-500/25 transition-all hover:scale-105 cursor-pointer"
            >
              Book a 1-on-1 Live Demo
            </button>
            <Link
              href="/login"
              className="px-8 py-4 rounded-2xl bg-slate-900 hover:bg-slate-800 text-white font-bold text-base border border-slate-700 transition-all hover:scale-105 shadow-md"
            >
              Sign In to Clinical Workspace
            </Link>
          </div>
        </div>
      </section>

      {/* 11. COMPREHENSIVE EXECUTIVE FOOTER */}
      <footer className="border-t border-slate-800/80 bg-[#05070B] pt-16 pb-12 text-slate-400 text-xs sm:text-sm">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-12">
          <div className="grid grid-cols-2 md:grid-cols-5 gap-8">
            {/* Column 1: Brand Info */}
            <div className="col-span-2 space-y-4">
              <Link href="/" className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-xl bg-gradient-to-tr from-cyan-500 to-emerald-400 p-[1px] flex items-center justify-center">
                  <div className="w-full h-full bg-[#080B11] rounded-[11px] flex items-center justify-center text-cyan-400 font-bold">
                    <HeartPulse className="w-5 h-5 text-cyan-400" />
                  </div>
                </div>
                <span className="text-lg font-black text-white tracking-tight">
                  Anan<span className="text-cyan-400">HMS</span>
                </span>
              </Link>
              <p className="text-xs text-slate-400 max-w-sm leading-relaxed">
                Next-generation cloud hospital and clinic management platform. Powering digital health records,
                queue systems, IPD bed wards, diagnostic LIMS, and automated billing.
              </p>
              <div className="flex items-center gap-3 pt-2 text-xs text-slate-400">
                <span className="w-2 h-2 rounded-full bg-emerald-400" />
                <span>All Systems Operational • 99.99% Cloud SLA</span>
              </div>
            </div>

            {/* Column 2: Solutions */}
            <div className="space-y-3">
              <div className="font-extrabold text-white uppercase text-xs tracking-wider">Solutions</div>
              <ul className="space-y-2 text-xs">
                <li><a href="#solutions" className="hover:text-cyan-400 transition-colors">Hospital Management (HIS)</a></li>
                <li><a href="#solutions" className="hover:text-cyan-400 transition-colors">Clinic &amp; Polyclinic</a></li>
                <li><a href="#solutions" className="hover:text-cyan-400 transition-colors">Diagnostic LIMS</a></li>
                <li><a href="#solutions" className="hover:text-cyan-400 transition-colors">Pharmacy &amp; POS ERP</a></li>
                <li><a href="#solutions" className="hover:text-cyan-400 transition-colors">Inpatient (IPD) Beds</a></li>
                <li><a href="#solutions" className="hover:text-cyan-400 transition-colors">Revenue &amp; TPA Billing</a></li>
              </ul>
            </div>

            {/* Column 3: Features */}
            <div className="space-y-3">
              <div className="font-extrabold text-white uppercase text-xs tracking-wider">Features</div>
              <ul className="space-y-2 text-xs">
                <li><a href="#preview" className="hover:text-cyan-400 transition-colors">Smart Live Queue</a></li>
                <li><a href="#compliance" className="hover:text-cyan-400 transition-colors">ABDM M1-M3 Gateway</a></li>
                <li><a href="#compliance" className="hover:text-cyan-400 transition-colors">Machine Analyzer Sync</a></li>
                <li><a href="#roi-calc" className="hover:text-cyan-400 transition-colors">ROI Calculator</a></li>
                <li><Link href="/portal" className="hover:text-cyan-400 transition-colors">Patient Mobile Portal</Link></li>
              </ul>
            </div>

            {/* Column 4: Quick Portals */}
            <div className="space-y-3">
              <div className="font-extrabold text-white uppercase text-xs tracking-wider">Access</div>
              <ul className="space-y-2 text-xs">
                <li><Link href="/login" className="hover:text-cyan-400 transition-colors font-bold text-white">Doctor / Staff Sign In</Link></li>
                <li><Link href="/portal" className="hover:text-cyan-400 transition-colors">Patient Portal Login</Link></li>
                <li><a href="mailto:support@ananhms.cloud" className="hover:text-cyan-400 transition-colors">Contact Support</a></li>
              </ul>
            </div>
          </div>

          <div className="pt-8 border-t border-slate-800/80 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-slate-500">
            <div>
              &copy; {new Date().getFullYear()} Anan HMS Platform. All rights reserved.
            </div>
            <div className="flex items-center gap-6">
              <span>HIPAA Compliant</span>
              <span>ABDM Certified</span>
              <span>HL7 FHIR Ready</span>
              <span>ISO 27001</span>
            </div>
          </div>
        </div>
      </footer>

      {/* 12. INTERACTIVE DEMO BOOKING MODAL */}
      {isDemoModalOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby={`${formId}-title`}
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-md animate-fade-in"
        >
          <div className="relative w-full max-w-lg rounded-3xl bg-slate-900 border border-slate-700/80 p-6 sm:p-8 shadow-2xl space-y-6">
            <button
              onClick={resetDemoModal}
              className="absolute top-5 right-5 text-slate-400 hover:text-white p-1 rounded-lg hover:bg-slate-800 transition-colors"
              title="Close Dialog"
            >
              <X className="w-5 h-5" />
            </button>

            {!demoSubmitted ? (
              <>
                <div className="space-y-2">
                  <div className="inline-flex items-center gap-1.5 px-3 py-0.5 rounded-full bg-cyan-500/10 text-cyan-400 border border-cyan-500/20 text-xs font-bold uppercase tracking-wider">
                    Personalized Sandbox Tour
                  </div>
                  <h3 id={`${formId}-title`} className="text-2xl font-black text-white tracking-tight">
                    Schedule a 1-on-1 Live Demo
                  </h3>
                  <p className="text-xs text-slate-400">
                    See how Anan HMS streamlines your outpatient queue, electronic prescriptions, lab
                    analyzers, and billing in 20 minutes.
                  </p>
                </div>

                <form onSubmit={handleDemoSubmit} className="space-y-4">
                  <div className="space-y-1">
                    <label htmlFor={`${formId}-name`} className="text-xs font-bold text-slate-300">
                      Full Name *
                    </label>
                    <input
                      id={`${formId}-name`}
                      type="text"
                      required
                      placeholder="Dr. Eleanor Vance"
                      value={demoForm.fullName}
                      onChange={(e) => setDemoForm({ ...demoForm, fullName: e.target.value })}
                      className="w-full px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-700 text-white text-sm focus:outline-none focus:border-cyan-400 transition-colors"
                    />
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div className="space-y-1">
                      <label htmlFor={`${formId}-email`} className="text-xs font-bold text-slate-300">
                        Work Email *
                      </label>
                      <input
                        id={`${formId}-email`}
                        type="email"
                        required
                        placeholder="doctor@apexcare.com"
                        value={demoForm.email}
                        onChange={(e) => setDemoForm({ ...demoForm, email: e.target.value })}
                        className="w-full px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-700 text-white text-sm focus:outline-none focus:border-cyan-400 transition-colors"
                      />
                    </div>
                    <div className="space-y-1">
                      <label htmlFor={`${formId}-phone`} className="text-xs font-bold text-slate-300">
                        Mobile / WhatsApp *
                      </label>
                      <input
                        id={`${formId}-phone`}
                        type="tel"
                        required
                        placeholder="+91 98765 43210"
                        value={demoForm.phone}
                        onChange={(e) => setDemoForm({ ...demoForm, phone: e.target.value })}
                        className="w-full px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-700 text-white text-sm focus:outline-none focus:border-cyan-400 transition-colors"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div className="space-y-1">
                      <label htmlFor={`${formId}-facility`} className="text-xs font-bold text-slate-300">
                        Facility Type
                      </label>
                      <select
                        id={`${formId}-facility`}
                        value={demoForm.facilityType}
                        onChange={(e) => setDemoForm({ ...demoForm, facilityType: e.target.value })}
                        className="w-full px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-700 text-white text-sm focus:outline-none focus:border-cyan-400 transition-colors"
                      >
                        <option>Clinic / Polyclinic</option>
                        <option>Hospital (25 - 100 Beds)</option>
                        <option>Enterprise Hospital (100+ Beds)</option>
                        <option>Diagnostic Laboratory</option>
                        <option>Pharmacy Chain</option>
                      </select>
                    </div>

                    <div className="space-y-1">
                      <label htmlFor={`${formId}-doctors`} className="text-xs font-bold text-slate-300">
                        Doctor Count
                      </label>
                      <select
                        id={`${formId}-doctors`}
                        value={demoForm.doctorsCount}
                        onChange={(e) => setDemoForm({ ...demoForm, doctorsCount: e.target.value })}
                        className="w-full px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-700 text-white text-sm focus:outline-none focus:border-cyan-400 transition-colors"
                      >
                        <option>1 - 5 Doctors</option>
                        <option>6 - 20 Doctors</option>
                        <option>21 - 50 Doctors</option>
                        <option>50+ Doctors</option>
                      </select>
                    </div>
                  </div>

                  <div className="space-y-1">
                    <label htmlFor={`${formId}-module`} className="text-xs font-bold text-slate-300">
                      Primary Interest
                    </label>
                    <select
                      id={`${formId}-module`}
                      value={demoForm.primaryModule}
                      onChange={(e) => setDemoForm({ ...demoForm, primaryModule: e.target.value })}
                      className="w-full px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-700 text-white text-sm focus:outline-none focus:border-cyan-400 transition-colors"
                    >
                      <option>Complete Integrated Suite (HIS, LIMS, Queue, Pharmacy)</option>
                      <option>Clinic OPD &amp; Waiting Queue Management</option>
                      <option>Laboratory LIMS &amp; Machine Interfacing</option>
                      <option>Inpatient (IPD) Ward &amp; Bed Grid</option>
                      <option>ABDM Ayushman Bharat Integration</option>
                    </select>
                  </div>

                  {demoError && (
                    <div className="p-3 rounded-xl bg-rose-500/10 border border-rose-500/30 text-xs text-rose-300">
                      {demoError}
                    </div>
                  )}

                  <button
                    type="submit"
                    disabled={isDemoSubmitting}
                    className="w-full py-3.5 rounded-xl bg-gradient-to-r from-cyan-500 to-teal-400 hover:from-cyan-400 hover:to-teal-300 text-slate-950 font-black text-sm shadow-xl shadow-cyan-500/25 transition-all cursor-pointer mt-2 disabled:opacity-50 flex items-center justify-center gap-2"
                  >
                    {isDemoSubmitting ? (
                      <>
                        <div className="w-4 h-4 border-2 border-slate-950 border-t-transparent rounded-full animate-spin" />
                        <span>Sending Request via AWS SES...</span>
                      </>
                    ) : (
                      <span>Confirm Demo Booking Request</span>
                    )}
                  </button>
                </form>
              </>
            ) : (
              <div className="py-6 text-center space-y-4 animate-fade-in">
                <div className="w-16 h-16 rounded-full bg-emerald-500/20 text-emerald-400 border border-emerald-500/40 flex items-center justify-center mx-auto">
                  <CheckCircle2 className="w-8 h-8" />
                </div>
                <div className="space-y-1">
                  <h3 className="text-2xl font-black text-white">Demo Request Confirmed!</h3>
                  <p className="text-sm text-slate-300">
                    Thank you, <strong className="text-cyan-400">{demoForm.fullName}</strong>. Our clinical
                    solutions specialist will reach out within 2 hours at <span className="text-white">{demoForm.email}</span>.
                  </p>
                </div>
                <div className="p-4 rounded-xl bg-slate-950/70 border border-slate-800 text-xs text-slate-400">
                  Want instant access right now? You can test drive the platform sandbox immediately.
                </div>
                <div className="flex flex-col sm:flex-row gap-3 pt-2">
                  <Link
                    href="/login"
                    className="flex-1 py-3 rounded-xl bg-cyan-500 hover:bg-cyan-400 text-slate-950 font-extrabold text-xs text-center transition-all"
                  >
                    Launch Demo Sandbox
                  </Link>
                  <button
                    onClick={resetDemoModal}
                    className="flex-1 py-3 rounded-xl bg-slate-800 hover:bg-slate-700 text-white font-bold text-xs transition-all cursor-pointer"
                  >
                    Close
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

/**
 * Helper SVG icon component for CloudCheck
 */
function CloudCheckIcon({ className }: { className?: string }) {
  return (
    <svg
      className={className}
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      viewBox="0 0 24 24"
    >
      <path d="M4 14.899A7 7 0 1 1 15.71 8h1.79a4.5 4.5 0 0 1 2.5 8.242" />
      <path d="m9 15 2 2 4-4" />
    </svg>
  );
}
