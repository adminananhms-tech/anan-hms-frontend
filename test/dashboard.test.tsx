/**
 * File: dashboard.test.tsx
 *
 * Purpose:
 * Unit tests for the main Dashboard Overview page in Next.js frontend.
 *
 * Why this file exists:
 * Verifies rendering of KPI metric cards, today's queue preview, quick action buttons,
 * and user greeting according to role.
 *
 * Related features:
 * DashboardPage, KPI Metrics, Quick Actions.
 */

import React from "react";
import { render, screen } from "@testing-library/react";
import "@testing-library/jest-dom";
import DashboardPage from "../src/app/dashboard/page";
import { useAuth } from "@/context/AuthContext";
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

// Mock API client
jest.mock("@/services/api-client", () => ({
  api: {
    get: jest.fn().mockResolvedValue({
      totalRevenue: 35000,
      totalAppointments: 24,
      totalPatients: 150,
    }),
  },
}));

describe("DashboardPage", () => {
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
      clinic: {
        id: "clinic-ac",
        name: "Apex Care Clinic",
      },
      role: UserRole.DOCTOR,
      permissions: ["appointments:read", "patients:read"],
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
  });

  it("renders welcome header with practitioner name and clinic title", () => {
    render(<DashboardPage />);

    expect(screen.getByText(/Dr\. Marcus Vance/i)).toBeInTheDocument();
    expect(screen.getByText(/Apex Care Clinic/i)).toBeInTheDocument();
  });

  it("renders KPI cards for Appointments, Active Queue, and Revenue", () => {
    render(<DashboardPage />);

    expect(screen.getAllByText(/Appointments/i).length).toBeGreaterThanOrEqual(1);
    expect(screen.getAllByText(/Active Queue/i).length).toBeGreaterThanOrEqual(1);
    expect(screen.getAllByText(/Today's Revenue/i).length).toBeGreaterThanOrEqual(1);
    expect(screen.getAllByText(/Total Patients/i).length).toBeGreaterThanOrEqual(1);
  });

  it("renders TV waiting display and queue action buttons", () => {
    render(<DashboardPage />);

    expect(screen.getByText(/TV Waiting Display/i)).toBeInTheDocument();
    expect(screen.getByText(/Manage Queue/i)).toBeInTheDocument();
  });
});
