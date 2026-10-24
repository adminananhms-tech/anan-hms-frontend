/**
 * File: src/app/hospital-management-software/page.tsx
 *
 * Purpose:
 * Flagship product marketing and conversion page for Anan HMS.
 * Implements a clean, posh, high-converting healthcare SaaS layout modeled after Softpital,
 * featuring a signature Navy (#0E1F3E), Teal (#0D7377), Mint (#E6F7F7), and Orange (#F39C12)
 * design system with interactive floor plan telemetry, ROI calculations, and AWS SES demo scheduling.
 *
 * Why this file exists:
 * Indian hospitals (10–150+ beds) evaluating clinical software require a trustworthy,
 * polished, transparent interface highlighting zero per-user fees, NABH compliance,
 * instant live demonstration bookings, and comprehensive department coverage.
 *
 * Important:
 * - Alternates between rich deep navy (#0E1F3E) and ultra-clean crisp off-white (#F8FAFC/white) sections.
 * - Interactive floor plan with active department inspection.
 * - Interactive ROI slider calculating real-time savings in ₹ INR.
 * - Submits live demo requests to `/api/book-demo` with immediate AWS SES transactional emails.
 *
 * Related features:
 * - Demo booking API route (/api/book-demo)
 * - Root home page (/page.tsx) and clinical console routes (/dashboard, /login, /portal).
 */

"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useAuth } from "@/context/AuthContext";
import {
  HeartPulse,
  FlaskConical,
  CreditCard,
  CheckCircle2,
  ChevronDown,
  Clock,
  FileText,
  MessageCircle,
  ShieldCheck,
  Users,
  X,
  TrendingDown,
  TrendingUp,
  WifiOff,
  Check,
  Layers,
  AlertCircle,
} from "lucide-react";

/**
 * Interface: BookingFormState
 * Holds user inputs for the live demo booking form.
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
 * Available modules for prospective clients to select during demo scheduling.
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
 * Hospital executive frequently asked questions and detailed answers.
 */
const FAQ_ITEMS = [
  {
    q: "What size of hospital is Anan HMS built for?",
    a: "Anan HMS is designed specifically for Indian hospitals from 10 to 150+ beds, including nursing homes, single-specialty surgical centers, and multi-specialty community hospitals. Plans scale from Starter to multi-branch Enterprise without per-user licensing penalties.",
  },
  {
    q: "Does Anan HMS support Operation Theatre (OT) scheduling?",
    a: "Yes, the Hospital Pro and Enterprise plans include full OT booking, surgical case management, pre-anaesthesia clearance (PAC), and implant lot tracking.",
  },
  {
    q: "Can multiple departments use Anan HMS at once?",
    a: "Yes, with 168+ role-based permissions, each department (reception, OPD clinics, IPD nurse stations, OT, lab, radiology, and pharmacy) gets access scoped precisely to its own workflows.",
  },
  {
    q: "Does Anan HMS include lab and radiology in the hospital plan?",
    a: "Yes. Hospital Pro and Enterprise include Laboratory LIS and Radiology RIS modules built in, complete with barcode sample generation and PACS imaging links.",
  },
  {
    q: "How many appointment types does Anan HMS support?",
    a: "Anan HMS supports 20+ appointment types across OPD, IPD, follow-ups, and diagnostics.",
  },
  {
    q: "Is GST-compliant billing included?",
    a: "Yes, every hospital plan includes GST-compliant billing, multi-department split invoicing, advance deposit management, and insurance/TPA cashless documentation.",
  },
  {
    q: "Can hospitals continue operating when the internet goes down?",
    a: "Yes, our resilient 7-day offline JWT fallback architecture keeps front-desk registrations and vital recordings running even during broadband outages.",
  },
  {
    q: "What is the uptime SLA for Anan HMS?",
    a: "Anan HMS guarantees a 99.9% uptime SLA hosted on secure AWS Mumbai infrastructure.",
  },
];

/**
 * Function: HospitalManagementSoftwarePage
 *
 * Why:
 * Serves as the high-converting, clean, and posh product page for Anan HMS.
 *
 * Business rule:
 * - Emphasizes clean typography, ample whitespace, and curated hospital branding.
 * - Flat facility rate without per-user penalties.
 * - Seamless modal booking triggering AWS SES emails.
 */
type DepartmentTab = "opd" | "ipd" | "ot" | "lab" | "radiology" | "billing" | "pharmacy";

