/**
 * File: test/home.test.tsx
 *
 * Purpose:
 * Unit test suite for the flagship public Home Page (RootHomePage) of Anan HMS.
 *
 * Why this file exists:
 * Ensures the bespoke landing page, navigation header, live department telemetry deck,
 * interactive workflow tour, ROI calculator, and live demo booking modal render accurately and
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

describe("RootHomePage (Bespoke Anan HMS Clean & Posh Landing)", () => {
  beforeEach(() => {
    jest.clearAllMocks();
    (useAuth as jest.Mock).mockReturnValue({
      isAuthenticated: false,
      user: null,
      clinic: null,
    });
  });

  /**
   * Test: Renders bespoke hero title, ABDM badge, and primary CTA buttons.
   */
  it("renders the bespoke hero title and primary CTA buttons", () => {
    render(<RootHomePage />);

    expect(
      screen.getByText(/The Modern Hospital OS for/i)
    ).toBeInTheDocument();
    expect(screen.getByText(/Zero Clinical Friction/i)).toBeInTheDocument();
    expect(screen.getAllByText(/Book 1-on-1 Hospital Demo/i).length).toBeGreaterThanOrEqual(1);
  });

  /**
   * Test: Renders the problem section and interactive department tour.
   */
  it("renders the problem section and interactive department tour", () => {
    render(<RootHomePage />);

    expect(screen.getByText(/Why Indian Hospitals Are Moving Away from Legacy Software/i)).toBeInTheDocument();
    expect(screen.getByText(/Explore Every Hospital Department/i)).toBeInTheDocument();
  });

  /**
   * Test: Renders the interactive ROI calculator.
   */
  it("renders the interactive ROI calculator", () => {
    render(<RootHomePage />);

    expect(screen.getByText(/See How Much You Save Every Month/i)).toBeInTheDocument();
  });

  /**
   * Test: Opens the interactive demo booking modal when clicking Book Live Demo.
   */
  it("opens the demo booking modal when clicking Book Live Demo", () => {
    render(<RootHomePage />);

    const bookDemoButtons = screen.getAllByRole("button", { name: /Book Live Demo/i });
    fireEvent.click(bookDemoButtons[0]);

    expect(screen.getByText(/Schedule Anan HMS Demo/i)).toBeInTheDocument();
    expect(screen.getByText(/Your Full Name \*/i)).toBeInTheDocument();
    expect(screen.getByText(/Work Email \*/i)).toBeInTheDocument();
  });

  /**
   * Test: Shows direct clinical console link when user is authenticated.
   */
  it("displays dashboard access button when user has an active session", () => {
    (useAuth as jest.Mock).mockReturnValue({
      isAuthenticated: true,
      user: { firstName: "Marcus", lastName: "Vance" },
      clinic: { name: "Apex Care Hospital" },
    });

    render(<RootHomePage />);

    expect(screen.getByText(/Go to Clinical Console →/i)).toBeInTheDocument();
  });
});
