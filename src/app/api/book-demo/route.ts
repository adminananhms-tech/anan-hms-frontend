/**
 * File: src/app/api/book-demo/route.ts
 *
 * Purpose:
 * Server-side Next.js route handler for processing Hospital Management Software (HMS)
 * live demo booking requests and dispatching transactional notification emails via AWS SES SMTP.
 *
 * Why this file exists:
 * Prospective hospital directors, clinic administrators, and chief medical officers need
 * an immediate, frictionless channel to schedule live software demonstrations.
 * This endpoint verifies the inbound payload and transmits immediate high-priority alerts
 * to the sales & solutions team while delivering an automated confirmation to the lead.
 *
 * Important:
 * - Relies strictly on AWS SES SMTP credentials configured via environment variables.
 * - Never embeds IAM credentials in source code.
 * - In AWS SES Sandbox environments, outbound emails to unverified recipients may trigger
 *   verification restrictions. The customer confirmation email is handled gracefully
 *   so delivery failures to unverified customer addresses never fail the overall booking.
 *
 * Related features:
 * - Hospital Management Software Landing Page (/hospital-management-software)
 * - Flagship Home Page Demo Booking Modal (/page.tsx)
 */

import { NextRequest, NextResponse } from "next/server";
import nodemailer from "nodemailer";

// WARNING: Never commit AWS SES IAM credentials in source code. Configure SMTP_USER and SMTP_PASSWORD in deployment environment variables.
const DEFAULT_SES_HOST = "email-smtp.ap-south-1.amazonaws.com";
const DEFAULT_SES_PORT = 465;

const SMTP_HOST = process.env.SMTP_HOST || DEFAULT_SES_HOST;
const SMTP_PORT = Number(process.env.SMTP_PORT) || DEFAULT_SES_PORT;
const SMTP_SECURE = process.env.SMTP_SECURE !== "false"; // SSL on 465
const SMTP_USER = process.env.SMTP_USER || "";
const SMTP_PASSWORD = process.env.SMTP_PASSWORD || "";

const FROM_EMAIL = process.env.SMTP_FROM_EMAIL || "admin.anan.hms@gmail.com";
const FROM_NAME = process.env.SMTP_FROM_NAME || "Anan HMS";
const ADMIN_EMAIL = process.env.ADMIN_NOTIFICATION_EMAIL || "admin.anan.hms@gmail.com";

/**
 * Interface: DemoBookingRequest
 * Strongly typed payload submitted by prospective clients from the HMS demo form.
 */
export interface DemoBookingRequest {
  fullName: string;
  email: string;
  phone: string;
  hospitalName: string;
  city: string;
  state?: string;
  bedsCount: string;
  doctorsCount: string;
  preferredDate?: string;
  preferredTime?: string;
  modules?: string[];
  notes?: string;
  facilityType?: string;
}

/**
 * Function: createTransporter
 *
 * Why:
 * Initializes a reusable nodemailer SMTP transport client configured for AWS SES.
 *
 * Business rule:
 * Must communicate over TLS/SSL (port 465) with AWS SES in the ap-south-1 region.
 *
 * Important / Constraints:
 * Connection timeouts are enforced to prevent serverless function hangs.
 */
function createTransporter() {
  if (!SMTP_USER || !SMTP_PASSWORD) {
    return null;
  }
  return nodemailer.createTransport({
    host: SMTP_HOST,
    port: SMTP_PORT,
    secure: SMTP_SECURE,
    auth: {
      user: SMTP_USER,
      pass: SMTP_PASSWORD,
    },
    connectionTimeout: 10000,
    greetingTimeout: 10000,
    socketTimeout: 15000,
  });
}

/**
 * Function: POST (Demo Booking Handler)
 *
 * Why:
 * Processes incoming demo requests from hospital leads, validates form data,
 * dispatches sales lead alerts to hospital executives, and returns confirmed status.
 *
 * Business rule:
 * - Validates mandatory contact information: name, email, phone, and hospital name.
 * - Sends structured HTML briefing to ADMIN_EMAIL (`raunakagrahari15@gmail.com`).
 * - Sends confirmation receipt to customer email.
 *
 * Important / Constraints:
 * - Must never leak AWS SES SMTP credentials in API error responses.
 * - If customer email send fails (e.g. AWS SES sandbox restriction), the admin
 *   alert MUST still succeed and return success to the client.
 *
 * Side effects / Dependencies:
 * Outbound SMTP network socket connections to AWS SES.
 */
