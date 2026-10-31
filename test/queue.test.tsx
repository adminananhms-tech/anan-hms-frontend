/**
 * File: queue.test.tsx
 *
 * Purpose:
 * Unit and integration tests for the Live Token Queue & Check-In dashboard.
 *
 * Why this file exists:
 * Verifies live queue token listings, visit reason badges (free follow-up, emergency, lab review,
 * procedure, wellness), walk-in registration modal flow, doctor filtering, and token state transitions.
 *
 * Important:
 * - Tests must verify visit purpose taxonomy tags and free follow-up badges.
 * - Simulates token status updates ('CALLED', 'IN_CONSULTATION', 'COMPLETED').
 * - Respects React act(...) asynchronous state flushing.
 *
 * Related features:
 * QueuePage, Token Calling, Walk-in Check-in, Visit Reasons & 7-Day Follow-Up Policy.
 */

import React from "react";
import { render, screen, waitFor, fireEvent, act } from "@testing-library/react";
import "@testing-library/jest-dom";
import QueuePage from "../src/app/queue/page";
import { useAuth } from "@/context/AuthContext";
import { api } from "@/services/api-client";
import { UserRole } from "@clinic-management/types";

// Mock next/navigation & link
jest.mock("next/navigation", () => ({
  useRouter: () => ({
    push: jest.fn(),
  }),
}));

// Mock AuthContext
jest.mock("@/context/AuthContext", () => ({
  useAuth: jest.fn(),
}));

// Mock ProtectedRoute component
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

