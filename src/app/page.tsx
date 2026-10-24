/**
 * File: src/app/page.tsx
 *
 * Purpose:
 * Flagship public landing and marketing homepage for Anan HMS.
 * Renders the clean, posh, high-converting Hospital Management Software showcase
 * modeled after Softpital, featuring signature Navy (#0E1F3E), Teal (#0D7377),
 * Mint (#E6F7F7), and Orange (#F39C12) design system with interactive floor plan
 * telemetry, real-time ROI calculations, and AWS SES demo scheduling.
 *
 * Why this file exists:
 * The root route ('/') is the primary entry point for prospective hospital executives,
 * doctors, and clinical directors visiting https://anan-hms.vercel.app. Rendering the clean,
 * posh Softpital-style interface directly at the root guarantees immediate executive conversion,
 * brand trust, and transparency without requiring visitors to navigate subpaths.
 *
 * Important:
 * - Directs all root traffic to the clean, posh Softpital hospital OS UI.
 * - Visitors can explore solutions, test ROI calculations, inspect the hospital floor plan,
 *   and schedule live demos via AWS SES SMTP.
 * - Authenticated users can seamlessly access their clinical dashboard via the navigation actions.
 *
 * Related features:
 * - Hospital Management Software subroute (/hospital-management-software)
 * - Demo booking API (/api/book-demo)
 * - Clinical workspace (/dashboard) and authentication (/login)
 */

"use client";

import React from "react";
import HospitalManagementSoftwarePage from "./hospital-management-software/page";

/**
 * Function: RootHomePage
 *
 * Why:
 * Serves as the primary public entry point and brand storefront for Anan HMS.
 *
 * Business rule:
 * Displays product solutions, interactive department floor plan, ROI calculator,
 * NABH/ABDM compliance badges, pricing tiers, and demo request pipeline. Authenticated
 * sessions receive a seamless 1-click return to their clinical workspace.
 *
 * Important / Constraints:
 * - Must present the clean, posh Softpital UI aesthetic immediately upon visiting the root domain.
 * - Zero per-user pricing transparency (Rs.4,999/mo Starter, Rs.7,999/mo Pro).
 *
 * Side effects / Dependencies:
 * - Dispatches transactional confirmation emails via AWS SES on demo request submission.
 */
export default function RootHomePage() {
  return <HospitalManagementSoftwarePage />;
}
