/**
 * File: test/home.test.tsx
 *
 * Purpose:
 * Unit test suite for the flagship public Home Page (RootHomePage) of Anan HMS.
 *
 * Why this file exists:
 * Ensures the landing page, navigation header, hospital floor plan telemetry,
 * module walkthrough, ROI calculator, and live demo booking modal render accurately and
 * respond cleanly to user interactions.
 *
 * Important:
 * - Tests unauthenticated visitor state, interactive demo modal behaviors, and authenticated shortcuts.
 * - Mocks next/navigation and AuthContext to avoid network or router side-effects.
 *
 * Related features:
 * RootHomePage, HospitalManagementSoftwarePage, DemoBookingModal, AuthContext, Dashboard Navigation.
 */

import React from "react";
import { render, screen, fireEvent } from "@testing-library/react";
import "@testing-library/jest-dom";
import RootHomePage from "../src/app/page";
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

describe("RootHomePage (Flagship Clean & Posh Softpital Landing)", () => {
  beforeEach(() => {
    jest.clearAllMocks();
    (useAuth as jest.Mock).mockReturnValue({
      isAuthenticated: false,
      user: null,
      clinic: null,
    });
  });

  /**
   * Test: Renders flagship hero title, hospital badge, and primary CTA buttons.
   */
  it("renders the flagship hero title and primary CTA buttons", () => {
    render(<RootHomePage />);

    expect(
      screen.getByText(/Complete Hospital OS for Indian Hospitals/i)
    ).toBeInTheDocument();
    expect(screen.getAllByText(/Hospital HMS/i).length).toBeGreaterThanOrEqual(1);
    expect(screen.getAllByText(/Book Free Demo →/i).length).toBeGreaterThanOrEqual(1);
  });

  /**
   * Test: Renders the problem section and module walkthrough.
   */
  it("renders the problem section and module walkthrough", () => {
    render(<RootHomePage />);

    expect(screen.getByText(/What Slows Indian Hospitals Down/i)).toBeInTheDocument();
    expect(screen.getByText(/Every Workflow, Built In/i)).toBeInTheDocument();
    expect(screen.getByText(/Built Different for Indian Hospitals/i)).toBeInTheDocument();
  });

  /**
   * Test: Renders the interactive ROI calculator.
   */
  it("renders the interactive ROI calculator", () => {
    render(<RootHomePage />);

    expect(screen.getByText(/How Much Could You Save\?/i)).toBeInTheDocument();
  });

  /**
   * Test: Opens the interactive demo booking modal when clicking Book Demo.
   */
  it("opens the demo booking modal when clicking Book Demo", () => {
    render(<RootHomePage />);

    const bookDemoButtons = screen.getAllByRole("button", { name: /Book Demo/i });
    fireEvent.click(bookDemoButtons[0]);

    expect(screen.getByText(/Schedule Anan HMS Walkthrough/i)).toBeInTheDocument();
    expect(screen.getByText(/Your Full Name \*/i)).toBeInTheDocument();
    expect(screen.getByText(/Work Email \*/i)).toBeInTheDocument();
  });

  /**
   * Test: Shows direct dashboard link when user is authenticated.
   */
  it("displays dashboard access button when user has an active session", () => {
    (useAuth as jest.Mock).mockReturnValue({
      isAuthenticated: true,
      user: { firstName: "Marcus", lastName: "Vance" },
      clinic: { name: "Apex Care Hospital" },
    });

    render(<RootHomePage />);

    expect(screen.getByText(/Go to Dashboard →/i)).toBeInTheDocument();
  });
});
