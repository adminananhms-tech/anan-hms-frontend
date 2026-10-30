/**
 * File: auth.test.tsx
 *
 * Purpose:
 * Unit & Integration tests for the Login Page and authentication interactions in the Next.js frontend.
 *
 * Why this file exists:
 * Verifies email/password inputs, form validations, and login submission.
 *
 * Related features:
 * LoginPage, AuthContext, Quick Login.
 */

import React from "react";
import { render, screen, fireEvent, waitFor } from "@testing-library/react";
import "@testing-library/jest-dom";
import LoginPage from "../src/app/login/page";
import { useAuth } from "@/context/AuthContext";

// Mock next/navigation
jest.mock("next/navigation", () => ({
  useRouter: () => ({
    push: jest.fn(),
    replace: jest.fn(),
  }),
}));

// Mock AuthContext
jest.mock("@/context/AuthContext", () => ({
  useAuth: jest.fn(),
}));

describe("LoginPage", () => {
  const mockLogin = jest.fn();
  const mockClearError = jest.fn();

  beforeEach(() => {
    jest.clearAllMocks();
    (useAuth as jest.Mock).mockReturnValue({
      isAuthenticated: false,
      isLoading: false,
      accessToken: null,
      user: null,
      clinic: null,
      role: null,
      permissions: [],
      scopes: {},
      error: null,
      login: mockLogin,
      registerClinic: jest.fn(),
      logout: jest.fn(),
      hasPermission: jest.fn().mockReturnValue(true),
      getPermissionScope: jest.fn().mockReturnValue("CLINIC"),
      refreshPermissions: jest.fn(),
      clearError: mockClearError,
    });
  });

  it("renders login form with email, password fields and sign in button", () => {
    render(<LoginPage />);

    expect(screen.getByPlaceholderText(/admin\.anan\.hms/i)).toBeInTheDocument();
    expect(screen.getByPlaceholderText(/••••••••/i)).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /Sign In/i })).toBeInTheDocument();
    expect(screen.getByText(/Register Clinic/i)).toBeInTheDocument();
  });

  it("calls login with entered credentials upon form submission", async () => {
    mockLogin.mockResolvedValueOnce(undefined);
    render(<LoginPage />);

    const emailInput = screen.getByPlaceholderText(/admin\.anan\.hms/i);
    const passwordInput = screen.getByPlaceholderText(/••••••••/i);
    const submitBtn = screen.getByRole("button", { name: /Sign In/i });

    fireEvent.change(emailInput, { target: { value: "admin.anan.hms@gmail.com" } });
    fireEvent.change(passwordInput, { target: { value: "R@msita123" } });
    fireEvent.click(submitBtn);

    await waitFor(() => {
      expect(mockLogin).toHaveBeenCalledWith("admin.anan.hms@gmail.com", "R@msita123", true);
    });
  });

  it("calls login with entered mobile phone number upon form submission", async () => {
    mockLogin.mockResolvedValueOnce(undefined);
    render(<LoginPage />);

    const identifierInput = screen.getByPlaceholderText(/admin\.anan\.hms/i);
    const passwordInput = screen.getByPlaceholderText(/••••••••/i);
    const submitBtn = screen.getByRole("button", { name: /Sign In/i });

    fireEvent.change(identifierInput, { target: { value: "+91 98765 43210" } });
    fireEvent.change(passwordInput, { target: { value: "DoctorPass123!" } });
    fireEvent.click(submitBtn);

    await waitFor(() => {
      expect(mockLogin).toHaveBeenCalledWith("+91 98765 43210", "DoctorPass123!", true);
    });
  });
});
