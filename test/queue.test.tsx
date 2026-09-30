/**
 * File: queue.test.tsx
 *
 * Purpose:
 * Unit tests for the Live Token Queue page in Next.js frontend.
 *
 * Why this file exists:
 * Verifies live queue token listings, TV display button navigation, and status badges.
 *
 * Related features:
 * QueuePage, Token Calling, Walk-in Check-in.
 */

import React from "react";
import { render, screen, waitFor } from "@testing-library/react";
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
      permissions: ["appointments:read", "appointments:update"],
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
        return Promise.resolve({
          data: [
            {
              id: "apt-1",
              tokenNumber: "T-01",
              queueStatus: "WAITING",
              status: "CHECKED_IN",
              patient: { id: "p-1", firstName: "Rahul", lastName: "Sharma", patientCode: "PAT-1001", phone: "9876543210" },
              doctor: { id: "doc-1", firstName: "Marcus", lastName: "Vance" },
              appointmentDate: new Date().toISOString(),
            },
          ],
        });
      }
      return Promise.resolve({ data: [] });
    });
  });

  it("renders page title and TV Display mode link", async () => {
    render(<QueuePage />);

    expect(screen.getByText(/Live Queue Management/i)).toBeInTheDocument();
    expect(screen.getByRole("link", { name: /Launch TV Display/i })).toBeInTheDocument();
  });

  it("renders active token and patient in queue list", async () => {
    render(<QueuePage />);

    await waitFor(() => {
      expect(screen.getAllByText(/Rahul Sharma/i).length).toBeGreaterThanOrEqual(1);
      expect(screen.getAllByText(/T-01/i).length).toBeGreaterThanOrEqual(1);
    });
  });
});
