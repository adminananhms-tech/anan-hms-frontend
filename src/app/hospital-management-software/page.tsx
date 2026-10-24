/**
 * File: src/app/hospital-management-software/page.tsx
 *
 * Purpose:
 * Flagship product landing page for Anan HMS Hospital Management Software.
 * Modeled after leading enterprise hospital operating systems (such as Softpital),
 * showcasing end-to-end clinical and operational workflows: OPD, IPD, Operation Theatre,
 * Laboratory LIS, Radiology RIS, Pharmacy, GST Billing, ABDM compliance, and flat-rate pricing.
 *
 * Why this file exists:
 * Hospitals with 10–150+ beds require an authoritative, transparent overview of software
 * capabilities, pricing models without punitive per-user fees, real-time ROI estimations,
 * and direct live demo scheduling with instant confirmation emails.
 *
 * Important:
 * - Includes an interactive SVG Hospital Floor Plan visualization with hover state telemetry.
 * - Features an interactive ROI calculator dynamically projecting monthly and annual savings.
 * - Submits demo scheduling requests to `/api/book-demo` which dispatches emails via AWS SES.
 * - Responsive layout utilizing the navy, teal, orange, and slate design aesthetic.
 *
 * Related features:
 * - Demo booking API route (/api/book-demo)
 * - Navigation links to Portal, Login, and Dashboard routes.
 */

"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useAuth } from "@/context/AuthContext";
import {
  HeartPulse,
  Activity,
  Bed,
  FlaskConical,
  CreditCard,
  CheckCircle2,
  ChevronDown,
  Clock,
  FileText,
  MessageCircle,
  ShieldCheck,
  Sparkles,
  Users,
  X,
  Zap,
  TrendingDown,
  TrendingUp,
  Scissors,
  Pill,
  WifiOff,
  Check,
  Star,
  ArrowRight,
  Layers,
  AlertCircle,
  Mail,
} from "lucide-react";

/**
 * Interface: BookingFormState
 * Holds input state for the interactive HMS live demo booking form.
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
 * Comprehensive list of hospital modules available for demo selection.
 */
const MODULE_OPTIONS = [
  "OPD & Token Queue",
  "IPD, Wards & ICU Beds",
  "Operation Theatre (OT)",
  "Laboratory LIS",
  "Radiology RIS & PACS",
  "In-house Pharmacy",
  "GST Billing & Cashless TPA",
  "ABDM & Ayushman Bharat",
];

/**
 * Constant: FAQ_ITEMS
 * Structured list of hospital executive frequently asked questions and answers.
 */
const FAQ_ITEMS = [
  {
    q: "What size of hospital is Anan HMS built for?",
    a: "Anan HMS is designed specifically for Indian hospitals ranging from 10 to 150+ beds, including nursing homes, single-specialty surgical centers, and multi-specialty community hospitals. Our plans scale effortlessly from Hospital Starter to multi-branch Enterprise without per-user licensing penalties.",
  },
  {
    q: "Does Anan HMS support Operation Theatre (OT) scheduling?",
    a: "Yes. Hospital Pro and Enterprise include complete OT scheduling, surgical case notes, anaesthesia logging, sterile supply tracking, and surgeon availability rosters.",
  },
  {
    q: "Can multiple hospital departments use Anan HMS simultaneously?",
    a: "Yes. With 168+ granular role-based permissions, receptionists, nursing supervisors, duty doctors, lab technicians, pharmacists, and billing accountants all work within dedicated, synchronized interfaces with zero data collisions.",
  },
  {
    q: "Are Laboratory LIS and Radiology RIS included?",
    a: "Yes. Unlike other systems that force you to buy third-party lab or radiology plugins, Anan HMS includes built-in barcoded sample tracking, diagnostic test catalogs, and PACS/DICOM integration out of the box in Hospital Pro and Enterprise.",
  },
  {
    q: "How many appointment types does Anan HMS support?",
    a: "Anan HMS supports 20+ appointment types across general OPD, specialty reviews, video teleconsultations, follow-ups, diagnostic bookings, and scheduled elective admissions.",
  },
  {
    q: "Is GST-compliant hospital billing and TPA insurance supported?",
    a: "Yes. Every plan includes GST-compliant billing, multi-department split invoicing, advance deposit management, package surgeries, and insurance/TPA cashless claim documentation.",
  },
  {
    q: "Can hospitals continue operating when the internet goes down?",
    a: "Yes. Anan HMS features a 7-day offline JWT resilience architecture and local cache synchronization so front desk admissions and vital logging continue uninterrupted during ISP outages.",
  },
  {
    q: "What is the uptime SLA and onboarding turnaround?",
    a: "We guarantee a 99.9% uptime SLA hosted across secure AWS Mumbai infrastructure. Standard hospital onboarding (wards, user roles, pricing catalogs, and staff walkthrough) is completed within 48 hours.",
  },
];

/**
 * Function: HospitalManagementSoftwarePage
 *
 * Why:
 * Serves as the primary conversion and informational landing page for prospective
 * hospital administrators comparing hospital management software in India.
 *
 * Business rule:
 * - Highlights zero per-user fee pricing.
 * - Showcases live interactive features, architecture preview, and ROI calculator.
 * - Enables frictionless scheduling of demos with real-time AWS SES email delivery.
 *
 * Important / Constraints:
 * - Must operate gracefully both with and without client authentication.
 * - Submissions call `/api/book-demo` with comprehensive fallback handling.
 */