export default function HospitalManagementSoftwarePage() {
  const router = useRouter();
  const { isAuthenticated } = useAuth();

  // Active module tab in the walkthrough section
  const [activeTab, setActiveTab] = useState<DepartmentTab>("opd");

  // Selected floor plan room in the interactive SVG floor plan
  const [activeDept, setActiveDept] = useState<string>("opd");

  // Interactive ROI Calculator State
  const [calcDoctors, setCalcDoctors] = useState<number>(10);
  const [calcStaff, setCalcStaff] = useState<number>(25);

  // Derived ROI calculations (competitor rate assumed: Rs.499/user/month vs flat Rs.7,999/mo)
  const totalUsers = calcDoctors + calcStaff;
  const competitorMonthlyCost = totalUsers * 499;
  const ananMonthlyCost = 7999;
  const monthlySavings = Math.max(0, competitorMonthlyCost - ananMonthlyCost);
  const annualSavings = monthlySavings * 12;

  // Feature deep dive accordion state
  const [openFeatureIndex, setOpenFeatureIndex] = useState<number | null>(0);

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
   * Submits booking payload to Next.js API route `/api/book-demo` which dispatches
   * real transactional emails using AWS SES SMTP credentials.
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
    <div className="min-h-screen bg-[#F8FAFC] text-gray-900 font-sans selection:bg-[#0D7377] selection:text-white">
      {/* 1. CLEAN POSH HEADER NAVIGATION */}
      <header
        className="fixed inset-x-0 top-0 z-50 transition-colors"
        style={{
          backgroundColor: "rgba(255, 255, 255, 0.97)",
          boxShadow: "0 2px 20px rgba(0, 0, 0, 0.06)",
          backdropFilter: "blur(8px)",
        }}
      >
        <nav className="mx-auto flex max-w-7xl items-center justify-between px-6 py-4">
          {/* Brand Logo */}
          <Link href="/" className="flex items-center gap-2.5 group">
            <div className="w-10 h-10 rounded-xl bg-[#0E1F3E] flex items-center justify-center text-[#7DD3D5] shadow-md group-hover:scale-105 transition-transform">
              <HeartPulse className="w-5 h-5 text-[#14b8a6]" />
            </div>
            <div className="flex flex-col">
              <span className="text-xl font-extrabold tracking-tight text-[#0E1F3E] flex items-center gap-1">
                Anan<span className="text-[#0D7377]">HMS</span>
              </span>
              <span className="text-[10px] text-gray-500 font-semibold tracking-wider uppercase">
                Hospital OS
              </span>
            </div>
          </Link>

          {/* Desktop Nav Links */}
          <div className="hidden lg:flex items-center gap-8">
            <a href="#problem" className="text-sm font-medium text-gray-800 hover:text-[#0D7377] transition-colors">
              The Problem
            </a>
            <a href="#modules" className="text-sm font-medium text-gray-800 hover:text-[#0D7377] transition-colors">
              Modules
            </a>
            <a href="#why-anan" className="text-sm font-medium text-gray-800 hover:text-[#0D7377] transition-colors">
              Why Anan
            </a>
            <a href="#pricing" className="text-sm font-medium text-gray-800 hover:text-[#0D7377] transition-colors">
              Pricing Plans
            </a>
            <a href="#calculator" className="text-sm font-medium text-gray-800 hover:text-[#0D7377] transition-colors">
              ROI Calculator
            </a>
            <a href="#comparison" className="text-sm font-medium text-gray-800 hover:text-[#0D7377] transition-colors">
              Comparison
            </a>
            <a href="#faqs" className="text-sm font-medium text-gray-800 hover:text-[#0D7377] transition-colors">
              FAQ
            </a>
          </div>

          {/* Actions */}
          <div className="flex items-center gap-4">
            {isAuthenticated ? (
              <button
                onClick={() => router.push("/dashboard")}
                className="text-sm font-bold text-[#0D7377] hover:underline"
              >
                Go to Dashboard →
              </button>
            ) : (
              <Link
                href="/login"
                className="text-sm font-semibold text-gray-800 hover:text-[#0D7377] transition-colors"
              >
                Login
              </Link>
            )}
            <button
              onClick={() => setIsModalOpen(true)}
              className="inline-flex items-center justify-center gap-2 rounded-lg font-bold transition-all bg-[#F39C12] text-white hover:bg-[#e67e22] px-5 py-2.5 text-sm shadow-sm cursor-pointer"
            >
              Book Demo
            </button>
          </div>
        </nav>
      </header>

      {/* 2. SIGNATURE HERO SECTION (Navy #0E1F3E with Orange Badge and Teal Accents) */}
      <section className="bg-[#0E1F3E] pt-32 pb-20 text-white relative overflow-hidden">
        <div className="mx-auto max-w-6xl px-6 relative z-10">
          <div className="grid items-center gap-12 md:grid-cols-2">
            <div>
              <p className="mb-3 text-sm font-bold uppercase tracking-wider text-[#F39C12]">
                Hospital HMS
              </p>
              <h1 className="text-4xl font-extrabold sm:text-5xl leading-tight">
                Complete Hospital OS for Indian Hospitals
              </h1>
              <p className="mt-6 max-w-lg text-lg text-white/80 leading-relaxed font-normal">
                Anan HMS is cloud-based hospital management software for Indian hospitals with 10–150+ beds.
                It covers OPD, IPD, billing, lab, radiology, pharmacy, and EMR in one platform, starting at{" "}
                <span className="text-[#F39C12] font-bold">Rs.4,999/month</span> with{" "}
                <strong className="text-white underline decoration-[#0D7377] decoration-2">
                  no per-user fees
                </strong>
                .
              </p>

              {/* Primary Hero CTA */}
              <div className="mt-8">
                <button
                  onClick={() => setIsModalOpen(true)}
                  className="inline-flex items-center justify-center gap-2 rounded-lg font-bold transition-colors bg-[#F39C12] text-white hover:bg-[#e67e22] px-8 py-4 text-lg shadow-lg cursor-pointer"
                >
                  Book Free Demo →
                </button>
                <p className="mt-3 text-xs text-white/50">
                  30-day free trial · No credit card required · 48h onboarding
                </p>
              </div>

              {/* Metrics Counter Bar */}
              <div className="mt-10 grid grid-cols-3 gap-6 border-t border-white/10 pt-8">
                <div>
                  <p className="text-2xl font-bold text-[#7DD3D5] sm:text-3xl">20+</p>
                  <p className="mt-1 text-xs text-white/60 sm:text-sm">Appointment Types</p>
                </div>
                <div>
                  <p className="text-2xl font-bold text-[#7DD3D5] sm:text-3xl">OT</p>
                  <p className="mt-1 text-xs text-white/60 sm:text-sm">OT Scheduling</p>
                </div>
                <div>
                  <p className="text-2xl font-bold text-[#7DD3D5] sm:text-3xl">7+</p>
                  <p className="mt-1 text-xs text-white/60 sm:text-sm">Depts Supported</p>
                </div>
              </div>

              <p className="mt-4 text-xs text-white/30">Last updated: October 2026</p>
            </div>

            {/* Right Column: Exact Clean Architectural Floor Plan */}
            <div className="flex items-center justify-center">
              <div className="w-full max-w-sm lg:max-w-md bg-[#0A162D] p-4 rounded-2xl border border-white/10 shadow-2xl">
                <svg
                  viewBox="0 0 400 278"
                  className="w-full h-auto drop-shadow-2xl select-none"
                  aria-hidden="true"
                  role="presentation"
                >
                  <rect x="0" y="0" width="400" height="278" rx="14" fill="#0E1F3E"></rect>
                  {/* Grid Lines */}
                  <line x1="130" y1="72" x2="130" y2="162" stroke="rgba(255,255,255,0.06)" strokeWidth="8"></line>
                  <line x1="248" y1="72" x2="248" y2="162" stroke="rgba(255,255,255,0.06)" strokeWidth="8"></line>
                  <line x1="130" y1="174" x2="130" y2="262" stroke="rgba(255,255,255,0.06)" strokeWidth="8"></line>
                  <line x1="248" y1="174" x2="248" y2="262" stroke="rgba(255,255,255,0.06)" strokeWidth="8"></line>
                  <line x1="16" y1="166" x2="384" y2="166" stroke="rgba(255,255,255,0.06)" strokeWidth="8"></line>

                  {/* Room: Reception */}
                  <g className="cursor-pointer" onClick={() => setActiveDept("reception")}>
                    <rect
                      x="16"
                      y="14"
                      width="368"
                      height="44"
                      rx="7"
                      fill={activeDept === "reception" ? "rgba(13,115,119,0.35)" : "rgba(255,255,255,0.055)"}
                      stroke={activeDept === "reception" ? "#0D7377" : "rgba(255,255,255,0.12)"}
                      strokeWidth="1.5"
                    ></rect>
                    <text
                      x="200"
                      y="40"
                      textAnchor="middle"
                      fill={activeDept === "reception" ? "#7DD3D5" : "rgba(255,255,255,0.85)"}
                      fontSize="11"
                      fontWeight="600"
                      fontFamily="system-ui, -apple-system, sans-serif"
                      letterSpacing="0.3"
                    >
                      Reception & Front Desk Token
                    </text>
                  </g>

                  {/* Room: OPD */}
                  <g className="cursor-pointer" onClick={() => setActiveDept("opd")}>
                    <rect
                      x="16"
                      y="72"
                      width="108"
                      height="88"
                      rx="7"
                      fill={activeDept === "opd" ? "rgba(13,115,119,0.4)" : "rgba(13,115,119,0.18)"}
                      stroke="#0D7377"
                      strokeWidth={activeDept === "opd" ? "2" : "1.5"}
                    ></rect>
                    <text
                      x="70"
                      y="120"
                      textAnchor="middle"
                      fill="#7DD3D5"
                      fontSize="11"
                      fontWeight="700"
                      fontFamily="system-ui, -apple-system, sans-serif"
                      letterSpacing="0.3"
                    >
                      OPD
                    </text>
                  </g>

                  {/* Room: IPD Wards */}
                  <g className="cursor-pointer" onClick={() => setActiveDept("ipd")}>
                    <rect
                      x="136"
                      y="72"
                      width="104"
                      height="88"
                      rx="7"
                      fill={activeDept === "ipd" ? "rgba(13,115,119,0.4)" : "rgba(255,255,255,0.055)"}
                      stroke={activeDept === "ipd" ? "#0D7377" : "rgba(255,255,255,0.12)"}
                      strokeWidth={activeDept === "ipd" ? "2" : "1"}
                    ></rect>
                    <text
                      x="188"
                      y="113"
                      textAnchor="middle"
                      fill={activeDept === "ipd" ? "#7DD3D5" : "rgba(255,255,255,0.8)"}
                      fontSize="10.5"
                      fontWeight="600"
                      fontFamily="system-ui, -apple-system, sans-serif"
                      letterSpacing="0.3"
                    >
                      IPD
                    </text>
                    <text
                      x="188"
                      y="127"
                      textAnchor="middle"
                      fill={activeDept === "ipd" ? "#7DD3D5" : "rgba(255,255,255,0.8)"}
                      fontSize="10.5"
                      fontWeight="600"
                      fontFamily="system-ui, -apple-system, sans-serif"
                      letterSpacing="0.3"
                    >
                      Wards
                    </text>
                  </g>

                  {/* Room: Radiology */}
                  <g className="cursor-pointer" onClick={() => setActiveDept("radiology")}>
                    <rect
                      x="252"
                      y="72"
                      width="132"
                      height="88"
                      rx="7"
                      fill={activeDept === "radiology" ? "rgba(13,115,119,0.4)" : "rgba(255,255,255,0.055)"}
                      stroke={activeDept === "radiology" ? "#0D7377" : "rgba(255,255,255,0.12)"}
                      strokeWidth={activeDept === "radiology" ? "2" : "1"}
                    ></rect>
                    <text
                      x="318"
                      y="120"
                      textAnchor="middle"
                      fill={activeDept === "radiology" ? "#7DD3D5" : "rgba(255,255,255,0.8)"}
                      fontSize="10.5"
                      fontWeight="600"
                      fontFamily="system-ui, -apple-system, sans-serif"
                      letterSpacing="0.3"
                    >
                      Radiology
                    </text>
                  </g>

                  {/* Room: Lab */}
                  <g className="cursor-pointer" onClick={() => setActiveDept("lab")}>
                    <rect
                      x="16"
                      y="174"
                      width="108"
                      height="88"
                      rx="7"
                      fill={activeDept === "lab" ? "rgba(13,115,119,0.4)" : "rgba(255,255,255,0.055)"}
                      stroke={activeDept === "lab" ? "#0D7377" : "rgba(255,255,255,0.12)"}
                      strokeWidth={activeDept === "lab" ? "2" : "1"}
                    ></rect>
                    <text
                      x="70"
                      y="222"
                      textAnchor="middle"
                      fill={activeDept === "lab" ? "#7DD3D5" : "rgba(255,255,255,0.8)"}
                      fontSize="10.5"
                      fontWeight="600"
                      fontFamily="system-ui, -apple-system, sans-serif"
                      letterSpacing="0.3"
                    >
                      Lab
                    </text>
                  </g>

                  {/* Room: Operation Theatre */}
                  <g className="cursor-pointer" onClick={() => setActiveDept("ot")}>
                    <rect
                      x="136"
                      y="174"
                      width="104"
                      height="88"
                      rx="7"
                      fill={activeDept === "ot" ? "rgba(13,115,119,0.4)" : "rgba(13,115,119,0.22)"}
                      stroke="#0D7377"
                      strokeWidth={activeDept === "ot" ? "2" : "1.5"}
                    ></rect>
                    <text
                      x="188"
                      y="215"
                      textAnchor="middle"
                      fill="#7DD3D5"
                      fontSize="10.5"
                      fontWeight="700"
                      fontFamily="system-ui, -apple-system, sans-serif"
                      letterSpacing="0.3"
                    >
                      Operation
                    </text>
                    <text
                      x="188"
                      y="229"
                      textAnchor="middle"
                      fill="#7DD3D5"
                      fontSize="10.5"
                      fontWeight="700"
                      fontFamily="system-ui, -apple-system, sans-serif"
                      letterSpacing="0.3"
                    >
                      Theatre
                    </text>
                  </g>

                  {/* Room: Pharmacy */}
                  <g className="cursor-pointer" onClick={() => setActiveDept("pharmacy")}>
                    <rect
                      x="252"
                      y="174"
                      width="132"
                      height="88"
                      rx="7"
                      fill={activeDept === "pharmacy" ? "rgba(13,115,119,0.4)" : "rgba(255,255,255,0.055)"}
                      stroke={activeDept === "pharmacy" ? "#0D7377" : "rgba(255,255,255,0.12)"}
                      strokeWidth={activeDept === "pharmacy" ? "2" : "1"}
                    ></rect>
                    <text
                      x="318"
                      y="222"
                      textAnchor="middle"
                      fill={activeDept === "pharmacy" ? "#7DD3D5" : "rgba(255,255,255,0.8)"}
                      fontSize="10.5"
                      fontWeight="600"
                      fontFamily="system-ui, -apple-system, sans-serif"
                      letterSpacing="0.3"
                    >
                      Pharmacy
                    </text>
                  </g>

                  <circle r="5" fill="#F39C12" cx="200" cy="36"></circle>
                  <text
                    x="200"
                    y="268"
                    textAnchor="middle"
                    fill="rgba(255,255,255,0.35)"
                    fontSize="8.5"
                    fontFamily="system-ui, sans-serif"
                    letterSpacing="1.5"
                  >
                    HOSPITAL FLOOR PLAN
                  </text>
                </svg>

                <div className="mt-3 text-center text-xs text-white/70">
                  Click any department to preview workflows
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 3. THE PROBLEM SECTION (Light Gray #F9FAFB with Clean White Cards) */}
      <section id="problem" className="bg-gray-50 py-20">
        <div className="mx-auto max-w-5xl px-6">
          <p className="mb-2 text-center text-sm font-semibold uppercase tracking-wide text-[#0D7377]">
            The Problem
          </p>
          <h2 className="mb-4 text-center text-3xl font-bold text-[#0E1F3E]">
            What Slows Indian Hospitals Down
          </h2>
          <p className="mb-12 text-center text-gray-500">
            Three patterns we see in almost every hospital before they switch to Anan HMS.
          </p>

          <div className="grid gap-6 sm:grid-cols-3">
            {/* Card 1 */}
            <div className="rounded-2xl border border-gray-200 bg-white p-6 shadow-sm hover:shadow-md transition-shadow">
              <div className="mb-4 flex h-10 w-10 items-center justify-center rounded-xl bg-red-50">
                <FileText className="h-5 w-5 text-red-500" />
              </div>
              <h3 className="mb-2 text-base font-semibold text-[#0E1F3E]">
                Paper-first OPD & billing
              </h3>
              <p className="text-sm leading-relaxed text-gray-600">
                Patient files lost between departments, billing delayed by hours, and GST reconciliation
                done manually every month.
              </p>
            </div>

            {/* Card 2 */}
            <div className="rounded-2xl border border-gray-200 bg-white p-6 shadow-sm hover:shadow-md transition-shadow">
              <div className="mb-4 flex h-10 w-10 items-center justify-center rounded-xl bg-red-50">
                <TrendingUp className="h-5 w-5 text-red-500" />
              </div>
              <h3 className="mb-2 text-base font-semibold text-[#0E1F3E]">
                Per-user fees that grow with you
              </h3>
              <p className="text-sm leading-relaxed text-gray-600">
                Every new doctor, nurse, or receptionist adds to your software bill. Hiring becomes a cost
                centre instead of an investment.
              </p>
            </div>

            {/* Card 3 */}
            <div className="rounded-2xl border border-gray-200 bg-white p-6 shadow-sm hover:shadow-md transition-shadow">
              <div className="mb-4 flex h-10 w-10 items-center justify-center rounded-xl bg-red-50">
                <Layers className="h-5 w-5 text-red-500" />
              </div>
              <h3 className="mb-2 text-base font-semibold text-[#0E1F3E]">
                Disconnected systems across departments
              </h3>
              <p className="text-sm leading-relaxed text-gray-600">
                Lab, billing, OPD, and pharmacy run on separate software that cannot share patient data —
                causing duplicate entry and errors.
              </p>
            </div>
          </div>

          <p className="mt-10 text-center text-base font-semibold text-[#0D7377]">
            Anan HMS solves all three — from day one.
          </p>
        </div>
      </section>

      {/* 4. MODULE WALKTHROUGH SECTION (Pure White with Pill Tabs & Gray Box) */}
      <section id="modules" className="bg-white py-20">
        <div className="mx-auto max-w-5xl px-6">
          <div className="mb-12 text-center">
            <p className="mb-2 text-sm font-semibold uppercase tracking-wide text-[#0D7377]">
              Module Walkthrough
            </p>
            <h2 className="text-3xl font-bold sm:text-4xl text-[#0E1F3E]">
              Every Workflow, Built In
            </h2>
          </div>

          {/* Tab Selector Pills */}
          <div className="flex gap-2 overflow-x-auto pb-2 justify-start sm:justify-center">
            {(
              [
                { id: "opd", label: "OPD" },
                { id: "ipd", label: "IPD" },
                { id: "ot", label: "OT" },
                { id: "lab", label: "Lab" },
                { id: "radiology", label: "Radiology" },
                { id: "billing", label: "Billing" },
                { id: "pharmacy", label: "Pharmacy" },
              ] as { id: DepartmentTab; label: string }[]
            ).map((tab) => {
              const isActive = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  onClick={() => setActiveTab(tab.id)}
                  className={`shrink-0 rounded-full border px-5 py-2 text-sm font-medium transition cursor-pointer ${
                    isActive
                      ? "border-[#0D7377] bg-[#E6F7F7] text-[#0D7377] font-bold"
                      : "border-gray-200 text-gray-600 hover:border-gray-300 hover:text-gray-900 bg-white"
                  }`}
                >
                  {tab.label}
                </button>
              );
            })}
          </div>

          {/* Active Tab Panel */}
          <div className="mt-8 rounded-2xl bg-gray-50 p-8 border border-gray-100 shadow-sm">
            {activeTab === "opd" && (
              <div>
                <h3 className="text-xl font-bold text-[#0E1F3E]">OPD Management</h3>
                <p className="mt-2 text-gray-600">
                  Fast patient registration, queueing, and clinical notes for high-volume outpatient departments.
                </p>
                <ul className="mt-6 grid gap-3 sm:grid-cols-2">
                  <li className="flex items-start gap-2 text-sm text-gray-900">
                    <span className="mt-1.5 h-2 w-2 shrink-0 rounded-full bg-[#0D7377]" />
                    Token-based queue management & live cabin screens
                  </li>
                  <li className="flex items-start gap-2 text-sm text-gray-900">
                    <span className="mt-1.5 h-2 w-2 shrink-0 rounded-full bg-[#0D7377]" />
                    20+ clinical appointment types
                  </li>
                  <li className="flex items-start gap-2 text-sm text-gray-900">
                    <span className="mt-1.5 h-2 w-2 shrink-0 rounded-full bg-[#0D7377]" />
                    Clinical notes, vitals & electronic prescription per visit
                  </li>
                  <li className="flex items-start gap-2 text-sm text-gray-900">
                    <span className="mt-1.5 h-2 w-2 shrink-0 rounded-full bg-[#0D7377]" />
                    Multi-department routing & instant WhatsApp confirmation
                  </li>
                </ul>
              </div>
            )}

            {activeTab === "ipd" && (
              <div>
                <h3 className="text-xl font-bold text-[#0E1F3E]">IPD & Ward Management</h3>
                <p className="mt-2 text-gray-600">
                  Comprehensive inpatient tracking, room reservations, bed matrices, and electronic nurse notes.
                </p>
                <ul className="mt-6 grid gap-3 sm:grid-cols-2">
                  <li className="flex items-start gap-2 text-sm text-gray-900">
                    <span className="mt-1.5 h-2 w-2 shrink-0 rounded-full bg-[#0D7377]" />
                    Interactive bed matrix (General, Semi-Private, Deluxe, ICU)
                  </li>
                  <li className="flex items-start gap-2 text-sm text-gray-900">
                    <span className="mt-1.5 h-2 w-2 shrink-0 rounded-full bg-[#0D7377]" />
                    Nurse station shift handover & hourly vitals charting
                  </li>
                  <li className="flex items-start gap-2 text-sm text-gray-900">
                    <span className="mt-1.5 h-2 w-2 shrink-0 rounded-full bg-[#0D7377]" />
                    Doctor clinical rounds & treatment order sheets
                  </li>
                  <li className="flex items-start gap-2 text-sm text-gray-900">
                    <span className="mt-1.5 h-2 w-2 shrink-0 rounded-full bg-[#0D7377]" />
                    NABH-compliant digital discharge summary generation
                  </li>
                </ul>
              </div>
            )}

            {activeTab === "ot" && (
              <div>
                <h3 className="text-xl font-bold text-[#0E1F3E]">Operation Theatre (OT) Scheduling</h3>
                <p className="mt-2 text-gray-600">
                  End-to-end surgical workflow management for elective and emergency procedures.
                </p>
                <ul className="mt-6 grid gap-3 sm:grid-cols-2">
                  <li className="flex items-start gap-2 text-sm text-gray-900">
                    <span className="mt-1.5 h-2 w-2 shrink-0 rounded-full bg-[#0D7377]" />
                    Multi-theatre calendar scheduling with surgeon rosters
                  </li>
                  <li className="flex items-start gap-2 text-sm text-gray-900">
                    <span className="mt-1.5 h-2 w-2 shrink-0 rounded-full bg-[#0D7377]" />
                    Pre-Anaesthesia Checkup (PAC) clearance tracking
                  </li>
                  <li className="flex items-start gap-2 text-sm text-gray-900">
                    <span className="mt-1.5 h-2 w-2 shrink-0 rounded-full bg-[#0D7377]" />
                    Surgical consumable deduction & implant serial numbers
                  </li>
                  <li className="flex items-start gap-2 text-sm text-gray-900">
                    <span className="mt-1.5 h-2 w-2 shrink-0 rounded-full bg-[#0D7377]" />
                    Post-operative recovery room (PACU) vitals monitoring
                  </li>
                </ul>
              </div>
            )}

            {activeTab === "lab" && (
              <div>
                <h3 className="text-xl font-bold text-[#0E1F3E]">Laboratory Information System (LIS)</h3>
                <p className="mt-2 text-gray-600">
                  Barcoded phlebotomy, automated test catalogs, and pathologist digital signature verification.
                </p>
                <ul className="mt-6 grid gap-3 sm:grid-cols-2">
                  <li className="flex items-start gap-2 text-sm text-gray-900">
                    <span className="mt-1.5 h-2 w-2 shrink-0 rounded-full bg-[#0D7377]" />
                    Barcoded specimen collection & tracking
                  </li>
                  <li className="flex items-start gap-2 text-sm text-gray-900">
                    <span className="mt-1.5 h-2 w-2 shrink-0 rounded-full bg-[#0D7377]" />
                    Pre-configured catalog of 500+ standard Indian tests
                  </li>
                  <li className="flex items-start gap-2 text-sm text-gray-900">
                    <span className="mt-1.5 h-2 w-2 shrink-0 rounded-full bg-[#0D7377]" />
                    Pathologist electronic approvals with digital sign
                  </li>
                  <li className="flex items-start gap-2 text-sm text-gray-900">
                    <span className="mt-1.5 h-2 w-2 shrink-0 rounded-full bg-[#0D7377]" />
                    Direct patient WhatsApp report PDF dispatch
                  </li>
                </ul>
              </div>
            )}

            {activeTab === "radiology" && (
              <div>
                <h3 className="text-xl font-bold text-[#0E1F3E]">Radiology RIS & PACS Workflow</h3>
                <p className="mt-2 text-gray-600">
                  Seamless imaging requisitions for X-Ray, Ultrasound, CT, and MRI with DICOM web links.
                </p>
                <ul className="mt-6 grid gap-3 sm:grid-cols-2">
                  <li className="flex items-start gap-2 text-sm text-gray-900">
                    <span className="mt-1.5 h-2 w-2 shrink-0 rounded-full bg-[#0D7377]" />
                    Modality Worklist (MWL) integration
                  </li>
                  <li className="flex items-start gap-2 text-sm text-gray-900">
                    <span className="mt-1.5 h-2 w-2 shrink-0 rounded-full bg-[#0D7377]" />
                    DICOM web viewer embedding
                  </li>
                  <li className="flex items-start gap-2 text-sm text-gray-900">
                    <span className="mt-1.5 h-2 w-2 shrink-0 rounded-full bg-[#0D7377]" />
                    Structured radiologist reporting templates
                  </li>
                  <li className="flex items-start gap-2 text-sm text-gray-900">
                    <span className="mt-1.5 h-2 w-2 shrink-0 rounded-full bg-[#0D7377]" />
                    Immediate critical findings alert to duty doctors
                  </li>
                </ul>
              </div>
            )}

            {activeTab === "billing" && (
              <div>
                <h3 className="text-xl font-bold text-[#0E1F3E]">GST Billing & Cashless TPA</h3>
                <p className="mt-2 text-gray-600">
                  Consolidated multi-department hospital invoicing, cashless insurance, and day-end audits.
                </p>
                <ul className="mt-6 grid gap-3 sm:grid-cols-2">
                  <li className="flex items-start gap-2 text-sm text-gray-900">
                    <span className="mt-1.5 h-2 w-2 shrink-0 rounded-full bg-[#0D7377]" />
                    Unified OPD, IPD, OT, Lab, & Pharmacy invoices
                  </li>
                  <li className="flex items-start gap-2 text-sm text-gray-900">
                    <span className="mt-1.5 h-2 w-2 shrink-0 rounded-full bg-[#0D7377]" />
                    Razorpay & dynamic UPI QR codes on thermal bills
                  </li>
                  <li className="flex items-start gap-2 text-sm text-gray-900">
                    <span className="mt-1.5 h-2 w-2 shrink-0 rounded-full bg-[#0D7377]" />
                    Cashless insurance TPA pre-auth claim packaging
                  </li>
                  <li className="flex items-start gap-2 text-sm text-gray-900">
                    <span className="mt-1.5 h-2 w-2 shrink-0 rounded-full bg-[#0D7377]" />
                    1-click monthly GST B2B & B2C reports
                  </li>
                </ul>
              </div>
            )}

            {activeTab === "pharmacy" && (
              <div>
                <h3 className="text-xl font-bold text-[#0E1F3E]">In-house Pharmacy ERP</h3>
                <p className="mt-2 text-gray-600">
                  Batch tracking, expiry management, and direct 1-click dispensing from clinical notes.
                </p>
                <ul className="mt-6 grid gap-3 sm:grid-cols-2">
                  <li className="flex items-start gap-2 text-sm text-gray-900">
                    <span className="mt-1.5 h-2 w-2 shrink-0 rounded-full bg-[#0D7377]" />
                    Prescription-to-dispense automation
                  </li>
                  <li className="flex items-start gap-2 text-sm text-gray-900">
                    <span className="mt-1.5 h-2 w-2 shrink-0 rounded-full bg-[#0D7377]" />
                    Automated expiry & minimum reorder level alerts
                  </li>
                  <li className="flex items-start gap-2 text-sm text-gray-900">
                    <span className="mt-1.5 h-2 w-2 shrink-0 rounded-full bg-[#0D7377]" />
                    Sub-store requisitions (ICU, OT, General Wards)
                  </li>
                  <li className="flex items-start gap-2 text-sm text-gray-900">
                    <span className="mt-1.5 h-2 w-2 shrink-0 rounded-full bg-[#0D7377]" />
                    Daily narcotic & schedule H drug registers
                  </li>
                </ul>
              </div>
            )}
          </div>
        </div>
      </section>

      {/* 5. WHY ANAN HMS SECTION (Deep Navy with Teal Cards) */}
      <section id="why-anan" className="bg-[#0E1F3E] py-20 text-white">
        <div className="mx-auto max-w-5xl px-6">
          <p className="mb-2 text-center text-sm font-semibold uppercase tracking-wide text-[#0D7377]">
            Why Anan HMS
          </p>
          <h2 className="mb-12 text-center text-3xl font-bold text-white">
            Built Different for Indian Hospitals
          </h2>

          <div className="grid gap-6 sm:grid-cols-2">
            {/* Box 1 */}
            <div className="rounded-2xl border p-6 border-[#0D7377]/40 bg-[#0D7377]/10">
              <div className="mb-4 flex h-10 w-10 items-center justify-center rounded-xl bg-[#0D7377]/20">
                <CreditCard className="h-5 w-5 text-[#7DD3D5]" />
              </div>
              <h3 className="mb-2 text-base font-semibold text-white">No Per-User Fees. Ever.</h3>
              <p className="text-sm leading-relaxed text-white/70">
                Pay one flat rate per hospital. Add 50 staff, 10 doctors, 5 billing operators — your price stays the same.
              </p>
            </div>

            {/* Box 2 */}
            <div className="rounded-2xl border p-6 border-white/10 bg-white/5">
              <div className="mb-4 flex h-10 w-10 items-center justify-center rounded-xl bg-[#0D7377]/20">
                <FlaskConical className="h-5 w-5 text-[#7DD3D5]" />
              </div>
              <h3 className="mb-2 text-base font-semibold text-white">
                Lab, Radiology & OT in One Platform
              </h3>
              <p className="text-sm leading-relaxed text-white/70">
                No third-party integrations needed. Lab LIS, Radiology RIS, and Operation Theatre are all built in to Hospital Pro and Enterprise.
              </p>
            </div>

            {/* Box 3 */}
            <div className="rounded-2xl border p-6 border-white/10 bg-white/5">
              <div className="mb-4 flex h-10 w-10 items-center justify-center rounded-xl bg-[#0D7377]/20">
                <WifiOff className="h-5 w-5 text-[#7DD3D5]" />
              </div>
              <h3 className="mb-2 text-base font-semibold text-white">
                Works When the Internet Goes Down
              </h3>
              <p className="text-sm leading-relaxed text-white/70">
                A 7-day offline JWT fallback keeps your hospital running even during internet outages. Self-hosted option available.
              </p>
            </div>

            {/* Box 4 */}
            <div className="rounded-2xl border p-6 border-[#0D7377]/40 bg-[#0D7377]/10">
              <div className="mb-4 flex h-10 w-10 items-center justify-center rounded-xl bg-[#0D7377]/20">
                <ShieldCheck className="h-5 w-5 text-[#7DD3D5]" />
              </div>
              <h3 className="mb-2 text-base font-semibold text-white">
                Razorpay Built In — No Extra Setup
              </h3>
              <p className="text-sm leading-relaxed text-white/70">
                UPI, cards, net banking, and auto-debit subscriptions work out of the box. No third-party payment gateway to configure.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* 6. WHO IT'S FOR: 4-COLUMN TIERS */}
      <section id="pricing" className="bg-white py-20">
        <div className="mx-auto max-w-6xl px-6">
          <p className="mb-2 text-center text-sm font-semibold uppercase tracking-wide text-[#0D7377]">
            Who It&#39;s For
          </p>
          <h2 className="mb-4 text-center text-3xl font-bold text-[#0E1F3E]">
            A Plan for Every Hospital Size
          </h2>
          <p className="mb-12 text-center text-gray-500">
            From 10-bed nursing homes to 200-bed multispecialty hospitals — pick the plan that fits today, upgrade as you grow.
          </p>

          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {/* Small Hospital */}
            <div className="flex flex-col rounded-2xl border p-6 border-gray-200 bg-gray-50">
              <span className="mb-1 text-xs font-semibold uppercase tracking-wide text-gray-400">10–50 beds</span>
              <h3 className="mb-1 text-lg font-bold text-[#0E1F3E]">Small Hospital</h3>
              <p className="mb-1 text-sm font-medium text-[#0D7377]">Hospital Starter</p>
              <p className="mb-4 text-xs text-gray-500">from Rs.4,999/mo</p>
              <ul className="flex-1 space-y-2">
                <li className="flex items-start gap-2 text-sm text-gray-700">
                  <Check className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />
                  OPD, IPD & Billing from day one
                </li>
                <li className="flex items-start gap-2 text-sm text-gray-700">
                  <Check className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />
                  EMR & Prescriptions
                </li>
                <li className="flex items-start gap-2 text-sm text-gray-700">
                  <Check className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />
                  168+ role permissions
                </li>
                <li className="flex items-start gap-2 text-sm text-gray-700">
                  <Check className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />
                  Unlimited staff logins
                </li>
              </ul>
              <button
                onClick={() => setIsModalOpen(true)}
                className="mt-6 rounded-lg px-4 py-2 text-center text-sm font-semibold transition border border-gray-300 bg-white text-[#0E1F3E] hover:border-[#0D7377] hover:text-[#0D7377] cursor-pointer"
              >
                Book Demo →
              </button>
            </div>

            {/* Mid-size Hospital (Highlighted in Teal) */}
            <div className="flex flex-col rounded-2xl border p-6 border-[#0D7377] bg-[#E6F7F7] ring-2 ring-[#0D7377]">
              <span className="mb-1 text-xs font-semibold uppercase tracking-wide text-[#0D7377]">50–150 beds</span>
              <h3 className="mb-1 text-lg font-bold text-[#0E1F3E]">Mid-size Hospital</h3>
              <p className="mb-1 text-sm font-medium text-[#0D7377]">Hospital Pro</p>
              <p className="mb-4 text-xs text-gray-500">from Rs.7,999/mo</p>
              <ul className="flex-1 space-y-2">
                <li className="flex items-start gap-2 text-sm text-gray-700">
                  <Check className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />
                  Everything in Starter
                </li>
                <li className="flex items-start gap-2 text-sm text-gray-700">
                  <Check className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />
                  Lab LIS + Radiology RIS
                </li>
                <li className="flex items-start gap-2 text-sm text-gray-700">
                  <Check className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />
                  Operation Theatre module
                </li>
                <li className="flex items-start gap-2 text-sm text-gray-700">
                  <Check className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />
                  Pharmacy & Inventory
                </li>
              </ul>
              <button
                onClick={() => setIsModalOpen(true)}
                className="mt-6 rounded-lg px-4 py-2 text-center text-sm font-semibold transition bg-[#0D7377] text-white hover:bg-[#095255] cursor-pointer"
              >
                Book Demo →
              </button>
            </div>

            {/* Large / Multispecialty */}
            <div className="flex flex-col rounded-2xl border p-6 border-gray-200 bg-gray-50">
              <span className="mb-1 text-xs font-semibold uppercase tracking-wide text-gray-400">150+ beds</span>
              <h3 className="mb-1 text-lg font-bold text-[#0E1F3E]">Large / Multispecialty</h3>
              <p className="mb-1 text-sm font-medium text-[#0D7377]">Hospital Enterprise</p>
              <p className="mb-4 text-xs text-gray-500">from Rs.12,999/mo</p>
              <ul className="flex-1 space-y-2">
                <li className="flex items-start gap-2 text-sm text-gray-700">
                  <Check className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />
                  Everything in Pro
                </li>
                <li className="flex items-start gap-2 text-sm text-gray-700">
                  <Check className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />
                  Patient Mobile App included
                </li>
                <li className="flex items-start gap-2 text-sm text-gray-700">
                  <Check className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />
                  White Label (Basic + Premium)
                </li>
                <li className="flex items-start gap-2 text-sm text-gray-700">
                  <Check className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />
                  REST API + Priority Support
                </li>
              </ul>
              <button
                onClick={() => setIsModalOpen(true)}
                className="mt-6 rounded-lg px-4 py-2 text-center text-sm font-semibold transition border border-gray-300 bg-white text-[#0E1F3E] hover:border-[#0D7377] hover:text-[#0D7377] cursor-pointer"
              >
                Book Demo →
              </button>
            </div>

            {/* Chain / Group */}
            <div className="flex flex-col rounded-2xl border p-6 border-gray-200 bg-gray-50">
              <span className="mb-1 text-xs font-semibold uppercase tracking-wide text-gray-400">Chain / Group</span>
              <h3 className="mb-1 text-lg font-bold text-[#0E1F3E]">Multi-facility</h3>
              <p className="mb-1 text-sm font-medium text-[#0D7377]">Custom Enterprise</p>
              <p className="mb-4 text-xs text-gray-500">Contact us</p>
              <ul className="flex-1 space-y-2">
                <li className="flex items-start gap-2 text-sm text-gray-700">
                  <Check className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />
                  Multi-branch dashboard
                </li>
                <li className="flex items-start gap-2 text-sm text-gray-700">
                  <Check className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />
                  Centralised billing & reporting
                </li>
                <li className="flex items-start gap-2 text-sm text-gray-700">
                  <Check className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />
                  Custom domain white label
                </li>
                <li className="flex items-start gap-2 text-sm text-gray-700">
                  <Check className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />
                  Dedicated account manager
                </li>
              </ul>
              <button
                onClick={() => setIsModalOpen(true)}
                className="mt-6 rounded-lg px-4 py-2 text-center text-sm font-semibold transition border border-gray-300 bg-white text-[#0E1F3E] hover:border-[#0D7377] hover:text-[#0D7377] cursor-pointer"
              >
                Contact us
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* 7. FEATURE DEEP DIVES ACCORDION SECTION */}
      <section className="bg-gray-50 py-20">
        <div className="mx-auto max-w-4xl px-6">
          <p className="mb-2 text-center text-sm font-semibold uppercase tracking-wide text-[#0D7377]">
            All Modules
          </p>
          <h2 className="mb-4 text-center text-3xl font-bold text-[#0E1F3E]">
            Feature Deep Dives
          </h2>
          <p className="mb-10 text-center text-gray-500">
            Every module included in Hospital Pro and Enterprise — expand any to see what&#39;s inside.
          </p>

          <div className="space-y-3">
            {[
              {
                title: "EMR & Prescriptions",
                sub: "Digital patient records, clinical notes, and prescriptions linked to OPD visits.",
                body: "Includes diagnosis codes, drug interactions, vital trends, patient history timelines, and automated SMS/WhatsApp digital prescription dispatch.",
              },
              {
                title: "Operation Theatre",
                sub: "OT scheduling, surgical case management, and anaesthesia records.",
                body: "Manage operating room allocation, anaesthetist clearances (PAC), sterile pack tracking, implant lot tracing, and post-operative vitals.",
              },
              {
                title: "Pharmacy",
                sub: "Dispensing, stock control, and batch/expiry management.",
                body: "Real-time stock deduction directly from doctor orders, purchase order processing, supplier master records, and narcotic register tracking.",
              },
              {
                title: "Inventory Management",
                sub: "Central store, department sub-stores, and purchase order workflow.",
                body: "Requisition workflows from wards, ICU, and emergency departments with minimum reorder level warnings and supplier invoice validation.",
              },
              {
                title: "Patient Mobile App",
                sub: "Flutter iOS & Android app under your hospital's brand.",
                body: "Self-booking appointments, viewing diagnostic lab results, downloading prescriptions, payment receipts, and ABHA digital card linking.",
              },
              {
                title: "Reports & Analytics",
                sub: "Revenue, OPD/IPD statistics, department performance, and daily collections.",
                body: "Comprehensive visual reports on bed turnover rates, doctor revenue generation, average length of stay (ALOS), and cashier closing registers.",
              },
              {
                title: "White Label",
                sub: "Run Anan HMS under your hospital's own brand name and domain.",
                body: "Custom domain mapping, branded invoice letterheads, customized staff login screens, and branded patient communications.",
              },
            ].map((feature, idx) => {
              const isOpen = openFeatureIndex === idx;
              return (
                <div
                  key={idx}
                  className="overflow-hidden rounded-xl border border-gray-200 bg-white shadow-sm"
                >
                  <button
                    onClick={() => setOpenFeatureIndex(isOpen ? null : idx)}
                    className="flex w-full items-center justify-between px-6 py-4 text-left cursor-pointer"
                  >
                    <div>
                      <span className="font-semibold text-[#0E1F3E]">{feature.title}</span>
                      <span className="ml-3 text-sm text-gray-500 hidden sm:inline">{feature.sub}</span>
                    </div>
                    <ChevronDown
                      className={`h-5 w-5 shrink-0 text-gray-400 transition-transform duration-200 ${
                        isOpen ? "rotate-180 text-[#0D7377]" : ""
                      }`}
                    />
                  </button>
                  {isOpen && (
                    <div className="px-6 pb-4 pt-1 text-sm text-gray-600 border-t border-gray-100 leading-relaxed bg-gray-50/50">
                      {feature.body}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* 8. INTEGRATIONS BADGES SECTION */}
      <section className="bg-white py-16">
        <div className="mx-auto max-w-5xl px-6">
          <p className="mb-2 text-center text-sm font-semibold uppercase tracking-wide text-[#0D7377]">
            Integrations
          </p>
          <h2 className="mb-3 text-center text-2xl font-bold text-[#0E1F3E]">
            Connects With What You Already Use
          </h2>
          <p className="mb-10 text-center text-sm text-gray-500">
            No third-party middleware. Payments, imaging, accounting, and patient comms are built in or API-ready.
          </p>

          <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-6">
            <div className="flex flex-col items-center rounded-xl border px-4 py-5 text-center bg-blue-50 text-blue-700 border-blue-200">
              <span className="text-sm font-bold">Razorpay</span>
              <span className="mt-1 text-xs opacity-80">Payments built in</span>
            </div>
            <div className="flex flex-col items-center rounded-xl border px-4 py-5 text-center bg-emerald-50 text-emerald-700 border-emerald-200">
              <span className="text-sm font-bold">ABDM</span>
              <span className="mt-1 text-xs opacity-80">ABDM ready</span>
            </div>
            <div className="flex flex-col items-center rounded-xl border px-4 py-5 text-center bg-green-50 text-green-700 border-green-200">
              <span className="text-sm font-bold">WhatsApp</span>
              <span className="mt-1 text-xs opacity-80">Patient notifications</span>
            </div>
            <div className="flex flex-col items-center rounded-xl border px-4 py-5 text-center bg-purple-50 text-purple-700 border-purple-200">
              <span className="text-sm font-bold">PACS</span>
              <span className="mt-1 text-xs opacity-80">Radiology imaging</span>
            </div>
            <div className="flex flex-col items-center rounded-xl border px-4 py-5 text-center bg-orange-50 text-orange-700 border-orange-200">
              <span className="text-sm font-bold">Tally / SAP</span>
              <span className="mt-1 text-xs opacity-80">Accounting via API</span>
            </div>
            <div className="flex flex-col items-center rounded-xl border px-4 py-5 text-center bg-gray-50 text-gray-700 border-gray-200">
              <span className="text-sm font-bold">iOS & Android</span>
              <span className="mt-1 text-xs opacity-80">Flutter patient app</span>
            </div>
          </div>
        </div>
      </section>

      {/* 9. CHOOSE THE PLAN THAT FITS (Detailed 3-Card Table with Orange CTAs) */}
      <section className="bg-gray-50 py-20">
        <div className="mx-auto max-w-6xl px-6">
          <div className="mb-12 text-center">
            <p className="mb-2 text-sm font-semibold uppercase tracking-wide text-[#0D7377]">
              Plans
            </p>
            <h2 className="text-3xl font-bold sm:text-4xl text-[#0E1F3E]">
              Choose the Plan That Fits
            </h2>
          </div>

          <div className="grid gap-6 sm:grid-cols-3">
            {/* Starter */}
            <div className="flex flex-col rounded-2xl border p-6 shadow-sm border-gray-200 bg-white">
              <h3 className="text-lg font-semibold text-[#0E1F3E]">Hospital Starter</h3>
              <p className="mt-2">
                <span className="text-3xl font-bold text-gray-900">Rs.4,999</span>
                <span className="text-sm text-gray-500">/mo</span>
              </p>
              <p className="text-sm text-purple-600 font-medium">$99/mo in USD</p>
              <ul className="mt-6 flex-1 space-y-3">
                <li className="flex items-start gap-2 text-sm text-gray-900">
                  <Check className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />
                  OPD, Appointments & Patient Records
                </li>
                <li className="flex items-start gap-2 text-sm text-gray-900">
                  <Check className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />
                  IPD — Beds, Wards, Rooms, Admissions
                </li>
                <li className="flex items-start gap-2 text-sm text-gray-900">
                  <Check className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />
                  EMR & Billing & GST Invoicing
                </li>
                <li className="flex items-start gap-2 text-sm text-gray-900">
                  <Check className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />
                  168+ Role-Based Permissions
                </li>
                <li className="flex items-start gap-2 text-sm text-gray-900">
                  <Check className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />
                  Unlimited Staff Users
                </li>
              </ul>
              <button
                onClick={() => setIsModalOpen(true)}
                className="inline-flex items-center justify-center gap-2 rounded-lg font-semibold transition border border-[#0D7377] text-[#0D7377] hover:bg-[#E6F7F7] px-6 py-3 text-base mt-6 w-full cursor-pointer"
              >
                Start Free Trial
              </button>
              <p className="mt-2 text-center text-xs text-gray-400">30-day free trial · No credit card</p>
            </div>

            {/* Hospital Pro (Featured) */}
            <div className="flex flex-col rounded-2xl border p-6 shadow-sm border-[#0D7377] bg-white ring-2 ring-[#0D7377]">
              <span className="mb-3 inline-block w-fit rounded-full bg-[#E6F7F7] px-3 py-1 text-xs font-bold text-[#0D7377]">
                Most Popular
              </span>
              <h3 className="text-lg font-semibold text-[#0E1F3E]">Hospital Pro</h3>
              <p className="mt-2">
                <span className="text-3xl font-bold text-gray-900">Rs.7,999</span>
                <span className="text-sm text-gray-500">/mo</span>
              </p>
              <p className="text-sm text-purple-600 font-medium">$199/mo in USD</p>
              <ul className="mt-6 flex-1 space-y-3">
                <li className="flex items-start gap-2 text-sm text-gray-900">
                  <Check className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />
                  Everything in Starter
                </li>
                <li className="flex items-start gap-2 text-sm text-gray-900">
                  <Check className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />
                  Laboratory LIS (Orders, Specimens, Reports)
                </li>
                <li className="flex items-start gap-2 text-sm text-gray-900">
                  <Check className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />
                  Radiology RIS (PACS-ready)
                </li>
                <li className="flex items-start gap-2 text-sm text-gray-900">
                  <Check className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />
                  Operation Theatre & Pharmacy Module
                </li>
                <li className="flex items-start gap-2 text-sm text-gray-900">
                  <Check className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />
                  Inventory Management
                </li>
              </ul>
              <button
                onClick={() => setIsModalOpen(true)}
                className="inline-flex items-center justify-center gap-2 rounded-lg font-bold transition bg-[#F39C12] text-white hover:bg-[#e67e22] px-6 py-3 text-base mt-6 w-full cursor-pointer shadow-sm"
              >
                Start Free Trial
              </button>
              <p className="mt-2 text-center text-xs text-gray-400">30-day free trial · No credit card</p>
            </div>

            {/* Enterprise */}
            <div className="flex flex-col rounded-2xl border p-6 shadow-sm border-gray-200 bg-white">
              <h3 className="text-lg font-semibold text-[#0E1F3E]">Hospital Enterprise</h3>
              <p className="mt-2">
                <span className="text-3xl font-bold text-gray-900">Rs.12,999</span>
                <span className="text-sm text-gray-500">/mo</span>
              </p>
              <p className="text-sm text-purple-600 font-medium">$349/mo in USD</p>
              <ul className="mt-6 flex-1 space-y-3">
                <li className="flex items-start gap-2 text-sm text-gray-900">
                  <Check className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />
                  Everything in Pro
                </li>
                <li className="flex items-start gap-2 text-sm text-gray-900">
                  <Check className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />
                  Patient Mobile App — Included
                </li>
                <li className="flex items-start gap-2 text-sm text-gray-900">
                  <Check className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />
                  White Label Basic + Premium
                </li>
                <li className="flex items-start gap-2 text-sm text-gray-900">
                  <Check className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />
                  REST API Access
                </li>
                <li className="flex items-start gap-2 text-sm text-gray-900">
                  <Check className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />
                  Advanced Reports & Priority Support
                </li>
              </ul>
              <button
                onClick={() => setIsModalOpen(true)}
                className="inline-flex items-center justify-center gap-2 rounded-lg font-semibold transition border border-[#0D7377] text-[#0D7377] hover:bg-[#E6F7F7] px-6 py-3 text-base mt-6 w-full cursor-pointer"
              >
                Start Free Trial
              </button>
              <p className="mt-2 text-center text-xs text-gray-400">30-day free trial · No credit card</p>
            </div>
          </div>
        </div>
      </section>

      {/* 10. INTERACTIVE ROI CALCULATOR (Soft Mint Background #E6F7F7) */}
      <section id="calculator" className="bg-[#E6F7F7] py-20">
        <div className="mx-auto max-w-4xl px-6">
          <p className="mb-2 text-center text-sm font-semibold uppercase tracking-wide text-[#0D7377]">
            ROI Calculator
          </p>
          <h2 className="mb-3 text-center text-3xl font-bold text-[#0E1F3E]">
            How Much Could You Save?
          </h2>
          <p className="mb-10 text-center text-gray-600">
            Most per-user HMS charge Rs.499–999 per user per month. See how Anan HMS&#39;s flat rate compares.
          </p>

          <div className="rounded-2xl border border-[#0D7377]/20 bg-white p-8 shadow-sm">
            <div className="grid gap-8 sm:grid-cols-2">
              <div className="space-y-6">
                <div>
                  <label className="mb-2 block text-sm font-semibold text-[#0E1F3E]">
                    Number of Doctors: <span className="text-[#0D7377]">{calcDoctors}</span>
                  </label>
                  <input
                    type="range"
                    min="1"
                    max="100"
                    value={calcDoctors}
                    onChange={(e) => setCalcDoctors(Number(e.target.value))}
                    className="w-full accent-[#0D7377]"
                  />
                  <div className="mt-1 flex justify-between text-xs text-gray-400">
                    <span>1</span>
                    <span>100</span>
                  </div>
                </div>

                <div>
                  <label className="mb-2 block text-sm font-semibold text-[#0E1F3E]">
                    Other Staff (nurses, billing, admin):{" "}
                    <span className="text-[#0D7377]">{calcStaff}</span>
                  </label>
                  <input
                    type="range"
                    min="1"
                    max="200"
                    value={calcStaff}
                    onChange={(e) => setCalcStaff(Number(e.target.value))}
                    className="w-full accent-[#0D7377]"
                  />
                  <div className="mt-1 flex justify-between text-xs text-gray-400">
                    <span>1</span>
                    <span>200</span>
                  </div>
                </div>

                <p className="text-sm text-gray-500">
                  Total users: {totalUsers} · Competitor rate assumed: Rs.499/user/mo
                </p>
              </div>

              <div className="flex flex-col justify-center gap-4">
                <div className="rounded-xl bg-red-50 px-5 py-4">
                  <p className="text-xs font-semibold uppercase tracking-wide text-red-500">
                    Per-user HMS (competitor)
                  </p>
                  <p className="mt-1 text-2xl font-bold text-red-500">
                    Rs. {competitorMonthlyCost.toLocaleString("en-IN")}
                    <span className="text-sm font-normal">/mo</span>
                  </p>
                </div>

                <div className="rounded-xl bg-[#E6F7F7] px-5 py-4 ring-2 ring-[#0D7377]">
                  <p className="text-xs font-semibold uppercase tracking-wide text-[#0D7377]">
                    Anan HMS Hospital Pro
                  </p>
                  <p className="mt-1 text-2xl font-bold text-[#0D7377]">
                    Rs. 7,999<span className="text-sm font-normal">/mo</span>
                  </p>
                  <p className="mt-0.5 text-xs text-[#0D7377]/80">Unlimited users · All modules</p>
                </div>

                <div className="rounded-xl bg-emerald-50 px-5 py-4">
                  <p className="text-xs font-semibold uppercase tracking-wide text-emerald-600">
                    You save
                  </p>
                  <p className="mt-1 text-2xl font-bold text-emerald-600">
                    Rs. {monthlySavings.toLocaleString("en-IN")}
                    <span className="text-sm font-normal">/mo</span>
                  </p>
                  <p className="mt-0.5 text-xs text-emerald-700 font-semibold">
                    Rs. {annualSavings.toLocaleString("en-IN")} per year
                  </p>
                </div>
              </div>
            </div>
          </div>

          <p className="mt-4 text-center text-xs text-gray-500">
            Estimate only. Competitor pricing varies. Anan HMS Hospital Pro at Rs.7,999/mo flat — no per-user fees.
          </p>
        </div>
      </section>

      {/* 11. HOW IT WORKS (3 Simple Circles) */}
      <section className="bg-white py-20">
        <div className="mx-auto max-w-5xl px-6">
          <div className="mb-12 text-center">
            <p className="mb-2 text-sm font-semibold uppercase tracking-wide text-[#0D7377]">
              How It Works
            </p>
            <h2 className="text-3xl font-bold sm:text-4xl text-[#0E1F3E]">
              Live in Three Steps
            </h2>
          </div>

          <div className="grid gap-8 sm:grid-cols-3">
            <div className="relative text-center">
              <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-[#0D7377] text-xl font-bold text-white shadow-md">
                1
              </div>
              <h3 className="mt-4 text-lg font-semibold text-[#0E1F3E]">Register</h3>
              <p className="mt-2 text-sm text-gray-500">
                Sign up and tell us your hospital size and departments.
              </p>
            </div>

            <div className="relative text-center">
              <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-[#0D7377] text-xl font-bold text-white shadow-md">
                2
              </div>
              <h3 className="mt-4 text-lg font-semibold text-[#0E1F3E]">Configure</h3>
              <p className="mt-2 text-sm text-gray-500">
                We set up wards, roles, and billing rules for your hospital.
              </p>
            </div>

            <div className="relative text-center">
              <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-[#0D7377] text-xl font-bold text-white shadow-md">
                3
              </div>
              <h3 className="mt-4 text-lg font-semibold text-[#0E1F3E]">Go Live</h3>
              <p className="mt-2 text-sm text-gray-500">
                Your team starts on Anan HMS, with onboarding support included.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* 12. CASE STUDY SECTION (Split Card: Navy Left / Mint Right) */}
      <section className="bg-gray-50 py-20">
        <div className="mx-auto max-w-5xl px-6">
          <p className="mb-2 text-center text-sm font-semibold uppercase tracking-wide text-[#0D7377]">
            Case Study
          </p>
          <h2 className="mb-12 text-center text-3xl font-bold text-[#0E1F3E]">
            How a 120-Bed Hospital in Gujarat Went Paperless in 2 Days
          </h2>

          <div className="overflow-hidden rounded-2xl border border-gray-200 shadow-sm">
            <div className="grid sm:grid-cols-2">
              <div className="bg-[#0E1F3E] p-8 text-white">
                <span className="mb-4 inline-block rounded-full bg-[#0D7377]/30 px-3 py-1 text-xs font-semibold text-[#7DD3D5]">
                  Multispecialty Hospital · Gujarat
                </span>
                <h3 className="mb-4 text-xl font-bold">The Situation</h3>
                <p className="mb-4 text-sm leading-relaxed text-white/80">
                  A 120-bed multispecialty hospital was running OPD on paper registers, billing on a desktop
                  accounting tool, and lab on a separate standalone system. Billing staff spent 3–4 hours daily
                  reconciling across systems.
                </p>
                <h3 className="mb-4 text-xl font-bold">The Switch</h3>
                <p className="text-sm leading-relaxed text-white/80">
                  They moved to Anan HMS Hospital Pro. OPD, IPD, billing, lab, and pharmacy went live in 2 days. 48
                  staff — doctors, nurses, billing operators, and front desk — were onboarded the same week with no IT team.
                </p>
              </div>

              <div className="flex flex-col justify-between bg-[#E6F7F7] p-8">
                <div>
                  <h3 className="mb-6 text-xl font-bold text-[#0E1F3E]">Results</h3>
                  <div className="space-y-5">
                    <div className="flex items-center gap-4">
                      <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-white shadow-sm text-[#0D7377]">
                        <TrendingDown className="h-6 w-6" />
                      </div>
                      <div>
                        <p className="text-2xl font-bold text-[#0E1F3E]">60%</p>
                        <p className="text-sm text-gray-600">Reduction in billing errors</p>
                      </div>
                    </div>

                    <div className="flex items-center gap-4">
                      <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-white shadow-sm text-[#0D7377]">
                        <Clock className="h-6 w-6" />
                      </div>
                      <div>
                        <p className="text-2xl font-bold text-[#0E1F3E]">2 days</p>
                        <p className="text-sm text-gray-600">Time to go live</p>
                      </div>
                    </div>

                    <div className="flex items-center gap-4">
                      <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-white shadow-sm text-[#0D7377]">
                        <Users className="h-6 w-6" />
                      </div>
                      <div>
                        <p className="text-2xl font-bold text-[#0E1F3E]">48</p>
                        <p className="text-sm text-gray-600">Staff onboarded on day one</p>
                      </div>
                    </div>
                  </div>
                </div>

                <div>
                  <blockquote className="mt-8 border-l-4 border-[#0D7377] pl-4">
                    <p className="text-sm italic text-gray-700">
                      “We were worried about the switch taking weeks. It took two days. Every department was live
                      before the weekend.”
                    </p>
                    <footer className="mt-2 text-xs font-semibold text-[#0D7377]">
                      — Medical Director, 120-bed Hospital, Gujarat
                    </footer>
                  </blockquote>

                  <button
                    onClick={() => setIsModalOpen(true)}
                    className="mt-6 inline-block rounded-lg bg-[#0D7377] px-5 py-2.5 text-center text-sm font-semibold text-white hover:bg-[#095255] cursor-pointer"
                  >
                    See a Live Demo →
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 13. TESTIMONIALS SECTION */}
      <section className="bg-white py-20">
        <div className="mx-auto max-w-3xl px-6">
          <div className="mb-12 text-center">
            <p className="mb-2 text-sm font-semibold uppercase tracking-wide text-[#0D7377]">
              Testimonials
            </p>
            <h2 className="text-3xl font-bold sm:text-4xl text-[#0E1F3E]">
              What Our Clients Say
            </h2>
          </div>

          <div className="rounded-2xl border border-gray-200 bg-gray-50 p-8 text-center shadow-sm">
            <p className="text-lg text-gray-900 italic">
              “Billing time dropped noticeably after we moved to Anan HMS. OPD, IPD, and pharmacy finally talk to each other.”
            </p>
            <p className="mt-4 font-semibold text-[#0E1F3E]">Dr. Anjali Mehta</p>
            <p className="text-sm text-gray-500">Medical Director, City Care Hospital</p>
          </div>
        </div>
      </section>

      {/* 14. LOCATIONS SECTION */}
      <section className="bg-gray-50 py-16">
        <div className="mx-auto max-w-5xl px-6">
          <p className="mb-2 text-center text-sm font-semibold uppercase tracking-wide text-[#0D7377]">
            Locations
          </p>
          <h2 className="mb-3 text-center text-2xl font-bold text-[#0E1F3E]">
            Hospital Management Software Across India
          </h2>
          <p className="mb-8 text-center text-sm text-gray-500">
            Anan HMS is used by hospitals and clinics in major cities across India.
          </p>

          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
            {[
              { city: "Ahmedabad", state: "Gujarat" },
              { city: "Mumbai", state: "Maharashtra" },
              { city: "Delhi", state: "Delhi NCR" },
              { city: "Surat", state: "Gujarat" },
              { city: "Bengaluru", state: "Karnataka" },
              { city: "Chennai", state: "Tamil Nadu" },
              { city: "Hyderabad", state: "Telangana" },
              { city: "Pune", state: "Maharashtra" },
              { city: "Rajkot", state: "Gujarat" },
              { city: "Kolkata", state: "West Bengal" },
            ].map((loc, i) => (
              <div key={i} className="rounded-xl border border-gray-200 bg-white px-4 py-3 text-center shadow-xs">
                <p className="text-sm font-semibold text-[#0E1F3E]">{loc.city}</p>
                <p className="text-xs text-gray-400">{loc.state}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* 15. COMPARISON TABLE */}
      <section id="comparison" className="bg-white py-20">
        <div className="mx-auto max-w-5xl px-6">
          <p className="mb-2 text-sm font-semibold uppercase tracking-wide text-[#0D7377]">
            How We Compare
          </p>
          <h2 className="mb-2 text-2xl font-bold text-[#0E1F3E] sm:text-3xl">
            Anan HMS vs Alternatives
          </h2>
          <p className="mb-8 text-gray-500">
            Key differences across the most common alternatives in India.
          </p>

          <div className="overflow-x-auto rounded-2xl border border-gray-200 bg-white shadow-sm">
            <table className="w-full min-w-[600px] text-sm">
              <thead>
                <tr className="border-b border-gray-200 bg-gray-50/50">
                  <th className="py-4 pl-6 pr-4 text-left text-xs font-semibold uppercase tracking-wide text-gray-500">
                    Feature
                  </th>
                  <th className="bg-[#E6F7F7] px-4 py-4 text-center text-xs font-bold uppercase tracking-wide text-[#0D7377]">
                    Anan HMS
                    <span className="block text-[11px] font-normal normal-case text-[#0D7377]">
                      from Rs.7,999/mo
                    </span>
                  </th>
                  <th className="px-4 py-4 text-center text-xs font-semibold uppercase tracking-wide text-gray-500">
                    Adrine
                    <span className="block text-[11px] font-normal normal-case text-gray-400">
                      Rs.999/mo
                    </span>
                  </th>
                  <th className="px-4 py-4 text-center text-xs font-semibold uppercase tracking-wide text-gray-500">
                    OneCare
                    <span className="block text-[11px] font-normal normal-case text-gray-400">
                      Rs.2,500/mo
                    </span>
                  </th>
                  <th className="px-4 py-4 text-center text-xs font-semibold uppercase tracking-wide text-gray-500">
                    InstaHMS
                    <span className="block text-[11px] font-normal normal-case text-gray-400">
                      Rs.1,999/mo
                    </span>
                  </th>
                </tr>
              </thead>
              <tbody>
                <tr className="bg-white border-b border-gray-100">
                  <td className="py-3.5 pl-6 pr-4 font-medium text-gray-900">Pricing Model</td>
                  <td className="bg-[#E6F7F7]/50 px-4 py-3.5 text-center text-xs font-bold text-[#0D7377]">
                    Flat per facility
                  </td>
                  <td className="px-4 py-3.5 text-center text-xs text-gray-600">Flat per facility</td>
                  <td className="px-4 py-3.5 text-center text-xs text-gray-600">Per user</td>
                  <td className="px-4 py-3.5 text-center text-xs text-gray-600">Per user</td>
                </tr>
                <tr className="bg-gray-50/60 border-b border-gray-100">
                  <td className="py-3.5 pl-6 pr-4 font-medium text-gray-900">Standalone Lab Plan</td>
                  <td className="bg-[#E6F7F7]/50 px-4 py-3.5 text-center">
                    <Check className="mx-auto h-4 w-4 text-emerald-600" />
                  </td>
                  <td className="px-4 py-3.5 text-center">
                    <X className="mx-auto h-4 w-4 text-red-400" />
                  </td>
                  <td className="px-4 py-3.5 text-center">
                    <X className="mx-auto h-4 w-4 text-red-400" />
                  </td>
                  <td className="px-4 py-3.5 text-center">
                    <X className="mx-auto h-4 w-4 text-red-400" />
                  </td>
                </tr>
                <tr className="bg-white border-b border-gray-100">
                  <td className="py-3.5 pl-6 pr-4 font-medium text-gray-900">Standalone Radiology Plan</td>
                  <td className="bg-[#E6F7F7]/50 px-4 py-3.5 text-center">
                    <Check className="mx-auto h-4 w-4 text-emerald-600" />
                  </td>
                  <td className="px-4 py-3.5 text-center">
                    <X className="mx-auto h-4 w-4 text-red-400" />
                  </td>
                  <td className="px-4 py-3.5 text-center">
                    <X className="mx-auto h-4 w-4 text-red-400" />
                  </td>
                  <td className="px-4 py-3.5 text-center">
                    <X className="mx-auto h-4 w-4 text-red-400" />
                  </td>
                </tr>
                <tr className="bg-gray-50/60 border-b border-gray-100">
                  <td className="py-3.5 pl-6 pr-4 font-medium text-gray-900">Patient Mobile App</td>
                  <td className="bg-[#E6F7F7]/50 px-4 py-3.5 text-center text-xs font-bold text-[#0D7377]">
                    Flutter iOS + Android
                  </td>
                  <td className="px-4 py-3.5 text-center">
                    <X className="mx-auto h-4 w-4 text-red-400" />
                  </td>
                  <td className="px-4 py-3.5 text-center text-xs text-gray-600">Web portal only</td>
                  <td className="px-4 py-3.5 text-center">
                    <X className="mx-auto h-4 w-4 text-red-400" />
                  </td>
                </tr>
                <tr className="bg-white border-b border-gray-100">
                  <td className="py-3.5 pl-6 pr-4 font-medium text-gray-900">Per-User Fees</td>
                  <td className="bg-[#E6F7F7]/50 px-4 py-3.5 text-center text-xs font-bold text-emerald-600">
                    No extra fees
                  </td>
                  <td className="px-4 py-3.5 text-center">
                    <Check className="mx-auto h-4 w-4 text-emerald-600" />
                  </td>
                  <td className="px-4 py-3.5 text-center">
                    <X className="mx-auto h-4 w-4 text-red-400" />
                  </td>
                  <td className="px-4 py-3.5 text-center">
                    <X className="mx-auto h-4 w-4 text-red-400" />
                  </td>
                </tr>
                <tr className="bg-gray-50/60 border-b border-gray-100">
                  <td className="py-3.5 pl-6 pr-4 font-medium text-gray-900">Razorpay Built In</td>
                  <td className="bg-[#E6F7F7]/50 px-4 py-3.5 text-center text-xs font-bold text-[#0D7377]">
                    Native — no setup
                  </td>
                  <td className="px-4 py-3.5 text-center">
                    <X className="mx-auto h-4 w-4 text-red-400" />
                  </td>
                  <td className="px-4 py-3.5 text-center text-xs text-gray-600">Third-party plugin</td>
                  <td className="px-4 py-3.5 text-center text-xs text-gray-600">Yes</td>
                </tr>
                <tr className="bg-white">
                  <td className="py-3.5 pl-6 pr-4 font-medium text-gray-900">Offline / Self-Hosted</td>
                  <td className="bg-[#E6F7F7]/50 px-4 py-3.5 text-center text-xs font-bold text-[#0D7377]">
                    7-day JWT
                  </td>
                  <td className="px-4 py-3.5 text-center">
                    <X className="mx-auto h-4 w-4 text-red-400" />
                  </td>
                  <td className="px-4 py-3.5 text-center">
                    <X className="mx-auto h-4 w-4 text-red-400" />
                  </td>
                  <td className="px-4 py-3.5 text-center">
                    <X className="mx-auto h-4 w-4 text-red-400" />
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>
      </section>

      {/* 16. FREQUENTLY ASKED QUESTIONS (FAQ) */}
      <section id="faqs" className="bg-gray-50 py-20">
        <div className="mx-auto max-w-3xl px-6">
          <div className="mb-10 text-center">
            <p className="mb-2 text-sm font-semibold uppercase tracking-wide text-[#0D7377]">
              FAQ
            </p>
            <h2 className="text-3xl font-bold text-[#0E1F3E]">
              Frequently Asked Questions
            </h2>
          </div>

          <div className="divide-y divide-gray-200 rounded-2xl bg-white border border-gray-200 shadow-sm p-4">
            {FAQ_ITEMS.map((faq, idx) => {
              const isOpen = openFaqIndex === idx;
              return (
                <div key={idx} className="py-3">
                  <button
                    onClick={() => setOpenFaqIndex(isOpen ? null : idx)}
                    className="flex w-full items-center justify-between text-left text-base font-semibold text-gray-900 hover:text-[#0D7377] transition cursor-pointer"
                  >
                    <span>{faq.q}</span>
                    <ChevronDown
                      className={`h-5 w-5 shrink-0 text-[#0D7377] transition-transform duration-200 ${
                        isOpen ? "rotate-180" : ""
                      }`}
                    />
                  </button>
                  {isOpen && (
                    <div className="pt-3 text-sm text-gray-600 leading-relaxed">
                      {faq.a}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* 17. PRE-FOOTER CTA BANNER (Deep Teal #0D7377 with Orange Button) */}
      <section className="bg-[#0D7377] py-20 text-center text-white">
        <div className="mx-auto max-w-2xl px-6">
          <h2 className="text-3xl font-bold sm:text-4xl">
            Ready to Modernize Your Healthcare Facility?
          </h2>
          <p className="mt-4 text-lg text-white/80">
            Join hospitals and clinics across India who run on Anan HMS.
          </p>

          <div className="mt-8 flex flex-col items-center justify-center gap-4 sm:flex-row">
            <button
              onClick={() => setIsModalOpen(true)}
              className="inline-flex items-center justify-center gap-2 rounded-lg font-bold transition-colors bg-[#F39C12] text-white hover:bg-[#e67e22] px-8 py-4 text-lg shadow-lg cursor-pointer"
            >
              Book Free Demo →
            </button>
            <a
              href="https://wa.me/917383543849?text=Hi%2C%20I'd%20like%20to%20know%20more%20about%20Anan%20HMS%20for%20my%20hospital."
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center justify-center gap-2 rounded-lg font-semibold transition-colors border border-white/40 text-white hover:bg-white/10 px-8 py-4 text-lg"
            >
              <MessageCircle className="h-5 w-5" />
              Chat on WhatsApp
            </a>
          </div>
        </div>
      </section>

      {/* 18. CLEAN POSH FOOTER (Navy #0E1F3E) */}
      <footer className="bg-[#0E1F3E] text-white">
        <div className="mx-auto max-w-7xl px-6 py-16">
          <div className="grid grid-cols-2 gap-10 md:grid-cols-5">
            <div>
              <div className="flex items-center gap-2">
                <HeartPulse className="h-6 w-6 text-[#7DD3D5]" />
                <span className="text-xl font-bold">Anan HMS</span>
              </div>
              <p className="mt-3 text-sm text-white/70">
                Cloud-based hospital management software for Indian healthcare.
              </p>
            </div>

            <div>
              <p className="text-sm font-semibold uppercase tracking-wide text-white/50">Solutions</p>
              <ul className="mt-4 space-y-2">
                <li><Link href="/hospital-management-software" className="text-sm text-white/80 hover:text-[#F39C12]">Hospital HMS</Link></li>
                <li><Link href="/" className="text-sm text-white/80 hover:text-[#F39C12]">Clinic Software</Link></li>
                <li><Link href="/lab" className="text-sm text-white/80 hover:text-[#F39C12]">Lab Management</Link></li>
                <li><Link href="/ipd" className="text-sm text-white/80 hover:text-[#F39C12]">IPD & Wards</Link></li>
              </ul>
            </div>

            <div>
              <p className="text-sm font-semibold uppercase tracking-wide text-white/50">Features</p>
              <ul className="mt-4 space-y-2">
                <li><a href="#modules" className="text-sm text-white/80 hover:text-[#F39C12]">OPD Management</a></li>
                <li><a href="#modules" className="text-sm text-white/80 hover:text-[#F39C12]">IPD & Wards</a></li>
                <li><a href="#modules" className="text-sm text-white/80 hover:text-[#F39C12]">Billing & GST</a></li>
                <li><a href="#modules" className="text-sm text-white/80 hover:text-[#F39C12]">OT Scheduling</a></li>
              </ul>
            </div>

            <div>
              <p className="text-sm font-semibold uppercase tracking-wide text-white/50">Company</p>
              <ul className="mt-4 space-y-2">
                <li><Link href="/about" className="text-sm text-white/80 hover:text-[#F39C12]">About Us</Link></li>
                <li><a href="#pricing" className="text-sm text-white/80 hover:text-[#F39C12]">Pricing</a></li>
                <li><a href="mailto:raunakagrahari15@gmail.com" className="text-sm text-white/80 hover:text-[#F39C12]">Contact</a></li>
                <li><Link href="/portal" className="text-sm text-white/80 hover:text-[#F39C12]">Patient Portal</Link></li>
              </ul>
            </div>

            <div>
              <p className="text-sm font-semibold uppercase tracking-wide text-white/50">Security</p>
              <ul className="mt-4 space-y-2 text-xs text-white/70">
                <li>ABDM M1/M2/M3 Ready</li>
                <li>NABH Audit Trail</li>
                <li>AWS Mumbai Tier-4</li>
                <li>256-Bit SSL Encryption</li>
              </ul>
            </div>
          </div>

          <div className="mt-12 border-t border-white/10 pt-8 flex flex-col sm:flex-row items-center justify-between text-xs text-white/40">
            <p>© {new Date().getFullYear()} Anan HMS. All rights reserved.</p>
            <div className="flex gap-4 mt-2 sm:mt-0">
              <Link href="/login" className="hover:text-white">Doctor Login</Link>
              <Link href="/portal" className="hover:text-white">Patient Portal</Link>
            </div>
          </div>
        </div>
      </footer>

      {/* 19. DEMO BOOKING MODAL (Connected to AWS SES SMTP) */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm overflow-y-auto animate-in fade-in duration-200">
          <div className="bg-white border border-gray-200 rounded-2xl max-w-lg w-full p-6 sm:p-8 shadow-2xl relative my-8 max-h-[90vh] overflow-y-auto">
            {/* Close Button */}
            <button
              onClick={resetForm}
              className="absolute top-5 right-5 p-1.5 rounded-lg bg-gray-100 hover:bg-gray-200 text-gray-500 hover:text-gray-900 transition cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>

            {bookingSuccess ? (
              <div className="text-center py-6 space-y-4">
                <div className="w-16 h-16 rounded-full bg-emerald-100 text-emerald-600 flex items-center justify-center mx-auto">
                  <CheckCircle2 className="w-8 h-8" />
                </div>
                <h3 className="text-2xl font-bold text-[#0E1F3E]">Demo Scheduled!</h3>
                <p className="text-sm text-gray-600 max-w-sm mx-auto leading-relaxed">
                  Thank you, <strong>{formData.fullName}</strong>. A dedicated healthcare solution architect has
                  received your request for <strong>{formData.hospitalName || "your hospital"}</strong>.
                </p>

                <div className="p-4 rounded-xl bg-[#E6F7F7] border border-[#0D7377]/30 text-xs text-[#0D7377] max-w-sm mx-auto text-left space-y-1">
                  <p>
                    📅 <strong>Preferred Slot:</strong> {formData.preferredDate} at {formData.preferredTime}
                  </p>
                  <p>
                    ✉️ <strong>Confirmation Sent:</strong> Delivered to {formData.email} and our team via AWS SES.
                  </p>
                  <p>
                    💬 <strong>WhatsApp Inquiries:</strong> +91 91738 35438
                  </p>
                </div>

                <div className="pt-2">
                  <button
                    onClick={resetForm}
                    className="px-6 py-2.5 rounded-lg bg-[#0D7377] hover:bg-[#095255] text-white font-bold text-sm transition cursor-pointer"
                  >
                    Done
                  </button>
                </div>
              </div>
            ) : (
              <form onSubmit={handleBookingSubmit} className="space-y-4">
                <div>
                  <span className="px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-[#E6F7F7] text-[#0D7377] uppercase tracking-wider">
                    Book Free Demo
                  </span>
                  <h3 className="text-2xl font-bold text-[#0E1F3E] mt-1.5">
                    Schedule Anan HMS Walkthrough
                  </h3>
                  <p className="text-xs text-gray-500 mt-1">
                    See live OPD, IPD, Operation Theatre, Lab LIS, and GST billing customized for your hospital.
                  </p>
                </div>

                {errorMessage && (
                  <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-xs text-red-600 flex items-center gap-2">
                    <AlertCircle className="w-4 h-4 shrink-0" />
                    <span>{errorMessage}</span>
                  </div>
                )}

                <div className="space-y-3">
                  <div>
                    <label className="block text-xs font-semibold text-gray-700 mb-1">Your Full Name *</label>
                    <input
                      type="text"
                      required
                      placeholder="Dr. Eleanor Vance"
                      value={formData.fullName}
                      onChange={(e) => setFormData({ ...formData, fullName: e.target.value })}
                      className="w-full px-3.5 py-2.5 rounded-lg bg-gray-50 border border-gray-300 text-sm text-gray-900 placeholder-gray-400 focus:outline-none focus:border-[#0D7377] focus:bg-white"
                    />
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-semibold text-gray-700 mb-1">Work Email *</label>
                      <input
                        type="email"
                        required
                        placeholder="doctor@apexcare.com"
                        value={formData.email}
                        onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                        className="w-full px-3.5 py-2.5 rounded-lg bg-gray-50 border border-gray-300 text-sm text-gray-900 placeholder-gray-400 focus:outline-none focus:border-[#0D7377] focus:bg-white"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-gray-700 mb-1">Mobile / WhatsApp *</label>
                      <input
                        type="tel"
                        required
                        placeholder="+91 98765 43210"
                        value={formData.phone}
                        onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                        className="w-full px-3.5 py-2.5 rounded-lg bg-gray-50 border border-gray-300 text-sm text-gray-900 placeholder-gray-400 focus:outline-none focus:border-[#0D7377] focus:bg-white"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-semibold text-gray-700 mb-1">Hospital / Clinic Name</label>
                      <input
                        type="text"
                        placeholder="Apex Multispecialty Hospital"
                        value={formData.hospitalName}
                        onChange={(e) => setFormData({ ...formData, hospitalName: e.target.value })}
                        className="w-full px-3.5 py-2.5 rounded-lg bg-gray-50 border border-gray-300 text-sm text-gray-900 placeholder-gray-400 focus:outline-none focus:border-[#0D7377] focus:bg-white"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-gray-700 mb-1">City</label>
                      <input
                        type="text"
                        placeholder="Ahmedabad"
                        value={formData.city}
                        onChange={(e) => setFormData({ ...formData, city: e.target.value })}
                        className="w-full px-3.5 py-2.5 rounded-lg bg-gray-50 border border-gray-300 text-sm text-gray-900 placeholder-gray-400 focus:outline-none focus:border-[#0D7377] focus:bg-white"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-semibold text-gray-700 mb-1">Bed Capacity</label>
                      <select
                        value={formData.bedsCount}
                        onChange={(e) => setFormData({ ...formData, bedsCount: e.target.value })}
                        className="w-full px-3.5 py-2.5 rounded-lg bg-gray-50 border border-gray-300 text-sm text-gray-900 focus:outline-none focus:border-[#0D7377] focus:bg-white"
                      >
                        <option value="10 - 50 beds">10 - 50 beds</option>
                        <option value="50 - 150 beds">50 - 150 beds</option>
                        <option value="150+ beds">150+ beds</option>
                        <option value="Hospital Chain / Group">Hospital Chain / Group</option>
                      </select>
                    </div>

                    <div>
                      <label className="block text-xs font-semibold text-gray-700 mb-1">Doctor Count</label>
                      <select
                        value={formData.doctorsCount}
                        onChange={(e) => setFormData({ ...formData, doctorsCount: e.target.value })}
                        className="w-full px-3.5 py-2.5 rounded-lg bg-gray-50 border border-gray-300 text-sm text-gray-900 focus:outline-none focus:border-[#0D7377] focus:bg-white"
                      >
                        <option value="1 - 5 Doctors">1 - 5 Doctors</option>
                        <option value="6 - 15 Doctors">6 - 15 Doctors</option>
                        <option value="16 - 30 Doctors">16 - 30 Doctors</option>
                        <option value="30+ Doctors">30+ Doctors</option>
                      </select>
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-semibold text-gray-700 mb-1">Preferred Date</label>
                      <input
                        type="date"
                        value={formData.preferredDate}
                        onChange={(e) => setFormData({ ...formData, preferredDate: e.target.value })}
                        className="w-full px-3 py-2 rounded-lg bg-gray-50 border border-gray-300 text-xs text-gray-900 focus:outline-none focus:border-[#0D7377]"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-gray-700 mb-1">Time Slot</label>
                      <select
                        value={formData.preferredTime}
                        onChange={(e) => setFormData({ ...formData, preferredTime: e.target.value })}
                        className="w-full px-3 py-2 rounded-lg bg-gray-50 border border-gray-300 text-xs text-gray-900 focus:outline-none focus:border-[#0D7377]"
                      >
                        <option value="10:00 AM IST">10:00 AM IST</option>
                        <option value="11:30 AM IST">11:30 AM IST</option>
                        <option value="02:30 PM IST">02:30 PM IST</option>
                        <option value="04:00 PM IST">04:00 PM IST</option>
                      </select>
                    </div>
                  </div>

                  {/* Modules of Interest Multi-Select */}
                  <div>
                    <label className="block text-xs font-semibold text-gray-700 mb-1.5">
                      Interested Modules
                    </label>
                    <div className="grid grid-cols-2 gap-1.5 max-h-32 overflow-y-auto p-1.5 bg-gray-50 border border-gray-200 rounded-lg">
                      {MODULE_OPTIONS.map((moduleName) => {
                        const isSelected = formData.modules.includes(moduleName);
                        return (
                          <button
                            key={moduleName}
                            type="button"
                            onClick={() => handleModuleToggle(moduleName)}
                            className={`flex items-center gap-1.5 text-left px-2 py-1.5 rounded text-xs transition cursor-pointer ${
                              isSelected
                                ? "bg-[#0D7377] text-white font-medium shadow-xs"
                                : "bg-white text-gray-700 hover:bg-gray-100 border border-gray-200"
                            }`}
                          >
                            <span
                              className={`w-3.5 h-3.5 shrink-0 rounded flex items-center justify-center text-[10px] ${
                                isSelected
                                  ? "bg-white text-[#0D7377] font-bold"
                                  : "border border-gray-400"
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

                <div className="pt-2">
                  <button
                    type="submit"
                    disabled={isSubmitting}
                    className="w-full py-3 rounded-lg bg-[#F39C12] hover:bg-[#e67e22] text-white font-bold text-sm shadow-md transition flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50"
                  >
                    {isSubmitting ? (
                      <>
                        <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                        <span>Sending Request via AWS SES...</span>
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
