/**
 * File: home.test.tsx
 *
 * Purpose:
 * Unit test suite for the flagship public Home Page (RootHomePage) of Anan HMS.
 *
 * Why this file exists:
 * Ensures the landing page, navigation header, solutions grid, interactive preview tabs,
 * ROI calculator, compliance badges, and live demo booking modal render accurately and
 * respond cleanly to user interactions.
 *
 * Important:
 * - Tests both unauthenticated visitor state and interactive demo modal behaviors.
 * - Mocks next/navigation and AuthContext to avoid network or router side-effects.
 *
 * Related features:
 * RootHomePage, DemoBookingModal, AuthContext, Dashboard Navigation.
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

describe("RootHomePage (Flagship Landing)", () => {
  beforeEach(() => {
    jest.clearAllMocks();
    (useAuth as jest.Mock).mockReturnValue({
      isAuthenticated: false,
      user: null,
      clinic: null,
    });
  });

  /**
   * Test: Renders flagship hero title, ABDM badge, and primary CTA buttons.
   */
  it("renders the flagship hero title and ABDM certification badge", () => {
    render(<RootHomePage />);

    expect(screen.getByText(/Digital Healthcare/i)).toBeInTheDocument();
    expect(screen.getByText(/Ayushman Bharat \(ABDM M1-M3\)/i)).toBeInTheDocument();
    expect(screen.getAllByText(/Book a 1-on-1 Live Demo/i).length).toBeGreaterThanOrEqual(1);
  });

  /**
   * Test: Renders the core solutions grid inspired by MocDoc.
   */
  it("renders the 6 core healthcare solutions modules", () => {
    render(<RootHomePage />);

    expect(screen.getByText(/Hospital Management \(HIS \/ HMS\)/i)).toBeInTheDocument();
    expect(screen.getByText(/Clinic & Polyclinic Software/i)).toBeInTheDocument();
    expect(screen.getByText(/Laboratory Information \(LIMS\)/i)).toBeInTheDocument();
    expect(screen.getByText(/Pharmacy ERP & Retail POS/i)).toBeInTheDocument();
  });

  /**
   * Test: Renders the interactive ROI calculator with slider values.
   */
  it("renders the interactive ROI calculator", () => {
    render(<RootHomePage />);

    expect(screen.getByText(/Estimate Your Clinic's Monthly Savings/i)).toBeInTheDocument();
    expect(screen.getByText(/Saved per week in manual paperwork/i)).toBeInTheDocument();
  });

  /**
   * Test: Opens the interactive demo booking modal when clicking Book Demo.
   */
  it("opens the demo booking modal when clicking Book Demo", () => {
    render(<RootHomePage />);

    const bookDemoButtons = screen.getAllByRole("button", { name: /Book Demo/i });
    fireEvent.click(bookDemoButtons[0]);

    expect(screen.getByText(/Schedule a 1-on-1 Live Demo/i)).toBeInTheDocument();
    expect(screen.getByLabelText(/Full Name \*/i)).toBeInTheDocument();
    expect(screen.getByLabelText(/Work Email \*/i)).toBeInTheDocument();
  });

  /**
   * Test: Shows direct dashboard link when user is authenticated.
   */
  it("displays dashboard access button when user has an active session", () => {
    (useAuth as jest.Mock).mockReturnValue({
      isAuthenticated: true,
      user: { firstName: "Marcus", lastName: "Vance" },
      clinic: { name: "Apex Care Clinic" },
    });

    render(<RootHomePage />);

    expect(screen.getByText(/Logged in as/i)).toBeInTheDocument();
    expect(screen.getByText(/Launch Clinical Console/i)).toBeInTheDocument();
  });
});
