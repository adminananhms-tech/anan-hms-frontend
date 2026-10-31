/**
 * File: appointments.test.tsx
 *
 * Purpose:
 * Unit and integration tests for the Appointment Scheduler page in Next.js frontend.
 *
 * Why this file exists:
 * Ensures patient encounter reasons, visit purpose categories, free follow-up badges, slot availability
 * grid selection, and booking dispatch payloads conform to clinic policy.
 *
 * Important:
 * - Must test reason mapping to encounter types (e.g. FOLLOW_UP_POST_TX -> FOLLOW_UP).
 * - Verifies free follow-up badge rendering when isFreeFollowUp = true.
 * - Adheres to React testing-library async act(...) conventions.
 *
 * Related features:
 * AppointmentsPage, AppointmentsService, VisitReasonCode, 7-Day Free Follow-Up Policy.
 */

import React from "react";
import { render, screen, waitFor, fireEvent, act } from "@testing-library/react";
import "@testing-library/jest-dom";
import AppointmentsPage from "../src/app/appointments/page";
import { useAuth } from "@/context/AuthContext";
import { api } from "@/services/api-client";
import { UserRole } from "@clinic-management/types";

// Mock next/navigation
jest.mock("next/navigation", () => ({
  useRouter: () => ({
    push: jest.fn(),
  }),
}));

// Mock AuthContext
jest.mock("@/context/AuthContext", () => ({
  useAuth: jest.fn(),
}));

// Mock ProtectedRoute
jest.mock("@/components/common/ProtectedRoute", () => ({
  ProtectedRoute: ({ children }: { children: React.ReactNode }) => <>{children}</>,
}));

// Mock API client
jest.mock("@/services/api-client", () => ({
  api: {
    get: jest.fn(),
    post: jest.fn(),
    patch: jest.fn(),
  },
}));