export default function HospitalManagementSoftwarePage() {
  const router = useRouter();
  const { isAuthenticated } = useAuth();

  // Active module tab in the walkthrough section
  const [activeModule, setActiveModule] = useState<
    "opd" | "ipd" | "ot" | "lab" | "radiology" | "pharmacy" | "billing"
  >("opd");

  // Selected floor plan room in the interactive SVG floor plan
  const [activeDept, setActiveDept] = useState<string>("opd");

  // Interactive ROI Calculator State
  const [roiDoctors, setRoiDoctors] = useState<number>(10);
  const [roiStaff, setRoiStaff] = useState<number>(25);

  // Derived ROI figures (assuming competitor charges ₹499/user/month vs Anan HMS Pro ₹7,999 flat)
  const totalUsers = roiDoctors + roiStaff;
  const competitorMonthlyCost = totalUsers * 499;
  const ananMonthlyCost = 7999;
  const monthlySavings = Math.max(0, competitorMonthlyCost - ananMonthlyCost);
  const annualSavings = monthlySavings * 12;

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
    bedsCount: "50 - 150 beds",
    doctorsCount: "6 - 15 Doctors",
    preferredDate: new Date(Date.now() + 86400000).toISOString().split("T")[0],
    preferredTime: "11:00 AM IST",
    modules: ["OPD & Token Queue", "IPD, Wards & ICU Beds", "GST Billing & Cashless TPA"],
    notes: "",
  });

  /**
   * Function: handleModuleToggle
   *
   * Why:
   * Allows multi-selection of hospital modules in the demo booking form.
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
   * Submits booking payload to Next.js API route `/api/book-demo` which dispatches
   * transactional emails using AWS SES SMTP credentials.
   *
   * Business rule:
   * Validates mandatory contact information and displays immediate visual confirmation.
   *
   * Side effects / Dependencies:
   * Network POST request to `/api/book-demo`.
   */
  const handleBookingSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);

    if (!formData.fullName.trim() || !formData.email.trim() || !formData.phone.trim()) {
      setErrorMessage("Please fill in your name, email, and phone number.");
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
      bedsCount: "50 - 150 beds",
      doctorsCount: "6 - 15 Doctors",
      preferredDate: new Date(Date.now() + 86400000).toISOString().split("T")[0],
      preferredTime: "11:00 AM IST",
      modules: ["OPD & Token Queue", "IPD, Wards & ICU Beds", "GST Billing & Cashless TPA"],
      notes: "",
    });
  };

  return (
    <div className="min-h-screen bg-[#0A1120] text-slate-100 font-sans selection:bg-teal-500 selection:text-white">
      {/* 1. STICKY TOP NAVIGATION BAR */}
      <header className="sticky top-0 z-50 bg-[#0E1F3E]/90 backdrop-blur-md border-b border-slate-700/60 shadow-lg">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-20 flex items-center justify-between">
          {/* Brand Logo */}
          <Link href="/" className="flex items-center gap-3 group">
            <div className="w-11 h-11 rounded-xl bg-gradient-to-tr from-teal-500 via-cyan-400 to-emerald-400 p-[1.5px] shadow-lg shadow-teal-500/20 group-hover:scale-105 transition-transform duration-300">
              <div className="w-full h-full bg-[#0E1F3E] rounded-[10px] flex items-center justify-center">
                <HeartPulse className="w-6 h-6 text-teal-400 animate-pulse" />
              </div>
            </div>
            <div className="flex flex-col">
              <span className="text-xl font-extrabold tracking-tight text-white flex items-center gap-1.5">
                Anan<span className="text-teal-400">HMS</span>
                <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-teal-400/10 text-teal-300 border border-teal-400/30 uppercase tracking-wider">
                  Hospital OS
                </span>
              </span>
              <span className="text-[11px] text-slate-300 font-medium hidden sm:inline">
                Complete Hospital Operating System India
              </span>
            </div>
          </Link>

          {/* Desktop Navigation Links */}
          <nav className="hidden lg:flex items-center gap-8 text-sm font-semibold text-slate-300">
            <a href="#floorplan" className="hover:text-teal-400 transition-colors">
              Floor Plan
            </a>
            <a href="#modules" className="hover:text-teal-400 transition-colors">
              Modules
            </a>
            <a href="#why-anan" className="hover:text-teal-400 transition-colors">
              Why Flat Pricing
            </a>
            <a href="#pricing" className="hover:text-teal-400 transition-colors">
              Plans
            </a>
            <a href="#roi-calculator" className="hover:text-teal-400 transition-colors">
              ROI Calculator
            </a>
            <a href="#compare" className="hover:text-teal-400 transition-colors">
              Comparison
            </a>
            <a href="#faqs" className="hover:text-teal-400 transition-colors">
              FAQ
            </a>
          </nav>

          {/* Right Action CTAs */}
          <div className="flex items-center gap-3">
            {isAuthenticated ? (
              <button
                onClick={() => router.push("/dashboard")}
                className="flex items-center gap-2 px-4 py-2.5 rounded-xl bg-gradient-to-r from-teal-500 to-emerald-500 hover:from-teal-400 hover:to-emerald-400 text-slate-950 font-bold text-xs sm:text-sm shadow-lg shadow-teal-500/25 transition-all hover:scale-[1.02] cursor-pointer"
              >
                <span>Dashboard</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            ) : (
              <>
                <Link
                  href="/login"
                  className="hidden sm:inline-flex px-4 py-2 text-xs sm:text-sm font-semibold text-slate-200 hover:text-white hover:bg-slate-800/60 rounded-xl border border-slate-700/60 transition-all"
                >
                  Doctor Login
                </Link>
                <button
                  onClick={() => setIsModalOpen(true)}
                  className="flex items-center gap-1.5 px-5 py-2.5 rounded-xl bg-gradient-to-r from-amber-500 to-orange-500 hover:from-amber-400 hover:to-orange-400 text-slate-950 font-extrabold text-xs sm:text-sm shadow-lg shadow-amber-500/25 transition-all hover:scale-[1.02] cursor-pointer"
                >
                  <Sparkles className="w-4 h-4 text-slate-950" />
                  <span>Book Free Demo</span>
                </button>
              </>
            )}
          </div>
        </div>
      </header>

      {/* 2. HERO SECTION */}
      <section className="relative overflow-hidden pt-12 pb-20 lg:pt-20 lg:pb-28 bg-gradient-to-b from-[#0E1F3E] via-[#0B1528] to-[#0A1120]">
        {/* Ambient background glows */}
        <div className="absolute top-0 left-1/4 w-96 h-96 bg-teal-500/10 rounded-full blur-3xl pointer-events-none" />
        <div className="absolute top-1/3 right-10 w-96 h-96 bg-cyan-500/10 rounded-full blur-3xl pointer-events-none" />

        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 relative z-10">
          <div className="grid lg:grid-cols-12 gap-12 items-center">
            {/* Left Hero Column */}
            <div className="lg:col-span-7 space-y-6">
              <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-orange-500/10 border border-orange-500/30 text-orange-400 text-xs font-bold uppercase tracking-wider">
                <span className="w-2 h-2 rounded-full bg-orange-400 animate-ping" />
                Hospital HMS • Next-Gen Cloud Platform
              </div>

              <h1 className="text-4xl sm:text-5xl lg:text-6xl font-black text-white tracking-tight leading-[1.12]">
                Complete Hospital OS for{" "}
                <span className="text-transparent bg-clip-text bg-gradient-to-r from-teal-400 via-cyan-300 to-emerald-400">
                  Indian Hospitals
                </span>
              </h1>

              <p className="text-lg sm:text-xl text-slate-300 leading-relaxed font-normal max-w-2xl">
                Anan HMS is the complete cloud-based hospital management software for Indian
                hospitals with <strong>10–150+ beds</strong>. It brings OPD, IPD, Operation Theatre,
                Lab LIS, Radiology RIS, Pharmacy, and GST Billing into one unified platform — starting at{" "}
                <span className="text-amber-400 font-bold">₹4,999/month</span> with{" "}
                <strong className="text-white underline decoration-teal-400 decoration-2">
                  zero per-user fees
                </strong>
                .
              </p>

              {/* CTAs */}
              <div className="pt-2 flex flex-col sm:flex-row items-stretch sm:items-center gap-4">
                <button
                  onClick={() => setIsModalOpen(true)}
                  className="px-8 py-4 rounded-xl bg-gradient-to-r from-orange-500 to-amber-500 hover:from-orange-400 hover:to-amber-400 text-slate-950 font-black text-base shadow-xl shadow-orange-500/25 transition-all transform hover:-translate-y-0.5 flex items-center justify-center gap-2 cursor-pointer"
                >
                  <span>Book Free Demo</span>
                  <ArrowRight className="w-5 h-5 text-slate-950" />
                </button>

                <a
                  href="https://wa.me/917383543849?text=Hi%2C%20I'd%20like%20to%20know%20more%20about%20Anan%20HMS%20for%20my%20hospital."
                  target="_blank"
                  rel="noopener noreferrer"
                  className="px-6 py-4 rounded-xl bg-slate-800/80 hover:bg-slate-800 border border-slate-700/80 text-white font-bold text-base transition-all flex items-center justify-center gap-2.5 hover:border-emerald-500/50"
                >
                  <MessageCircle className="w-5 h-5 text-emerald-400" />
                  <span>Chat on WhatsApp</span>
                </a>
              </div>

              <p className="text-xs text-slate-400 flex items-center gap-2">
                <Check className="w-4 h-4 text-emerald-400" /> 30-day free trial
                <span className="text-slate-600">•</span>
                <Check className="w-4 h-4 text-emerald-400" /> No credit card required
                <span className="text-slate-600">•</span>
                <Check className="w-4 h-4 text-emerald-400" /> 48-hour onboarding
              </p>

              {/* Key Highlights Metrics Row */}
              <div className="grid grid-cols-3 gap-4 pt-6 border-t border-slate-800">
                <div className="p-3.5 rounded-xl bg-slate-900/60 border border-slate-800">
                  <p className="text-2xl sm:text-3xl font-black text-teal-400">20+</p>
                  <p className="text-xs text-slate-300 font-medium mt-1">Appointment Types</p>
                </div>
                <div className="p-3.5 rounded-xl bg-slate-900/60 border border-slate-800">
                  <p className="text-2xl sm:text-3xl font-black text-teal-400">OT</p>
                  <p className="text-xs text-slate-300 font-medium mt-1">Surgical Scheduling</p>
                </div>
                <div className="p-3.5 rounded-xl bg-slate-900/60 border border-slate-800">
                  <p className="text-2xl sm:text-3xl font-black text-teal-400">7+ Depts</p>
                  <p className="text-xs text-slate-300 font-medium mt-1">Unified Integration</p>
                </div>
              </div>
            </div>

            {/* Right Hero Column: Interactive Floor Plan Architecture Preview */}
            <div id="floorplan" className="lg:col-span-5">
              <div className="p-6 rounded-3xl bg-slate-900/80 border border-slate-700/80 shadow-2xl backdrop-blur-xl relative">
                <div className="flex items-center justify-between pb-4 border-b border-slate-800">
                  <div className="flex items-center gap-2">
                    <span className="w-3 h-3 rounded-full bg-emerald-400 animate-pulse" />
                    <span className="text-xs font-bold text-slate-300 uppercase tracking-wider">
                      Interactive Hospital Floor Plan
                    </span>
                  </div>
                  <span className="text-[11px] text-teal-400 font-semibold">Live Architecture</span>
                </div>

                {/* SVG Visual Hospital Layout */}
                <div className="mt-5 relative">
                  <svg
                    viewBox="0 0 400 280"
                    className="w-full h-auto drop-shadow-lg select-none"
                    role="img"
                    aria-label="Anan HMS Hospital Floor Plan Layout"
                  >
                    <rect x="0" y="0" width="400" height="280" rx="14" fill="#0A1428" />

                    {/* Architectural Grid Lines */}
                    <line x1="130" y1="70" x2="130" y2="160" stroke="rgba(255,255,255,0.08)" strokeWidth="6" />
                    <line x1="250" y1="70" x2="250" y2="160" stroke="rgba(255,255,255,0.08)" strokeWidth="6" />
                    <line x1="130" y1="170" x2="130" y2="260" stroke="rgba(255,255,255,0.08)" strokeWidth="6" />
                    <line x1="250" y1="170" x2="250" y2="260" stroke="rgba(255,255,255,0.08)" strokeWidth="6" />
                    <line x1="16" y1="165" x2="384" y2="165" stroke="rgba(255,255,255,0.08)" strokeWidth="6" />

                    {/* Department: Reception */}
                    <g
                      className="cursor-pointer transition-transform hover:scale-[1.01]"
                      onClick={() => setActiveDept("reception")}
                    >
                      <rect
                        x="16"
                        y="14"
                        width="368"
                        height="44"
                        rx="8"
                        fill={activeDept === "reception" ? "rgba(13,115,119,0.4)" : "rgba(255,255,255,0.05)"}
                        stroke={activeDept === "reception" ? "#14b8a6" : "rgba(255,255,255,0.15)"}
                        strokeWidth={activeDept === "reception" ? "2" : "1"}
                      />
                      <circle cx="34" cy="36" r="5" fill="#f59e0b" />
                      <text x="200" y="40" textAnchor="middle" fill="#ffffff" fontSize="12" fontWeight="700">
                        Central Reception & Patient Token Desk
                      </text>
                    </g>

                    {/* Department: OPD */}
                    <g
                      className="cursor-pointer transition-transform hover:scale-[1.01]"
                      onClick={() => setActiveDept("opd")}
                    >
                      <rect
                        x="16"
                        y="70"
                        width="106"
                        height="86"
                        rx="8"
                        fill={activeDept === "opd" ? "rgba(20,184,166,0.25)" : "rgba(255,255,255,0.05)"}
                        stroke={activeDept === "opd" ? "#14b8a6" : "rgba(255,255,255,0.15)"}
                        strokeWidth={activeDept === "opd" ? "2" : "1"}
                      />
                      <text x="69" y="112" textAnchor="middle" fill={activeDept === "opd" ? "#5eead4" : "#ffffff"} fontSize="12" fontWeight="800">
                        OPD
                      </text>
                      <text x="69" y="128" textAnchor="middle" fill="#94a3b8" fontSize="9.5">
                        Consultation
                      </text>
                    </g>

                    {/* Department: IPD Wards */}
                    <g
                      className="cursor-pointer transition-transform hover:scale-[1.01]"
                      onClick={() => setActiveDept("ipd")}
                    >
                      <rect
                        x="134"
                        y="70"
                        width="104"
                        height="86"
                        rx="8"
                        fill={activeDept === "ipd" ? "rgba(20,184,166,0.25)" : "rgba(255,255,255,0.05)"}
                        stroke={activeDept === "ipd" ? "#14b8a6" : "rgba(255,255,255,0.15)"}
                        strokeWidth={activeDept === "ipd" ? "2" : "1"}
                      />
                      <text x="186" y="110" textAnchor="middle" fill={activeDept === "ipd" ? "#5eead4" : "#ffffff"} fontSize="12" fontWeight="800">
                        IPD
                      </text>
                      <text x="186" y="126" textAnchor="middle" fill="#94a3b8" fontSize="9.5">
                        Wards & ICU
                      </text>
                    </g>

                    {/* Department: Radiology */}
                    <g
                      className="cursor-pointer transition-transform hover:scale-[1.01]"
                      onClick={() => setActiveDept("radiology")}
                    >
                      <rect
                        x="250"
                        y="70"
                        width="134"
                        height="86"
                        rx="8"
                        fill={activeDept === "radiology" ? "rgba(20,184,166,0.25)" : "rgba(255,255,255,0.05)"}
                        stroke={activeDept === "radiology" ? "#14b8a6" : "rgba(255,255,255,0.15)"}
                        strokeWidth={activeDept === "radiology" ? "2" : "1"}
                      />
                      <text x="317" y="112" textAnchor="middle" fill={activeDept === "radiology" ? "#5eead4" : "#ffffff"} fontSize="12" fontWeight="800">
                        Radiology
                      </text>
                      <text x="317" y="128" textAnchor="middle" fill="#94a3b8" fontSize="9.5">
                        RIS & PACS
                      </text>
                    </g>

                    {/* Department: Lab */}
                    <g
                      className="cursor-pointer transition-transform hover:scale-[1.01]"
                      onClick={() => setActiveDept("lab")}
                    >
                      <rect
                        x="16"
                        y="172"
                        width="106"
                        height="86"
                        rx="8"
                        fill={activeDept === "lab" ? "rgba(20,184,166,0.25)" : "rgba(255,255,255,0.05)"}
                        stroke={activeDept === "lab" ? "#14b8a6" : "rgba(255,255,255,0.15)"}
                        strokeWidth={activeDept === "lab" ? "2" : "1"}
                      />
                      <text x="69" y="214" textAnchor="middle" fill={activeDept === "lab" ? "#5eead4" : "#ffffff"} fontSize="12" fontWeight="800">
                        Laboratory
                      </text>
                      <text x="69" y="230" textAnchor="middle" fill="#94a3b8" fontSize="9.5">
                        LIS & Barcodes
                      </text>
                    </g>

                    {/* Department: OT */}
                    <g
                      className="cursor-pointer transition-transform hover:scale-[1.01]"
                      onClick={() => setActiveDept("ot")}
                    >
                      <rect
                        x="134"
                        y="172"
                        width="104"
                        height="86"
                        rx="8"
                        fill={activeDept === "ot" ? "rgba(20,184,166,0.25)" : "rgba(255,255,255,0.05)"}
                        stroke={activeDept === "ot" ? "#14b8a6" : "rgba(255,255,255,0.15)"}
                        strokeWidth={activeDept === "ot" ? "2" : "1"}
                      />
                      <text x="186" y="210" textAnchor="middle" fill={activeDept === "ot" ? "#5eead4" : "#ffffff"} fontSize="11" fontWeight="800">
                        Operation
                      </text>
                      <text x="186" y="226" textAnchor="middle" fill={activeDept === "ot" ? "#5eead4" : "#ffffff"} fontSize="11" fontWeight="800">
                        Theatre
                      </text>
                    </g>

                    {/* Department: Pharmacy */}
                    <g
                      className="cursor-pointer transition-transform hover:scale-[1.01]"
                      onClick={() => setActiveDept("pharmacy")}
                    >
                      <rect
                        x="250"
                        y="172"
                        width="134"
                        height="86"
                        rx="8"
                        fill={activeDept === "pharmacy" ? "rgba(20,184,166,0.25)" : "rgba(255,255,255,0.05)"}
                        stroke={activeDept === "pharmacy" ? "#14b8a6" : "rgba(255,255,255,0.15)"}
                        strokeWidth={activeDept === "pharmacy" ? "2" : "1"}
                      />
                      <text x="317" y="214" textAnchor="middle" fill={activeDept === "pharmacy" ? "#5eead4" : "#ffffff"} fontSize="12" fontWeight="800">
                        Pharmacy
                      </text>
                      <text x="317" y="230" textAnchor="middle" fill="#94a3b8" fontSize="9.5">
                        Stock & Dispensing
                      </text>
                    </g>
                  </svg>
                </div>

                {/* Selected Department Live Card */}
                <div className="mt-4 p-4 rounded-xl bg-slate-800/80 border border-teal-500/30 flex items-center justify-between">
                  <div>
                    <p className="text-xs font-semibold text-teal-400 uppercase tracking-wider">
                      Selected Module:
                    </p>
                    <p className="text-sm font-bold text-white capitalize">
                      {activeDept === "reception" && "Reception & Central Registration"}
                      {activeDept === "opd" && "Outpatient Consultation (OPD)"}
                      {activeDept === "ipd" && "Inpatient Wards, Beds & ICU"}
                      {activeDept === "ot" && "Operation Theatre (OT) Scheduling"}
                      {activeDept === "lab" && "Pathology & Laboratory (LIS)"}
                      {activeDept === "radiology" && "Radiology & Imaging (RIS/PACS)"}
                      {activeDept === "pharmacy" && "In-house Pharmacy & Inventory"}
                    </p>
                  </div>
                  <button
                    onClick={() => setIsModalOpen(true)}
                    className="px-3 py-1.5 rounded-lg bg-teal-500/20 hover:bg-teal-500/30 text-teal-300 font-bold text-xs border border-teal-500/40 transition cursor-pointer"
                  >
                    Explore Flow →
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 3. THE PROBLEM SECTION ("What Slows Indian Hospitals Down") */}
      <section className="py-20 bg-[#080E1A] border-t border-slate-800">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center max-w-3xl mx-auto">
            <p className="text-xs font-bold uppercase tracking-wider text-teal-400">The Problem</p>
            <h2 className="text-3xl sm:text-4xl font-extrabold text-white mt-2">
              What Slows Indian Hospitals Down
            </h2>
            <p className="text-base text-slate-400 mt-3">
              Three critical bottlenecks we see in almost every hospital before they transition to Anan HMS.
            </p>
          </div>

          <div className="grid sm:grid-cols-3 gap-6 mt-12">
            {/* Bottleneck 1 */}
            <div className="p-7 rounded-2xl bg-slate-900/90 border border-rose-500/20 shadow-lg relative group hover:border-rose-500/40 transition-colors">
              <div className="w-12 h-12 rounded-xl bg-rose-500/10 border border-rose-500/20 flex items-center justify-center mb-5">
                <FileText className="w-6 h-6 text-rose-400" />
              </div>
              <h3 className="text-lg font-bold text-white mb-2">Paper-First OPD & Billing</h3>
              <p className="text-sm text-slate-400 leading-relaxed">
                Patient records misplaced between departments, billing delays at discharge taking hours,
                and manual monthly GST reconciliation prone to tax audit errors.
              </p>
            </div>

            {/* Bottleneck 2 */}
            <div className="p-7 rounded-2xl bg-slate-900/90 border border-rose-500/20 shadow-lg relative group hover:border-rose-500/40 transition-colors">
              <div className="w-12 h-12 rounded-xl bg-rose-500/10 border border-rose-500/20 flex items-center justify-center mb-5">
                <TrendingUp className="w-6 h-6 text-rose-400" />
              </div>
              <h3 className="text-lg font-bold text-white mb-2">Per-User Fees That Punish Growth</h3>
              <p className="text-sm text-slate-400 leading-relaxed">
                Legacy software charges ₹499–₹999 for every doctor, nurse, or billing assistant. Hiring
                staff becomes a software tax instead of an operational asset.
              </p>
            </div>

            {/* Bottleneck 3 */}
            <div className="p-7 rounded-2xl bg-slate-900/90 border border-rose-500/20 shadow-lg relative group hover:border-rose-500/40 transition-colors">
              <div className="w-12 h-12 rounded-xl bg-rose-500/10 border border-rose-500/20 flex items-center justify-center mb-5">
                <Layers className="w-6 h-6 text-rose-400" />
              </div>
              <h3 className="text-lg font-bold text-white mb-2">Disconnected Department Silos</h3>
              <p className="text-sm text-slate-400 leading-relaxed">
                Laboratory, billing, pharmacy, and nursing run on separate software tools that cannot share
                patient diagnostics — leading to duplicate entry and diagnostic delays.
              </p>
            </div>
          </div>

          <div className="mt-12 text-center">
            <div className="inline-flex items-center gap-3 px-6 py-3 rounded-full bg-teal-500/10 border border-teal-500/30 text-teal-300 font-bold text-sm sm:text-base">
              <Sparkles className="w-5 h-5 text-teal-400" />
              <span>Anan HMS solves all three challenges — from day one.</span>
            </div>
          </div>
        </div>
      </section>

      {/* 4. MODULE WALKTHROUGH SECTION (Interactive Tab Switcher) */}
      <section id="modules" className="py-20 bg-[#0E1F3E]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center max-w-3xl mx-auto">
            <p className="text-xs font-bold uppercase tracking-wider text-teal-400">Module Walkthrough</p>
            <h2 className="text-3xl sm:text-4xl font-extrabold text-white mt-2">
              Every Hospital Workflow, Built In
            </h2>
            <p className="text-base text-slate-300 mt-3">
              Explore specialized modules engineered for Indian clinical and operational compliance.
            </p>
          </div>

          {/* Module Tab Buttons */}
          <div className="flex items-center justify-center gap-2 overflow-x-auto pb-4 mt-10">
            {[
              { id: "opd", label: "OPD Suite", icon: Users },
              { id: "ipd", label: "IPD & Wards", icon: Bed },
              { id: "ot", label: "Operation Theatre", icon: Scissors },
              { id: "lab", label: "Laboratory LIS", icon: FlaskConical },
              { id: "radiology", label: "Radiology RIS", icon: Activity },
              { id: "pharmacy", label: "Pharmacy ERP", icon: Pill },
              { id: "billing", label: "Billing & GST", icon: CreditCard },
            ].map((tab) => {
              const Icon = tab.icon;
              const isActive = activeModule === tab.id;
              return (
                <button
                  key={tab.id}
                  onClick={() =>
                    setActiveModule(
                      tab.id as "opd" | "ipd" | "ot" | "lab" | "radiology" | "pharmacy" | "billing"
                    )
                  }
                  className={`flex items-center gap-2 px-5 py-2.5 rounded-full text-xs sm:text-sm font-bold transition-all whitespace-nowrap cursor-pointer ${
                    isActive
                      ? "bg-teal-500 text-slate-950 shadow-lg shadow-teal-500/30 ring-2 ring-teal-300"
                      : "bg-slate-800/80 text-slate-300 hover:bg-slate-800 hover:text-white border border-slate-700/60"
                  }`}
                >
                  <Icon className="w-4 h-4" />
                  <span>{tab.label}</span>
                </button>
              );
            })}
          </div>

          {/* Active Module Content Display */}
          <div className="mt-8 rounded-3xl bg-slate-900/90 border border-slate-700/80 p-8 sm:p-10 shadow-2xl">
            {activeModule === "opd" && (
              <div className="grid lg:grid-cols-2 gap-10 items-center">
                <div className="space-y-5">
                  <span className="px-3 py-1 rounded-full text-xs font-bold bg-teal-400/10 text-teal-300 border border-teal-400/20">
                    High-Volume Outpatient Care
                  </span>
                  <h3 className="text-2xl sm:text-3xl font-extrabold text-white">
                    OPD Management & Token Queuing
                  </h3>
                  <p className="text-slate-300 text-sm sm:text-base leading-relaxed">
                    Designed for fast patient registration, digital queue tokens, and instantaneous
                    EMR prescriptions. Eliminate waiting room chaos with synchronized doctor cabin screens.
                  </p>
                  <ul className="grid sm:grid-cols-2 gap-3 pt-2">
                    {[
                      "Token-based live queue screens",
                      "20+ clinical appointment types",
                      "Digital EMR clinical notes & vitals",
                      "Multi-specialty doctor routing",
                      "Instant WhatsApp appointment alerts",
                      "ABHA ID creation at registration",
                    ].map((item, idx) => (
                      <li key={idx} className="flex items-center gap-2 text-xs sm:text-sm text-slate-200">
                        <CheckCircle2 className="w-4 h-4 text-teal-400 shrink-0" />
                        <span>{item}</span>
                      </li>
                    ))}
                  </ul>
                  <div className="pt-4">
                    <button
                      onClick={() => setIsModalOpen(true)}
                      className="px-6 py-3 rounded-xl bg-teal-500 hover:bg-teal-400 text-slate-950 font-bold text-xs sm:text-sm transition flex items-center gap-2 cursor-pointer"
                    >
                      <span>Book OPD Walkthrough</span>
                      <ArrowRight className="w-4 h-4" />
                    </button>
                  </div>
                </div>
                <div className="rounded-2xl bg-[#0A1428] border border-slate-800 p-6 space-y-4">
                  <div className="flex items-center justify-between border-b border-slate-800 pb-3">
                    <span className="text-xs font-bold text-teal-400 uppercase">Live Cabin View</span>
                    <span className="text-xs text-slate-400">Dr. Sharma (Cardiology)</span>
                  </div>
                  <div className="space-y-2">
                    <div className="p-3 rounded-xl bg-teal-500/10 border border-teal-500/30 flex items-center justify-between">
                      <div>
                        <p className="text-xs font-bold text-white">Token #14: Ramesh Gupta (48M)</p>
                        <p className="text-[11px] text-teal-300">In Cabin • Vitals: BP 124/82 • SpO2 99%</p>
                      </div>
                      <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-teal-400 text-slate-950">Active</span>
                    </div>
                    <div className="p-3 rounded-xl bg-slate-800/40 border border-slate-800 flex items-center justify-between opacity-80">
                      <div>
                        <p className="text-xs font-bold text-white">Token #15: Sunita Patel (36F)</p>
                        <p className="text-[11px] text-slate-400">Waiting in Lounge • Routine Follow-up</p>
                      </div>
                      <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-slate-700 text-slate-300">Next</span>
                    </div>
                    <div className="p-3 rounded-xl bg-slate-800/40 border border-slate-800 flex items-center justify-between opacity-60">
                      <div>
                        <p className="text-xs font-bold text-white">Token #16: Mohammad Ali (62M)</p>
                        <p className="text-[11px] text-slate-400">Checked In • ECG Requested</p>
                      </div>
                      <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-slate-800 text-slate-400">Queued</span>
                    </div>
                  </div>
                </div>
              </div>
            )}

            {activeModule === "ipd" && (
              <div className="grid lg:grid-cols-2 gap-10 items-center">
                <div className="space-y-5">
                  <span className="px-3 py-1 rounded-full text-xs font-bold bg-cyan-400/10 text-cyan-300 border border-cyan-400/20">
                    Inpatient Admissions & Beds
                  </span>
                  <h3 className="text-2xl sm:text-3xl font-extrabold text-white">
                    IPD, Ward Management & ICU
                  </h3>
                  <p className="text-slate-300 text-sm sm:text-base leading-relaxed">
                    Visual bed matrix across General Wards, Semi-Private, Deluxe Rooms, and ICU suites.
                    Real-time nurse shift notes, vitals recording, doctor rounds, and automated discharge billing.
                  </p>
                  <ul className="grid sm:grid-cols-2 gap-3 pt-2">
                    {[
                      "Interactive visual bed matrix",
                      "Hourly nurse vitals & medication charts",
                      "Doctor round order sheets",
                      "Ward transfer tracking with tariff shift",
                      "Automated interim bed billing",
                      "NABH-ready digital discharge summaries",
                    ].map((item, idx) => (
                      <li key={idx} className="flex items-center gap-2 text-xs sm:text-sm text-slate-200">
                        <CheckCircle2 className="w-4 h-4 text-cyan-400 shrink-0" />
                        <span>{item}</span>
                      </li>
                    ))}
                  </ul>
                  <div className="pt-4">
                    <button
                      onClick={() => setIsModalOpen(true)}
                      className="px-6 py-3 rounded-xl bg-teal-500 hover:bg-teal-400 text-slate-950 font-bold text-xs sm:text-sm transition flex items-center gap-2 cursor-pointer"
                    >
                      <span>Book IPD Walkthrough</span>
                      <ArrowRight className="w-4 h-4" />
                    </button>
                  </div>
                </div>
                <div className="rounded-2xl bg-[#0A1428] border border-slate-800 p-6 space-y-4">
                  <div className="flex items-center justify-between border-b border-slate-800 pb-3">
                    <span className="text-xs font-bold text-cyan-400 uppercase">Live Ward Occupancy</span>
                    <span className="text-xs text-slate-400">Floor 2 (General Ward A)</span>
                  </div>
                  <div className="grid grid-cols-3 gap-3">
                    {["Bed 201 (Occupied)", "Bed 202 (Occupied)", "Bed 203 (Available)", "Bed 204 (Cleaning)", "Bed 205 (Occupied)", "Bed 206 (Reserved)"].map((b, i) => (
                      <div
                        key={i}
                        className={`p-3 rounded-xl border text-center ${
                          b.includes("Available")
                            ? "bg-emerald-500/10 border-emerald-500/30 text-emerald-300"
                            : b.includes("Occupied")
                            ? "bg-rose-500/10 border-rose-500/30 text-rose-300"
                            : "bg-amber-500/10 border-amber-500/30 text-amber-300"
                        }`}
                      >
                        <Bed className="w-5 h-5 mx-auto mb-1 opacity-80" />
                        <p className="text-[11px] font-bold">{b.split(" ")[0]} {b.split(" ")[1]}</p>
                        <p className="text-[10px] opacity-75">{b.split("(")[1]?.replace(")", "")}</p>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            )}

            {activeModule === "ot" && (
              <div className="grid lg:grid-cols-2 gap-10 items-center">
                <div className="space-y-5">
                  <span className="px-3 py-1 rounded-full text-xs font-bold bg-amber-400/10 text-amber-300 border border-amber-400/20">
                    Surgical Case Scheduling
                  </span>
                  <h3 className="text-2xl sm:text-3xl font-extrabold text-white">
                    Operation Theatre (OT) Module
                  </h3>
                  <p className="text-slate-300 text-sm sm:text-base leading-relaxed">
                    Coordinate multi-theatre schedules with surgeons, anaesthetists, and scrub nurses.
                    Track PAC (Pre-Anaesthetic Checkup), sterile surgical equipment, implant lot numbers, and post-op recovery notes.
                  </p>
                  <ul className="grid sm:grid-cols-2 gap-3 pt-2">
                    {[
                      "Multi-OT interactive calendar",
                      "Pre-anaesthesia check (PAC) forms",
                      "Surgical team assignment roster",
                      "Implant lot & serial number capture",
                      "Post-op recovery room (PACU) vitals",
                      "Surgical consumable auto-deduction",
                    ].map((item, idx) => (
                      <li key={idx} className="flex items-center gap-2 text-xs sm:text-sm text-slate-200">
                        <CheckCircle2 className="w-4 h-4 text-amber-400 shrink-0" />
                        <span>{item}</span>
                      </li>
                    ))}
                  </ul>
                  <div className="pt-4">
                    <button
                      onClick={() => setIsModalOpen(true)}
                      className="px-6 py-3 rounded-xl bg-teal-500 hover:bg-teal-400 text-slate-950 font-bold text-xs sm:text-sm transition flex items-center gap-2 cursor-pointer"
                    >
                      <span>Book OT Walkthrough</span>
                      <ArrowRight className="w-4 h-4" />
                    </button>
                  </div>
                </div>
                <div className="rounded-2xl bg-[#0A1428] border border-slate-800 p-6 space-y-4">
                  <div className="flex items-center justify-between border-b border-slate-800 pb-3">
                    <span className="text-xs font-bold text-amber-400 uppercase">OT 1 Schedule (General Surgery)</span>
                    <span className="text-xs text-slate-400">Today</span>
                  </div>
                  <div className="space-y-3">
                    <div className="p-3 rounded-xl bg-amber-500/10 border border-amber-500/30">
                      <p className="text-xs font-bold text-white">09:00 AM - Laparoscopic Cholecystectomy</p>
                      <p className="text-[11px] text-amber-300 mt-1">Lead: Dr. V. Rao • Anaesthesia: General (Dr. Sen)</p>
                    </div>
                    <div className="p-3 rounded-xl bg-slate-800/40 border border-slate-800">
                      <p className="text-xs font-bold text-white">11:30 AM - Inguinal Hernia Repair</p>
                      <p className="text-[11px] text-slate-400 mt-1">Lead: Dr. K. Mehra • PAC Cleared</p>
                    </div>
                  </div>
                </div>
              </div>
            )}

            {activeModule === "lab" && (
              <div className="grid lg:grid-cols-2 gap-10 items-center">
                <div className="space-y-5">
                  <span className="px-3 py-1 rounded-full text-xs font-bold bg-emerald-400/10 text-emerald-300 border border-emerald-400/20">
                    Diagnostic Pathology LIS
                  </span>
                  <h3 className="text-2xl sm:text-3xl font-extrabold text-white">
                    Laboratory Information System (LIS)
                  </h3>
                  <p className="text-slate-300 text-sm sm:text-base leading-relaxed">
                    End-to-end pathology workflow from barcoded phlebotomy collection to analyzer interfacing,
                    pathologist electronic approvals, and instant WhatsApp/SMS report delivery.
                  </p>
                  <ul className="grid sm:grid-cols-2 gap-3 pt-2">
                    {[
                      "Barcoded specimen tracking",
                      "Automated abnormal value flagging",
                      "Pathologist digital signature verification",
                      "Pre-built catalog of 500+ Indian lab tests",
                      "Direct patient WhatsApp report PDF dispatch",
                      "Bi-directional lab analyzer connectivity",
                    ].map((item, idx) => (
                      <li key={idx} className="flex items-center gap-2 text-xs sm:text-sm text-slate-200">
                        <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
                        <span>{item}</span>
                      </li>
                    ))}
                  </ul>
                  <div className="pt-4">
                    <button
                      onClick={() => setIsModalOpen(true)}
                      className="px-6 py-3 rounded-xl bg-teal-500 hover:bg-teal-400 text-slate-950 font-bold text-xs sm:text-sm transition flex items-center gap-2 cursor-pointer"
                    >
                      <span>Book LIS Walkthrough</span>
                      <ArrowRight className="w-4 h-4" />
                    </button>
                  </div>
                </div>
                <div className="rounded-2xl bg-[#0A1428] border border-slate-800 p-6 space-y-4">
                  <div className="flex items-center justify-between border-b border-slate-800 pb-3">
                    <span className="text-xs font-bold text-emerald-400 uppercase">Recent Diagnostics</span>
                    <span className="text-xs text-slate-400">Automated LIS</span>
                  </div>
                  <div className="space-y-2">
                    <div className="p-3 rounded-xl bg-emerald-500/10 border border-emerald-500/30 flex items-center justify-between">
                      <div>
                        <p className="text-xs font-bold text-white">CBC + LFT Panel (#LAB-9041)</p>
                        <p className="text-[11px] text-emerald-300">Verified by Dr. Verma (MD Path) • Delivered</p>
                      </div>
                      <Check className="w-4 h-4 text-emerald-400" />
                    </div>
                    <div className="p-3 rounded-xl bg-slate-800/40 border border-slate-800 flex items-center justify-between">
                      <div>
                        <p className="text-xs font-bold text-white">HbA1c + Lipid Profile (#LAB-9042)</p>
                        <p className="text-[11px] text-slate-400">Specimen In Analyzer • Processing</p>
                      </div>
                      <span className="text-[10px] text-amber-400 font-bold">In Progress</span>
                    </div>
                  </div>
                </div>
              </div>
            )}

            {activeModule === "radiology" && (
              <div className="grid lg:grid-cols-2 gap-10 items-center">
                <div className="space-y-5">
                  <span className="px-3 py-1 rounded-full text-xs font-bold bg-purple-400/10 text-purple-300 border border-purple-400/20">
                    Imaging & PACS Ready
                  </span>
                  <h3 className="text-2xl sm:text-3xl font-extrabold text-white">
                    Radiology RIS & PACS Workflow
                  </h3>
                  <p className="text-slate-300 text-sm sm:text-base leading-relaxed">
                    Radiology Information System designed for X-Ray, Ultrasound, CT, and MRI orders.
                    Includes Modality Worklist integration, web-based DICOM viewer links, and structured radiological reporting.
                  </p>
                  <ul className="grid sm:grid-cols-2 gap-3 pt-2">
                    {[
                      "DICOM web viewer embedding",
                      "Modality worklist (MWL) integration",
                      "Structured radiology templates",
                      "Radiologist remote reporting portal",
                      "Instant critical findings alerts to OPD",
                      "Secure cloud archiving for 5+ years",
                    ].map((item, idx) => (
                      <li key={idx} className="flex items-center gap-2 text-xs sm:text-sm text-slate-200">
                        <CheckCircle2 className="w-4 h-4 text-purple-400 shrink-0" />
                        <span>{item}</span>
                      </li>
                    ))}
                  </ul>
                  <div className="pt-4">
                    <button
                      onClick={() => setIsModalOpen(true)}
                      className="px-6 py-3 rounded-xl bg-teal-500 hover:bg-teal-400 text-slate-950 font-bold text-xs sm:text-sm transition flex items-center gap-2 cursor-pointer"
                    >
                      <span>Book RIS Walkthrough</span>
                      <ArrowRight className="w-4 h-4" />
                    </button>
                  </div>
                </div>
                <div className="rounded-2xl bg-[#0A1428] border border-slate-800 p-6 space-y-4">
                  <div className="flex items-center justify-between border-b border-slate-800 pb-3">
                    <span className="text-xs font-bold text-purple-400 uppercase">PACS Modality Queue</span>
                    <span className="text-xs text-slate-400">Modality: Digital X-Ray</span>
                  </div>
                  <div className="p-4 rounded-xl bg-purple-500/10 border border-purple-500/30 text-center">
                    <Activity className="w-8 h-8 text-purple-400 mx-auto mb-2" />
                    <p className="text-xs font-bold text-white">Chest X-Ray PA View (DICOM 108 MB)</p>
                    <p className="text-[11px] text-purple-300 mt-1">Uploaded from Siemens Multix • Report Pending Approval</p>
                  </div>
                </div>
              </div>
            )}

            {activeModule === "pharmacy" && (
              <div className="grid lg:grid-cols-2 gap-10 items-center">
                <div className="space-y-5">
                  <span className="px-3 py-1 rounded-full text-xs font-bold bg-amber-400/10 text-amber-300 border border-amber-400/20">
                    In-House Drug Store ERP
                  </span>
                  <h3 className="text-2xl sm:text-3xl font-extrabold text-white">
                    Pharmacy & Central Inventory
                  </h3>
                  <p className="text-slate-300 text-sm sm:text-base leading-relaxed">
                    Direct electronic prescription dispensing. Avoid revenue leakage with automated batch number,
                    expiry tracking, minimum stock re-order triggers, and central store purchase orders.
                  </p>
                  <ul className="grid sm:grid-cols-2 gap-3 pt-2">
                    {[
                      "1-click dispense from doctor prescription",
                      "Automated batch & expiry date alerts",
                      "Sub-store requisitions (ICU, OT, Wards)",
                      "Vendor purchase orders & GRN receipt",
                      "GST composition and standard tax rates",
                      "Daily narcotic and schedule drug register",
                    ].map((item, idx) => (
                      <li key={idx} className="flex items-center gap-2 text-xs sm:text-sm text-slate-200">
                        <CheckCircle2 className="w-4 h-4 text-amber-400 shrink-0" />
                        <span>{item}</span>
                      </li>
                    ))}
                  </ul>
                  <div className="pt-4">
                    <button
                      onClick={() => setIsModalOpen(true)}
                      className="px-6 py-3 rounded-xl bg-teal-500 hover:bg-teal-400 text-slate-950 font-bold text-xs sm:text-sm transition flex items-center gap-2 cursor-pointer"
                    >
                      <span>Book Pharmacy Walkthrough</span>
                      <ArrowRight className="w-4 h-4" />
                    </button>
                  </div>
                </div>
                <div className="rounded-2xl bg-[#0A1428] border border-slate-800 p-6 space-y-4">
                  <div className="flex items-center justify-between border-b border-slate-800 pb-3">
                    <span className="text-xs font-bold text-amber-400 uppercase">Live Stock Watch</span>
                    <span className="text-xs text-slate-400">Central Medical Store</span>
                  </div>
                  <div className="space-y-2">
                    <div className="p-3 rounded-xl bg-slate-800/40 border border-slate-800 flex items-center justify-between">
                      <div>
                        <p className="text-xs font-bold text-white">Inj. Pantoprazole 40mg</p>
                        <p className="text-[11px] text-slate-400">Batch: PT-802 • Expiry: 11/2027 • Qty: 340 vials</p>
                      </div>
                      <span className="text-[10px] text-emerald-400 font-bold">Optimal</span>
                    </div>
                    <div className="p-3 rounded-xl bg-rose-500/10 border border-rose-500/30 flex items-center justify-between">
                      <div>
                        <p className="text-xs font-bold text-white">Tab. Amoxicillin 625mg</p>
                        <p className="text-[11px] text-rose-300">Stock: 12 strips (Reorder Level: 50 strips)</p>
                      </div>
                      <span className="text-[10px] text-rose-400 font-bold">Reorder Alert</span>
                    </div>
                  </div>
                </div>
              </div>
            )}

            {activeModule === "billing" && (
              <div className="grid lg:grid-cols-2 gap-10 items-center">
                <div className="space-y-5">
                  <span className="px-3 py-1 rounded-full text-xs font-bold bg-teal-400/10 text-teal-300 border border-teal-400/20">
                    Compliant Revenue Management
                  </span>
                  <h3 className="text-2xl sm:text-3xl font-extrabold text-white">
                    GST Billing & Cashless Insurance TPA
                  </h3>
                  <p className="text-slate-300 text-sm sm:text-base leading-relaxed">
                    Consolidated multi-department billing that eliminates billing leakage.
                    Collect via Razorpay, UPI QR codes at counters, and generate comprehensive discharge bills with insurance pre-authorizations.
                  </p>
                  <ul className="grid sm:grid-cols-2 gap-3 pt-2">
                    {[
                      "Unified OPD, IPD, OT, Lab, & Pharmacy invoices",
                      "Instant UPI QR generation on thermal printers",
                      "TPA pre-authorization & cashless claims",
                      "Multi-mode payment split (Cash + Card + UPI)",
                      "End-of-day cashier closing & audit registers",
                      "1-click GST B2B & B2C reconciliation reports",
                    ].map((item, idx) => (
                      <li key={idx} className="flex items-center gap-2 text-xs sm:text-sm text-slate-200">
                        <CheckCircle2 className="w-4 h-4 text-teal-400 shrink-0" />
                        <span>{item}</span>
                      </li>
                    ))}
                  </ul>
                  <div className="pt-4">
                    <button
                      onClick={() => setIsModalOpen(true)}
                      className="px-6 py-3 rounded-xl bg-teal-500 hover:bg-teal-400 text-slate-950 font-bold text-xs sm:text-sm transition flex items-center gap-2 cursor-pointer"
                    >
                      <span>Book Billing Walkthrough</span>
                      <ArrowRight className="w-4 h-4" />
                    </button>
                  </div>
                </div>
                <div className="rounded-2xl bg-[#0A1428] border border-slate-800 p-6 space-y-4">
                  <div className="flex items-center justify-between border-b border-slate-800 pb-3">
                    <span className="text-xs font-bold text-teal-400 uppercase">Live Invoice Generator</span>
                    <span className="text-xs text-slate-400">GST Invoice #INV-2026-881</span>
                  </div>
                  <div className="p-4 rounded-xl bg-teal-500/10 border border-teal-500/30 space-y-2">
                    <div className="flex justify-between text-xs text-slate-300">
                      <span>Bed Charges (General Ward 3 Days):</span>
                      <span className="font-bold text-white">₹ 4,500</span>
                    </div>
                    <div className="flex justify-between text-xs text-slate-300">
                      <span>OT & Surgical Procedures:</span>
                      <span className="font-bold text-white">₹ 18,000</span>
                    </div>
                    <div className="flex justify-between text-xs text-slate-300">
                      <span>Pharmacy Medicines (Discharged):</span>
                      <span className="font-bold text-white">₹ 2,420</span>
                    </div>
                    <div className="flex justify-between text-xs text-slate-300">
                      <span>Lab & Diagnostic Tests:</span>
                      <span className="font-bold text-white">₹ 1,800</span>
                    </div>
                    <div className="border-t border-teal-500/30 pt-2 flex justify-between text-sm font-black text-teal-300">
                      <span>Total Net Payable:</span>
                      <span>₹ 26,720</span>
                    </div>
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>
      </section>

      {/* 5. WHY ANAN HMS ("Built Different for Indian Hospitals") */}
      <section id="why-anan" className="py-20 bg-[#080E1A]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center max-w-3xl mx-auto">
            <p className="text-xs font-bold uppercase tracking-wider text-teal-400">Why Anan HMS</p>
            <h2 className="text-3xl sm:text-4xl font-extrabold text-white mt-2">
              Built Different for Indian Hospitals
            </h2>
            <p className="text-base text-slate-400 mt-3">
              Modern architecture engineered to remove the friction, hidden fees, and internet fragility of legacy software.
            </p>
          </div>

          <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-6 mt-12">
            {/* Feature 1 */}
            <div className="p-7 rounded-2xl bg-teal-500/10 border border-teal-500/40 relative">
              <div className="w-12 h-12 rounded-xl bg-teal-500/20 flex items-center justify-center mb-5">
                <CreditCard className="w-6 h-6 text-teal-300" />
              </div>
              <h3 className="text-lg font-bold text-white mb-2">No Per-User Fees. Ever.</h3>
              <p className="text-sm text-slate-300 leading-relaxed">
                Pay one flat rate per hospital facility. Add 50 staff, 15 doctors, 8 billing operators — your monthly invoice remains unchanged.
              </p>
            </div>

            {/* Feature 2 */}
            <div className="p-7 rounded-2xl bg-slate-900/90 border border-slate-800 relative">
              <div className="w-12 h-12 rounded-xl bg-teal-500/20 flex items-center justify-center mb-5">
                <FlaskConical className="w-6 h-6 text-teal-400" />
              </div>
              <h3 className="text-lg font-bold text-white mb-2">Lab, Radiology & OT Included</h3>
              <p className="text-sm text-slate-400 leading-relaxed">
                No third-party plugins needed. Laboratory LIS, Radiology RIS, and Operation Theatre modules are built into the core hospital platform.
              </p>
            </div>

            {/* Feature 3 */}
            <div className="p-7 rounded-2xl bg-slate-900/90 border border-slate-800 relative">
              <div className="w-12 h-12 rounded-xl bg-teal-500/20 flex items-center justify-center mb-5">
                <WifiOff className="w-6 h-6 text-teal-400" />
              </div>
              <h3 className="text-lg font-bold text-white mb-2">Works When Internet Drops</h3>
              <p className="text-sm text-slate-400 leading-relaxed">
                A 7-day offline JWT resilience fallback and local cache keeps admissions, doctor visits, and emergency triage running during broadband outages.
              </p>
            </div>

            {/* Feature 4 */}
            <div className="p-7 rounded-2xl bg-teal-500/10 border border-teal-500/40 relative">
              <div className="w-12 h-12 rounded-xl bg-teal-500/20 flex items-center justify-center mb-5">
                <Zap className="w-6 h-6 text-teal-300" />
              </div>
              <h3 className="text-lg font-bold text-white mb-2">Razorpay & Bharat UPI Built In</h3>
              <p className="text-sm text-slate-300 leading-relaxed">
                Dynamic counter UPI QR codes, debit/credit cards, and automated patient payment links work out of the box with zero complex setup.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* 6. A PLAN FOR EVERY HOSPITAL SIZE (Pricing Cards) */}
      <section id="pricing" className="py-20 bg-[#0E1F3E]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center max-w-3xl mx-auto">
            <p className="text-xs font-bold uppercase tracking-wider text-teal-400">Pricing & Plans</p>
            <h2 className="text-3xl sm:text-4xl font-extrabold text-white mt-2">
              A Plan for Every Hospital Size
            </h2>
            <p className="text-base text-slate-300 mt-3">
              From 10-bed nursing homes to 200-bed multispecialty hospitals. Pick the plan that fits today, upgrade seamlessly as you expand.
            </p>
          </div>

          <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-6 mt-12">
            {/* Plan 1: Small Hospital */}
            <div className="p-6 rounded-2xl bg-slate-900/90 border border-slate-800 flex flex-col justify-between">
              <div>
                <span className="text-xs font-bold uppercase tracking-wider text-slate-400">10–50 Beds</span>
                <h3 className="text-xl font-bold text-white mt-1">Small Hospital</h3>
                <p className="text-xs font-semibold text-teal-400 mt-0.5">Hospital Starter</p>
                <div className="mt-4 pb-4 border-b border-slate-800">
                  <p className="text-3xl font-black text-white">₹ 4,999<span className="text-xs text-slate-400 font-normal">/mo</span></p>
                  <p className="text-xs text-slate-400 mt-0.5">$99/mo USD • Flat facility fee</p>
                </div>
                <ul className="space-y-2.5 mt-5 text-xs text-slate-300">
                  <li className="flex items-center gap-2"><Check className="w-4 h-4 text-emerald-400 shrink-0" /> OPD, IPD & Billing from day one</li>
                  <li className="flex items-center gap-2"><Check className="w-4 h-4 text-emerald-400 shrink-0" /> EMR & Clinical Prescriptions</li>
                  <li className="flex items-center gap-2"><Check className="w-4 h-4 text-emerald-400 shrink-0" /> 168+ Role-based permissions</li>
                  <li className="flex items-center gap-2"><Check className="w-4 h-4 text-emerald-400 shrink-0" /> Unlimited staff logins</li>
                  <li className="flex items-center gap-2"><Check className="w-4 h-4 text-emerald-400 shrink-0" /> WhatsApp appointment reminders</li>
                </ul>
              </div>
              <button
                onClick={() => setIsModalOpen(true)}
                className="mt-6 w-full py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-white font-bold text-xs transition border border-slate-700 cursor-pointer"
              >
                Book Free Trial →
              </button>
            </div>

            {/* Plan 2: Mid-size Hospital (Most Popular) */}
            <div className="p-6 rounded-2xl bg-teal-950/40 border-2 border-teal-500 shadow-xl shadow-teal-500/10 flex flex-col justify-between relative">
              <span className="absolute -top-3 left-1/2 -translate-x-1/2 px-3 py-0.5 rounded-full bg-teal-400 text-slate-950 text-[10px] font-black uppercase tracking-wider">
                Most Popular
              </span>
              <div>
                <span className="text-xs font-bold uppercase tracking-wider text-teal-400">50–150 Beds</span>
                <h3 className="text-xl font-bold text-white mt-1">Mid-Size Hospital</h3>
                <p className="text-xs font-semibold text-teal-300 mt-0.5">Hospital Pro</p>
                <div className="mt-4 pb-4 border-b border-teal-500/30">
                  <p className="text-3xl font-black text-white">₹ 7,999<span className="text-xs text-slate-400 font-normal">/mo</span></p>
                  <p className="text-xs text-teal-300 mt-0.5">$199/mo USD • Flat facility fee</p>
                </div>
                <ul className="space-y-2.5 mt-5 text-xs text-slate-200">
                  <li className="flex items-center gap-2"><Check className="w-4 h-4 text-teal-400 shrink-0" /> <strong>Everything in Starter</strong></li>
                  <li className="flex items-center gap-2"><Check className="w-4 h-4 text-teal-400 shrink-0" /> Laboratory LIS + Radiology RIS</li>
                  <li className="flex items-center gap-2"><Check className="w-4 h-4 text-teal-400 shrink-0" /> Operation Theatre (OT) module</li>
                  <li className="flex items-center gap-2"><Check className="w-4 h-4 text-teal-400 shrink-0" /> In-house Pharmacy & Inventory</li>
                  <li className="flex items-center gap-2"><Check className="w-4 h-4 text-teal-400 shrink-0" /> ABDM M1/M2/M3 & ABHA ID linking</li>
                </ul>
              </div>
              <button
                onClick={() => setIsModalOpen(true)}
                className="mt-6 w-full py-2.5 rounded-xl bg-teal-500 hover:bg-teal-400 text-slate-950 font-black text-xs transition shadow-lg shadow-teal-500/20 cursor-pointer"
              >
                Book Free Trial →
              </button>
            </div>

            {/* Plan 3: Large / Multispecialty */}
            <div className="p-6 rounded-2xl bg-slate-900/90 border border-slate-800 flex flex-col justify-between">
              <div>
                <span className="text-xs font-bold uppercase tracking-wider text-slate-400">150+ Beds</span>
                <h3 className="text-xl font-bold text-white mt-1">Large Multispecialty</h3>
                <p className="text-xs font-semibold text-teal-400 mt-0.5">Hospital Enterprise</p>
                <div className="mt-4 pb-4 border-b border-slate-800">
                  <p className="text-3xl font-black text-white">₹ 12,999<span className="text-xs text-slate-400 font-normal">/mo</span></p>
                  <p className="text-xs text-slate-400 mt-0.5">$349/mo USD • Flat facility fee</p>
                </div>
                <ul className="space-y-2.5 mt-5 text-xs text-slate-300">
                  <li className="flex items-center gap-2"><Check className="w-4 h-4 text-emerald-400 shrink-0" /> <strong>Everything in Pro</strong></li>
                  <li className="flex items-center gap-2"><Check className="w-4 h-4 text-emerald-400 shrink-0" /> Patient iOS & Android Mobile App</li>
                  <li className="flex items-center gap-2"><Check className="w-4 h-4 text-emerald-400 shrink-0" /> Custom Domain White-Labeling</li>
                  <li className="flex items-center gap-2"><Check className="w-4 h-4 text-emerald-400 shrink-0" /> REST API + PACS DICOM bridge</li>
                  <li className="flex items-center gap-2"><Check className="w-4 h-4 text-emerald-400 shrink-0" /> Dedicated 24/7 Account Manager</li>
                </ul>
              </div>
              <button
                onClick={() => setIsModalOpen(true)}
                className="mt-6 w-full py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-white font-bold text-xs transition border border-slate-700 cursor-pointer"
              >
                Book Free Trial →
              </button>
            </div>

            {/* Plan 4: Hospital Chain */}
            <div className="p-6 rounded-2xl bg-slate-900/90 border border-slate-800 flex flex-col justify-between">
              <div>
                <span className="text-xs font-bold uppercase tracking-wider text-slate-400">Multi-Location</span>
                <h3 className="text-xl font-bold text-white mt-1">Hospital Chain</h3>
                <p className="text-xs font-semibold text-teal-400 mt-0.5">Custom Enterprise</p>
                <div className="mt-4 pb-4 border-b border-slate-800">
                  <p className="text-3xl font-black text-white">Custom</p>
                  <p className="text-xs text-slate-400 mt-0.5">Contact us for chain pricing</p>
                </div>
                <ul className="space-y-2.5 mt-5 text-xs text-slate-300">
                  <li className="flex items-center gap-2"><Check className="w-4 h-4 text-emerald-400 shrink-0" /> Multi-branch consolidated dashboard</li>
                  <li className="flex items-center gap-2"><Check className="w-4 h-4 text-emerald-400 shrink-0" /> Centralized financial ledger & GST</li>
                  <li className="flex items-center gap-2"><Check className="w-4 h-4 text-emerald-400 shrink-0" /> Cross-facility patient EMR access</li>
                  <li className="flex items-center gap-2"><Check className="w-4 h-4 text-emerald-400 shrink-0" /> On-premise self-hosting option</li>
                  <li className="flex items-center gap-2"><Check className="w-4 h-4 text-emerald-400 shrink-0" /> Custom integrations with SAP / Tally</li>
                </ul>
              </div>
              <button
                onClick={() => setIsModalOpen(true)}
                className="mt-6 w-full py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-white font-bold text-xs transition border border-slate-700 cursor-pointer"
              >
                Contact Sales →
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* 7. INTERACTIVE ROI CALCULATOR */}
      <section id="roi-calculator" className="py-20 bg-[#080E1A]">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center max-w-2xl mx-auto">
            <p className="text-xs font-bold uppercase tracking-wider text-teal-400">ROI Calculator</p>
            <h2 className="text-3xl sm:text-4xl font-extrabold text-white mt-2">
              How Much Could Your Hospital Save?
            </h2>
            <p className="text-base text-slate-400 mt-3">
              Most HMS providers charge ₹499–₹999 per staff user per month. See how Anan HMS flat pricing saves lakhs.
            </p>
          </div>

          <div className="mt-12 rounded-3xl bg-slate-900/90 border border-teal-500/30 p-8 sm:p-10 shadow-2xl">
            <div className="grid md:grid-cols-12 gap-8 items-center">
              {/* Sliders */}
              <div className="md:col-span-7 space-y-7">
                <div>
                  <div className="flex justify-between items-center mb-2">
                    <label className="text-sm font-bold text-white">Number of Doctors</label>
                    <span className="text-base font-extrabold text-teal-400">{roiDoctors} Doctors</span>
                  </div>
                  <input
                    type="range"
                    min="1"
                    max="100"
                    value={roiDoctors}
                    onChange={(e) => setRoiDoctors(Number(e.target.value))}
                    className="w-full accent-teal-400 h-2 bg-slate-800 rounded-lg cursor-pointer"
                  />
                  <div className="flex justify-between text-[11px] text-slate-500 mt-1">
                    <span>1 Doctor</span>
                    <span>100 Doctors</span>
                  </div>
                </div>

                <div>
                  <div className="flex justify-between items-center mb-2">
                    <label className="text-sm font-bold text-white">
                      Support Staff (Nurses, Billing, Lab, Pharmacy)
                    </label>
                    <span className="text-base font-extrabold text-teal-400">{roiStaff} Staff</span>
                  </div>
                  <input
                    type="range"
                    min="1"
                    max="200"
                    value={roiStaff}
                    onChange={(e) => setRoiStaff(Number(e.target.value))}
                    className="w-full accent-teal-400 h-2 bg-slate-800 rounded-lg cursor-pointer"
                  />
                  <div className="flex justify-between text-[11px] text-slate-500 mt-1">
                    <span>1 Staff</span>
                    <span>200 Staff</span>
                  </div>
                </div>

                <div className="p-4 rounded-xl bg-slate-800/60 border border-slate-700/60 text-xs text-slate-300">
                  <p>
                    Total Users: <strong className="text-white">{totalUsers} logins</strong> • Industry benchmark assumed:{" "}
                    <strong>₹499/user/month</strong>.
                  </p>
                </div>
              </div>

              {/* Live Cost Output Comparison */}
              <div className="md:col-span-5 space-y-4">
                <div className="p-4 rounded-xl bg-rose-500/10 border border-rose-500/20">
                  <p className="text-[11px] font-bold text-rose-300 uppercase tracking-wider">Per-User HMS Competitor</p>
                  <p className="text-2xl font-black text-rose-400 mt-1">
                    ₹ {competitorMonthlyCost.toLocaleString("en-IN")}
                    <span className="text-xs font-normal text-rose-300/80">/mo</span>
                  </p>
                </div>

                <div className="p-4 rounded-xl bg-teal-500/10 border border-teal-500/30 ring-2 ring-teal-500/30">
                  <p className="text-[11px] font-bold text-teal-300 uppercase tracking-wider">Anan HMS Hospital Pro</p>
                  <p className="text-2xl font-black text-teal-400 mt-1">
                    ₹ 7,999<span className="text-xs font-normal text-teal-300/80">/mo flat</span>
                  </p>
                  <p className="text-[11px] text-slate-400 mt-0.5">Unlimited staff logins & all modules</p>
                </div>

                <div className="p-4 rounded-xl bg-emerald-500/10 border border-emerald-500/30">
                  <p className="text-[11px] font-bold text-emerald-300 uppercase tracking-wider">Your Hospital Saves</p>
                  <p className="text-2xl font-black text-emerald-400 mt-1">
                    ₹ {monthlySavings.toLocaleString("en-IN")}
                    <span className="text-xs font-normal text-emerald-300/80">/mo</span>
                  </p>
                  <p className="text-xs font-extrabold text-emerald-300 mt-1">
                    ₹ {annualSavings.toLocaleString("en-IN")} per year
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 8. HOW IT WORKS (3 Simple Steps) */}
      <section className="py-20 bg-[#0E1F3E]">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center max-w-2xl mx-auto">
            <p className="text-xs font-bold uppercase tracking-wider text-teal-400">Implementation</p>
            <h2 className="text-3xl sm:text-4xl font-extrabold text-white mt-2">Live in Three Steps</h2>
            <p className="text-base text-slate-300 mt-3">
              We eliminate traditional software implementation headaches.
            </p>
          </div>

          <div className="grid sm:grid-cols-3 gap-8 mt-12">
            <div className="p-6 rounded-2xl bg-slate-900/80 border border-slate-800 text-center relative">
              <div className="w-12 h-12 rounded-full bg-teal-500 text-slate-950 font-black text-lg mx-auto flex items-center justify-center mb-4">
                1
              </div>
              <h3 className="text-lg font-bold text-white mb-2">Register & Scope</h3>
              <p className="text-xs text-slate-300 leading-relaxed">
                Provide your hospital bed count, clinical specialties, and department list.
              </p>
            </div>

            <div className="p-6 rounded-2xl bg-slate-900/80 border border-slate-800 text-center relative">
              <div className="w-12 h-12 rounded-full bg-teal-500 text-slate-950 font-black text-lg mx-auto flex items-center justify-center mb-4">
                2
              </div>
              <h3 className="text-lg font-bold text-white mb-2">Configure & Train</h3>
              <p className="text-xs text-slate-300 leading-relaxed">
                Our team sets up wards, user roles, pricing catalogs, and trains your staff in 48 hours.
              </p>
            </div>

            <div className="p-6 rounded-2xl bg-slate-900/80 border border-slate-800 text-center relative">
              <div className="w-12 h-12 rounded-full bg-teal-500 text-slate-950 font-black text-lg mx-auto flex items-center justify-center mb-4">
                3
              </div>
              <h3 className="text-lg font-bold text-white mb-2">Go Live with 24/7 SLA</h3>
              <p className="text-xs text-slate-300 leading-relaxed">
                Your entire team goes paperless with dedicated WhatsApp and phone support on standby.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* 9. CASE STUDY SECTION */}
      <section className="py-20 bg-[#080E1A]">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="rounded-3xl bg-slate-900 border border-slate-800 overflow-hidden shadow-2xl">
            <div className="grid lg:grid-cols-12">
              <div className="lg:col-span-6 p-8 sm:p-12 bg-gradient-to-br from-[#0E1F3E] to-[#0A1428] text-white space-y-5">
                <span className="px-3 py-1 rounded-full text-xs font-bold bg-teal-500/20 text-teal-300 border border-teal-500/30">
                  Multispecialty Hospital • Gujarat
                </span>
                <h3 className="text-2xl sm:text-3xl font-black">
                  How a 120-Bed Hospital in Gujarat Went Paperless in 2 Days
                </h3>
                <div className="space-y-3 text-sm text-slate-300 leading-relaxed">
                  <p>
                    <strong>The Situation:</strong> A 120-bed hospital was struggling with lost paper files between OPD
                    and nursing stations. Billing reconciliation required 3 to 4 hours every evening.
                  </p>
                  <p>
                    <strong>The Switch:</strong> They transitioned to Anan HMS Hospital Pro. OPD, IPD, Operation Theatre,
                    laboratory, and billing went live in 48 hours. 48 staff members were onboarded smoothly without IT staff.
                  </p>
                </div>
              </div>

              <div className="lg:col-span-6 p-8 sm:p-12 bg-slate-900/90 flex flex-col justify-between space-y-6">
                <div>
                  <h4 className="text-lg font-bold text-white mb-6">Quantifiable Results:</h4>
                  <div className="space-y-4">
                    <div className="flex items-center gap-4">
                      <div className="w-12 h-12 rounded-xl bg-teal-500/10 border border-teal-500/30 flex items-center justify-center shrink-0">
                        <TrendingDown className="w-6 h-6 text-teal-400" />
                      </div>
                      <div>
                        <p className="text-2xl font-black text-white">60%</p>
                        <p className="text-xs text-slate-400">Reduction in billing errors & reconciliation time</p>
                      </div>
                    </div>

                    <div className="flex items-center gap-4">
                      <div className="w-12 h-12 rounded-xl bg-teal-500/10 border border-teal-500/30 flex items-center justify-center shrink-0">
                        <Clock className="w-6 h-6 text-teal-400" />
                      </div>
                      <div>
                        <p className="text-2xl font-black text-white">2 Days</p>
                        <p className="text-xs text-slate-400">Total time to complete paperless go-live</p>
                      </div>
                    </div>

                    <div className="flex items-center gap-4">
                      <div className="w-12 h-12 rounded-xl bg-teal-500/10 border border-teal-500/30 flex items-center justify-center shrink-0">
                        <Users className="w-6 h-6 text-teal-400" />
                      </div>
                      <div>
                        <p className="text-2xl font-black text-white">48 Staff</p>
                        <p className="text-xs text-slate-400">Onboarded seamlessly on day one</p>
                      </div>
                    </div>
                  </div>
                </div>

                <blockquote className="p-4 rounded-xl bg-slate-800/60 border-l-4 border-teal-400 text-xs sm:text-sm italic text-slate-300">
                  “We were worried about the transition disrupting patient care. It took two days.
                  Every department was operating in sync before the weekend.”
                  <footer className="text-teal-400 font-bold not-italic mt-2">
                    — Medical Director, 120-Bed Hospital, Gujarat
                  </footer>
                </blockquote>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 10. TESTIMONIALS */}
      <section className="py-20 bg-[#0E1F3E]">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
          <p className="text-xs font-bold uppercase tracking-wider text-teal-400">Testimonials</p>
          <h2 className="text-3xl sm:text-4xl font-extrabold text-white mt-2">What Healthcare Leaders Say</h2>

          <div className="mt-10 p-8 rounded-3xl bg-slate-900/90 border border-slate-700/80 text-center shadow-xl">
            <div className="flex justify-center gap-1 text-amber-400 mb-4">
              {[...Array(5)].map((_, i) => (
                <Star key={i} className="w-5 h-5 fill-amber-400 text-amber-400" />
              ))}
            </div>
            <p className="text-lg sm:text-xl text-slate-200 italic leading-relaxed">
              “Discharge billing time dropped noticeably after we moved to Anan HMS. OPD, IPD, laboratory, and pharmacy
              finally communicate seamlessly. The flat pricing without user fees saved our hospital over ₹1.5 Lakhs in year one.”
            </p>
            <div className="mt-6">
              <p className="text-base font-bold text-white">Dr. Anjali Mehta</p>
              <p className="text-xs text-teal-400">Medical Director, City Care Multi-Specialty Hospital</p>
            </div>
          </div>
        </div>
      </section>

      {/* 11. COVERAGE ACROSS INDIAN CITIES */}
      <section className="py-16 bg-[#080E1A] border-y border-slate-800">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center max-w-2xl mx-auto">
            <p className="text-xs font-bold uppercase tracking-wider text-teal-400">Pan-India Support</p>
            <h2 className="text-2xl sm:text-3xl font-extrabold text-white mt-2">
              Hospital Software Across India
            </h2>
            <p className="text-xs sm:text-sm text-slate-400 mt-2">
              Trusted by hospitals and clinics across major healthcare corridors.
            </p>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3 mt-8">
            {[
              { city: "Ahmedabad", state: "Gujarat" },
              { city: "Mumbai", state: "Maharashtra" },
              { city: "Delhi NCR", state: "Delhi" },
              { city: "Surat", state: "Gujarat" },
              { city: "Bengaluru", state: "Karnataka" },
              { city: "Chennai", state: "Tamil Nadu" },
              { city: "Hyderabad", state: "Telangana" },
              { city: "Pune", state: "Maharashtra" },
              { city: "Rajkot", state: "Gujarat" },
              { city: "Kolkata", state: "West Bengal" },
            ].map((loc, idx) => (
              <div
                key={idx}
                className="p-3 rounded-xl bg-slate-900/80 border border-slate-800 text-center hover:border-teal-500/40 transition"
              >
                <p className="text-xs font-bold text-white">{loc.city}</p>
                <p className="text-[10px] text-slate-400">{loc.state}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* 12. HEAD-TO-HEAD COMPARISON TABLE */}
      <section id="compare" className="py-20 bg-[#0E1F3E]">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center max-w-3xl mx-auto">
            <p className="text-xs font-bold uppercase tracking-wider text-teal-400">How We Compare</p>
            <h2 className="text-3xl sm:text-4xl font-extrabold text-white mt-2">
              Anan HMS vs Legacy Alternatives
            </h2>
            <p className="text-base text-slate-300 mt-3">
              Clear side-by-side comparison across typical Indian hospital solutions.
            </p>
          </div>

          <div className="overflow-x-auto rounded-2xl border border-slate-700/80 bg-slate-900/90 shadow-2xl mt-10">
            <table className="w-full min-w-[680px] text-xs sm:text-sm">
              <thead>
                <tr className="border-b border-slate-800">
                  <th className="py-4 pl-6 pr-4 text-left font-bold text-slate-400 uppercase tracking-wider">
                    Feature / Capability
                  </th>
                  <th className="py-4 px-4 text-center font-black bg-teal-500/20 text-teal-300 border-x border-teal-500/30">
                    Anan HMS
                    <span className="block text-[10px] font-normal text-teal-400">from ₹4,999/mo flat</span>
                  </th>
                  <th className="py-4 px-4 text-center font-bold text-slate-400">
                    Adrine
                    <span className="block text-[10px] font-normal text-slate-500">Legacy Server</span>
                  </th>
                  <th className="py-4 px-4 text-center font-bold text-slate-400">
                    OneCare
                    <span className="block text-[10px] font-normal text-slate-500">Per User Pricing</span>
                  </th>
                  <th className="py-4 px-4 text-center font-bold text-slate-400">
                    Insta HMS
                    <span className="block text-[10px] font-normal text-slate-500">Enterprise Add-ons</span>
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800">
                <tr>
                  <td className="py-3 pl-6 pr-4 font-semibold text-white">Pricing Structure</td>
                  <td className="py-3 px-4 text-center font-bold text-teal-300 bg-teal-500/10 border-x border-teal-500/30">
                    Flat per facility
                  </td>
                  <td className="py-3 px-4 text-center text-slate-400">High license fee</td>
                  <td className="py-3 px-4 text-center text-slate-400">Per user charges</td>
                  <td className="py-3 px-4 text-center text-slate-400">Per user charges</td>
                </tr>
                <tr>
                  <td className="py-3 pl-6 pr-4 font-semibold text-white">Standalone Lab LIS Included</td>
                  <td className="py-3 px-4 text-center bg-teal-500/10 border-x border-teal-500/30">
                    <Check className="w-5 h-5 text-emerald-400 mx-auto" />
                  </td>
                  <td className="py-3 px-4 text-center">
                    <X className="w-5 h-5 text-rose-500 mx-auto" />
                  </td>
                  <td className="py-3 px-4 text-center">
                    <X className="w-5 h-5 text-rose-500 mx-auto" />
                  </td>
                  <td className="py-3 px-4 text-center">
                    <X className="w-5 h-5 text-rose-500 mx-auto" />
                  </td>
                </tr>
                <tr>
                  <td className="py-3 pl-6 pr-4 font-semibold text-white">Radiology RIS & PACS Ready</td>
                  <td className="py-3 px-4 text-center bg-teal-500/10 border-x border-teal-500/30">
                    <Check className="w-5 h-5 text-emerald-400 mx-auto" />
                  </td>
                  <td className="py-3 px-4 text-center">
                    <X className="w-5 h-5 text-rose-500 mx-auto" />
                  </td>
                  <td className="py-3 px-4 text-center">
                    <X className="w-5 h-5 text-rose-500 mx-auto" />
                  </td>
                  <td className="py-3 px-4 text-center">
                    <Check className="w-5 h-5 text-emerald-400 mx-auto" />
                  </td>
                </tr>
                <tr>
                  <td className="py-3 pl-6 pr-4 font-semibold text-white">Per-User Extra Fees</td>
                  <td className="py-3 px-4 text-center font-bold text-emerald-400 bg-teal-500/10 border-x border-teal-500/30">
                    NONE (Unlimited)
                  </td>
                  <td className="py-3 px-4 text-center text-rose-400">Extra per PC</td>
                  <td className="py-3 px-4 text-center text-rose-400">₹499/user</td>
                  <td className="py-3 px-4 text-center text-rose-400">₹699/user</td>
                </tr>
                <tr>
                  <td className="py-3 pl-6 pr-4 font-semibold text-white">Razorpay & UPI Built In</td>
                  <td className="py-3 px-4 text-center font-bold text-teal-300 bg-teal-500/10 border-x border-teal-500/30">
                    Native (No setup)
                  </td>
                  <td className="py-3 px-4 text-center text-slate-400">Third-party EDC</td>
                  <td className="py-3 px-4 text-center text-slate-400">Plugin required</td>
                  <td className="py-3 px-4 text-center text-slate-400">Yes</td>
                </tr>
                <tr>
                  <td className="py-3 pl-6 pr-4 font-semibold text-white">Offline Resilience</td>
                  <td className="py-3 px-4 text-center font-bold text-teal-300 bg-teal-500/10 border-x border-teal-500/30">
                    7-Day JWT Cache
                  </td>
                  <td className="py-3 px-4 text-center text-slate-400">Local DB only</td>
                  <td className="py-3 px-4 text-center">
                    <X className="w-5 h-5 text-rose-500 mx-auto" />
                  </td>
                  <td className="py-3 px-4 text-center">
                    <X className="w-5 h-5 text-rose-500 mx-auto" />
                  </td>
                </tr>
                <tr>
                  <td className="py-3 pl-6 pr-4 font-semibold text-white">ABDM M1, M2, M3 Certified</td>
                  <td className="py-3 px-4 text-center bg-teal-500/10 border-x border-teal-500/30">
                    <Check className="w-5 h-5 text-emerald-400 mx-auto" />
                  </td>
                  <td className="py-3 px-4 text-center">
                    <X className="w-5 h-5 text-rose-500 mx-auto" />
                  </td>
                  <td className="py-3 px-4 text-center">
                    <Check className="w-5 h-5 text-emerald-400 mx-auto" />
                  </td>
                  <td className="py-3 px-4 text-center">
                    <Check className="w-5 h-5 text-emerald-400 mx-auto" />
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>
      </section>

      {/* 13. FREQUENTLY ASKED QUESTIONS (FAQ) */}
      <section id="faqs" className="py-20 bg-[#080E1A]">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center max-w-2xl mx-auto">
            <p className="text-xs font-bold uppercase tracking-wider text-teal-400">Clear Answers</p>
            <h2 className="text-3xl sm:text-4xl font-extrabold text-white mt-2">
              Frequently Asked Questions
            </h2>
            <p className="text-base text-slate-400 mt-3">
              Everything you need to know about switching your hospital to Anan HMS.
            </p>
          </div>

          <div className="mt-10 space-y-3">
            {FAQ_ITEMS.map((item, idx) => {
              const isOpen = openFaqIndex === idx;
              return (
                <div
                  key={idx}
                  className="rounded-2xl bg-slate-900/90 border border-slate-800 overflow-hidden transition-colors"
                >
                  <button
                    onClick={() => setOpenFaqIndex(isOpen ? null : idx)}
                    className="w-full p-5 text-left flex items-center justify-between gap-4 font-bold text-sm sm:text-base text-white hover:text-teal-300 transition cursor-pointer"
                  >
                    <span>{item.q}</span>
                    <ChevronDown
                      className={`w-5 h-5 text-teal-400 shrink-0 transition-transform duration-200 ${
                        isOpen ? "rotate-180" : ""
                      }`}
                    />
                  </button>
                  {isOpen && (
                    <div className="px-5 pb-5 pt-1 text-xs sm:text-sm text-slate-300 leading-relaxed border-t border-slate-800/60">
                      {item.a}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* 14. BOTTOM CALL TO ACTION (CTA) BANNER */}
      <section className="py-20 bg-gradient-to-r from-teal-900 via-[#0E1F3E] to-[#0A1428] text-center border-t border-teal-500/30 relative">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 space-y-6">
          <span className="px-3.5 py-1.5 rounded-full text-xs font-bold bg-teal-400/20 text-teal-300 border border-teal-400/30 uppercase tracking-wider">
            Ready to Modernize Your Hospital?
          </span>
          <h2 className="text-3xl sm:text-5xl font-black text-white tracking-tight">
            Switch to Anan HMS in 48 Hours
          </h2>
          <p className="text-base sm:text-lg text-slate-300 max-w-2xl mx-auto">
            Experience why hospitals across India trust our flat pricing, zero per-user fees, and complete clinical integration.
          </p>

          <div className="pt-4 flex flex-col sm:flex-row items-center justify-center gap-4">
            <button
              onClick={() => setIsModalOpen(true)}
              className="px-8 py-4 rounded-xl bg-gradient-to-r from-orange-500 to-amber-500 hover:from-orange-400 hover:to-amber-400 text-slate-950 font-black text-base shadow-xl shadow-orange-500/25 transition-all transform hover:-translate-y-0.5 flex items-center gap-2 cursor-pointer"
            >
              <span>Book Free Live Demo</span>
              <ArrowRight className="w-5 h-5" />
            </button>

            <a
              href="https://wa.me/917383543849?text=Hi%2C%20I'd%20like%20to%20know%20more%20about%20Anan%20HMS%20for%20my%20hospital."
              target="_blank"
              rel="noopener noreferrer"
              className="px-8 py-4 rounded-xl bg-slate-800/80 hover:bg-slate-800 border border-slate-700 text-white font-bold text-base transition flex items-center gap-2"
            >
              <MessageCircle className="w-5 h-5 text-emerald-400" />
              <span>Chat on WhatsApp</span>
            </a>
          </div>

          <p className="text-xs text-slate-400 pt-2">
            Instant email confirmation delivered securely via AWS SES • 30-day trial without obligation
          </p>
        </div>
      </section>

      {/* 15. INTERACTIVE LIVE DEMO BOOKING MODAL */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-md overflow-y-auto animate-in fade-in duration-200">
          <div className="bg-[#0E1F3E] border border-teal-500/40 rounded-3xl max-w-2xl w-full p-6 sm:p-8 shadow-2xl relative my-8 max-h-[90vh] overflow-y-auto">
            {/* Close Button */}
            <button
              onClick={resetForm}
              className="absolute top-5 right-5 p-2 rounded-xl bg-slate-800/80 hover:bg-slate-700 text-slate-400 hover:text-white transition cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>

            {bookingSuccess ? (
              <div className="text-center py-8 space-y-4">
                <div className="w-16 h-16 rounded-full bg-emerald-500/20 border-2 border-emerald-400 flex items-center justify-center mx-auto text-emerald-400">
                  <CheckCircle2 className="w-8 h-8" />
                </div>
                <h3 className="text-2xl font-black text-white">Demo Scheduled Successfully!</h3>
                <p className="text-sm text-slate-300 max-w-md mx-auto leading-relaxed">
                  Thank you, <strong>{formData.fullName}</strong>. A dedicated healthcare solution architect has received your
                  request for <strong>{formData.hospitalName || "your hospital"}</strong>.
                </p>

                <div className="p-4 rounded-xl bg-teal-500/10 border border-teal-500/30 text-xs text-teal-300 max-w-md mx-auto text-left space-y-1">
                  <p>
                    📅 <strong>Preferred Slot:</strong> {formData.preferredDate} at {formData.preferredTime}
                  </p>
                  <p>
                    ✉️ <strong>Confirmation Sent:</strong> Dispatched to {formData.email} and our solutions desk.
                  </p>
                  <p>
                    💬 <strong>Immediate Inquiries:</strong> WhatsApp us directly at +91 91738 35438.
                  </p>
                </div>

                <div className="pt-4">
                  <button
                    onClick={resetForm}
                    className="px-6 py-2.5 rounded-xl bg-teal-500 hover:bg-teal-400 text-slate-950 font-bold text-sm transition cursor-pointer"
                  >
                    Done
                  </button>
                </div>
              </div>
            ) : (
              <form onSubmit={handleBookingSubmit} className="space-y-4">
                <div>
                  <span className="px-3 py-1 rounded-full text-[10px] font-bold bg-teal-400/20 text-teal-300 border border-teal-400/30 uppercase tracking-wider">
                    Instant Schedule
                  </span>
                  <h3 className="text-2xl font-black text-white mt-2">
                    Schedule Your Anan HMS Live Walkthrough
                  </h3>
                  <p className="text-xs text-slate-300 mt-1">
                    See live OPD, IPD, Operation Theatre, Lab LIS, and GST billing customized for your hospital.
                  </p>
                </div>

                {errorMessage && (
                  <div className="p-3 rounded-xl bg-rose-500/10 border border-rose-500/30 text-xs text-rose-300 flex items-center gap-2">
                    <AlertCircle className="w-4 h-4 shrink-0" />
                    <span>{errorMessage}</span>
                  </div>
                )}

                <div className="grid sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-bold text-slate-300 mb-1">Your Full Name *</label>
                    <input
                      type="text"
                      required
                      placeholder="Dr. Rajesh Patel"
                      value={formData.fullName}
                      onChange={(e) => setFormData({ ...formData, fullName: e.target.value })}
                      className="w-full px-3.5 py-2.5 rounded-xl bg-slate-900 border border-slate-700 text-sm text-white placeholder-slate-500 focus:outline-none focus:border-teal-400"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-slate-300 mb-1">Email Address *</label>
                    <input
                      type="email"
                      required
                      placeholder="director@apexcare.com"
                      value={formData.email}
                      onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                      className="w-full px-3.5 py-2.5 rounded-xl bg-slate-900 border border-slate-700 text-sm text-white placeholder-slate-500 focus:outline-none focus:border-teal-400"
                    />
                  </div>
                </div>

                <div className="grid sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-bold text-slate-300 mb-1">Phone / WhatsApp Number *</label>
                    <input
                      type="tel"
                      required
                      placeholder="+91 98765 43210"
                      value={formData.phone}
                      onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                      className="w-full px-3.5 py-2.5 rounded-xl bg-slate-900 border border-slate-700 text-sm text-white placeholder-slate-500 focus:outline-none focus:border-teal-400"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-slate-300 mb-1">Hospital / Clinic Name</label>
                    <input
                      type="text"
                      placeholder="Apex Multispecialty Hospital"
                      value={formData.hospitalName}
                      onChange={(e) => setFormData({ ...formData, hospitalName: e.target.value })}
                      className="w-full px-3.5 py-2.5 rounded-xl bg-slate-900 border border-slate-700 text-sm text-white placeholder-slate-500 focus:outline-none focus:border-teal-400"
                    />
                  </div>
                </div>

                <div className="grid sm:grid-cols-3 gap-3">
                  <div>
                    <label className="block text-xs font-bold text-slate-300 mb-1">City</label>
                    <input
                      type="text"
                      placeholder="Ahmedabad"
                      value={formData.city}
                      onChange={(e) => setFormData({ ...formData, city: e.target.value })}
                      className="w-full px-3.5 py-2.5 rounded-xl bg-slate-900 border border-slate-700 text-sm text-white placeholder-slate-500 focus:outline-none focus:border-teal-400"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-slate-300 mb-1">Bed Capacity</label>
                    <select
                      value={formData.bedsCount}
                      onChange={(e) => setFormData({ ...formData, bedsCount: e.target.value })}
                      className="w-full px-3.5 py-2.5 rounded-xl bg-slate-900 border border-slate-700 text-sm text-white focus:outline-none focus:border-teal-400"
                    >
                      <option value="10 - 50 beds">10 - 50 beds</option>
                      <option value="50 - 150 beds">50 - 150 beds</option>
                      <option value="150+ beds">150+ beds</option>
                      <option value="Hospital Chain / Group">Hospital Chain / Group</option>
                    </select>
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-slate-300 mb-1">Doctor Count</label>
                    <select
                      value={formData.doctorsCount}
                      onChange={(e) => setFormData({ ...formData, doctorsCount: e.target.value })}
                      className="w-full px-3.5 py-2.5 rounded-xl bg-slate-900 border border-slate-700 text-sm text-white focus:outline-none focus:border-teal-400"
                    >
                      <option value="1 - 5 Doctors">1 - 5 Doctors</option>
                      <option value="6 - 15 Doctors">6 - 15 Doctors</option>
                      <option value="16 - 30 Doctors">16 - 30 Doctors</option>
                      <option value="30+ Doctors">30+ Doctors</option>
                    </select>
                  </div>
                </div>

                <div className="grid sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-bold text-slate-300 mb-1">Preferred Date</label>
                    <input
                      type="date"
                      value={formData.preferredDate}
                      onChange={(e) => setFormData({ ...formData, preferredDate: e.target.value })}
                      className="w-full px-3.5 py-2.5 rounded-xl bg-slate-900 border border-slate-700 text-sm text-white focus:outline-none focus:border-teal-400"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-slate-300 mb-1">Preferred Time Slot</label>
                    <select
                      value={formData.preferredTime}
                      onChange={(e) => setFormData({ ...formData, preferredTime: e.target.value })}
                      className="w-full px-3.5 py-2.5 rounded-xl bg-slate-900 border border-slate-700 text-sm text-white focus:outline-none focus:border-teal-400"
                    >
                      <option value="10:00 AM IST">10:00 AM IST</option>
                      <option value="11:30 AM IST">11:30 AM IST</option>
                      <option value="02:30 PM IST">02:30 PM IST</option>
                      <option value="04:00 PM IST">04:00 PM IST</option>
                      <option value="06:00 PM IST">06:00 PM IST</option>
                    </select>
                  </div>
                </div>

                {/* Modules of Interest Checkboxes */}
                <div>
                  <label className="block text-xs font-bold text-slate-300 mb-1.5">
                    Modules of Interest (Select all that apply)
                  </label>
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                    {MODULE_OPTIONS.map((mod, i) => {
                      const isChecked = formData.modules.includes(mod);
                      return (
                        <button
                          key={i}
                          type="button"
                          onClick={() => handleModuleToggle(mod)}
                          className={`p-2 rounded-lg text-left text-[11px] font-semibold border transition flex items-center justify-between cursor-pointer ${
                            isChecked
                              ? "bg-teal-500/20 border-teal-400 text-teal-300"
                              : "bg-slate-900/60 border-slate-800 text-slate-400 hover:text-slate-300"
                          }`}
                        >
                          <span className="truncate">{mod}</span>
                          {isChecked && <Check className="w-3.5 h-3.5 text-teal-300 shrink-0 ml-1" />}
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-300 mb-1">
                    Special Requirements or Notes (Optional)
                  </label>
                  <textarea
                    rows={2}
                    placeholder="We currently use desktop software and need assistance migrating historical patient records..."
                    value={formData.notes}
                    onChange={(e) => setFormData({ ...formData, notes: e.target.value })}
                    className="w-full px-3.5 py-2 rounded-xl bg-slate-900 border border-slate-700 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-teal-400"
                  />
                </div>

                <div className="pt-2">
                  <button
                    type="submit"
                    disabled={isSubmitting}
                    className="w-full py-3.5 rounded-xl bg-gradient-to-r from-orange-500 to-amber-500 hover:from-orange-400 hover:to-amber-400 text-slate-950 font-black text-sm shadow-xl shadow-orange-500/25 transition flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50"
                  >
                    {isSubmitting ? (
                      <>
                        <div className="w-4 h-4 border-2 border-slate-950 border-t-transparent rounded-full animate-spin" />
                        <span>Sending Request via AWS SES...</span>
                      </>
                    ) : (
                      <>
                        <span>Confirm & Schedule Free Demo</span>
                        <ArrowRight className="w-4 h-4" />
                      </>
                    )}
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>
      )}

      {/* 16. FOOTER */}
      <footer className="bg-[#060B14] text-slate-400 py-16 border-t border-slate-800">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-2 md:grid-cols-5 gap-8">
            <div className="col-span-2 space-y-4">
              <div className="flex items-center gap-2.5">
                <HeartPulse className="w-6 h-6 text-teal-400" />
                <span className="text-xl font-black text-white">Anan HMS</span>
              </div>
              <p className="text-xs text-slate-400 max-w-sm leading-relaxed">
                Cloud-based Hospital Management Software for Indian Healthcare Facilities.
                Zero per-user fees, NABH-ready audit trails, and ABDM M1/M2/M3 compliance.
              </p>
              <div className="flex items-center gap-4 text-xs text-slate-400">
                <a href="mailto:raunakagrahari15@gmail.com" className="hover:text-teal-400 flex items-center gap-1">
                  <Mail className="w-3.5 h-3.5" /> raunakagrahari15@gmail.com
                </a>
              </div>
            </div>

            <div>
              <p className="text-xs font-bold text-white uppercase tracking-wider mb-3">Solutions</p>
              <ul className="space-y-2 text-xs">
                <li><Link href="/hospital-management-software" className="hover:text-teal-400">Hospital HMS</Link></li>
                <li><Link href="/" className="hover:text-teal-400">Clinic Management</Link></li>
                <li><Link href="/lab" className="hover:text-teal-400">Laboratory LIS</Link></li>
                <li><Link href="/ipd" className="hover:text-teal-400">IPD & Wards</Link></li>
                <li><Link href="/billing" className="hover:text-teal-400">Billing & GST</Link></li>
              </ul>
            </div>

            <div>
              <p className="text-xs font-bold text-white uppercase tracking-wider mb-3">Quick Navigation</p>
              <ul className="space-y-2 text-xs">
                <li><a href="#floorplan" className="hover:text-teal-400">Floor Plan</a></li>
                <li><a href="#modules" className="hover:text-teal-400">Modules</a></li>
                <li><a href="#pricing" className="hover:text-teal-400">Pricing Plans</a></li>
                <li><a href="#roi-calculator" className="hover:text-teal-400">ROI Calculator</a></li>
                <li><a href="#faqs" className="hover:text-teal-400">FAQs</a></li>
              </ul>
            </div>

            <div>
              <p className="text-xs font-bold text-white uppercase tracking-wider mb-3">Security & Compliance</p>
              <ul className="space-y-2 text-xs">
                <li className="flex items-center gap-1.5"><ShieldCheck className="w-3.5 h-3.5 text-emerald-400" /> ABDM M1/M2/M3</li>
                <li className="flex items-center gap-1.5"><ShieldCheck className="w-3.5 h-3.5 text-emerald-400" /> NABH Audit Trail</li>
                <li className="flex items-center gap-1.5"><ShieldCheck className="w-3.5 h-3.5 text-emerald-400" /> AWS Mumbai Tier-4</li>
                <li className="flex items-center gap-1.5"><ShieldCheck className="w-3.5 h-3.5 text-emerald-400" /> 256-bit AES Encryption</li>
              </ul>
            </div>
          </div>

          <div className="mt-12 pt-8 border-t border-slate-800/80 flex flex-col sm:flex-row items-center justify-between text-xs text-slate-500 gap-4">
            <p>© {new Date().getFullYear()} Anan HMS. All rights reserved.</p>
            <div className="flex gap-6">
              <Link href="/login" className="hover:text-teal-400">Doctor Sign In</Link>
              <Link href="/portal" className="hover:text-teal-400">Patient Portal</Link>
              <Link href="/register" className="hover:text-teal-400">Create Account</Link>
            </div>
          </div>
        </div>
      </footer>
    </div>
  );
}
