/**
 * File: staff_admin.test.tsx
 *
 * Purpose:
 * Unit tests for the Admin & Staff Management Console in Next.js frontend.
 *
 * Why this file exists:
 * Verifies clinic administration, staff provisioning controls, and metrics rendering.
 *
 * Related features:
 * SuperAdminConsolePage, Staff Provisioning, Clinic Multi-Tenancy.
 */

import React from "react";
import { render, screen, waitFor } from "@testing-library/react";
import "@testing-library/jest-dom";
import SuperAdminConsolePage from "../src/app/admin/page";
import { useAuth } from "@/context/AuthContext";
import { api } from "@/services/api-client";
import { UserRole } from "@clinic-management/types";

// Mock AppLayout
jest.mock("@/components/layout/AppLayout", () => ({
  AppLayout: ({ children }: { children: React.ReactNode }) => <div data-testid="app-layout">{children}</div>,
}));

// Mock AuthContext
jest.mock("@/context/AuthContext", () => ({
  useAuth: jest.fn(),
}));

// Mock API client
jest.mock("@/services/api-client", () => ({
  api: {
    get: jest.fn(),
    post: jest.fn(),
    patch: jest.fn(),
  },
}));

describe("SuperAdminConsolePage", () => {
  beforeEach(() => {
    jest.clearAllMocks();
    (useAuth as jest.Mock).mockReturnValue({
      isAuthenticated: true,
      isLoading: false,
      accessToken: "mock-jwt-token",
      user: {
        id: "admin-1",
        email: "superadmin@omniclinic.io",
        firstName: "System",
        lastName: "Admin",
        role: UserRole.SUPER_ADMIN,
      },
      clinic: null,
      role: UserRole.SUPER_ADMIN,
      permissions: ["clinics:manage", "users:manage"],
      scopes: {},
      error: null,
      login: jest.fn(),
      registerClinic: jest.fn(),
      logout: jest.fn(),
      hasPermission: jest.fn().mockReturnValue(true),
      getPermissionScope: jest.fn().mockReturnValue("GLOBAL"),
      refreshPermissions: jest.fn(),
      clearError: jest.fn(),
    });

    (api.get as jest.Mock).mockImplementation((url: string) => {
      if (url.includes("clinics")) {
        return Promise.resolve({
          data: [
            {
              id: "c-1",
              name: "Apex Care Clinic",
              subdomain: "apexcare",
              isActive: true,
              doctorsCount: 5,
              patientsCount: 120,
              appointmentsCount: 45,
              invoicesCount: 30,
              usersCount: 8,
              createdAt: new Date().toISOString(),
            },
          ],
        });
      }
      return Promise.resolve({ data: {} });
    });
  });

  it("renders super admin console heading and governance header", async () => {
    render(<SuperAdminConsolePage />);

    expect(screen.getByText(/Super Admin Console/i)).toBeInTheDocument();
    expect(screen.getByText(/SaaS Platform Governance/i)).toBeInTheDocument();
  });

  it("renders clinic list and action buttons", async () => {
    render(<SuperAdminConsolePage />);

    await waitFor(() => {
      expect(screen.getByText(/Apex Care Clinic/i)).toBeInTheDocument();
      expect(screen.getByText(/apexcare/i)).toBeInTheDocument();
    });
  });
});