describe("QueuePage", () => {
  const mockDoctorList = [
    { id: "doc-1", firstName: "Marcus", lastName: "Vance", role: "DOCTOR" },
    { id: "doc-2", firstName: "Sarah", lastName: "Connor", role: "DOCTOR" },
  ];

  const mockPatientList = [
    { id: "p-1", firstName: "Rahul", lastName: "Sharma", patientCode: "PAT-1001", phone: "9876543210" },
    { id: "p-2", firstName: "Anita", lastName: "Desai", patientCode: "PAT-1002", phone: "9876543211" },
  ];

  const mockQueueAppointments = [
    {
      id: "apt-1",
      tokenNumber: "T-01",
      queueStatus: "WAITING",
      status: "CHECKED_IN",
      priority: 0,
      doctorId: "doc-1",
      visitReason: "CHECKUP_GENERAL",
      type: "ROUTINE_CHECKUP",
      patient: { id: "p-1", firstName: "Rahul", lastName: "Sharma", patientCode: "PAT-1001", phone: "9876543210" },
      doctor: { id: "doc-1", firstName: "Marcus", lastName: "Vance" },
      appointmentDate: new Date().toISOString(),
    },
    {
      id: "apt-2",
      tokenNumber: "T-02",
      queueStatus: "WAITING",
      status: "CHECKED_IN",
      priority: 5,
      doctorId: "doc-1",
      visitReason: "FOLLOW_UP_POST_TX",
      type: "FOLLOW_UP",
      isFreeFollowUp: true,
      patient: { id: "p-2", firstName: "Anita", lastName: "Desai", patientCode: "PAT-1002", phone: "9876543211" },
      doctor: { id: "doc-1", firstName: "Marcus", lastName: "Vance" },
      appointmentDate: new Date().toISOString(),
    },
    {
      id: "apt-3",
      tokenNumber: "T-03",
      queueStatus: "WAITING",
      status: "CHECKED_IN",
      priority: 2,
      doctorId: "doc-1",
      visitReason: "EMERGENCY_TRIAGE",
      type: "EMERGENCY_TRIAGE",
      patient: { id: "p-3", firstName: "Vikram", lastName: "Singh", patientCode: "PAT-1003", phone: "9876543212" },
      doctor: { id: "doc-1", firstName: "Marcus", lastName: "Vance" },
      appointmentDate: new Date().toISOString(),
    },
    {
      id: "apt-4",
      tokenNumber: "T-04",
      queueStatus: "CALLED",
      status: "CHECKED_IN",
      priority: 0,
      doctorId: "doc-1",
      visitReason: "LAB_REPORT_REVIEW",
      type: "DIAGNOSTIC_REVIEW",
      patient: { id: "p-4", firstName: "Priya", lastName: "Kapoor", patientCode: "PAT-1004", phone: "9876543213" },
      doctor: { id: "doc-1", firstName: "Marcus", lastName: "Vance" },
      appointmentDate: new Date().toISOString(),
    },
    {
      id: "apt-5",
      tokenNumber: "T-05",
      queueStatus: "IN_CONSULTATION",
      status: "CHECKED_IN",
      priority: 0,
      doctorId: "doc-1",
      visitReason: "PROCEDURE_INJECTION",
      type: "PROCEDURE_SERVICE",
      patient: { id: "p-5", firstName: "Karan", lastName: "Johar", patientCode: "PAT-1005", phone: "9876543214" },
      doctor: { id: "doc-1", firstName: "Marcus", lastName: "Vance" },
      appointmentDate: new Date().toISOString(),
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
      permissions: ["appointments:read", "appointments:update", "appointments:create"],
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
        return Promise.resolve({ data: mockQueueAppointments });
      }
      if (url === "patients") {
        return Promise.resolve({ data: mockPatientList });
      }
      if (url === "users") {
        return Promise.resolve({ data: mockDoctorList });
      }
      return Promise.resolve({ data: [] });
    });

    (api.post as jest.Mock).mockResolvedValue({
      data: { tokenNumber: "T-07" },
    });

    (api.patch as jest.Mock).mockResolvedValue({
      data: { success: true },
    });
  });

  it("renders page title and queue action buttons", async () => {
    await act(async () => {
      render(<QueuePage />);
    });

    expect(screen.getByText(/Live Queue Management/i)).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /Register Walk-In/i })).toBeInTheDocument();
  });

  it("renders active tokens, patient names, and visit reason badges correctly", async () => {
    await act(async () => {
      render(<QueuePage />);
    });

    await waitFor(() => {
      // Check patient tokens across waiting, called, and in consultation columns
      expect(screen.getAllByText(/Rahul Sharma/i).length).toBeGreaterThanOrEqual(1);
      expect(screen.getAllByText(/Anita Desai/i).length).toBeGreaterThanOrEqual(1);
      expect(screen.getAllByText(/Vikram Singh/i).length).toBeGreaterThanOrEqual(1);
      expect(screen.getAllByText(/Priya Kapoor/i).length).toBeGreaterThanOrEqual(1);
      expect(screen.getAllByText(/Karan Johar/i).length).toBeGreaterThanOrEqual(1);

      // Check visit reason badges
      expect(screen.getAllByText(/🔄 Follow-Up/i).length).toBeGreaterThanOrEqual(1);
      expect(screen.getAllByText(/\(Free\)/i).length).toBeGreaterThanOrEqual(1);
      expect(screen.getAllByText(/🚨 Emergency/i).length).toBeGreaterThanOrEqual(1);
      expect(screen.getAllByText(/🧪 Lab Review/i).length).toBeGreaterThanOrEqual(1);
      expect(screen.getAllByText(/💉 Vaccine \/ Proc/i).length).toBeGreaterThanOrEqual(1);
      expect(screen.getAllByText(/🩺 Checkup/i).length).toBeGreaterThanOrEqual(1);
    });
  });

  it("filters queue by selected doctor", async () => {
    await act(async () => {
      render(<QueuePage />);
    });

    await waitFor(() => {
      expect(screen.getByText(/Filter by Doctor:/i)).toBeInTheDocument();
    });

    const doctorSelect = screen.getByDisplayValue("All Doctors");
    await act(async () => {
      fireEvent.change(doctorSelect, { target: { value: "doc-1" } });
    });
    expect(doctorSelect).toHaveValue("doc-1");
  });

  it("opens walk-in drawer, selects a visit reason chip, and registers a walk-in patient", async () => {
    await act(async () => {
      render(<QueuePage />);
    });

    // Click 'Register Walk-In' button
    const registerBtn = screen.getByRole("button", { name: /Register Walk-In/i });
    await act(async () => {
      fireEvent.click(registerBtn);
    });

    // Verify drawer opened
    await waitFor(() => {
      expect(screen.getByText(/Register Walk-In Patient/i)).toBeInTheDocument();
      expect(screen.getByText(/Why Did The Patient Come\? \(Visit Reason\)/i)).toBeInTheDocument();
    });

    // Select patient
    const selects = screen.getAllByRole("combobox");
    const patientDropdown = selects.find((s) => s.innerHTML.includes("Choose Patient Registry"));
    expect(patientDropdown).toBeDefined();
    if (patientDropdown) {
      await act(async () => {
        fireEvent.change(patientDropdown, { target: { value: "p-2" } });
      });
    }

    // Select Follow-Up reason chip by its unique description
    const followUpDesc = screen.getByText(/Post-treatment review/i);
    await act(async () => {
      fireEvent.click(followUpDesc);
    });

    // Fill notes / chief complaint
    const notesInput = screen.getByPlaceholderText(/Short description of patient complaint/i);
    await act(async () => {
      fireEvent.change(notesInput, { target: { value: "Post-op suture evaluation" } });
    });

    // Submit form
    const issueTokenBtn = screen.getByRole("button", { name: /Issue Token/i });
    await act(async () => {
      fireEvent.click(issueTokenBtn);
    });

    await waitFor(() => {
      expect(api.post).toHaveBeenCalledWith("appointments/walk-in", {
        patientId: "p-2",
        doctorId: "doc-1",
        visitType: "FOLLOW_UP",
        visitReason: "FOLLOW_UP_POST_TX",
        chiefComplaint: "Post-op suture evaluation",
        notes: "Post-op suture evaluation",
      });
    });
  });

  it("handles status updates when calling patient tokens", async () => {
    await act(async () => {
      render(<QueuePage />);
    });

    await waitFor(() => {
      expect(screen.getAllByText(/Call Patient/i).length).toBeGreaterThanOrEqual(1);
    });

    const callPatientBtns = screen.getAllByText(/Call Patient/i);
    await act(async () => {
      fireEvent.click(callPatientBtns[0]);
    });

    await waitFor(() => {
      expect(api.patch).toHaveBeenCalledWith(
        expect.stringMatching(/^appointments\/apt-/),
        expect.objectContaining({ queueStatus: "CALLED" })
      );
    });
  });

  it("handles updating patient queue priority", async () => {
    await act(async () => {
      render(<QueuePage />);
    });

    await waitFor(() => {
      expect(screen.getByText(/Rahul Sharma/i)).toBeInTheDocument();
    });

    // Find priority selects in waiting queue items
    const prioritySelects = screen.getAllByRole("combobox").filter((el) => {
      return el.innerHTML.includes("Standard Priority") && el.innerHTML.includes("Emergency Triage");
    });

    expect(prioritySelects.length).toBeGreaterThanOrEqual(1);

    await act(async () => {
      fireEvent.change(prioritySelects[0], { target: { value: "2" } });
    });

    await waitFor(() => {
      expect(api.patch).toHaveBeenCalledWith(
        expect.stringMatching(/^appointments\/apt-.*\/queue$/),
        { queueStatus: "WAITING", priority: 2 }
      );
    });
  });

  it("handles quick call banner and full lifecycle transitions (Send to Cabin, Ring Again, Skip, Complete)", async () => {
    await act(async () => {
      render(<QueuePage />);
    });

    await waitFor(() => {
      expect(screen.getByText(/⚡ Call Next Patient/i)).toBeInTheDocument();
    });

    // 1. Quick call next patient
    const quickCallBtn = screen.getByText(/⚡ Call Next Patient/i);
    await act(async () => {
      fireEvent.click(quickCallBtn);
    });
    expect(api.patch).toHaveBeenCalledWith(
      expect.stringMatching(/^appointments\/apt-/),
      { queueStatus: "CALLED" }
    );

    // 2. Send to cabin
    const sendCabinBtn = screen.getByText(/Send to Cabin \(Start Consultation\)/i);
    await act(async () => {
      fireEvent.click(sendCabinBtn);
    });
    expect(api.patch).toHaveBeenCalledWith(
      expect.stringMatching(/^appointments\/apt-/),
      { queueStatus: "IN_CONSULTATION" }
    );

    // 3. Ring Again
    const ringAgainBtn = screen.getByRole("button", { name: /Ring Again/i });
    await act(async () => {
      fireEvent.click(ringAgainBtn);
    });
    expect(api.patch).toHaveBeenCalledWith(
      expect.stringMatching(/^appointments\/apt-/),
      { queueStatus: "CALLED" }
    );

    // 4. Skip / No-Show
    const skipBtn = screen.getByRole("button", { name: /Skip \/ No-Show/i });
    await act(async () => {
      fireEvent.click(skipBtn);
    });
    expect(api.patch).toHaveBeenCalledWith(
      expect.stringMatching(/^appointments\/apt-/),
      { queueStatus: "SKIPPED" }
    );

    // 5. Complete Visit
    const completeBtn = screen.getByRole("button", { name: /Complete Visit/i });
    await act(async () => {
      fireEvent.click(completeBtn);
    });
    expect(api.patch).toHaveBeenCalledWith(
      expect.stringMatching(/^appointments\/apt-/),
      { queueStatus: "COMPLETED" }
    );
  });

  it("toggles mobile queue column filters", async () => {
    await act(async () => {
      render(<QueuePage />);
    });

    await waitFor(() => {
      expect(screen.getByText(/All Boards/i)).toBeInTheDocument();
    });

    const waitingTab = screen.getByRole("button", { name: /Waiting/i });
    await act(async () => {
      fireEvent.click(waitingTab);
    });

    const calledTab = screen.getByRole("button", { name: /Announced/i });
    await act(async () => {
      fireEvent.click(calledTab);
    });

    const inCabinTab = screen.getByRole("button", { name: /In Cabin/i });
    await act(async () => {
      fireEvent.click(inCabinTab);
    });

    const allBoardsTab = screen.getByRole("button", { name: /All Boards/i });
    await act(async () => {
      fireEvent.click(allBoardsTab);
    });
  });

  it("handles walk-in validation error, doctor change, and drawer dismiss via close button", async () => {
    await act(async () => {
      render(<QueuePage />);
    });

    // Open drawer
    const registerBtn = screen.getByRole("button", { name: /Register Walk-In/i });
    await act(async () => {
      fireEvent.click(registerBtn);
    });

    // Change assigned doctor in drawer
    const selects = screen.getAllByRole("combobox");
    const doctorDropdown = selects.find((s) => s.innerHTML.includes("Dr. Marcus Vance"));
    if (doctorDropdown) {
      await act(async () => {
        fireEvent.change(doctorDropdown, { target: { value: "doc-2" } });
      });
      expect(doctorDropdown).toHaveValue("doc-2");
    }

    // Try submitting without choosing a patient
    const issueTokenBtn = screen.getByRole("button", { name: /Issue Token/i });
    await act(async () => {
      fireEvent.click(issueTokenBtn);
    });

    // Cancel / dismiss drawer
    const cancelBtn = screen.getByRole("button", { name: /Cancel/i });
    await act(async () => {
      fireEvent.click(cancelBtn);
    });

    await waitFor(() => {
      expect(screen.queryByText(/Register Walk-In Patient/i)).not.toBeInTheDocument();
    });

    // Reopen and test close button (X)
    await act(async () => {
      fireEvent.click(registerBtn);
    });

    const closeButtons = screen.getAllByRole("button");
    const xButton = closeButtons.find((btn) => btn.querySelector(".lucide-x"));
    if (xButton) {
      await act(async () => {
        fireEvent.click(xButton);
      });
      await waitFor(() => {
        expect(screen.queryByText(/Register Walk-In Patient/i)).not.toBeInTheDocument();
      });
    }
  });

  it("handles api errors gracefully during status updates, walk-ins, and initial fetch", async () => {
    (api.patch as jest.Mock).mockRejectedValueOnce(new Error("Network timeout during call"));
    (api.post as jest.Mock).mockRejectedValueOnce(new Error("Conflict on token generation"));

    await act(async () => {
      render(<QueuePage />);
    });

    await waitFor(() => {
      expect(screen.getAllByText(/Call Patient/i).length).toBeGreaterThanOrEqual(1);
    });

    // Attempt failing patch
    const callPatientBtns = screen.getAllByText(/Call Patient/i);
    await act(async () => {
      fireEvent.click(callPatientBtns[0]);
    });

    await waitFor(() => {
      expect(screen.getByText(/Network timeout during call/i)).toBeInTheDocument();
    });

    // Attempt failing priority update
    (api.patch as jest.Mock).mockRejectedValueOnce(new Error("Failed to set priority"));
    const prioritySelects = screen.getAllByRole("combobox").filter((el) => {
      return el.innerHTML.includes("Standard Priority") && el.innerHTML.includes("Emergency Triage");
    });
    if (prioritySelects.length > 0) {
      await act(async () => {
        fireEvent.change(prioritySelects[0], { target: { value: "1" } });
      });
      await waitFor(() => {
        expect(screen.getByText(/Failed to set priority/i)).toBeInTheDocument();
      });
    }

    // Attempt failing walk-in submission
    const registerBtn = screen.getByRole("button", { name: /Register Walk-In/i });
    await act(async () => {
      fireEvent.click(registerBtn);
    });

    const selects = screen.getAllByRole("combobox");
    const patientDropdown = selects.find((s) => s.innerHTML.includes("Choose Patient Registry"));
    if (patientDropdown) {
      await act(async () => {
        fireEvent.change(patientDropdown, { target: { value: "p-1" } });
      });
    }

    const issueTokenBtn = screen.getByRole("button", { name: /Issue Token/i });
    await act(async () => {
      fireEvent.click(issueTokenBtn);
    });

    await waitFor(() => {
      expect(screen.getByText(/Conflict on token generation/i)).toBeInTheDocument();
    });
  });

  it("handles fetch failure on page load", async () => {
    (api.get as jest.Mock).mockRejectedValueOnce(new Error("Network down"));

    await act(async () => {
      render(<QueuePage />);
    });

    await waitFor(() => {
      expect(screen.getByText(/Queue Synch Failed/i)).toBeInTheDocument();
    });
  });
});
