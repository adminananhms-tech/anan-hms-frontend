/**
 * File: src/app/hospital-management-software/page.tsx
 *
 * Purpose:
 * Flagship, bespoke product presentation and conversion page for Anan HMS.
 * Implements a modern, clean, posh healthcare enterprise aesthetic tailored specifically
 * to Indian hospitals, polyclinics, and diagnostic centers (10–200+ beds).
 * Features signature white and light blue medical themes,
 * interactive live clinical telemetry deck, real-time ROI savings engine, and AWS SES demo dispatch.
 *
 * Why this file exists:
 * Hospitals evaluating health-tech solutions require a trustworthy, modern, and transparent
 * platform that stands distinctly apart from legacy clunky software. This page articulates
 * Anan HMS's unique value proposition: zero per-user seat penalties, ABDM M1-M3 certification,
 * NABH e-audit trails, rapid 15-second OPD intake, and integrated IPD bed management.
 *
 * Important:
 * - Designed uniquely for Anan HMS with bespoke clinical interactive telemetry and white & light blue branding.
 * - Interactive department simulator allowing prospective clients to preview OPD, IPD, OT, Lab, and Billing.
 * - Real-time ROI slider calculating financial and administrative time savings.
 * - Submits live demo requests to `/api/book-demo` with immediate AWS SES transactional emails.
 *
 * Related features:
 * - Root public homepage (/page.tsx) which displays this showcase.
 * - Live demo booking endpoint (/api/book-demo).
 * - Clinical console routes (/dashboard, /login, /portal, /queue).
 */

"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useAuth } from "@/context/AuthContext";
import {
  HeartPulse,
  CheckCircle2,
  ChevronDown,
  FileText,
  MessageCircle,
  ShieldCheck,
  X,
  TrendingUp,
  WifiOff,
  Layers,
  AlertCircle,
  Sparkles,
  ArrowRight,
  Zap,
  Lock,
  CheckCircle,
  Menu,
} from "lucide-react";

/**
 * Interface: BookingFormState
 * Form state model capturing prospect hospital specifications for live demo scheduling.
 */
interface BookingFormState {
  fullName: string;
  email: string;
  phone: string;
  hospitalName: string;
  city: string;
  bedsCount: string;
  doctorsCount: string;
  preferredDate: string;
  preferredTime: string;
  modules: string[];
  notes: string;
}

/**
 * Constant: MODULE_OPTIONS
 * Core modules available for hospital evaluation during live walkthroughs.
 */
const MODULE_OPTIONS = [
  "Smart OPD & Token Queue",
  "IPD Wards & ICU Bed Matrix",
  "Modular OT Scheduling",
  "LIS Pathology Analyzer Sync",
  "Radiology RIS & PACS Link",
  "In-house Pharmacy ERP",
  "GST Billing & Cashless TPA",
  "ABDM M1-M3 Health ID",
];

/**
 * Constant: FAQ_ITEMS
 * Real-world questions evaluated by hospital administrators and medical directors.
 */
const FAQ_ITEMS = [
  {
    q: "How does Anan HMS handle Internet disconnections during busy OPD hours?",
    a: "Anan HMS employs an active offline-first local cache with secure 7-day cryptographic tokens. When local broadband or fiber cuts occur, receptionists can continue issuing OPD tokens and generating emergency invoices. Data automatically syncs seamlessly to the cloud as soon as connectivity resumes.",
  },
  {
    q: "Are we charged extra when our hospital hires more doctors, nurses, or staff?",
    a: "No. Unlike legacy vendors that penalize growth by charging ₹499–999 per doctor or user every month, Anan HMS operates strictly on a flat facility subscription. You can add unlimited doctors, resident nurses, billing clerks, and pharmacists without paying a single rupee more.",
  },
  {
    q: "How quickly can our hospital transition from paper or legacy desktop software?",
    a: "Our specialized clinical onboarding team completes data migration (patient masters, past clinical summaries, tariff price lists, drug catalogs) within 48 to 72 hours. Your doctors and staff require less than 90 minutes of intuitive training to operate confidently.",
  },
  {
    q: "Is Anan HMS compliant with Ayushman Bharat (ABDM) and NABH guidelines?",
    a: "Yes. Anan HMS is pre-configured with Ayushman Bharat Digital Mission (ABDM M1, M2, and M3) integration for ABHA ID creation, health record linking, and national health registry sync. Additionally, all patient alterations produce tamper-evident audit logs conforming strictly to NABH accreditation standards.",
  },
  {
    q: "Does the system support Operation Theatre (OT) scheduling and anaesthesia records?",
    a: "Yes. The Hospital Pro and Enterprise plans provide surgical scheduling, PAC (Pre-Anaesthetic Checkup) clearance notes, surgeon and anaesthetist roster tracking, implant batch tracking, and post-operative recovery charts.",
  },
  {
    q: "Can our diagnostic lab connect directly to pathology analyzers via bi-directional LIS?",
    a: "Yes. Our LIS module supports ASTM and HL7 bi-directional communication protocols to automatically import numerical results from hematology, biochemistry, and immunoassay analyzers directly into formatted patient reports, eliminating manual data entry mistakes.",
  },
  {
    q: "What hardware or servers do we need to purchase on-premise?",
    a: "Zero capital expenditure on servers. Anan HMS is cloud-native and runs securely on any existing modern web browser, desktop PC, laptop, iPad, or Android tablet. Thermal slip printers and standard barcode scanners plug and play automatically.",
  },
  {
    q: "Can patients view their reports and prescriptions on WhatsApp?",
    a: "Yes. Anan HMS features built-in WhatsApp Business API triggers that automatically deliver token updates, branded PDF prescriptions, diagnostic test results, and discharge summaries directly to the patient's phone.",
  },
];

type DepartmentId = "opd" | "ipd" | "ot" | "lab" | "billing" | "pharmacy";

/**
 * Function: HospitalManagementSoftwarePage
 *
 * Why:
 * Serves as the primary bespoke product marketing and conversion showcase for Anan HMS.
 *
 * Business rule:
 * Showcases Anan HMS's unique clinical features, flat transparent pricing, real-time interactive
 * department telemetry, ROI savings calculator, and 1-click AWS SES live demo booking.
 *
 * Important / Constraints:
 * - Clean, posh aesthetic featuring refined white, slate, and light blue medical palette.
 * - Multi-select demo booking submits to `/api/book-demo` with zero data loss.
 *
 * Side effects / Dependencies:
 * - Submits live demo request payload to `/api/book-demo`.
 */
