/**
 * Frontend Tests: MissingChannelLanguageError Component
 *
 * Tests validate that the component properly displays error state
 * when channel language is not configured.
 */

import React from "react";
import { render, screen } from "@testing-library/react";
import { MissingChannelLanguageError } from "@/components/MissingChannelLanguageError";

// Mock next/link
jest.mock("next/link", () => {
  return ({ children, href }: { children: React.ReactNode; href: string }) => (
    <a href={href}>{children}</a>
  );
});

describe("MissingChannelLanguageError Component", () => {
  it("should render error state with title", () => {
    render(<MissingChannelLanguageError />);

    expect(
      screen.getByText("Channel Language Not Configured")
    ).toBeInTheDocument();
  });

  it("should display error message", () => {
    render(<MissingChannelLanguageError operation="metadata generation" />);

    expect(
      screen.getByText(/This project's channel has no language setting/)
    ).toBeInTheDocument();
    expect(
      screen.getByText(/metadata generation/)
    ).toBeInTheDocument();
  });

  it("should show configuration instructions", () => {
    render(<MissingChannelLanguageError />);

    expect(screen.getByText("What you need to do:")).toBeInTheDocument();
    expect(screen.getByText(/Set the language/)).toBeInTheDocument();
  });

  it("should have link to configure channel", () => {
    render(
      <MissingChannelLanguageError
        channelId={5}
        projectId={10}
        operation="audio generation"
      />
    );

    const configLink = screen.getByRole("link", {
      name: /Configure Channel Language/i,
    });
    expect(configLink).toBeInTheDocument();
    expect(configLink).toHaveAttribute("href", "/admin/channels/5");
  });

  it("should have try again button when projectId provided", () => {
    render(
      <MissingChannelLanguageError projectId={10} channelId={5} />
    );

    expect(screen.getByRole("button", { name: /Try Again/i })).toBeInTheDocument();
  });

  it("should not have try again button without projectId", () => {
    render(<MissingChannelLanguageError channelId={5} />);

    expect(
      screen.queryByRole("button", { name: /Try Again/i })
    ).not.toBeInTheDocument();
  });

  it("should use default operation text", () => {
    render(<MissingChannelLanguageError />);

    expect(
      screen.getByText(/this operation/)
    ).toBeInTheDocument();
  });

  it("should display custom operation text", () => {
    render(
      <MissingChannelLanguageError operation="subtitle generation" />
    );

    expect(
      screen.getByText(/subtitle generation/)
    ).toBeInTheDocument();
  });

  it("should have proper button styling classes", () => {
    const { container } = render(
      <MissingChannelLanguageError channelId={5} />
    );

    const configButton = screen.getByRole("link", {
      name: /Configure Channel Language/i,
    });
    expect(configButton.className).toMatch(/bg-blue-600/);
    expect(configButton.className).toMatch(/text-white/);
  });

  it("should explain importance of language", () => {
    render(<MissingChannelLanguageError />);

    expect(
      screen.getByText(
        /Language is the foundation for all content generation/
      )
    ).toBeInTheDocument();
  });
});

describe("MissingChannelLanguageError - Language Flow Validation", () => {
  it("should remind users that language is required for all operations", () => {
    render(
      <MissingChannelLanguageError
        operation="scene generation"
        channelId={1}
        projectId={1}
      />
    );

    // Verify error component is shown instead of allowing operations
    expect(
      screen.getByText("Channel Language Not Configured")
    ).toBeInTheDocument();

    // Verify it blocks the operation
    expect(
      screen.getByText(/scene generation/)
    ).toBeInTheDocument();
  });

  it("should guide users to channel configuration", () => {
    render(
      <MissingChannelLanguageError
        channelId={42}
        operation="metadata generation"
      />
    );

    const configLink = screen.getByRole("link", {
      name: /Configure Channel Language/i,
    });

    // Verify the link points to correct channel
    expect(configLink).toHaveAttribute("href", "/admin/channels/42");
  });
});
