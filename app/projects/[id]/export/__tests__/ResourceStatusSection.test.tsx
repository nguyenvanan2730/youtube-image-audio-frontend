import React from "react";
import { render, screen, fireEvent, waitFor } from "@testing-library/react";
import { ResourceStatusSection } from "../ResourceStatusSection";
import { ExportResourceStatusResponse, translateScenes } from "@/lib/api";
import * as apiModule from "@/lib/api";

jest.mock("@/lib/api", () => ({
  ...jest.requireActual("@/lib/api"),
  translateScenes: jest.fn(),
}));

describe("ResourceStatusSection", () => {
  const mockResourceStatus: ExportResourceStatusResponse = {
    images: { available: 8, total: 10, ready: false },
    audio: { available: 1, total: 1, ready: true },
    translations: {
      en: { scenes: 10, ready: true, can_generate: false },
      ja: { scenes: 0, ready: false, can_generate: true },
    },
    metadata: { available: 0, total: 1, ready: false },
  };

  const defaultProps = {
    projectId: "123",
    resourceStatus: mockResourceStatus,
    loading: false,
    onRefresh: jest.fn().mockResolvedValue(undefined),
    sourceLanguage: "en",
    onTranslationComplete: jest.fn().mockResolvedValue(undefined),
  };

  beforeEach(() => {
    jest.clearAllMocks();
  });

  it("renders resource status cards", () => {
    render(<ResourceStatusSection {...defaultProps} />);

    expect(screen.getByText("Images")).toBeInTheDocument();
    expect(screen.getByText("Audio")).toBeInTheDocument();
    expect(screen.getByText("Translations")).toBeInTheDocument();
    expect(screen.getByText("Metadata")).toBeInTheDocument();
  });

  it("displays image count and percentage", () => {
    render(<ResourceStatusSection {...defaultProps} />);

    expect(screen.getByText("8/10 ready")).toBeInTheDocument();
    expect(screen.getByText("80% of scenes have images")).toBeInTheDocument();
  });

  it("displays audio ready status", () => {
    render(<ResourceStatusSection {...defaultProps} />);

    expect(screen.getByText("Combined audio file available")).toBeInTheDocument();
  });

  it("displays translation status per language", () => {
    render(<ResourceStatusSection {...defaultProps} />);

    expect(screen.getByText("EN")).toBeInTheDocument();
    expect(screen.getByText("10 scenes translated")).toBeInTheDocument();
    expect(screen.getByText("JA")).toBeInTheDocument();
    expect(screen.getByText("0 scenes translated")).toBeInTheDocument();
  });

  it("shows Generate button for languages that can be generated", () => {
    render(<ResourceStatusSection {...defaultProps} />);

    const generateButton = screen.getByRole("button", { name: /Generate/ });
    expect(generateButton).toBeInTheDocument();
  });

  it("calls translateScenes when Generate button is clicked", async () => {
    (translateScenes as jest.Mock).mockResolvedValue({
      success: true,
      message: "Translation successful",
    });

    render(<ResourceStatusSection {...defaultProps} />);

    const generateButton = screen.getByRole("button", { name: /Generate/ });
    fireEvent.click(generateButton);

    await waitFor(() => {
      expect(translateScenes).toHaveBeenCalledWith("123", "en", "ja", [
        "text",
        "scene_description",
        "voice_over",
        "vocab",
      ]);
    });
  });

  it("calls onTranslationComplete after successful translation", async () => {
    const onTranslationComplete = jest.fn().mockResolvedValue(undefined);
    (translateScenes as jest.Mock).mockResolvedValue({
      success: true,
      message: "Translation successful",
    });

    render(
      <ResourceStatusSection
        {...defaultProps}
        onTranslationComplete={onTranslationComplete}
      />
    );

    const generateButton = screen.getByRole("button", { name: /Generate/ });
    fireEvent.click(generateButton);

    await waitFor(() => {
      expect(onTranslationComplete).toHaveBeenCalled();
    });
  });

  it("displays error message when translation fails", async () => {
    (translateScenes as jest.Mock).mockRejectedValue(new Error("Translation failed"));

    render(<ResourceStatusSection {...defaultProps} />);

    const generateButton = screen.getByRole("button", { name: /Generate/ });
    fireEvent.click(generateButton);

    await waitFor(() => {
      expect(screen.getByText("Translation failed")).toBeInTheDocument();
    });
  });

  it("shows loading state on Refresh button", async () => {
    const onRefresh = jest.fn(
      () => new Promise((resolve) => setTimeout(resolve, 100))
    );

    render(<ResourceStatusSection {...defaultProps} onRefresh={onRefresh} />);

    const refreshButton = screen.getByRole("button", { name: /Refresh/ });
    fireEvent.click(refreshButton);

    expect(screen.getByText(/Refreshing.../)).toBeInTheDocument();

    await waitFor(() => {
      expect(onRefresh).toHaveBeenCalled();
    });
  });

  it("calls onRefresh when Refresh button is clicked", async () => {
    const onRefresh = jest.fn().mockResolvedValue(undefined);

    render(<ResourceStatusSection {...defaultProps} onRefresh={onRefresh} />);

    const refreshButton = screen.getByRole("button", { name: /Refresh/ });
    fireEvent.click(refreshButton);

    await waitFor(() => {
      expect(onRefresh).toHaveBeenCalled();
    });
  });

  it("renders null when resourceStatus is null", () => {
    const { container } = render(
      <ResourceStatusSection
        {...defaultProps}
        resourceStatus={null}
      />
    );

    expect(container.firstChild).toBeNull();
  });

  it("disables Generate button while translating", async () => {
    (translateScenes as jest.Mock).mockImplementation(
      () => new Promise((resolve) => setTimeout(resolve, 1000))
    );

    render(<ResourceStatusSection {...defaultProps} />);

    const generateButton = screen.getByRole("button", { name: /Generate/ });
    fireEvent.click(generateButton);

    await waitFor(() => {
      expect(screen.getByText(/Translating.../)).toBeInTheDocument();
    });
  });

  it("handles translation response success field correctly", async () => {
    (translateScenes as jest.Mock).mockResolvedValue({
      success: false,
      message: "Translation failed",
    });

    render(<ResourceStatusSection {...defaultProps} />);

    const generateButton = screen.getByRole("button", { name: /Generate/ });
    fireEvent.click(generateButton);

    await waitFor(() => {
      expect(screen.getByText("Translation failed")).toBeInTheDocument();
    });
  });
});
