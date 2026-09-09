import React from "react";
import { render, screen } from "@testing-library/react";
import "@testing-library/jest-dom";
import NotFound from "../src/app/not-found";

describe("NotFound Page", () => {
  it("renders page not found title and messages", () => {
    render(<NotFound />);

    // Check if the main heading exists
    expect(
      screen.getByRole("heading", { name: /Page Not Found/i }),
    ).toBeInTheDocument();

    // Check if redirect link exists
    const linkElement = screen.getByRole("link", {
      name: /Back to Dashboard/i,
    });
    expect(linkElement).toBeInTheDocument();
    expect(linkElement).toHaveAttribute("href", "/dashboard");
  });
});