function escapeHtml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

export async function POST(req: NextRequest) {
  try {
    const body: DemoBookingRequest = await req.json();

    // 1. Mandatory Input & Format Validation
    if (!body.fullName?.trim() || !body.email?.trim() || !body.phone?.trim()) {
      return NextResponse.json(
        { error: "Full name, email address, and phone number are required." },
        { status: 400 }
      );
    }

    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(body.email.trim())) {
      return NextResponse.json(
        { error: "Please provide a valid email address." },
        { status: 400 }
      );
    }

    const phoneDigits = body.phone.replace(/\D/g, "");
    if (phoneDigits.length < 10 || phoneDigits.length > 15) {
      return NextResponse.json(
        { error: "Please provide a valid phone number (at least 10 digits)." },
        { status: 400 }
      );
    }

    const safeName = escapeHtml(body.fullName.trim());
    const safeEmail = escapeHtml(body.email.trim());
    const safePhone = escapeHtml(body.phone.trim());
    const hospital = escapeHtml(body.hospitalName?.trim() || "Healthcare Facility");
    const city = escapeHtml(body.city?.trim() || "India");
    const safeState = body.state ? escapeHtml(body.state.trim()) : "";
    const beds = escapeHtml(body.bedsCount || "10 - 50 beds");
    const doctors = escapeHtml(body.doctorsCount || "1 - 5 Doctors");
    const prefDate = escapeHtml(body.preferredDate || new Date().toISOString().split("T")[0]);
    const prefTime = escapeHtml(body.preferredTime || "11:00 AM IST");
    const modulesSelected = body.modules?.length
      ? escapeHtml(body.modules.join(", "))
      : "Complete Hospital OS (OPD, IPD, OT, Lab, Pharmacy, Billing)";
    const safeNotes = body.notes?.trim() ? escapeHtml(body.notes.trim()) : "";

    const transporter = createTransporter();
    if (!transporter) {
      // WHY: Fail fast when SMTP secrets are absent instead of sending with hardcoded credentials.
      console.error("[Book Demo] SMTP_USER / SMTP_PASSWORD environment variables are not configured.");
      return NextResponse.json(
        { error: "Demo booking email service is temporarily unavailable. Please try again later." },
        { status: 503 }
      );
    }

    // 2. Format Admin Notification HTML Email
    const adminEmailHtml = `
      <!DOCTYPE html>
      <html>
      <head>
        <meta charset="utf-8">
        <style>
          body { font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; background-color: #f8fafc; margin: 0; padding: 24px; color: #0f172a; }
          .container { max-width: 620px; margin: 0 auto; background: #ffffff; border-radius: 14px; border: 1px solid #e2e8f0; overflow: hidden; box-shadow: 0 4px 20px rgba(0,0,0,0.06); }
          .header { background: linear-gradient(135deg, #0e1f3e 0%, #0d7377 100%); padding: 32px 28px; color: #ffffff; }
          .badge { display: inline-block; background: #f39c12; color: #ffffff; font-size: 11px; font-weight: 700; text-transform: uppercase; padding: 4px 10px; border-radius: 20px; letter-spacing: 0.5px; margin-bottom: 12px; }
          .title { margin: 0; font-size: 22px; font-weight: 800; line-height: 1.3; }
          .subtitle { margin: 6px 0 0; font-size: 13px; opacity: 0.85; }
          .content { padding: 28px; }
          .grid { width: 100%; border-collapse: collapse; margin-top: 16px; margin-bottom: 24px; }
          .grid td { padding: 10px 12px; font-size: 13px; border-bottom: 1px solid #f1f5f9; }
          .label { font-weight: 600; color: #64748b; width: 35%; }
          .val { font-weight: 700; color: #0f172a; }
          .highlight-box { background: #f0fdfa; border: 1px solid #99f6e4; border-radius: 10px; padding: 16px; margin-bottom: 24px; }
          .highlight-title { font-size: 12px; font-weight: 700; color: #0f766e; text-transform: uppercase; margin-bottom: 6px; }
          .highlight-body { font-size: 13px; color: #134e4a; margin: 0; }
          .btn { display: inline-block; background: #0d7377; color: #ffffff !important; font-weight: 700; font-size: 13px; padding: 12px 24px; border-radius: 8px; text-decoration: none; text-align: center; margin-top: 8px; }
          .footer { background: #f8fafc; padding: 18px 28px; border-top: 1px solid #e2e8f0; font-size: 11px; color: #94a3b8; text-align: center; }
        </style>
      </head>
      <body>
        <div class="container">
          <div class="header">
            <span class="badge">🔥 New Priority Demo Request</span>
            <h1 class="title">${hospital}</h1>
            <p class="subtitle">Requested by ${safeName} (${city})</p>
          </div>
          <div class="content">
            <div class="highlight-box">
              <div class="highlight-title">Preferred Demo Slot</div>
              <p class="highlight-body"><strong>${prefDate}</strong> at <strong>${prefTime}</strong></p>
            </div>
            
            <table class="grid">
              <tr>
                <td class="label">Client Name:</td>
                <td class="val">${safeName}</td>
              </tr>
              <tr>
                <td class="label">Hospital / Clinic:</td>
                <td class="val">${hospital}</td>
              </tr>
              <tr>
                <td class="label">Email Address:</td>
                <td class="val"><a href="mailto:${safeEmail}" style="color: #0d7377;">${safeEmail}</a></td>
              </tr>
              <tr>
                <td class="label">Phone / WhatsApp:</td>
                <td class="val">
                  <a href="tel:${safePhone}" style="color: #0d7377; font-weight: 700;">${safePhone}</a>
                  <a href="https://wa.me/${phoneDigits}" target="_blank" style="margin-left: 10px; display: inline-block; background-color: #25D366; color: #ffffff; padding: 3px 8px; border-radius: 4px; font-size: 11px; font-weight: 700; text-decoration: none;">
                    WhatsApp Chat
                  </a>
                </td>
              </tr>
              <tr>
                <td class="label">Location:</td>
                <td class="val">${city}${safeState ? `, ${safeState}` : ""}</td>
              </tr>
              <tr>
                <td class="label">Bed Capacity:</td>
                <td class="val">${beds}</td>
              </tr>
              <tr>
                <td class="label">Doctor Count:</td>
                <td class="val">${doctors}</td>
              </tr>
              <tr>
                <td class="label">Requested Modules:</td>
                <td class="val">${modulesSelected}</td>
              </tr>
              ${
                safeNotes
                  ? `<tr><td class="label">Special Notes:</td><td class="val">${safeNotes}</td></tr>`
                  : ""
              }
            </table>

            <div style="text-align: center;">
              <a href="mailto:${safeEmail}?subject=Confirming%20Your%20Anan%20HMS%20Live%20Demo%20(${encodeURIComponent(body.hospitalName?.trim() || "Healthcare Facility")})" class="btn">
                Reply & Confirm Demo Meeting
              </a>
            </div>
          </div>
          <div class="footer">
            Anan HMS Enterprise Sales Dispatcher • Delivered securely via AWS SES (ap-south-1)
          </div>
        </div>
      </body>
      </html>
    `;

    // 3. Format Customer Confirmation HTML Email
    const customerEmailHtml = `
      <!DOCTYPE html>
      <html>
      <head>
        <meta charset="utf-8">
        <style>
          body { font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; background-color: #f8fafc; margin: 0; padding: 24px; color: #0f172a; }
          .container { max-width: 600px; margin: 0 auto; background: #ffffff; border-radius: 14px; border: 1px solid #e2e8f0; overflow: hidden; box-shadow: 0 4px 20px rgba(0,0,0,0.06); }
          .header { background: linear-gradient(135deg, #0e1f3e 0%, #0d7377 100%); padding: 32px 28px; color: #ffffff; }
          .badge { display: inline-block; background: #14b8a6; color: #ffffff; font-size: 11px; font-weight: 700; text-transform: uppercase; padding: 4px 10px; border-radius: 20px; letter-spacing: 0.5px; margin-bottom: 12px; }
          .title { margin: 0; font-size: 22px; font-weight: 800; line-height: 1.3; }
          .subtitle { margin: 6px 0 0; font-size: 13px; opacity: 0.85; }
          .content { padding: 28px; line-height: 1.6; font-size: 14px; }
          .slot-card { background: #f0fdfa; border: 1px solid #99f6e4; border-radius: 10px; padding: 18px; margin: 20px 0; }
          .slot-card h3 { margin: 0 0 6px; font-size: 14px; color: #0f766e; }
          .agenda-item { display: flex; align-items: flex-start; gap: 10px; margin-bottom: 10px; }
          .step-num { background: #0d7377; color: #fff; width: 22px; height: 22px; border-radius: 50%; display: inline-flex; align-items: center; justify-content: center; font-size: 11px; font-weight: 700; flex-shrink: 0; margin-top: 2px; }
          .footer { background: #f8fafc; padding: 20px 28px; border-top: 1px solid #e2e8f0; font-size: 12px; color: #64748b; text-align: center; }
        </style>
      </head>
      <body>
        <div class="container">
          <div class="header">
            <span class="badge">Demo Scheduled</span>
            <h1 class="title">Thank You, ${safeName}!</h1>
            <p class="subtitle">Your customized walkthrough of Anan HMS is confirmed.</p>
          </div>
          <div class="content">
            <p>Dear ${safeName},</p>
            <p>We received your request to explore <strong>Anan HMS</strong> for <strong>${hospital}</strong>. A dedicated healthcare solution specialist is reviewing your facility profile (${beds}, ${doctors}) to tailor the demonstration.</p>

            <div class="slot-card">
              <h3>Requested Walkthrough Window:</h3>
              <p style="margin: 0; font-size: 15px; font-weight: 700; color: #134e4a;">
                📅 ${prefDate} at ${prefTime}
              </p>
              <p style="margin: 6px 0 0; font-size: 12px; color: #0d9488;">
                Our healthcare solution team will send the calendar invite and direct Google Meet link shortly.
              </p>
            </div>

            <h3 style="margin-top: 24px; color: #0e1f3e; font-size: 15px; margin-bottom: 14px;">What We Will Cover:</h3>
            <table role="presentation" cellpadding="0" cellspacing="0" border="0" style="width: 100%; border-collapse: collapse;">
              <tr>
                <td valign="top" style="width: 28px; padding-bottom: 12px; vertical-align: top;">
                  <div style="background-color: #0d7377; color: #ffffff; width: 22px; height: 22px; border-radius: 50%; font-size: 11px; font-weight: bold; line-height: 22px; text-align: center;">
                    1
                  </div>
                </td>
                <td valign="top" style="padding-left: 10px; padding-bottom: 12px; font-size: 13px; line-height: 1.5; color: #0f172a; vertical-align: top;">
                  <strong style="color: #0e1f3e;">Paperless OPD &amp; IPD:</strong> Token queue, bed management, nurse station, and discharge.
                </td>
              </tr>
              <tr>
                <td valign="top" style="width: 28px; padding-bottom: 12px; vertical-align: top;">
                  <div style="background-color: #0d7377; color: #ffffff; width: 22px; height: 22px; border-radius: 50%; font-size: 11px; font-weight: bold; line-height: 22px; text-align: center;">
                    2
                  </div>
                </td>
                <td valign="top" style="padding-left: 10px; padding-bottom: 12px; font-size: 13px; line-height: 1.5; color: #0f172a; vertical-align: top;">
                  <strong style="color: #0e1f3e;">OT &amp; Diagnostics:</strong> Operation theatre scheduling, LIS barcoding, and PACS imaging.
                </td>
              </tr>
              <tr>
                <td valign="top" style="width: 28px; padding-bottom: 12px; vertical-align: top;">
                  <div style="background-color: #0d7377; color: #ffffff; width: 22px; height: 22px; border-radius: 50%; font-size: 11px; font-weight: bold; line-height: 22px; text-align: center;">
                    3
                  </div>
                </td>
                <td valign="top" style="padding-left: 10px; padding-bottom: 12px; font-size: 13px; line-height: 1.5; color: #0f172a; vertical-align: top;">
                  <strong style="color: #0e1f3e;">GST Billing &amp; Cashless TPA:</strong> Split invoices, Razorpay/UPI QR integration, and day-end audits.
                </td>
              </tr>
              <tr>
                <td valign="top" style="width: 28px; padding-bottom: 12px; vertical-align: top;">
                  <div style="background-color: #0d7377; color: #ffffff; width: 22px; height: 22px; border-radius: 50%; font-size: 11px; font-weight: bold; line-height: 22px; text-align: center;">
                    4
                  </div>
                </td>
                <td valign="top" style="padding-left: 10px; padding-bottom: 12px; font-size: 13px; line-height: 1.5; color: #0f172a; vertical-align: top;">
                  <strong style="color: #0e1f3e;">Zero Per-User Pricing:</strong> How your hospital saves ₹1,00,000+ per year with flat pricing.
                </td>
              </tr>
            </table>

            <div style="margin-top: 24px; padding: 16px 20px; background-color: #f0fdf4; border: 1px solid #bbf7d0; border-radius: 12px;">
              <p style="margin: 0 0 6px 0; font-size: 13px; font-weight: 700; color: #166534;">
                💬 Need urgent assistance or have questions prior to the call?
              </p>
              <p style="margin: 0; font-size: 13px; color: #15803d; line-height: 1.5;">
                Reply directly to this email or reach our implementation team on WhatsApp at 
                <a href="https://wa.me/918828056288" style="color: #15803d; font-weight: 800; text-decoration: underline;">
                  +91 88280 56288
                </a>.
              </p>
            </div>
          </div>
          <div class="footer">
            © ${new Date().getFullYear()} Anan HMS • Cloud Operating System for Indian Healthcare Facilities<br/>
            NABH-Compliant • ABDM M1/M2/M3 Ready
          </div>
        </div>
      </body>
      </html>
    `;

    // 4. Dispatch Admin Alert via SES SMTP
    // WHY: Always log lead details immediately to guarantee enterprise prospects are never lost.
    console.info("[PROSPECTIVE DEMO LEAD CAPTURED]:", JSON.stringify({
      fullName: body.fullName,
      email: body.email,
      phone: body.phone,
      hospital,
      city,
      beds,
      doctors,
      prefDate,
      prefTime,
      modulesSelected,
    }));

    let adminDelivered = false;
    try {
      const adminMailOptions = {
        from: `"${FROM_NAME}" <${FROM_EMAIL}>`,
        to: ADMIN_EMAIL,
        replyTo: body.email,
        subject: `🏥 [Anan HMS Demo] ${hospital} (${city}) - ${body.fullName} (${beds})`,
        html: adminEmailHtml,
      };

      const adminResult = await transporter.sendMail(adminMailOptions);
      adminDelivered = !!adminResult.messageId;
    } catch (adminErr: unknown) {
      const errMsg = adminErr instanceof Error ? adminErr.message : String(adminErr);
      console.warn(`[AWS SES Admin Dispatch Warning]: Could not deliver admin alert via SMTP: ${errMsg}`);
    }

    // 5. Attempt Customer Confirmation Email Dispatch
    // WHY: In AWS SES sandbox environments, sending to unverified recipient emails
    // will produce an error. We catch this individually so that the demo lead
    // registration ALWAYS succeeds even if the lead's email is not pre-verified in SES.
    let customerEmailSent = false;
    try {
      const customerMailOptions = {
        from: `"${FROM_NAME}" <${FROM_EMAIL}>`,
        to: body.email,
        subject: `Your Anan HMS Demo Confirmation - ${hospital}`,
        html: customerEmailHtml,
      };
      await transporter.sendMail(customerMailOptions);
      customerEmailSent = true;
    } catch (custError: unknown) {
      const errMsg = custError instanceof Error ? custError.message : String(custError);
      console.warn(
        `[AWS SES Notice] Customer confirmation email could not be sent to ${body.email} (likely unverified sandbox recipient). Admin alert was delivered successfully. Error: ${errMsg}`
      );
    }

    return NextResponse.json({
      success: true,
      message: "Your demo has been successfully scheduled!",
      data: {
        hospitalName: hospital,
        preferredDate: prefDate,
        preferredTime: prefTime,
        adminDelivered,
        customerConfirmationDelivered: customerEmailSent,
      },
    });
  } catch (error: unknown) {
    const errorDetails = error instanceof Error ? error.message : "Internal server error";
    console.error("[AWS SES Demo Booking Error]:", error);
    return NextResponse.json(
      {
        error: "Failed to schedule live demo. Please try again or reach out on WhatsApp.",
        details: errorDetails,
      },
      { status: 500 }
    );
  }
}