export default function HospitalManagementSoftwarePage() {
  const router = useRouter();
  const { isAuthenticated } = useAuth();

  // Active department in the interactive live clinical simulation deck
  const [activeDept, setActiveDept] = useState<DepartmentId>("opd");

  // WHY: Controls mobile/tablet slide-down drawer to prevent header nav links from colliding
  // with right-side action buttons on laptop and intermediate viewport sizes (below 1280px).
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  // Interactive ROI Calculator State
  const [calcDoctors, setCalcDoctors] = useState<number>(8);
  const [calcBeds, setCalcBeds] = useState<number>(45);

  // Derived ROI calculations comparing per-seat model (Rs. 699/user) vs Anan HMS flat rate
  const totalHospitalStaff = calcDoctors * 3 + Math.round(calcBeds * 0.8);
  const competitorSeatCost = totalHospitalStaff * 699;
  const ananFlatCost = 6999;
  const monthlySavings = Math.max(0, competitorSeatCost - ananFlatCost);
  const annualSavings = monthlySavings * 12;
  const hoursReclaimedWeekly = Math.round(calcDoctors * 4.2 + calcBeds * 0.5);

  // FAQ Accordion Open State
  const [openFaqIndex, setOpenFaqIndex] = useState<number | null>(0);

  // Demo Booking Modal State
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [bookingSuccess, setBookingSuccess] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  // Demo Booking Form State
  const [formData, setFormData] = useState<BookingFormState>({
    fullName: "",
    email: "",
    phone: "",
    hospitalName: "",
    city: "",
    bedsCount: "30 - 80 beds",
    doctorsCount: "6 - 15 Doctors",
    preferredDate: new Date(Date.now() + 86400000).toISOString().split("T")[0],
    preferredTime: "11:30 AM IST",
    modules: ["Smart OPD & Token Queue", "IPD Wards & ICU Bed Matrix", "GST Billing & Cashless TPA"],
    notes: "",
  });

  /**
   * Function: handleModuleToggle
   *
   * Why:
   * Handles multi-select for requested modules in the booking dialog.
   */
  const handleModuleToggle = (moduleName: string) => {
    setFormData((prev) => {
      const exists = prev.modules.includes(moduleName);
      return {
        ...prev,
        modules: exists
          ? prev.modules.filter((m) => m !== moduleName)
          : [...prev.modules, moduleName],
      };
    });
  };

  /**
   * Function: handleBookingSubmit
   *
   * Why:
   * Dispatches live demo details to `/api/book-demo` via AWS SES SMTP.
   */
  const handleBookingSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);

    if (!formData.fullName || !formData.email || !formData.phone) {
      setErrorMessage("Please fill in your name, work email, and contact phone number.");
      return;
    }

    try {
      setIsSubmitting(true);
      const res = await fetch("/api/book-demo", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(formData),
      });

      const data = await res.json();

      if (!res.ok) {
        throw new Error(data.error || "Failed to submit demo schedule.");
      }

      setBookingSuccess(true);
    } catch (err: unknown) {
      const errMsg = err instanceof Error ? err.message : "Failed to schedule demo. Please try again.";
      console.error("Booking submission error:", err);
      setErrorMessage(errMsg);
    } finally {
      setIsSubmitting(false);
    }
  };

  const resetForm = () => {
    setBookingSuccess(false);
    setErrorMessage(null);
    setIsModalOpen(false);
    setFormData({
      fullName: "",
      email: "",
      phone: "",
      hospitalName: "",
      city: "",
      bedsCount: "30 - 80 beds",
      doctorsCount: "6 - 15 Doctors",
      preferredDate: new Date(Date.now() + 86400000).toISOString().split("T")[0],
      preferredTime: "11:30 AM IST",
      modules: ["Smart OPD & Token Queue", "IPD Wards & ICU Bed Matrix", "GST Billing & Cashless TPA"],
      notes: "",
    });
  };

  /**
   * Smoothly scrolls to target section on landing page while accounting for sticky header offset
   */
  const scrollToSection = (e: React.MouseEvent<HTMLAnchorElement>, id: string) => {
    e.preventDefault();
    setMobileMenuOpen(false);
    const element = document.getElementById(id);
    if (element) {
      element.scrollIntoView({ behavior: "smooth" });
      window.history.pushState(null, "", `#${id}`);
    }
  };

  return (
    <div className="min-h-screen bg-[#F8FAFC] text-slate-900 font-sans selection:bg-sky-600 selection:text-white">
      {/* 1. CLEAN GLASSMORPHIC HEADER */}
      <header
        className="fixed inset-x-0 top-0 z-50 transition-colors"
        style={{
          backgroundColor: "rgba(255, 255, 255, 0.96)",
          boxShadow: "0 1px 3px rgba(0, 0, 0, 0.05), 0 8px 24px rgba(15, 23, 42, 0.03)",
          backdropFilter: "blur(12px)",
        }}
      >
        <nav className="mx-auto flex max-w-7xl items-center justify-between px-4 sm:px-6 py-3.5 gap-4">
          {/* Brand Logo */}
          <Link href="/" className="flex items-center gap-2.5 shrink-0 group">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-tr from-sky-600 to-sky-400 flex items-center justify-center text-white shadow-md shadow-sky-600/20 group-hover:scale-105 transition-transform">
              <HeartPulse className="w-5 h-5 text-white" />
            </div>
            <div className="flex flex-col">
              <span className="text-xl font-black tracking-tight text-slate-900 flex items-center gap-1 leading-tight">
                Anan<span className="text-sky-600">HMS</span>
              </span>
              <span className="text-[11px] sm:text-xs text-slate-500 font-bold tracking-wider uppercase">
                Clinical OS & Cloud Hospital
              </span>
            </div>
          </Link>

          {/* Navigation Links (Desktop & Landscape Tablets) */}
          <div className="hidden lg:flex items-center gap-3.5 xl:gap-5 shrink-0">
            <a
              href="#tour"
              onClick={(e) => scrollToSection(e, "tour")}
              className="text-xs xl:text-sm font-medium text-slate-700 hover:text-sky-600 transition-colors whitespace-nowrap cursor-pointer"
            >
              Tour
            </a>
            <a
              href="#departments"
              onClick={(e) => scrollToSection(e, "departments")}
              className="text-xs xl:text-sm font-medium text-slate-700 hover:text-sky-600 transition-colors whitespace-nowrap cursor-pointer"
            >
              Departments
            </a>
            <a
              href="#advantages"
              onClick={(e) => scrollToSection(e, "advantages")}
              className="text-xs xl:text-sm font-medium text-slate-700 hover:text-sky-600 transition-colors whitespace-nowrap cursor-pointer"
            >
              Why Anan
            </a>
            <a
              href="#pricing"
              onClick={(e) => scrollToSection(e, "pricing")}
              className="text-xs xl:text-sm font-medium text-slate-700 hover:text-sky-600 transition-colors whitespace-nowrap cursor-pointer"
            >
              Pricing Plans
            </a>
            <a
              href="#calculator"
              onClick={(e) => scrollToSection(e, "calculator")}
              className="text-xs xl:text-sm font-medium text-slate-700 hover:text-sky-600 transition-colors whitespace-nowrap cursor-pointer"
            >
              ROI Estimator
            </a>
            <a
              href="#abdm"
              onClick={(e) => scrollToSection(e, "abdm")}
              className="text-xs xl:text-sm font-medium text-slate-700 hover:text-sky-600 transition-colors whitespace-nowrap cursor-pointer"
            >
              ABDM &amp; Security
            </a>
            <a
              href="#faqs"
              onClick={(e) => scrollToSection(e, "faqs")}
              className="text-xs xl:text-sm font-medium text-slate-700 hover:text-sky-600 transition-colors whitespace-nowrap cursor-pointer"
            >
              FAQ
            </a>
          </div>

          {/* Right Action Buttons */}
          <div className="hidden sm:flex items-center gap-2.5 sm:gap-3 shrink-0">
            {isAuthenticated ? (
              <button
                onClick={() => router.push("/dashboard")}
                className="text-xs sm:text-sm font-bold text-sky-600 hover:text-sky-700 hover:underline whitespace-nowrap cursor-pointer"
              >
                Go to Clinical Console →
              </button>
            ) : (
              <Link
                href="/login"
                className="text-xs sm:text-sm font-semibold text-slate-700 hover:text-sky-600 px-2.5 sm:px-3 py-1.5 rounded-lg hover:bg-slate-100 transition-colors whitespace-nowrap"
              >
                Doctor / Staff Login
              </Link>
            )}
            <button
              onClick={() => setIsModalOpen(true)}
              className="inline-flex items-center justify-center gap-1.5 rounded-xl font-bold transition-all bg-sky-600 hover:bg-sky-700 text-white px-3.5 sm:px-5 py-2 sm:py-2.5 text-xs sm:text-sm shadow-sm hover:shadow-md shadow-sky-600/20 cursor-pointer whitespace-nowrap"
            >
              Book Live Demo
            </button>
          </div>

          {/* Mobile & Tablet Hamburger Toggle */}
          <div className="flex lg:hidden items-center gap-2.5">
            <button
              onClick={() => setIsModalOpen(true)}
              className="sm:hidden inline-flex items-center justify-center rounded-xl font-bold bg-sky-600 text-white px-4 py-2 text-sm shadow-sm whitespace-nowrap cursor-pointer hover:bg-sky-700 transition"
            >
              Demo
            </button>
            <button
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
              className="p-2.5 rounded-xl text-slate-700 hover:bg-slate-100 transition-colors cursor-pointer"
              aria-label="Toggle navigation menu"
            >
              {mobileMenuOpen ? <X className="w-6 h-6 text-slate-800" /> : <Menu className="w-6 h-6 text-slate-800" />}
            </button>
          </div>
        </nav>

        {/* Mobile & Tablet Backdrop Overlay */}
        {mobileMenuOpen && (
          <div
            className="fixed inset-0 bg-slate-900/40 backdrop-blur-xs z-40 lg:hidden"
            onClick={() => setMobileMenuOpen(false)}
            aria-hidden="true"
          />
        )}

        {/* Mobile & Tablet Slide-Down Dropdown Menu */}
        {mobileMenuOpen && (
          <div className="relative z-50 lg:hidden bg-white/98 backdrop-blur-xl border-b border-slate-200 px-5 sm:px-6 py-5 space-y-4 animate-in fade-in slide-in-from-top-2 duration-150 max-h-[88vh] overflow-y-auto shadow-2xl">
            <div className="flex flex-col space-y-1.5 text-base font-semibold text-slate-800">
              <a
                href="#tour"
                onClick={(e) => scrollToSection(e, "tour")}
                className="py-3 px-3.5 rounded-xl hover:bg-sky-50 hover:text-sky-600 transition-colors cursor-pointer"
              >
                Tour &amp; Demo
              </a>
              <a
                href="#departments"
                onClick={(e) => scrollToSection(e, "departments")}
                className="py-3 px-3.5 rounded-xl hover:bg-sky-50 hover:text-sky-600 transition-colors cursor-pointer"
              >
                Hospital Departments
              </a>
              <a
                href="#advantages"
                onClick={(e) => scrollToSection(e, "advantages")}
                className="py-3 px-3.5 rounded-xl hover:bg-sky-50 hover:text-sky-600 transition-colors cursor-pointer"
              >
                Why Anan HMS
              </a>
              <a
                href="#pricing"
                onClick={(e) => scrollToSection(e, "pricing")}
                className="py-3 px-3.5 rounded-xl hover:bg-sky-50 hover:text-sky-600 transition-colors cursor-pointer"
              >
                Pricing Plans
              </a>
              <a
                href="#calculator"
                onClick={(e) => scrollToSection(e, "calculator")}
                className="py-3 px-3.5 rounded-xl hover:bg-sky-50 hover:text-sky-600 transition-colors cursor-pointer"
              >
                ROI Estimator
              </a>
              <a
                href="#abdm"
                onClick={(e) => scrollToSection(e, "abdm")}
                className="py-3 px-3.5 rounded-xl hover:bg-sky-50 hover:text-sky-600 transition-colors cursor-pointer"
              >
                ABDM &amp; Security
              </a>
              <a
                href="#faqs"
                onClick={(e) => scrollToSection(e, "faqs")}
                className="py-3 px-3.5 rounded-xl hover:bg-sky-50 hover:text-sky-600 transition-colors cursor-pointer"
              >
                FAQ
              </a>
            </div>

            <div className="pt-4 border-t border-slate-200 flex flex-col gap-3">
              {isAuthenticated ? (
                <button
                  onClick={() => {
                    setMobileMenuOpen(false);
                    router.push("/dashboard");
                  }}
                  className="w-full text-center py-3.5 text-base font-bold text-sky-600 rounded-xl bg-sky-50 hover:bg-sky-100 transition cursor-pointer"
                >
                  Go to Clinical Console →
                </button>
              ) : (
                <Link
                  href="/login"
                  onClick={() => setMobileMenuOpen(false)}
                  className="w-full text-center py-3 text-base font-semibold text-slate-800 rounded-xl bg-slate-100 hover:bg-slate-200 transition"
                >
                  Doctor / Staff Login
                </Link>
              )}
              <button
                onClick={() => {
                  setMobileMenuOpen(false);
                  setIsModalOpen(true);
                }}
                className="w-full text-center py-3.5 text-base font-bold text-white rounded-xl bg-sky-600 hover:bg-sky-700 shadow-md shadow-sky-600/20 transition cursor-pointer"
              >
                Book Live Demo
              </button>
              <div className="grid grid-cols-2 gap-2.5 pt-1 text-sm">
                <a
                  href="https://wa.me/918828056288"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex items-center justify-center gap-2 py-3 px-3 rounded-xl bg-emerald-50 text-emerald-800 border border-emerald-200 font-bold text-center"
                >
                  <span>💬 WhatsApp</span>
                </a>
                <a
                  href="tel:+918828056288"
                  className="flex items-center justify-center gap-2 py-3 px-3 rounded-xl bg-slate-50 text-slate-800 border border-slate-200 font-bold text-center"
                >
                  <span>📞 Call Us</span>
                </a>
              </div>
            </div>
          </div>
        )}
      </header>

      {/* 2. HERO SECTION: Signature White & Light Blue Theme */}
      <section className="bg-gradient-to-b from-sky-50 via-white to-sky-50/40 pt-28 sm:pt-32 pb-16 sm:pb-24 text-slate-900 relative overflow-hidden border-b border-sky-100">
        {/* Subtle background ambient lights */}
        <div className="absolute top-0 right-1/4 w-96 h-96 bg-sky-200/40 rounded-full blur-3xl pointer-events-none" />
        <div className="absolute bottom-0 left-10 w-80 h-80 bg-blue-100/50 rounded-full blur-3xl pointer-events-none" />

        <div className="mx-auto max-w-7xl px-4 sm:px-6 relative z-10">
          <div className="grid items-center gap-8 lg:gap-12 lg:grid-cols-12">
            {/* Left Hero Pitch */}
            <div className="lg:col-span-7">
              {/* Trust Badge */}
              <div className="inline-flex items-center gap-2 rounded-full bg-sky-50 border border-sky-200 px-4 py-1.5 text-xs sm:text-sm font-bold text-sky-800 mb-4 sm:mb-5 shadow-xs max-w-full leading-snug">
                <Sparkles className="w-4 h-4 text-sky-600 shrink-0" />
                <span>Ayushman Bharat (ABDM M1–M3) · NABH Ready · 99.99% Cloud SLA</span>
              </div>

              <h1 className="text-3xl sm:text-5xl lg:text-6xl font-extrabold tracking-tight text-slate-900 leading-[1.16]">
                The Modern Hospital OS for{" "}
                <span className="text-transparent bg-clip-text bg-gradient-to-r from-sky-600 via-sky-500 to-blue-600">
                  Zero Clinical Friction.
                </span>
              </h1>

              <p className="mt-4 sm:mt-6 max-w-xl text-base sm:text-lg md:text-xl text-slate-600 leading-relaxed font-normal">
                Empowering Indian hospitals and nursing homes (10–200+ beds) with ultra-fast OPD queue tokens,
                interactive IPD bed telemetry, modular OT planning, integrated LIS lab analyzers, and cashless TPA billing.
                All at an honest, flat rate with{" "}
                <strong className="text-slate-900 underline decoration-sky-400 decoration-2">
                  zero per-user licensing fees.
                </strong>
              </p>

              {/* Primary Action Group */}
              <div className="mt-6 sm:mt-8 flex flex-col sm:flex-row items-stretch sm:items-center gap-3.5 sm:gap-4">
                <button
                  onClick={() => setIsModalOpen(true)}
                  className="w-full sm:w-auto inline-flex items-center justify-center gap-2.5 rounded-xl font-bold transition-all bg-sky-600 text-white hover:bg-sky-700 px-7 sm:px-8 py-4 text-base sm:text-lg shadow-xl shadow-sky-600/20 cursor-pointer"
                >
                  <span>Book 1-on-1 Hospital Demo</span>
                  <ArrowRight className="w-5 h-5" />
                </button>
                <a
                  href="#tour"
                  className="w-full sm:w-auto inline-flex items-center justify-center gap-2 rounded-xl font-bold transition-colors bg-white hover:bg-sky-50 text-sky-700 border border-sky-200 px-6 sm:px-7 py-4 text-base sm:text-lg shadow-xs cursor-pointer text-center"
                >
                  Explore Interactive Tour
                </a>
              </div>

              <p className="mt-3.5 text-xs sm:text-sm text-slate-600 font-medium">
                ✓ 30-Day Risk-Free Trial · ✓ 48-Hour Full Hospital Onboarding · ✓ Unlimited Doctors &amp; Staff
              </p>

              {/* Hero Key Metrics Bar */}
              <div className="mt-8 sm:mt-10 grid grid-cols-3 gap-3 sm:gap-6 border-t border-sky-100 pt-6 sm:pt-8 max-w-lg">
                <div>
                  <p className="text-2xl sm:text-3xl lg:text-4xl font-black text-sky-600">1,800+</p>
                  <p className="mt-1 text-xs sm:text-sm font-semibold text-slate-600 leading-normal">Healthcare Facilities</p>
                </div>
                <div>
                  <p className="text-2xl sm:text-3xl lg:text-4xl font-black text-sky-600">15M+</p>
                  <p className="mt-1 text-xs sm:text-sm font-semibold text-slate-600 leading-normal">Patient Records</p>
                </div>
                <div>
                  <p className="text-2xl sm:text-3xl lg:text-4xl font-black text-sky-600">₹0</p>
                  <p className="mt-1 text-xs sm:text-sm font-semibold text-slate-600 leading-normal">Per-Seat Licensing</p>
                </div>
              </div>
            </div>

            {/* Right Hero Visual: Bespoke Live Clinical Telemetry Preview */}
            <div className="lg:col-span-5">
              <div className="rounded-2xl border border-sky-200/90 bg-white p-4 sm:p-6 shadow-xl shadow-sky-900/5 relative">
                {/* Console Bar Header */}
                <div className="flex items-center justify-between border-b border-slate-100 pb-3.5 mb-4">
                  <div className="flex items-center gap-2">
                    <span className="w-3 h-3 rounded-full bg-rose-500/80" />
                    <span className="w-3 h-3 rounded-full bg-amber-500/80" />
                    <span className="w-3 h-3 rounded-full bg-emerald-500/80" />
                    <span className="text-xs font-mono font-bold text-slate-600 ml-2">anan.hospital.telemetry</span>
                  </div>
                  <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold bg-emerald-50 text-emerald-700 border border-emerald-200">
                    <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
                    Live Cloud Sync
                  </span>
                </div>

                {/* Live Department Widget Card */}
                <div className="space-y-3.5">
                  <div className="p-4 rounded-xl bg-sky-50/70 border border-sky-100 flex items-center justify-between">
                    <div>
                      <span className="text-xs uppercase tracking-wider text-sky-700 font-extrabold">OPD Smart Queue</span>
                      <p className="text-sm sm:text-base font-bold text-slate-900 mt-0.5">Token #42 in Consultation</p>
                      <p className="text-xs sm:text-sm text-slate-600">Dr. Sharma · Cardiology OPD-3</p>
                    </div>
                    <span className="px-3 py-1 rounded-lg bg-sky-100 text-sky-800 text-xs font-bold border border-sky-200">
                      4 min wait
                    </span>
                  </div>

                  <div className="p-4 rounded-xl bg-sky-50/70 border border-sky-100 flex items-center justify-between">
                    <div>
                      <span className="text-xs uppercase tracking-wider text-sky-700 font-extrabold">IPD Bed Logistics</span>
                      <p className="text-sm sm:text-base font-bold text-slate-900 mt-0.5">Ward 3B · Bed 14 Occupied</p>
                      <p className="text-xs sm:text-sm text-slate-600">Discharge scheduled 2:00 PM</p>
                    </div>
                    <span className="px-3 py-1 rounded-lg bg-sky-100 text-sky-800 text-xs font-bold border border-sky-200">
                      84% Bed Occupancy
                    </span>
                  </div>

                  <div className="p-4 rounded-xl bg-sky-50/70 border border-sky-100 flex items-center justify-between">
                    <div>
                      <span className="text-xs uppercase tracking-wider text-sky-700 font-extrabold">LIS Diagnostics</span>
                      <p className="text-sm sm:text-base font-bold text-slate-900 mt-0.5">Analyzer CBC Auto-Import</p>
                      <p className="text-xs sm:text-sm text-slate-600">Sample #9812 verified by Pathologist</p>
                    </div>
                    <span className="px-3 py-1 rounded-lg bg-sky-100 text-sky-800 text-xs font-bold border border-sky-200">
                      Auto-Reported
                    </span>
                  </div>

                  {/* WhatsApp Push Simulation */}
                  <div className="p-3.5 rounded-xl bg-emerald-50 border border-emerald-200 text-xs sm:text-sm text-emerald-800 flex items-center gap-2.5 font-medium">
                    <MessageCircle className="w-5 h-5 text-emerald-600 shrink-0" />
                    <span className="truncate">WhatsApp: Rx &amp; Lab report dispatched to patient +91 98765...</span>
                  </div>
                </div>

                <div className="mt-4 pt-3 border-t border-slate-100 text-center">
                  <p className="text-xs sm:text-sm text-slate-600 font-medium">
                    Unified database · Zero dual entry · Offline JWT sync resilience
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 3. EXECUTIVE PROBLEM MATRIX: Legacy Frustrations vs. Anan Solution */}
      <section id="advantages" className="py-20 bg-slate-50 border-b border-slate-200 scroll-mt-20">
        <div className="mx-auto max-w-6xl px-4 sm:px-6">
          <div className="text-center max-w-2xl mx-auto mb-12 sm:mb-14">
            <span className="text-xs font-bold uppercase tracking-wider text-sky-800 bg-sky-100/70 border border-sky-200 px-3.5 py-1.5 rounded-full inline-block">
              The Reality Check
            </span>
            <h2 className="text-3xl sm:text-4xl font-extrabold text-slate-900 mt-3.5">
              Why Indian Hospitals Are Moving Away from Legacy Software
            </h2>
            <p className="text-base sm:text-lg text-slate-600 mt-3 leading-relaxed">
              Most clinical software on the market was built a decade ago with desktop constraints or aggressive per-seat pricing.
            </p>
          </div>

          <div className="grid gap-6 md:grid-cols-3">
            {/* Card 1 */}
            <div className="rounded-2xl border border-slate-200 bg-white p-6 sm:p-7 shadow-xs hover:shadow-md transition-shadow">
              <div className="w-12 h-12 rounded-xl bg-rose-50 border border-rose-200 text-rose-600 flex items-center justify-center mb-5">
                <TrendingUp className="w-6 h-6" />
              </div>
              <h3 className="text-xl font-bold text-slate-900 mb-2">Per-User Pricing Traps</h3>
              <p className="text-sm sm:text-base text-slate-600 leading-relaxed">
                Paying ₹500 to ₹1,000 every month for every single doctor, nurse, and desk operator discourages adding staff and costs lakhs each year.
              </p>
              <div className="mt-5 pt-4 border-t border-slate-100 flex items-center gap-2 text-sm font-bold text-sky-700">
                <CheckCircle className="w-4 h-4 text-sky-600 shrink-0" />
                <span>Anan Solution: 1 Flat Hospital Rate</span>
              </div>
            </div>

            {/* Card 2 */}
            <div className="rounded-2xl border border-slate-200 bg-white p-6 sm:p-7 shadow-xs hover:shadow-md transition-shadow">
              <div className="w-12 h-12 rounded-xl bg-amber-50 border border-amber-200 text-amber-600 flex items-center justify-center mb-5">
                <WifiOff className="w-6 h-6" />
              </div>
              <h3 className="text-xl font-bold text-slate-900 mb-2">Internet Outage Halts OPD</h3>
              <p className="text-sm sm:text-base text-slate-600 leading-relaxed">
                When local broadband drops, traditional cloud software freezes, leaving long queues of agitated patients at registration counters.
              </p>
              <div className="mt-5 pt-4 border-t border-slate-100 flex items-center gap-2 text-sm font-bold text-sky-700">
                <CheckCircle className="w-4 h-4 text-sky-600 shrink-0" />
                <span>Anan Solution: 7-Day Offline Local Cache</span>
              </div>
            </div>

            {/* Card 3 */}
            <div className="rounded-2xl border border-slate-200 bg-white p-6 sm:p-7 shadow-xs hover:shadow-md transition-shadow">
              <div className="w-12 h-12 rounded-xl bg-blue-50 border border-blue-200 text-blue-600 flex items-center justify-center mb-5">
                <Layers className="w-6 h-6" />
              </div>
              <h3 className="text-xl font-bold text-slate-900 mb-2">Siloed Department Islands</h3>
              <p className="text-sm sm:text-base text-slate-600 leading-relaxed">
                Billing on one software, lab tests on another, and pharmacy on standalone retail POS leads to delayed discharges and billing leakages.
              </p>
              <div className="mt-5 pt-4 border-t border-slate-100 flex items-center gap-2 text-sm font-bold text-sky-700">
                <CheckCircle className="w-4 h-4 text-sky-600 shrink-0" />
                <span>Anan Solution: Single Unified Database</span>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 4. INTERACTIVE LIVE TOUR SIMULATOR & DEPARTMENTS EXPLORER */}
      <section id="departments" className="py-20 sm:py-24 bg-white scroll-mt-20 relative">
        <div id="tour" className="scroll-mt-20 absolute -top-20" />
        <div className="mx-auto max-w-6xl px-4 sm:px-6">
          <div className="text-center max-w-2xl mx-auto mb-10 sm:mb-14">
            <span className="text-xs font-bold uppercase tracking-wider text-sky-800 bg-sky-100/70 border border-sky-200 px-3.5 py-1.5 rounded-full inline-block">
              Interactive Workflow Tour
            </span>
            <h2 className="text-3xl sm:text-4xl font-extrabold text-slate-900 mt-3.5">
              Explore Every Hospital Department
            </h2>
            <p className="text-base sm:text-lg text-slate-600 mt-3 leading-relaxed">
              Select any department to inspect how Anan HMS automates clinical and administrative operations.
            </p>
          </div>

          {/* Department Selector Tabs with smooth touch scrolling */}
          <div className="flex gap-2 sm:gap-2.5 overflow-x-auto no-scrollbar pb-3 justify-start sm:justify-center px-1">
            {[
              { id: "opd", label: "Smart OPD" },
              { id: "ipd", label: "IPD & ICU Beds" },
              { id: "ot", label: "Operation Theatre" },
              { id: "lab", label: "LIS Diagnostics" },
              { id: "billing", label: "GST & Cashless TPA" },
              { id: "pharmacy", label: "Pharmacy ERP" },
            ].map((tab) => {
              const active = activeDept === tab.id;
              return (
                <button
                  key={tab.id}
                  onClick={() => setActiveDept(tab.id as DepartmentId)}
                  className={`shrink-0 rounded-full px-5 sm:px-6 py-2.5 sm:py-3 text-sm sm:text-base font-bold transition cursor-pointer border ${
                    active
                      ? "border-sky-600 bg-sky-600 text-white shadow-md shadow-sky-600/20"
                      : "border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100"
                  }`}
                >
                  {tab.label}
                </button>
              );
            })}
          </div>

          {/* Department Detail Display */}
          <div className="mt-8 rounded-2xl sm:rounded-3xl border border-slate-200 bg-slate-50 p-6 sm:p-8 md:p-10 shadow-sm">
            {activeDept === "opd" && (
              <div className="grid md:grid-cols-2 gap-8 items-center">
                <div>
                  <span className="text-xs sm:text-sm font-extrabold text-sky-600 uppercase tracking-wider">Outpatient Workflows</span>
                  <h3 className="text-2xl sm:text-3xl font-extrabold text-slate-900 mt-1">Smart Token Queue &amp; Digital EMR</h3>
                  <p className="text-base sm:text-lg text-slate-600 mt-3 leading-relaxed">
                    Slash OPD counter waiting times by 60%. Issue instant barcode tokens, route patients across multiple consultation rooms,
                    and enable doctors to prescribe with 1-click clinical templates tailored to Indian medical specialties.
                  </p>
                  <ul className="mt-5 space-y-2.5 text-sm sm:text-base text-slate-700 font-medium">
                    <li className="flex items-center gap-2.5">
                      <CheckCircle className="w-4 h-4 text-sky-600 shrink-0" />
                      <span>Automated WhatsApp queue alerts sent to patient phones</span>
                    </li>
                    <li className="flex items-center gap-2.5">
                      <CheckCircle className="w-4 h-4 text-sky-600 shrink-0" />
                      <span>Digital Rx with integrated drug-interaction and allergy alerts</span>
                    </li>
                    <li className="flex items-center gap-2.5">
                      <CheckCircle className="w-4 h-4 text-sky-600 shrink-0" />
                      <span>ABHA Health ID creation and ABDM profile linking in 10 seconds</span>
                    </li>
                  </ul>
                </div>
                <div className="rounded-2xl bg-white border border-slate-200 p-5 sm:p-6 shadow-xs">
                  <div className="flex items-center justify-between pb-3.5 border-b border-slate-100">
                    <span className="text-sm font-bold text-slate-800">Token Display Console</span>
                    <span className="text-xs sm:text-sm text-sky-600 font-bold">Active Queue: 18</span>
                  </div>
                  <div className="mt-4 space-y-3">
                    <div className="p-3.5 rounded-xl bg-sky-50 border border-sky-200 flex items-center justify-between">
                      <span className="font-bold text-sky-950 text-sm sm:text-base">#A-04 · Ramesh Patel</span>
                      <span className="text-xs sm:text-sm font-bold text-sky-700 bg-white px-2.5 py-1 rounded-lg border border-sky-200">Room 1 (Consulting)</span>
                    </div>
                    <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 flex items-center justify-between">
                      <span className="text-slate-800 text-sm sm:text-base font-medium">#A-05 · Sunita Verma</span>
                      <span className="text-xs sm:text-sm font-semibold text-slate-500">Next in line</span>
                    </div>
                    <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 flex items-center justify-between">
                      <span className="text-slate-800 text-sm sm:text-base font-medium">#A-06 · Mohammed Khan</span>
                      <span className="text-xs sm:text-sm font-semibold text-slate-500">Waiting (Vitals recorded)</span>
                    </div>
                  </div>
                </div>
              </div>
            )}

            {activeDept === "ipd" && (
              <div className="grid md:grid-cols-2 gap-8 items-center">
                <div>
                  <span className="text-xs sm:text-sm font-extrabold text-sky-600 uppercase tracking-wider">Inpatient Care</span>
                  <h3 className="text-2xl sm:text-3xl font-extrabold text-slate-900 mt-1">Real-time Ward &amp; ICU Bed Matrix</h3>
                  <p className="text-base sm:text-lg text-slate-600 mt-3 leading-relaxed">
                    Visual telemetry for every bed in General Wards, Semi-Private, Deluxe Rooms, and ICUs. Track admissions,
                    nursing charts, doctor rounds, medication administration, and calculate automatic room tariff accruals.
                  </p>
                  <ul className="mt-5 space-y-2.5 text-sm sm:text-base text-slate-700 font-medium">
                    <li className="flex items-center gap-2.5">
                      <CheckCircle className="w-4 h-4 text-sky-600 shrink-0" />
                      <span>Color-coded bed statuses: Occupied, Vacant, Cleaning, Maintenance</span>
                    </li>
                    <li className="flex items-center gap-2.5">
                      <CheckCircle className="w-4 h-4 text-sky-600 shrink-0" />
                      <span>Digital Nursing Vitals &amp; Doctor Round chart sheets</span>
                    </li>
                    <li className="flex items-center gap-2.5">
                      <CheckCircle className="w-4 h-4 text-sky-600 shrink-0" />
                      <span>Rapid discharge summary generator with ICD-10 coding</span>
                    </li>
                  </ul>
                </div>
                <div className="rounded-2xl bg-white border border-slate-200 p-5 sm:p-6 shadow-xs">
                  <div className="flex items-center justify-between pb-3.5 border-b border-slate-100">
                    <span className="text-sm font-bold text-slate-800">ICU &amp; Deluxe Floor Overview</span>
                    <span className="text-xs sm:text-sm text-emerald-600 font-bold">14 / 16 Beds Active</span>
                  </div>
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 mt-4">
                    {["B-01", "B-02", "B-03", "B-04", "B-05", "B-06", "B-07", "B-08"].map((bed, idx) => (
                      <div
                        key={bed}
                        className={`p-3 rounded-xl text-center text-sm font-bold border ${
                          idx === 3
                            ? "bg-emerald-50 border-emerald-300 text-emerald-700"
                            : idx === 6
                            ? "bg-amber-50 border-amber-300 text-amber-700"
                            : "bg-slate-50 border-slate-200 text-slate-700"
                        }`}
                      >
                        <p>{bed}</p>
                        <span className="text-xs font-semibold block mt-0.5">
                          {idx === 3 ? "Available" : idx === 6 ? "Cleaning" : "Occupied"}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            )}

            {activeDept === "ot" && (
              <div className="grid md:grid-cols-2 gap-8 items-center">
                <div>
                  <span className="text-xs sm:text-sm font-extrabold text-sky-600 uppercase tracking-wider">Surgical Suites</span>
                  <h3 className="text-2xl sm:text-3xl font-extrabold text-slate-900 mt-1">Modular OT Roster &amp; PAC Tracking</h3>
                  <p className="text-base sm:text-lg text-slate-600 mt-3 leading-relaxed">
                    Prevent surgical delays and resource bottlenecks. Schedule primary surgeons, assistant doctors, scrub nurses,
                    and anaesthetists while maintaining complete WHO Surgical Safety checklists.
                  </p>
                  <ul className="mt-5 space-y-2.5 text-sm sm:text-base text-slate-700 font-medium">
                    <li className="flex items-center gap-2.5">
                      <CheckCircle className="w-4 h-4 text-sky-600 shrink-0" />
                      <span>Pre-Anaesthetic Checkup (PAC) clearance workflow</span>
                    </li>
                    <li className="flex items-center gap-2.5">
                      <CheckCircle className="w-4 h-4 text-sky-600 shrink-0" />
                      <span>Implant batch tracking and surgical consumable auto-deduction</span>
                    </li>
                    <li className="flex items-center gap-2.5">
                      <CheckCircle className="w-4 h-4 text-sky-600 shrink-0" />
                      <span>Post-op recovery room transfer and telemetry handoff</span>
                    </li>
                  </ul>
                </div>
                <div className="rounded-2xl bg-white border border-slate-200 p-5 sm:p-6 shadow-xs">
                  <div className="flex items-center justify-between pb-3.5 border-b border-slate-100">
                    <span className="text-sm font-bold text-slate-800">OT Room 1 Schedule</span>
                    <span className="text-xs sm:text-sm text-amber-600 font-bold font-mono">LIVE SURGERY</span>
                  </div>
                  <div className="mt-4 p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-2.5 text-sm">
                    <div className="flex justify-between font-bold text-slate-900">
                      <span>Laparoscopic Cholecystectomy</span>
                      <span className="text-amber-600">In Progress</span>
                    </div>
                    <p className="text-xs sm:text-sm text-slate-600">Lead Surgeon: Dr. K. Mehta · Anaesthetist: Dr. V. Rao</p>
                    <div className="w-full bg-slate-200 h-2 rounded-full overflow-hidden mt-2">
                      <div className="bg-sky-600 h-full w-2/3" />
                    </div>
                    <p className="text-xs text-slate-500 font-medium">PAC Cleared · Antibiotics Administered · WHO Checklist ✓</p>
                  </div>
                </div>
              </div>
            )}

            {activeDept === "lab" && (
              <div className="grid md:grid-cols-2 gap-8 items-center">
                <div>
                  <span className="text-xs sm:text-sm font-extrabold text-sky-600 uppercase tracking-wider">Diagnostic Laboratory</span>
                  <h3 className="text-2xl sm:text-3xl font-extrabold text-slate-900 mt-1">Analyzer-Interfaced Bi-directional LIS</h3>
                  <p className="text-base sm:text-lg text-slate-600 mt-3 leading-relaxed">
                    Automate sample collection, barcode printing, and report generation. Directly capture results from cell counters
                    and biochemistry analyzers with automated high/low panic value alerts.
                  </p>
                  <ul className="mt-5 space-y-2.5 text-sm sm:text-base text-slate-700 font-medium">
                    <li className="flex items-center gap-2.5">
                      <CheckCircle className="w-4 h-4 text-sky-600 shrink-0" />
                      <span>ASTM &amp; HL7 bi-directional analyzer integration</span>
                    </li>
                    <li className="flex items-center gap-2.5">
                      <CheckCircle className="w-4 h-4 text-sky-600 shrink-0" />
                      <span>Color-coded normal, abnormal, and critical panic value flagging</span>
                    </li>
                    <li className="flex items-center gap-2.5">
                      <CheckCircle className="w-4 h-4 text-sky-600 shrink-0" />
                      <span>Digital pathologist signature and WhatsApp PDF delivery</span>
                    </li>
                  </ul>
                </div>
                <div className="rounded-2xl bg-white border border-slate-200 p-5 sm:p-6 shadow-xs">
                  <div className="flex items-center justify-between pb-3.5 border-b border-slate-100">
                    <span className="text-sm font-bold text-slate-800">Complete Blood Count (CBC) Sample #409</span>
                    <span className="text-xs sm:text-sm text-emerald-600 font-bold">Analyzed</span>
                  </div>
                  <div className="mt-4 space-y-2.5 text-sm">
                    <div className="flex justify-between py-2 border-b border-slate-100">
                      <span className="text-slate-700 font-medium">Hemoglobin (Hb)</span>
                      <span className="font-bold text-slate-900">14.2 g/dL (Normal)</span>
                    </div>
                    <div className="flex justify-between py-2 border-b border-slate-100">
                      <span className="text-slate-700 font-medium">Total WBC Count</span>
                      <span className="font-bold text-rose-600">12,800 /uL (High ↑)</span>
                    </div>
                    <div className="flex justify-between py-2">
                      <span className="text-slate-700 font-medium">Platelet Count</span>
                      <span className="font-bold text-slate-900">2.4 Lakh /uL (Normal)</span>
                    </div>
                  </div>
                </div>
              </div>
            )}

            {activeDept === "billing" && (
              <div className="grid md:grid-cols-2 gap-8 items-center">
                <div>
                  <span className="text-xs sm:text-sm font-extrabold text-sky-600 uppercase tracking-wider">Revenue &amp; Claims</span>
                  <h3 className="text-2xl sm:text-3xl font-extrabold text-slate-900 mt-1">GST Billing &amp; Cashless TPA Tracker</h3>
                  <p className="text-base sm:text-lg text-slate-600 mt-3 leading-relaxed">
                    Zero revenue leakages. Consolidate OPD fees, IPD bed tariffs, surgical consumables, pathology investigations,
                    and pharmacy items into a single unified invoice with 1-click GSTR-1 compliant reporting.
                  </p>
                  <ul className="mt-5 space-y-2.5 text-sm sm:text-base text-slate-700 font-medium">
                    <li className="flex items-center gap-2.5">
                      <CheckCircle className="w-4 h-4 text-sky-600 shrink-0" />
                      <span>Cashless TPA pre-authorization, query, and final claim tracker</span>
                    </li>
                    <li className="flex items-center gap-2.5">
                      <CheckCircle className="w-4 h-4 text-sky-600 shrink-0" />
                      <span>Split billing between insurance copay and patient share</span>
                    </li>
                    <li className="flex items-center gap-2.5">
                      <CheckCircle className="w-4 h-4 text-sky-600 shrink-0" />
                      <span>Razorpay UPI QR code generated directly on invoices</span>
                    </li>
                  </ul>
                </div>
                <div className="rounded-2xl bg-white border border-slate-200 p-5 sm:p-6 shadow-xs">
                  <div className="flex items-center justify-between pb-3.5 border-b border-slate-100">
                    <span className="text-sm font-bold text-slate-800">Final IPD Bill Estimate</span>
                    <span className="text-xs sm:text-sm text-sky-600 font-bold">TPA Approved</span>
                  </div>
                  <div className="mt-4 space-y-2.5 text-sm">
                    <div className="flex justify-between text-slate-600">
                      <span>Room Tariff (3 Days Private)</span>
                      <span className="font-medium text-slate-800">₹10,500</span>
                    </div>
                    <div className="flex justify-between text-slate-600">
                      <span>OT Charges &amp; Surgery</span>
                      <span className="font-medium text-slate-800">₹28,000</span>
                    </div>
                    <div className="flex justify-between text-slate-600">
                      <span>Pharmacy &amp; Consumables</span>
                      <span className="font-medium text-slate-800">₹6,450</span>
                    </div>
                    <div className="pt-2.5 border-t border-slate-200 flex justify-between font-bold text-base text-slate-900">
                      <span>Total Invoice</span>
                      <span>₹44,950</span>
                    </div>
                    <div className="p-2.5 rounded-lg bg-sky-50 border border-sky-200 text-sky-800 flex justify-between font-bold text-xs sm:text-sm">
                      <span>Insurance Approved (Star Health)</span>
                      <span>₹40,000</span>
                    </div>
                  </div>
                </div>
              </div>
            )}

            {activeDept === "pharmacy" && (
              <div className="grid md:grid-cols-2 gap-8 items-center">
                <div>
                  <span className="text-xs sm:text-sm font-extrabold text-sky-600 uppercase tracking-wider">Hospital Pharmacy</span>
                  <h3 className="text-2xl sm:text-3xl font-extrabold text-slate-900 mt-1">FEFO Batch Control &amp; Inventory POS</h3>
                  <p className="text-base sm:text-lg text-slate-600 mt-3 leading-relaxed">
                    Eliminate expired medicine losses. Automatic First-Expiry-First-Out (FEFO) dispensing, barcode scanning,
                    Schedule H/X antibiotic audit trails, and automatic departmental stock replenishment requests.
                  </p>
                  <ul className="mt-5 space-y-2.5 text-sm sm:text-base text-slate-700 font-medium">
                    <li className="flex items-center gap-2.5">
                      <CheckCircle className="w-4 h-4 text-sky-600 shrink-0" />
                      <span>30/60/90-day automated near-expiry alert dashboard</span>
                    </li>
                    <li className="flex items-center gap-2.5">
                      <CheckCircle className="w-4 h-4 text-sky-600 shrink-0" />
                      <span>Direct prescription pull into the pharmacy billing queue</span>
                    </li>
                    <li className="flex items-center gap-2.5">
                      <CheckCircle className="w-4 h-4 text-sky-600 shrink-0" />
                      <span>Supplier purchase orders with GST HSN code calculations</span>
                    </li>
                  </ul>
                </div>
                <div className="rounded-2xl bg-white border border-slate-200 p-5 sm:p-6 shadow-xs">
                  <div className="flex items-center justify-between pb-3.5 border-b border-slate-100">
                    <span className="text-sm font-bold text-slate-800">Pharmacy POS Terminal</span>
                    <span className="text-xs sm:text-sm text-emerald-600 font-bold">Stock Synced</span>
                  </div>
                  <div className="mt-4 space-y-3 text-sm">
                    <div className="p-3 rounded-xl bg-slate-50 border border-slate-200 flex justify-between items-center">
                      <div>
                        <p className="font-bold text-slate-800 text-sm sm:text-base">Augmentin 625 Duo</p>
                        <p className="text-xs text-slate-500 font-medium mt-0.5">Batch: AG928 · Exp: 12/2027</p>
                      </div>
                      <span className="font-extrabold text-slate-900 text-base">₹204.00</span>
                    </div>
                    <div className="p-3 rounded-xl bg-slate-50 border border-slate-200 flex justify-between items-center">
                      <div>
                        <p className="font-bold text-slate-800 text-sm sm:text-base">Pantocid DSR Cap</p>
                        <p className="text-xs text-slate-500 font-medium mt-0.5">Batch: PN441 · Exp: 08/2027</p>
                      </div>
                      <span className="font-extrabold text-slate-900 text-base">₹168.00</span>
                    </div>
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>
      </section>

      {/* 5. INTERACTIVE ROI SAVINGS ENGINE */}
      <section id="calculator" className="py-20 sm:py-24 bg-gradient-to-b from-sky-50/60 to-white border-y border-sky-100 scroll-mt-20">
        <div className="mx-auto max-w-4xl px-4 sm:px-6">
          <div className="text-center max-w-2xl mx-auto mb-10 sm:mb-14">
            <span className="text-xs font-bold uppercase tracking-wider text-sky-800 bg-sky-100/70 border border-sky-200 px-3.5 py-1.5 rounded-full inline-block">
              ROI &amp; Cost Estimator
            </span>
            <h2 className="text-3xl sm:text-4xl font-extrabold text-slate-900 mt-3.5">
              See How Much You Save Every Month
            </h2>
            <p className="text-base sm:text-lg text-slate-600 mt-3 leading-relaxed">
              Most HMS vendors charge ₹499–999 per doctor or staff member per month. Slide to see your honest savings with Anan HMS flat pricing.
            </p>
          </div>

          <div className="rounded-2xl sm:rounded-3xl border border-sky-200/80 bg-white p-6 sm:p-8 md:p-10 shadow-lg">
            <div className="grid md:grid-cols-2 gap-8 items-center">
              {/* Sliders Column */}
              <div className="space-y-6">
                <div>
                  <div className="flex justify-between items-center mb-2.5">
                    <label className="text-base font-bold text-slate-800">Doctors on Staff</label>
                    <span className="text-base sm:text-lg font-black text-sky-700 bg-sky-50 px-3.5 py-1 rounded-xl border border-sky-200">
                      {calcDoctors} Doctors
                    </span>
                  </div>
                  <input
                    type="range"
                    min="1"
                    max="40"
                    value={calcDoctors}
                    onChange={(e) => setCalcDoctors(Number(e.target.value))}
                    className="w-full accent-sky-600 cursor-pointer h-2.5 bg-slate-200 rounded-lg"
                  />
                  <div className="flex justify-between text-xs text-slate-500 font-medium mt-1.5">
                    <span>1 Doctor</span>
                    <span>40 Doctors</span>
                  </div>
                </div>

                <div>
                  <div className="flex justify-between items-center mb-2.5">
                    <label className="text-base font-bold text-slate-800">Hospital Bed Capacity</label>
                    <span className="text-base sm:text-lg font-black text-sky-700 bg-sky-50 px-3.5 py-1 rounded-xl border border-sky-200">
                      {calcBeds} Beds
                    </span>
                  </div>
                  <input
                    type="range"
                    min="10"
                    max="200"
                    step="5"
                    value={calcBeds}
                    onChange={(e) => setCalcBeds(Number(e.target.value))}
                    className="w-full accent-sky-600 cursor-pointer h-2.5 bg-slate-200 rounded-lg"
                  />
                  <div className="flex justify-between text-xs text-slate-500 font-medium mt-1.5">
                    <span>10 Beds</span>
                    <span>200 Beds</span>
                  </div>
                </div>

                <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 text-sm text-slate-700 leading-relaxed">
                  Estimated Total Staff: <strong className="text-slate-900">{totalHospitalStaff} users</strong> (nurses, reception, billing, lab tech, pharmacists).
                </div>
              </div>

              {/* Savings Results Column */}
              <div className="rounded-2xl bg-gradient-to-br from-sky-600 via-sky-500 to-blue-600 p-6 sm:p-7 text-white text-center shadow-xl shadow-sky-600/20">
                <span className="text-xs sm:text-sm uppercase font-bold tracking-wider text-sky-100">
                  Estimated Monthly Savings
                </span>
                <p className="text-4xl sm:text-5xl font-black mt-2 tracking-tight text-white">
                  ₹{monthlySavings.toLocaleString("en-IN")}
                </p>
                <p className="text-xs sm:text-sm text-sky-100 mt-1">per month saved on software licenses</p>

                <div className="mt-6 pt-5 border-t border-white/20 grid grid-cols-2 gap-3 text-left">
                  <div className="p-3.5 rounded-xl bg-white/10">
                    <span className="text-xs text-sky-100 block">Annual Savings</span>
                    <span className="text-lg sm:text-xl font-black text-white">₹{annualSavings.toLocaleString("en-IN")}</span>
                  </div>
                  <div className="p-3.5 rounded-xl bg-white/10">
                    <span className="text-xs text-sky-100 block">Hours Reclaimed</span>
                    <span className="text-lg sm:text-xl font-black text-white">{hoursReclaimedWeekly} hrs/wk</span>
                  </div>
                </div>

                <button
                  onClick={() => setIsModalOpen(true)}
                  className="w-full mt-6 py-4 rounded-xl bg-white hover:bg-sky-50 text-sky-700 font-bold text-base shadow-md transition cursor-pointer"
                >
                  Lock In Flat Pricing Today →
                </button>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 6. TRANSPARENT PRICING TIERS */}
      <section id="pricing" className="py-20 sm:py-24 bg-white scroll-mt-20">
        <div className="mx-auto max-w-7xl px-4 sm:px-6">
          <div className="text-center max-w-2xl mx-auto mb-12 sm:mb-14">
            <span className="text-xs font-bold uppercase tracking-wider text-sky-800 bg-sky-100/70 border border-sky-200 px-3.5 py-1.5 rounded-full inline-block">
              Transparent Pricing
            </span>
            <h2 className="text-3xl sm:text-4xl font-extrabold text-slate-900 mt-3.5">
              Simple, Predictable Plans for Every Hospital
            </h2>
            <p className="text-base sm:text-lg text-slate-600 mt-3 leading-relaxed">
              All plans include unlimited staff logins, secure cloud backups, and standard WhatsApp notifications.
            </p>
          </div>

          <div className="grid gap-6 lg:grid-cols-4 sm:grid-cols-2">
            {/* Plan 1 */}
            <div className="rounded-2xl border border-slate-200 bg-slate-50/50 p-6 sm:p-7 flex flex-col justify-between hover:border-slate-300 transition-colors">
              <div>
                <span className="text-xs sm:text-sm font-bold uppercase tracking-wide text-slate-500">10–25 beds</span>
                <h3 className="text-2xl font-extrabold text-slate-900 mt-1">Clinic &amp; Nursing</h3>
                <p className="text-3xl font-black text-sky-600 mt-3">₹1,499<span className="text-sm font-normal text-slate-500">/mo</span></p>
                <p className="text-xs sm:text-sm text-slate-500 mt-1">Billed annually or ₹1,899 monthly</p>

                <ul className="mt-6 space-y-3 text-sm sm:text-base text-slate-700 font-medium">
                  <li className="flex items-center gap-2">✓ Smart OPD Queue &amp; Token display</li>
                  <li className="flex items-center gap-2">✓ Digital EMR &amp; Rx Generator</li>
                  <li className="flex items-center gap-2">✓ Basic IPD Bed management</li>
                  <li className="flex items-center gap-2">✓ GST Invoicing &amp; Payment QR</li>
                  <li className="flex items-center gap-2 font-bold text-slate-900">✓ Unlimited Staff Logins</li>
                </ul>
              </div>
              <button
                onClick={() => setIsModalOpen(true)}
                className="w-full mt-8 py-3.5 rounded-xl border border-slate-300 bg-white hover:bg-slate-100 text-slate-800 font-bold text-sm sm:text-base transition cursor-pointer"
              >
                Start Free Trial
              </button>
            </div>

            {/* Plan 2: FEATURED / RECOMMENDED */}
            <div className="rounded-2xl border-2 border-sky-600 bg-white p-6 sm:p-7 flex flex-col justify-between shadow-xl shadow-sky-900/10 relative">
              <span className="absolute -top-3.5 left-1/2 -translate-x-1/2 px-4 py-1 rounded-full bg-sky-600 text-white text-xs font-black uppercase tracking-wider shadow-sm">
                Most Popular for Hospitals
              </span>
              <div>
                <span className="text-xs sm:text-sm font-bold uppercase tracking-wide text-sky-600">25–80 beds</span>
                <h3 className="text-2xl font-extrabold text-slate-900 mt-1">Hospital Pro</h3>
                <p className="text-3xl font-black text-sky-600 mt-3">₹6,999<span className="text-sm font-normal text-slate-500">/mo</span></p>
                <p className="text-xs sm:text-sm text-slate-500 mt-1">Billed annually or ₹7,999 monthly</p>

                <ul className="mt-6 space-y-3 text-sm sm:text-base text-slate-700 font-medium">
                  <li className="flex items-center gap-2 font-semibold">✓ Everything in Clinic Starter</li>
                  <li className="flex items-center gap-2">✓ Complete Ward &amp; ICU Bed Telemetry</li>
                  <li className="flex items-center gap-2">✓ Modular OT Suite &amp; PAC Checklist</li>
                  <li className="flex items-center gap-2">✓ LIS Lab Analyzer Integration</li>
                  <li className="flex items-center gap-2">✓ In-house Pharmacy POS &amp; FEFO</li>
                  <li className="flex items-center gap-2">✓ Cashless TPA Claims &amp; Pre-auth</li>
                  <li className="flex items-center gap-2 font-bold text-sky-600">✓ Ayushman Bharat (ABDM M1-M3)</li>
                </ul>
              </div>
              <button
                onClick={() => setIsModalOpen(true)}
                className="w-full mt-8 py-3.5 rounded-xl bg-sky-600 hover:bg-sky-700 text-white font-bold text-sm sm:text-base shadow-md shadow-sky-600/20 transition cursor-pointer"
              >
                Book Hospital Pro Demo
              </button>
            </div>

            {/* Plan 3 */}
            <div className="rounded-2xl border border-slate-200 bg-slate-50/50 p-6 sm:p-7 flex flex-col justify-between hover:border-slate-300 transition-colors">
              <div>
                <span className="text-xs sm:text-sm font-bold uppercase tracking-wide text-slate-500">80–200 beds</span>
                <h3 className="text-2xl font-extrabold text-slate-900 mt-1">Multispecialty</h3>
                <p className="text-3xl font-black text-sky-600 mt-3">₹12,999<span className="text-sm font-normal text-slate-500">/mo</span></p>
                <p className="text-xs sm:text-sm text-slate-500 mt-1">Billed annually or ₹14,999 monthly</p>

                <ul className="mt-6 space-y-3 text-sm sm:text-base text-slate-700 font-medium">
                  <li className="flex items-center gap-2 font-semibold">✓ Everything in Hospital Pro</li>
                  <li className="flex items-center gap-2">✓ Radiology DICOM PACS Viewer Link</li>
                  <li className="flex items-center gap-2">✓ Dedicated Patient Mobile App (Flutter)</li>
                  <li className="flex items-center gap-2">✓ Hospital Brand White-Labeling</li>
                  <li className="flex items-center gap-2">✓ REST API &amp; Tally ERP Connector</li>
                  <li className="flex items-center gap-2">✓ 24/7 Dedicated Priority Phone SLA</li>
                </ul>
              </div>
              <button
                onClick={() => setIsModalOpen(true)}
                className="w-full mt-8 py-3.5 rounded-xl border border-slate-300 bg-white hover:bg-slate-100 text-slate-800 font-bold text-sm sm:text-base transition cursor-pointer"
              >
                Explore Enterprise
              </button>
            </div>

            {/* Plan 4 */}
            <div className="rounded-2xl border border-slate-200 bg-slate-50/50 p-6 sm:p-7 flex flex-col justify-between hover:border-slate-300 transition-colors">
              <div>
                <span className="text-xs sm:text-sm font-bold uppercase tracking-wide text-slate-500">Hospital Chains</span>
                <h3 className="text-2xl font-extrabold text-slate-900 mt-1">Hospital Network</h3>
                <p className="text-3xl font-black text-sky-600 mt-3">Custom</p>
                <p className="text-xs sm:text-sm text-slate-500 mt-1">Multi-branch enterprise setup</p>

                <ul className="mt-6 space-y-3 text-sm sm:text-base text-slate-700 font-medium">
                  <li className="flex items-center gap-2">✓ Centralized Multi-Branch Dashboard</li>
                  <li className="flex items-center gap-2">✓ Cross-facility Patient Medical Records</li>
                  <li className="flex items-center gap-2">✓ Consolidated Group Financials</li>
                  <li className="flex items-center gap-2">✓ Dedicated On-Premise / VPC Hosting</li>
                  <li className="flex items-center gap-2">✓ Dedicated Solution Architect</li>
                </ul>
              </div>
              <button
                onClick={() => setIsModalOpen(true)}
                className="w-full mt-8 py-3.5 rounded-xl border border-slate-300 bg-white hover:bg-slate-100 text-slate-800 font-bold text-sm sm:text-base transition cursor-pointer"
              >
                Talk to Solution Architect
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* 7. ABDM & NABH SECURITY TRUST STRIP */}
      <section id="abdm" className="py-16 sm:py-20 bg-gradient-to-b from-sky-50/70 via-white to-sky-50/40 text-slate-900 border-y border-sky-100 scroll-mt-20">
        <div className="mx-auto max-w-6xl px-4 sm:px-6">
          <div className="grid lg:grid-cols-4 sm:grid-cols-2 gap-6">
            <div className="p-6 rounded-2xl bg-white border border-sky-200 shadow-sm flex items-start gap-4">
              <ShieldCheck className="w-9 h-9 text-sky-600 shrink-0" />
              <div>
                <h4 className="font-extrabold text-base sm:text-lg text-slate-900">ABDM Certified</h4>
                <p className="text-sm text-slate-600 mt-1.5 leading-relaxed">Milestones M1, M2, and M3 enabled for ABHA records.</p>
              </div>
            </div>

            <div className="p-6 rounded-2xl bg-white border border-sky-200 shadow-sm flex items-start gap-4">
              <FileText className="w-9 h-9 text-sky-600 shrink-0" />
              <div>
                <h4 className="font-extrabold text-base sm:text-lg text-slate-900">NABH Ready Audits</h4>
                <p className="text-sm text-slate-600 mt-1.5 leading-relaxed">Immutable access logs and clinical event audit trails.</p>
              </div>
            </div>

            <div className="p-6 rounded-2xl bg-white border border-sky-200 shadow-sm flex items-start gap-4">
              <Lock className="w-9 h-9 text-sky-600 shrink-0" />
              <div>
                <h4 className="font-extrabold text-base sm:text-lg text-slate-900">AES-256 Encryption</h4>
                <p className="text-sm text-slate-600 mt-1.5 leading-relaxed">DISHA &amp; HIPAA compliant security in transit and at rest.</p>
              </div>
            </div>

            <div className="p-6 rounded-2xl bg-white border border-sky-200 shadow-sm flex items-start gap-4">
              <Zap className="w-9 h-9 text-sky-600 shrink-0" />
              <div>
                <h4 className="font-extrabold text-base sm:text-lg text-slate-900">99.99% Cloud Uptime</h4>
                <p className="text-sm text-slate-600 mt-1.5 leading-relaxed">Automated hourly failover and disaster recovery backups.</p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 8. FAQ ACCORDION SECTION */}
      <section id="faqs" className="py-20 sm:py-24 bg-slate-50 border-t border-slate-200 scroll-mt-20">
        <div className="mx-auto max-w-4xl px-4 sm:px-6">
          <div className="text-center max-w-2xl mx-auto mb-12 sm:mb-14">
            <span className="text-xs font-bold uppercase tracking-wider text-sky-800 bg-sky-100/70 border border-sky-200 px-3.5 py-1.5 rounded-full inline-block">
              Hospital Executive FAQ
            </span>
            <h2 className="text-3xl sm:text-4xl font-extrabold text-slate-900 mt-3.5">
              Frequently Asked Questions
            </h2>
            <p className="text-base sm:text-lg text-slate-600 mt-3 leading-relaxed">
              Everything you need to know about migrating, pricing, and operating Anan HMS.
            </p>
          </div>

          <div className="space-y-3.5">
            {FAQ_ITEMS.map((faq, index) => {
              const isOpen = openFaqIndex === index;
              return (
                <div
                  key={index}
                  className="rounded-2xl border border-slate-200 bg-white overflow-hidden transition-all shadow-2xs"
                >
                  <button
                    onClick={() => setOpenFaqIndex(isOpen ? null : index)}
                    className="flex w-full items-center justify-between p-5 sm:p-6 text-left font-bold text-base sm:text-lg text-slate-900 cursor-pointer hover:bg-slate-50 gap-4"
                  >
                    <span>{faq.q}</span>
                    <ChevronDown
                      className={`w-5 h-5 text-slate-400 shrink-0 transition-transform ${
                        isOpen ? "rotate-180 text-sky-600" : ""
                      }`}
                    />
                  </button>
                  {isOpen && (
                    <div className="px-5 sm:px-6 pb-6 pt-2 text-sm sm:text-base text-slate-700 leading-relaxed border-t border-slate-100 bg-slate-50/50">
                      {faq.a}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* 9. BOTTOM CONVERSION CTA BANNER */}
      <section className="bg-gradient-to-r from-sky-600 via-sky-500 to-blue-600 py-16 sm:py-20 text-white text-center shadow-inner">
        <div className="mx-auto max-w-4xl px-4 sm:px-6">
          <h2 className="text-3xl sm:text-4xl md:text-5xl font-extrabold text-white">
            Ready to Upgrade Your Hospital to Anan HMS?
          </h2>
          <p className="mt-4 text-base sm:text-lg text-sky-100 max-w-2xl mx-auto leading-relaxed">
            Experience the clinical platform that eliminates software frustration, stops revenue leakages,
            and requires zero per-user seat fees.
          </p>
          <div className="mt-8 sm:mt-10 flex flex-col sm:flex-row flex-wrap items-center justify-center gap-3.5 sm:gap-4">
            <button
              onClick={() => setIsModalOpen(true)}
              className="w-full sm:w-auto inline-flex items-center justify-center gap-2.5 rounded-xl font-bold bg-white hover:bg-sky-50 text-sky-700 px-7 sm:px-9 py-4 text-base sm:text-lg shadow-xl cursor-pointer"
            >
              Schedule Your Free 30-Min Demo
            </button>
            <a
              href="tel:+918828056288"
              className="w-full sm:w-auto inline-flex items-center justify-center gap-2 rounded-xl font-bold bg-sky-700/50 hover:bg-sky-700/70 text-white border border-sky-400/40 px-6 sm:px-7 py-4 text-base sm:text-lg"
            >
              📞 Direct Call: +91 88280 56288
            </a>
            <a
              href="https://wa.me/918828056288"
              target="_blank"
              rel="noopener noreferrer"
              className="w-full sm:w-auto inline-flex items-center justify-center gap-2 rounded-xl font-bold bg-emerald-600 hover:bg-emerald-700 text-white px-6 sm:px-7 py-4 text-base sm:text-lg shadow-lg transition cursor-pointer"
            >
              💬 WhatsApp: +91 88280 56288
            </a>
          </div>
        </div>
      </section>

      {/* 10. CLEAN PROFESSIONAL FOOTER */}
      <footer className="bg-slate-50 text-slate-600 py-12 sm:py-16 border-t border-slate-200">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-8 mb-12">
          <div>
            <div className="flex items-center gap-2 text-slate-900 font-extrabold text-lg mb-3.5">
              <HeartPulse className="w-6 h-6 text-sky-600" />
              <span>Anan HMS</span>
            </div>
            <p className="text-slate-600 text-sm leading-relaxed">
              Cloud-native healthcare management operating system for hospitals, clinics, and diagnostic labs across India.
            </p>
          </div>
          <div>
            <h5 className="font-bold text-slate-900 mb-3.5 uppercase tracking-wider text-xs sm:text-sm">Departments</h5>
            <ul className="space-y-2.5 text-sm">
              <li><a href="#departments" onClick={(e) => { scrollToSection(e, "departments"); setActiveDept("opd"); }} className="hover:text-sky-600 cursor-pointer">Smart OPD &amp; Queue</a></li>
              <li><a href="#departments" onClick={(e) => { scrollToSection(e, "departments"); setActiveDept("ipd"); }} className="hover:text-sky-600 cursor-pointer">IPD Wards &amp; ICU Beds</a></li>
              <li><a href="#departments" onClick={(e) => { scrollToSection(e, "departments"); setActiveDept("ot"); }} className="hover:text-sky-600 cursor-pointer">Modular OT Roster</a></li>
              <li><a href="#departments" onClick={(e) => { scrollToSection(e, "departments"); setActiveDept("lab"); }} className="hover:text-sky-600 cursor-pointer">LIS Lab Analyzers</a></li>
              <li><a href="#departments" onClick={(e) => { scrollToSection(e, "departments"); setActiveDept("billing"); }} className="hover:text-sky-600 cursor-pointer">Cashless TPA Billing</a></li>
              <li><a href="#departments" onClick={(e) => { scrollToSection(e, "departments"); setActiveDept("pharmacy"); }} className="hover:text-sky-600 cursor-pointer">Pharmacy ERP</a></li>
            </ul>
          </div>
          <div>
            <h5 className="font-bold text-slate-900 mb-3.5 uppercase tracking-wider text-xs sm:text-sm">Compliance</h5>
            <ul className="space-y-2.5 text-sm">
              <li><span className="text-slate-600">Ayushman Bharat (ABDM)</span></li>
              <li><span className="text-slate-600">NABH Digital Audit Logs</span></li>
              <li><span className="text-slate-600">DISHA Standard Encryption</span></li>
              <li><span className="text-slate-600">GSTR-1 Invoicing</span></li>
            </ul>
          </div>
          <div>
            <h5 className="font-bold text-slate-900 mb-3.5 uppercase tracking-wider text-xs sm:text-sm">Connect</h5>
            <ul className="space-y-2.5 text-sm">
              <li><a href="tel:+918828056288" className="text-slate-600 hover:text-sky-600 font-medium">Phone: +91 88280 56288</a></li>
              <li><a href="https://wa.me/918828056288" target="_blank" rel="noopener noreferrer" className="text-slate-600 hover:text-emerald-600 font-medium">WhatsApp: +91 88280 56288</a></li>
              <li><a href="mailto:admin.anan.hms@gmail.com" className="text-slate-600 hover:text-sky-600 font-medium">Email: admin.anan.hms@gmail.com</a></li>
            </ul>
          </div>
        </div>
        <div className="mx-auto max-w-7xl px-4 sm:px-6 border-t border-slate-200 pt-6 flex flex-col sm:flex-row justify-between items-center gap-4 text-xs sm:text-sm text-slate-500">
          <p>© {new Date().getFullYear()} Anan Healthcare Technologies. All rights reserved.</p>
          <p className="font-semibold text-slate-600">Flat Rate Hospital Licensing · Zero Per-User Penalty</p>
        </div>
      </footer>

      {/* 11. DEMO BOOKING MODAL WITH AWS SES SMTP INTEGRATION */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-slate-900/60 backdrop-blur-sm overflow-y-auto animate-in fade-in duration-200">
          <div className="bg-white border border-slate-200 rounded-2xl sm:rounded-3xl max-w-lg w-full p-5 sm:p-7 md:p-8 shadow-2xl relative my-6 sm:my-8 max-h-[92vh] overflow-y-auto">
            {/* Close Button */}
            <button
              onClick={resetForm}
              className="absolute top-4 right-4 sm:top-5 sm:right-5 p-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-600 hover:text-slate-900 transition cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>

            {bookingSuccess ? (
              <div className="text-center py-6 space-y-4">
                <div className="w-16 h-16 rounded-full bg-emerald-100 text-emerald-600 flex items-center justify-center mx-auto">
                  <CheckCircle2 className="w-8 h-8" />
                </div>
                <h3 className="text-2xl sm:text-3xl font-extrabold text-slate-900">Demo Request Confirmed!</h3>
                <p className="text-base text-slate-600 max-w-sm mx-auto leading-relaxed">
                  Thank you, <strong>{formData.fullName}</strong>. A specialized clinical solution architect has received your request for <strong>{formData.hospitalName || "your hospital"}</strong>.
                </p>

                <div className="p-4 rounded-2xl bg-sky-50 border border-sky-200 text-sm text-sky-900 max-w-sm mx-auto text-left space-y-2">
                  <p>📅 <strong>Scheduled Slot:</strong> {formData.preferredDate} at {formData.preferredTime}</p>
                  <p>✉️ <strong>Confirmation Sent:</strong> Dispatched to {formData.email}.</p>
                  <p>💬 <strong>WhatsApp Priority Line:</strong> <a href="https://wa.me/918828056288" target="_blank" rel="noopener noreferrer" className="underline font-bold hover:text-sky-950">+91 88280 56288</a></p>
                </div>

                <div className="pt-3">
                  <button
                    onClick={resetForm}
                    className="px-8 py-3.5 rounded-xl bg-sky-600 hover:bg-sky-700 text-white font-bold text-base shadow-md shadow-sky-600/20 transition cursor-pointer"
                  >
                    Done
                  </button>
                </div>
              </div>
            ) : (
              <form onSubmit={handleBookingSubmit} className="space-y-4">
                <div>
                  <span className="px-3.5 py-1.5 rounded-full text-xs font-bold bg-sky-100 text-sky-800 uppercase tracking-wider border border-sky-200">
                    VIP Live Walkthrough
                  </span>
                  <h3 className="text-2xl sm:text-3xl font-extrabold text-slate-900 mt-2.5">
                    Schedule Anan HMS Demo
                  </h3>
                  <p className="text-sm text-slate-600 mt-1.5 leading-relaxed">
                    See live OPD queues, IPD bed allocations, OT suites, and GST billing tailored to your hospital size.
                  </p>
                </div>

                {errorMessage && (
                  <div className="p-3.5 rounded-xl bg-rose-50 border border-rose-200 text-sm text-rose-700 flex items-center gap-2">
                    <AlertCircle className="w-5 h-5 shrink-0" />
                    <span>{errorMessage}</span>
                  </div>
                )}

                <div className="space-y-3.5">
                  <div>
                    <label className="block text-sm font-bold text-slate-800 mb-1.5">Your Full Name *</label>
                    <input
                      type="text"
                      required
                      placeholder="Doctor / Administrator Name"
                      value={formData.fullName}
                      onChange={(e) => setFormData({ ...formData, fullName: e.target.value })}
                      className="w-full px-4 py-3 rounded-xl bg-slate-50 border border-slate-300 text-base text-slate-900 placeholder-slate-400 focus:outline-none focus:border-sky-500 focus:ring-1 focus:ring-sky-500 focus:bg-white"
                    />
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                    <div>
                      <label className="block text-sm font-bold text-slate-800 mb-1.5">Work Email *</label>
                      <input
                        type="email"
                        required
                        placeholder="doctor@hospital.com"
                        value={formData.email}
                        onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                        className="w-full px-4 py-3 rounded-xl bg-slate-50 border border-slate-300 text-base text-slate-900 placeholder-slate-400 focus:outline-none focus:border-sky-500 focus:ring-1 focus:ring-sky-500 focus:bg-white"
                      />
                    </div>
                    <div>
                      <label className="block text-sm font-bold text-slate-800 mb-1.5">Mobile / WhatsApp *</label>
                      <input
                        type="tel"
                        required
                        placeholder="+91 98765 43210"
                        value={formData.phone}
                        onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                        className="w-full px-4 py-3 rounded-xl bg-slate-50 border border-slate-300 text-base text-slate-900 placeholder-slate-400 focus:outline-none focus:border-sky-500 focus:ring-1 focus:ring-sky-500 focus:bg-white"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                    <div>
                      <label className="block text-sm font-bold text-slate-800 mb-1.5">Hospital / Clinic Name</label>
                      <input
                        type="text"
                        placeholder="e.g. City Life Hospital"
                        value={formData.hospitalName}
                        onChange={(e) => setFormData({ ...formData, hospitalName: e.target.value })}
                        className="w-full px-4 py-3 rounded-xl bg-slate-50 border border-slate-300 text-base text-slate-900 placeholder-slate-400 focus:outline-none focus:border-sky-500 focus:ring-1 focus:ring-sky-500 focus:bg-white"
                      />
                    </div>
                    <div>
                      <label className="block text-sm font-bold text-slate-800 mb-1.5">City / State</label>
                      <input
                        type="text"
                        placeholder="e.g. Mumbai, Maharashtra"
                        value={formData.city}
                        onChange={(e) => setFormData({ ...formData, city: e.target.value })}
                        className="w-full px-4 py-3 rounded-xl bg-slate-50 border border-slate-300 text-base text-slate-900 placeholder-slate-400 focus:outline-none focus:border-sky-500 focus:ring-1 focus:ring-sky-500 focus:bg-white"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                    <div>
                      <label className="block text-sm font-bold text-slate-800 mb-1.5">Bed Count</label>
                      <select
                        value={formData.bedsCount}
                        onChange={(e) => setFormData({ ...formData, bedsCount: e.target.value })}
                        className="w-full px-4 py-3 rounded-xl bg-slate-50 border border-slate-300 text-base text-slate-900 focus:outline-none focus:border-sky-500 focus:ring-1 focus:ring-sky-500 focus:bg-white"
                      >
                        <option value="10 - 30 beds">10 - 30 beds</option>
                        <option value="30 - 80 beds">30 - 80 beds</option>
                        <option value="80 - 150 beds">80 - 150 beds</option>
                        <option value="150+ beds">150+ beds</option>
                        <option value="Hospital Chain / Group">Hospital Chain / Group</option>
                      </select>
                    </div>

                    <div>
                      <label className="block text-sm font-bold text-slate-800 mb-1.5">Doctors on Staff</label>
                      <select
                        value={formData.doctorsCount}
                        onChange={(e) => setFormData({ ...formData, doctorsCount: e.target.value })}
                        className="w-full px-4 py-3 rounded-xl bg-slate-50 border border-slate-300 text-base text-slate-900 focus:outline-none focus:border-sky-500 focus:ring-1 focus:ring-sky-500 focus:bg-white"
                      >
                        <option value="1 - 5 Doctors">1 - 5 Doctors</option>
                        <option value="6 - 15 Doctors">6 - 15 Doctors</option>
                        <option value="16 - 30 Doctors">16 - 30 Doctors</option>
                        <option value="30+ Doctors">30+ Doctors</option>
                      </select>
                    </div>
                  </div>

                  {/* Modules of Interest Multi-Select Chips */}
                  <div>
                    <label className="block text-sm font-bold text-slate-800 mb-1.5">
                      Departments to Preview
                    </label>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 max-h-40 overflow-y-auto p-2 bg-slate-50 border border-slate-200 rounded-xl">
                      {MODULE_OPTIONS.map((moduleName) => {
                        const isSelected = formData.modules.includes(moduleName);
                        return (
                          <button
                            key={moduleName}
                            type="button"
                            onClick={() => handleModuleToggle(moduleName)}
                            className={`flex items-center gap-2 text-left px-3 py-2 rounded-xl text-sm transition cursor-pointer ${
                              isSelected
                                ? "bg-sky-600 text-white font-bold shadow-xs"
                                : "bg-white text-slate-700 hover:bg-slate-100 border border-slate-200"
                            }`}
                          >
                            <span
                              className={`w-4 h-4 shrink-0 rounded flex items-center justify-center text-xs ${
                                isSelected ? "bg-white text-sky-600 font-bold" : "border border-slate-400"
                              }`}
                            >
                              {isSelected ? "✓" : ""}
                            </span>
                            <span className="truncate">{moduleName}</span>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                </div>

                <div className="pt-3">
                  <button
                    type="submit"
                    disabled={isSubmitting}
                    className="w-full py-4 rounded-xl bg-sky-600 hover:bg-sky-700 text-white font-bold text-base shadow-lg shadow-sky-600/25 transition flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50"
                  >
                    {isSubmitting ? (
                      <>
                        <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin" />
                        <span>Scheduling Live Demo...</span>
                      </>
                    ) : (
                      <span>Schedule Live Demo →</span>
                    )}
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