describe("AppointmentsPage", () => {
  const mockDoctorList = [
    { id: "doc-1", firstName: "Marcus", lastName: "Vance", role: "DOCTOR" },
  ];

  const mockPatientList = [
    { id: "p-1", firstName: "Rahul", lastName: "Sharma", patientCode: "PAT-1001", phone: "9876543210" },
    { id: "p-2", firstName: "Anita", lastName: "Desai", patientCode: "PAT-1002", phone: "9876543211" },
  ];

  const mockAppointmentsList = [
    {
      id: "apt-1",
      patientId: "p-1",
      doctorId: "doc-1",
      appointmentDate: "2026-11-02T10:00:00.000Z",
      duration: 30,
      status: "CONFIRMED",
      queueStatus: "SCHEDULED",
      visitReason: "CHECKUP_GENERAL",
      type: "ROUTINE_CHECKUP",
      patient: { id: "p-1", firstName: "Rahul", lastName: "Sharma", patientCode: "PAT-1001", phone: "9876543210" },
      doctor: { id: "doc-1", firstName: "Marcus", lastName: "Vance" },
    },
    {
      id: "apt-2",
      patientId: "p-2",
      doctorId: "doc-1",
      appointmentDate: "2026-11-02T11:00:00.000Z",
      duration: 20,
      status: "PENDING",
      queueStatus: "SCHEDULED",
      visitReason: "FOLLOW_UP_POST_TX",
      type: "FOLLOW_UP",
      isFreeFollowUp: true,
      patient: { id: "p-2", firstName: "Anita", lastName: "Desai", patientCode: "PAT-1002", phone: "9876543211" },
      doctor: { id: "doc-1", firstName: "Marcus", lastName: "Vance" },
    },
    {
      id: "apt-3",
      patientId: "p-3",
      doctorId: "doc-1",
      appointmentDate: "2026-11-02T12:00:00.000Z",
      duration: 30,
      status: "CONFIRMED",
      queueStatus: "SCHEDULED",
      visitReason: "EMERGENCY_TRIAGE",
      type: "EMERGENCY_TRIAGE",
      patient: { id: "p-3", firstName: "Vikram", lastName: "Singh", patientCode: "PAT-1003", phone: "9876543212" },
      doctor: { id: "doc-1", firstName: "Marcus", lastName: "Vance" },
    },
    {
      id: "apt-4",
      patientId: "p-4",
      doctorId: "doc-1",
      appointmentDate: "2026-11-02T14:00:00.000Z",
      duration: 15,
      status: "CONFIRMED",
      queueStatus: "SCHEDULED",
      visitReason: "LAB_REPORT_REVIEW",
      type: "DIAGNOSTIC_REVIEW",
      patient: { id: "p-4", firstName: "Priya", lastName: "Kapoor", patientCode: "PAT-1004", phone: "9876543213" },
      doctor: { id: "doc-1", firstName: "Marcus", lastName: "Vance" },
    },
    {
      id: "apt-5",
      patientId: "p-5",
      doctorId: "doc-1",
      appointmentDate: "2026-11-02T15:00:00.000Z",
      duration: 20,
      status: "CONFIRMED",
      queueStatus: "SCHEDULED",
      visitReason: "CHECKUP_WELLNESS",
      type: "ROUTINE_CHECKUP",
      patient: { id: "p-5", firstName: "Karan", lastName: "Johar", patientCode: "PAT-1005", phone: "9876543214" },
      doctor: { id: "doc-1", firstName: "Marcus", lastName: "Vance" },
    },
    {
      id: "apt-6",
      patientId: "p-6",
      doctorId: "doc-1",
      appointmentDate: "2026-11-02T16:00:00.000Z",
      duration: 15,
      status: "CONFIRMED",
      queueStatus: "SCHEDULED",
      visitReason: "PROCEDURE_INJECTION",
      type: "PROCEDURE_SERVICE",
      patient: { id: "p-6", firstName: "Deepa", lastName: "Mehta", patientCode: "PAT-1006", phone: "9876543215" },
      doctor: { id: "doc-1", firstName: "Marcus", lastName: "Vance" },
    },
    {
      id: "apt-7",
      patientId: "p-7",
      doctorId: "doc-1",
      appointmentDate: "2026-11-02T17:00:00.000Z",
      duration: 45,
      status: "CONFIRMED",
      queueStatus: "SCHEDULED",
      visitReason: "SECOND_OPINION",
      type: "NEW_CONSULTATION",
      patient: { id: "p-7", firstName: "Zoya", lastName: "Akhtar", patientCode: "PAT-1007", phone: "9876543216" },
      doctor: { id: "doc-1", firstName: "Marcus", lastName: "Vance" },
    },
    {
      id: "apt-8",
      patientId: "p-1",
      doctorId: "doc-1",
      appointmentDate: "2026-11-01T10:00:00.000Z",
      duration: 15,
      status: "COMPLETED",
      queueStatus: "COMPLETED",
      visitReason: "CHECKUP_GENERAL",
      type: "ROUTINE_CHECKUP",
      patient: { id: "p-1", firstName: "Rahul", lastName: "Sharma", patientCode: "PAT-1001", phone: "9876543210" },
      doctor: { id: "doc-1", firstName: "Marcus", lastName: "Vance" },
    },
    {
      id: "apt-9",
      patientId: "p-2",
      doctorId: "doc-1",
      appointmentDate: "2026-11-01T11:00:00.000Z",
      duration: 15,
      status: "CANCELLED",
      queueStatus: "CANCELLED",
      visitReason: "CHECKUP_GENERAL",
      type: "ROUTINE_CHECKUP",
      patient: { id: "p-2", firstName: "Anita", lastName: "Desai", patientCode: "PAT-1002", phone: "9876543211" },
      doctor: { id: "doc-1", firstName: "Marcus", lastName: "Vance" },
    },
    {
      id: "apt-10",
      patientId: "p-3",
      doctorId: "doc-1",
      appointmentDate: "2026-11-01T12:00:00.000Z",
      duration: 15,
      status: "NO_SHOW",
      queueStatus: "NO_SHOW",
      visitReason: "CHECKUP_GENERAL",
      type: "ROUTINE_CHECKUP",
      patient: { id: "p-3", firstName: "Vikram", lastName: "Singh", patientCode: "PAT-1003", phone: "9876543212" },
      doctor: { id: "doc-1", firstName: "Marcus", lastName: "Vance" },
    },
    {
      id: "apt-11",
      patientId: "p-4",
      doctorId: "doc-1",
      appointmentDate: "2026-11-01T14:00:00.000Z",
      duration: 15,
      status: "UNKNOWN_CUSTOM",
      queueStatus: "UNKNOWN_CUSTOM",
      visitReason: "CHECKUP_GENERAL",
      type: "ROUTINE_CHECKUP",
      patient: { id: "p-4", firstName: "Priya", lastName: "Kapoor", patientCode: "PAT-1004", phone: "9876543213" },
      doctor: { id: "doc-1", firstName: "Marcus", lastName: "Vance" },
    },
  ];

  beforeEach(() => {
    jest.clearAllMocks();
    (useAuth as jest.Mock).mockReturnValue({
      isAuthenticated: true,
      isLoading: false,
      accessToken: "mock-jwt-token",
      user: {
        id: "doc-1",
        email: "doctor@apexcare.com",
        firstName: "Marcus",
        lastName: "Vance",
        role: UserRole.DOCTOR,
        clinicId: "clinic-ac",
      },
      clinic: { id: "clinic-ac", name: "Apex Care Clinic" },
      role: UserRole.DOCTOR,
      permissions: ["appointments:read", "appointments:create", "appointments:update"],
      scopes: {},
      error: null,
      login: jest.fn(),
      registerClinic: jest.fn(),
      logout: jest.fn(),
      hasPermission: jest.fn().mockReturnValue(true),
      getPermissionScope: jest.fn().mockReturnValue("CLINIC"),
      refreshPermissions: jest.fn(),
      clearError: jest.fn(),
    });

    (api.get as jest.Mock).mockImplementation((url: string) => {
      if (url === "appointments") {
        return Promise.resolve({ data: mockAppointmentsList });
      }
      if (url === "patients") {
        return Promise.resolve({ data: mockPatientList });
      }
      if (url === "users") {
        return Promise.resolve({ data: mockDoctorList });
      }
      if (url === "appointments/availability") {
        return Promise.resolve({
          data: [
            { time: "10:00", available: true },
            { time: "10:30", available: true },
            { time: "11:00", available: false },
          ],
        });
      }
      return Promise.resolve({ data: [] });
    });

    (api.post as jest.Mock).mockResolvedValue({
      data: { id: "new-apt-id", status: "CONFIRMED" },
    });

    (api.patch as jest.Mock).mockResolvedValue({
      data: { success: true },
    });
  });

  it("renders page header and book appointment action button", async () => {
    await act(async () => {
      render(<AppointmentsPage />);
    });

    expect(screen.getByText(/Appointment Scheduler/i)).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /Book Appointment/i })).toBeInTheDocument();
  });

  it("renders patient appointments and visit reason badges", async () => {
    await act(async () => {
      render(<AppointmentsPage />);
    });

    await waitFor(() => {
      // Patient names
      expect(screen.getAllByText(/Rahul Sharma/i).length).toBeGreaterThanOrEqual(1);
      expect(screen.getAllByText(/Anita Desai/i).length).toBeGreaterThanOrEqual(1);
      expect(screen.getAllByText(/Vikram Singh/i).length).toBeGreaterThanOrEqual(1);
      expect(screen.getAllByText(/Priya Kapoor/i).length).toBeGreaterThanOrEqual(1);

      // Visit reason badges
      expect(screen.getAllByText(/🔄 Follow-Up/i).length).toBeGreaterThanOrEqual(1);
      expect(screen.getAllByText(/\(Free\)/i).length).toBeGreaterThanOrEqual(1);
      expect(screen.getAllByText(/🚨 Emergency/i).length).toBeGreaterThanOrEqual(1);
      expect(screen.getAllByText(/🧪 Lab Review/i).length).toBeGreaterThanOrEqual(1);
      expect(screen.getAllByText(/🩺 General Checkup/i).length).toBeGreaterThanOrEqual(1);
      expect(screen.getAllByText(/✨ Wellness/i).length).toBeGreaterThanOrEqual(1);
      expect(screen.getAllByText(/💉 Vaccine \/ Proc/i).length).toBeGreaterThanOrEqual(1);
      expect(screen.getAllByText(/👨‍⚕️ Second Opinion/i).length).toBeGreaterThanOrEqual(1);
    });
  });

  it("opens modal, selects patient, date, slot, visit reason, and books appointment", async () => {
    await act(async () => {
      render(<AppointmentsPage />);
    });

    // Open booking modal
    const bookBtn = screen.getByRole("button", { name: /Book Appointment/i });
    await act(async () => {
      fireEvent.click(bookBtn);
    });

    await waitFor(() => {
      expect(screen.getByText(/Book Medical Visit/i)).toBeInTheDocument();
      expect(screen.getByText(/Why Patient Came \(Visit Reason\)/i)).toBeInTheDocument();
    });

    // Select patient
    const selects = screen.getAllByRole("combobox");
    const patientDropdown = selects.find((s) => s.innerHTML.includes("Select Registered Patient"));
    expect(patientDropdown).toBeDefined();
    if (patientDropdown) {
      await act(async () => {
        fireEvent.change(patientDropdown, { target: { value: "p-2" } });
      });
    }

    // Select date
    const dateInputs = document.querySelectorAll('input[type="date"]');
    const modalDateInput = dateInputs[dateInputs.length - 1];
    expect(modalDateInput).toBeDefined();
    if (modalDateInput) {
      await act(async () => {
        fireEvent.change(modalDateInput, { target: { value: "2026-11-05" } });
      });
    }

    // Wait for slot loading and click slot 10:00
    await waitFor(() => {
      expect(screen.getByRole("button", { name: "10:00" })).toBeInTheDocument();
    });
    const slotBtn = screen.getByRole("button", { name: "10:00" });
    await act(async () => {
      fireEvent.click(slotBtn);
    });

    // Select visit reason: FOLLOW_UP_POST_TX
    const reasonDropdown = selects.find((s) => s.innerHTML.includes("Follow-Up Consultation"));
    expect(reasonDropdown).toBeDefined();
    if (reasonDropdown) {
      await act(async () => {
        fireEvent.change(reasonDropdown, { target: { value: "FOLLOW_UP_POST_TX" } });
      });
    }

    // Fill notes / chief complaint
    const notesInput = screen.getByPlaceholderText(/Provide reason for visit or clinical notes\.\.\./i);
    await act(async () => {
      fireEvent.change(notesInput, { target: { value: "Follow-up for chronic knee pain" } });
    });

    // Submit booking via form submission
    const form = document.getElementById("appointment-booking-form");
    expect(form).not.toBeNull();
    if (form) {
      await act(async () => {
        fireEvent.submit(form);
      });
    }

    await waitFor(() => {
      expect(api.post).toHaveBeenCalledWith("appointments", {
        patientId: "p-2",
        doctorId: "doc-1",
        appointmentDate: "2026-11-05T10:00:00.000Z",
        type: "FOLLOW_UP",
        visitType: "FOLLOW_UP",
        visitReason: "FOLLOW_UP_POST_TX",
        chiefComplaint: "Follow-up for chronic knee pain",
        duration: 15,
        notes: "Follow-up for chronic knee pain",
      });
    });
  });

  it("handles appointment lifecycle actions (Confirm, Complete, Cancel, No-Show)", async () => {
    await act(async () => {
      render(<AppointmentsPage />);
    });

    await waitFor(() => {
      expect(screen.getByRole("button", { name: "Confirm" })).toBeInTheDocument();
      expect(screen.getAllByRole("button", { name: "Complete" }).length).toBeGreaterThanOrEqual(1);
    });

    // 1. Confirm pending appointment
    const confirmBtn = screen.getByRole("button", { name: "Confirm" });
    await act(async () => {
      fireEvent.click(confirmBtn);
    });
    expect(api.patch).toHaveBeenCalledWith(
      expect.stringMatching(/^appointments\/apt-/),
      { status: "CONFIRMED" }
    );

    // 2. Complete confirmed appointment
    const completeBtns = screen.getAllByRole("button", { name: "Complete" });
    await act(async () => {
      fireEvent.click(completeBtns[0]);
    });
    expect(api.patch).toHaveBeenCalledWith(
      expect.stringMatching(/^appointments\/apt-/),
      { status: "COMPLETED" }
    );

    // 3. Mark No-Show
    const noShowBtns = screen.getAllByRole("button", { name: /No-Show/i });
    if (noShowBtns.length > 0) {
      await act(async () => {
        fireEvent.click(noShowBtns[0]);
      });
      expect(api.patch).toHaveBeenCalledWith(
        expect.stringMatching(/^appointments\/apt-/),
        { status: "NO_SHOW" }
      );
    }

    // 4. Cancel
    const cancelBtns = screen.getAllByRole("button", { name: /Cancel/i });
    await act(async () => {
      fireEvent.click(cancelBtns[0]);
    });
    expect(api.patch).toHaveBeenCalledWith(
      expect.stringMatching(/^appointments\/apt-/),
      { status: "CANCELLED" }
    );
  });

  it("filters appointments by search query, status dropdown, and date picker", async () => {
    await act(async () => {
      render(<AppointmentsPage />);
    });

    await waitFor(() => {
      expect(screen.getByPlaceholderText(/Search patient or treatment\.\.\./i)).toBeInTheDocument();
    });

    // 1. Type in search bar
    const searchInput = screen.getByPlaceholderText(/Search patient or treatment\.\.\./i);
    await act(async () => {
      fireEvent.change(searchInput, { target: { value: "Rahul" } });
    });
    expect(screen.getAllByText(/Rahul Sharma/i).length).toBeGreaterThanOrEqual(1);

    // 2. Change status filter
    const statusSelect = screen.getByDisplayValue("All Statuses");
    await act(async () => {
      fireEvent.change(statusSelect, { target: { value: "confirmed" } });
    });
    expect(statusSelect).toHaveValue("confirmed");

    // 3. Change date filter
    const dateInput = document.querySelector('input[type="date"]');
    if (dateInput) {
      await act(async () => {
        fireEvent.change(dateInput, { target: { value: "2026-11-02" } });
      });
      expect(dateInput).toHaveValue("2026-11-02");
    }
  });

  it("handles quick patient registration inside booking modal", async () => {
    (api.post as jest.Mock).mockResolvedValueOnce({
      data: { id: "p-new-123", firstName: "Kabir", lastName: "Khan", patientCode: "PAT-9999" },
    });

    await act(async () => {
      render(<AppointmentsPage />);
    });

    // Open booking modal
    const bookBtn = screen.getByRole("button", { name: /Book Appointment/i });
    await act(async () => {
      fireEvent.click(bookBtn);
    });

    await waitFor(() => {
      expect(screen.getByText(/\+ Register New Patient/i)).toBeInTheDocument();
    });

    // Open quick registration accordion
    const registerAccordionBtn = screen.getByText(/\+ Register New Patient/i);
    await act(async () => {
      fireEvent.click(registerAccordionBtn);
    });

    await waitFor(() => {
      expect(screen.getByText(/Quick Patient Registration/i)).toBeInTheDocument();
    });

    // Fill quick registration fields inside quick registration accordion form
    const quickRegisterForm = document.querySelector('form.animate-fade-in');
    expect(quickRegisterForm).not.toBeNull();

    const firstNameInput = screen.getByPlaceholderText("John");
    const lastNameInput = screen.getByPlaceholderText("Doe");
    const phoneInput = screen.getByPlaceholderText("+91 9876543210");
    const dobInput = quickRegisterForm?.querySelector('input[type="date"]');

    await act(async () => {
      fireEvent.change(firstNameInput, { target: { value: "Kabir" } });
      fireEvent.change(lastNameInput, { target: { value: "Khan" } });
      fireEvent.change(phoneInput, { target: { value: "9876543219" } });
      if (dobInput) {
        fireEvent.change(dobInput, { target: { value: "1995-05-15" } });
      }
    });

    // Submit quick register form
    if (quickRegisterForm) {
      await act(async () => {
        fireEvent.submit(quickRegisterForm);
      });
    }

    await waitFor(() => {
      expect(api.post).toHaveBeenCalledWith("patients", {
        firstName: "Kabir",
        lastName: "Khan",
        phone: "9876543219",
        dateOfBirth: "1995-05-15",
        gender: "Male",
      });
    });
  });

  it("handles modal dismiss, duration change, full form navigation, and booking error states", async () => {
    await act(async () => {
      render(<AppointmentsPage />);
    });

    const bookBtn = screen.getByRole("button", { name: /Book Appointment/i });
    await act(async () => {
      fireEvent.click(bookBtn);
    });

    await waitFor(() => {
      expect(screen.getByText(/Book Medical Visit/i)).toBeInTheDocument();
    });

    // Submit form without choosing patient/slot and assert validation error appears
    const form = document.getElementById("appointment-booking-form");
    if (form) {
      await act(async () => {
        fireEvent.submit(form);
      });
      await waitFor(() => {
        expect(screen.getByText(/Please select a patient, practitioner, date, and available time slot\./i)).toBeInTheDocument();
      });
    }

    // Test duration change input
    const durationInput = screen.getByRole("spinbutton");
    await act(async () => {
      fireEvent.change(durationInput, { target: { value: "45" } });
    });
    expect(durationInput).toHaveValue(45);

    // Test Full Form navigation button
    const fullFormBtn = screen.getByTitle("Go to full patient registration page");
    await act(async () => {
      fireEvent.click(fullFormBtn);
    });

    await waitFor(() => {
      expect(screen.queryByText(/Book Medical Visit/i)).not.toBeInTheDocument();
    });

    // Reopen modal and test footer Cancel button
    await act(async () => {
      fireEvent.click(bookBtn);
    });

    const modalFooter = document.querySelector(".border-t.border-border.bg-surface");
    const cancelModalBtn = modalFooter?.querySelector("button");
    if (cancelModalBtn) {
      await act(async () => {
        fireEvent.click(cancelModalBtn);
      });
      await waitFor(() => {
        expect(screen.queryByText(/Book Medical Visit/i)).not.toBeInTheDocument();
      });
    }

    // Reopen and test close X button
    await act(async () => {
      fireEvent.click(bookBtn);
    });
    const closeBtn = screen.getByTitle("Close");
    await act(async () => {
      fireEvent.click(closeBtn);
    });
    await waitFor(() => {
      expect(screen.queryByText(/Book Medical Visit/i)).not.toBeInTheDocument();
    });
  });

  it("handles initial fetch failure with error state display", async () => {
    (api.get as jest.Mock).mockImplementation((url: string) => {
      if (url === "appointments") {
        return Promise.reject(new Error("Appointments API unreachable"));
      }
      return Promise.resolve({ data: [] });
    });

    await act(async () => {
      render(<AppointmentsPage />);
    });

    await waitFor(() => {
      expect(screen.getByText(/Registry Lookup Failed/i)).toBeInTheDocument();
    });
  });

  it("handles status update failure gracefully", async () => {
    (api.patch as jest.Mock).mockRejectedValueOnce(new Error("Cannot cancel completed visit"));

    await act(async () => {
      render(<AppointmentsPage />);
    });

    await waitFor(() => {
      expect(screen.getAllByRole("button", { name: "Cancel" }).length).toBeGreaterThanOrEqual(1);
    });

    const cancelBtns = screen.getAllByRole("button", { name: "Cancel" });
    await act(async () => {
      fireEvent.click(cancelBtns[0]);
    });

    await waitFor(() => {
      expect(screen.getByText(/Cannot cancel completed visit/i)).toBeInTheDocument();
    });
  });

  it("handles zero patients empty state, Create First Booking, and quick register prompt", async () => {
    (api.get as jest.Mock).mockImplementation((url: string) => {
      if (url === "appointments") return Promise.resolve({ data: [] });
      if (url === "patients") return Promise.resolve({ data: [] });
      if (url === "users") return Promise.resolve({ data: mockDoctorList });
      return Promise.resolve({ data: [] });
    });

    await act(async () => {
      render(<AppointmentsPage />);
    });

    await waitFor(() => {
      expect(screen.getByText(/No Bookings Found/i)).toBeInTheDocument();
      expect(screen.getByText(/Create First Booking/i)).toBeInTheDocument();
    });

    // Click Create First Booking
    const createFirstBtn = screen.getByRole("button", { name: /Create First Booking/i });
    await act(async () => {
      fireEvent.click(createFirstBtn);
    });

    await waitFor(() => {
      expect(screen.getByText(/No patients found in database yet\./i)).toBeInTheDocument();
    });

    const registerPatientNowBtn = screen.getByRole("button", { name: /Register Patient Now/i });
    await act(async () => {
      fireEvent.click(registerPatientNowBtn);
    });

    await waitFor(() => {
      expect(screen.getByText(/Quick Patient Registration/i)).toBeInTheDocument();
    });

    // Test gender select change
    const genderSelect = screen.getByDisplayValue("Male");
    await act(async () => {
      fireEvent.change(genderSelect, { target: { value: "Female" } });
    });
    expect(genderSelect).toHaveValue("Female");

    // Test quick register validation error
    const quickRegisterForm = document.querySelector('form.animate-fade-in');
    if (quickRegisterForm) {
      await act(async () => {
        fireEvent.submit(quickRegisterForm);
      });
      await waitFor(() => {
        expect(screen.getByText(/Please fill all required patient fields\./i)).toBeInTheDocument();
      });
    }
  });

  it("handles booking submission API rejection", async () => {
    (api.post as jest.Mock).mockRejectedValueOnce(new Error("Slot concurrently booked"));

    await act(async () => {
      render(<AppointmentsPage />);
    });

    const bookBtn = screen.getByRole("button", { name: /Book Appointment/i });
    await act(async () => {
      fireEvent.click(bookBtn);
    });

    const selects = screen.getAllByRole("combobox");
    const patientDropdown = selects.find((s) => s.innerHTML.includes("Select Registered Patient"));
    if (patientDropdown) {
      await act(async () => {
        fireEvent.change(patientDropdown, { target: { value: "p-2" } });
      });
    }

    const dateInputs = document.querySelectorAll('input[type="date"]');
    const modalDateInput = dateInputs[dateInputs.length - 1];
    if (modalDateInput) {
      await act(async () => {
        fireEvent.change(modalDateInput, { target: { value: "2026-11-05" } });
      });
    }

    await waitFor(() => {
      expect(screen.getByRole("button", { name: "10:00" })).toBeInTheDocument();
    });
    const slotBtn = screen.getByRole("button", { name: "10:00" });
    await act(async () => {
      fireEvent.click(slotBtn);
    });

    const form = document.getElementById("appointment-booking-form");
    if (form) {
      await act(async () => {
        fireEvent.submit(form);
      });
      await waitFor(() => {
        expect(screen.getByText(/Slot concurrently booked/i)).toBeInTheDocument();
      });
    }
  });

  it("handles slot availability query error gracefully", async () => {
    (api.get as jest.Mock).mockImplementation((url: string) => {
      if (url === "appointments") return Promise.resolve({ data: mockAppointmentsList });
      if (url === "patients") return Promise.resolve({ data: mockPatientList });
      if (url === "users") return Promise.resolve({ data: mockDoctorList });
      if (url === "appointments/availability") {
        return Promise.reject(new Error("Availability service offline"));
      }
      return Promise.resolve({ data: [] });
    });

    await act(async () => {
      render(<AppointmentsPage />);
    });

    const bookBtn = screen.getByRole("button", { name: /Book Appointment/i });
    await act(async () => {
      fireEvent.click(bookBtn);
    });

    const dateInputs = document.querySelectorAll('input[type="date"]');
    const modalDateInput = dateInputs[dateInputs.length - 1];
    if (modalDateInput) {
      await act(async () => {
        fireEvent.change(modalDateInput, { target: { value: "2026-11-05" } });
      });
    }

    await waitFor(() => {
      expect(screen.getByText(/Practitioner has no availability slots configured for this date\./i)).toBeInTheDocument();
    });
  });
});
