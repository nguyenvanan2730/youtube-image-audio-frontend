import React from "react";
import { render, screen, fireEvent, waitFor } from "@testing-library/react";
import { ExportProgressSection } from "../ExportProgressSection";
import { ExportCreateRequest, createExportWithSSE } from "@/lib/api";
import * as apiModule from "@/lib/api";

jest.mock("@/lib/api", () => ({
  ...jest.requireActual("@/lib/api"),
  createExportWithSSE: jest.fn(),
}));

describe("ExportProgressSection", () => {
  const defaultProps = {
    projectId: "123",
    exportOptions: {
      include_images: true,
      include_audio: true,
      include_translations: true,
      include_metadata: false,
    } as ExportCreateRequest,
    disabled: false,
    onExportComplete: jest.fn(),
  };

  beforeEach(() => {
    jest.clearAllMocks();
  });

  it("renders Create Export button initially", () => {
    (createExportWithSSE as jest.Mock).mockReturnValue({
      abort: jest.fn(),
    });

    render(<ExportProgressSection {...defaultProps} />);

    expect(screen.getByRole("button", { name: /Create Export/ })).toBeInTheDocument();
  });

  it("disables Create Export button when disabled prop is true", () => {
    render(<ExportProgressSection {...defaultProps} disabled={true} />);

    expect(screen.getByRole("button", { name: /Create Export/ })).toBeDisabled();
  });

  it("disables Create Export button when no options selected", () => {
    const emptyOptions: ExportCreateRequest = {
      include_images: false,
      include_audio: false,
      include_translations: false,
      include_metadata: false,
    };

    render(<ExportProgressSection {...defaultProps} exportOptions={emptyOptions} />);

    expect(screen.getByRole("button", { name: /Create Export/ })).toBeDisabled();
  });

  it("calls createExportWithSSE when Create Export is clicked", async () => {
    const mockAbortController = { abort: jest.fn() };
    (createExportWithSSE as jest.Mock).mockReturnValue(mockAbortController);

    render(<ExportProgressSection {...defaultProps} />);

    const button = screen.getByRole("button", { name: /Create Export/ });
    fireEvent.click(button);

    await waitFor(() => {
      expect(createExportWithSSE).toHaveBeenCalledWith(
        "123",
        expect.objectContaining(defaultProps.exportOptions),
        expect.any(Function),
        expect.any(Function),
        expect.any(Function)
      );
    });
  });

  it("shows progress bar during export", async () => {
    let onEventCallback: any;
    (createExportWithSSE as jest.Mock).mockImplementation(
      (projectId, options, onEvent) => {
        onEventCallback = onEvent;
        return { abort: jest.fn() };
      }
    );

    render(<ExportProgressSection {...defaultProps} />);

    const button = screen.getByRole("button", { name: /Create Export/ });
    fireEvent.click(button);

    // Simulate SSE start event
    onEventCallback({ type: "start", total: 100, message: "Starting export" });

    await waitFor(() => {
      expect(screen.getByRole("progressbar")).toBeInTheDocument();
      expect(screen.getByText(/0 of 100 items processed/)).toBeInTheDocument();
    });
  });

  it("updates progress percentage from SSE events", async () => {
    let onEventCallback: any;
    (createExportWithSSE as jest.Mock).mockImplementation(
      (projectId, options, onEvent) => {
        onEventCallback = onEvent;
        return { abort: jest.fn() };
      }
    );

    render(<ExportProgressSection {...defaultProps} />);

    const button = screen.getByRole("button", { name: /Create Export/ });
    fireEvent.click(button);

    onEventCallback({ type: "start", total: 100 });
    onEventCallback({
      type: "progress",
      stage: "images",
      current: 50,
      total: 100,
    });

    await waitFor(() => {
      expect(screen.getByText("50 of 100 items processed")).toBeInTheDocument();
    });
  });

  it("shows completion state with filename and size", async () => {
    let onEventCallback: any;
    (createExportWithSSE as jest.Mock).mockImplementation(
      (projectId, options, onEvent) => {
        onEventCallback = onEvent;
        return { abort: jest.fn() };
      }
    );

    render(<ExportProgressSection {...defaultProps} />);

    const button = screen.getByRole("button", { name: /Create Export/ });
    fireEvent.click(button);

    onEventCallback({
      type: "completed",
      filename: "export_123.zip",
      size_mb: 15.5,
      download_url: "/api/download?file=export_123.zip",
    });

    await waitFor(() => {
      expect(screen.getByText("Export Complete!")).toBeInTheDocument();
      expect(screen.getByText("export_123.zip")).toBeInTheDocument();
      expect(screen.getByText("15.50 MB")).toBeInTheDocument();
    });
  });

  it("shows Download button in completed state", async () => {
    let onEventCallback: any;
    (createExportWithSSE as jest.Mock).mockImplementation(
      (projectId, options, onEvent) => {
        onEventCallback = onEvent;
        return { abort: jest.fn() };
      }
    );

    render(<ExportProgressSection {...defaultProps} />);

    const button = screen.getByRole("button", { name: /Create Export/ });
    fireEvent.click(button);

    onEventCallback({
      type: "completed",
      filename: "export_123.zip",
      size_mb: 15.5,
      download_url: "/api/download?file=export_123.zip",
    });

    await waitFor(() => {
      expect(screen.getByRole("button", { name: /Download ZIP/ })).toBeInTheDocument();
    });
  });

  it("shows error state with retry button on error", async () => {
    let onErrorCallback: any;
    (createExportWithSSE as jest.Mock).mockImplementation(
      (projectId, options, onEvent, onError) => {
        onErrorCallback = onError;
        return { abort: jest.fn() };
      }
    );

    render(<ExportProgressSection {...defaultProps} />);

    const button = screen.getByRole("button", { name: /Create Export/ });
    fireEvent.click(button);

    onErrorCallback(new Error("Export failed due to server error"));

    await waitFor(() => {
      expect(screen.getByText(/Export failed due to server error/)).toBeInTheDocument();
      expect(screen.getByRole("button", { name: /Retry Export/ })).toBeInTheDocument();
    });
  });

  it("calls onExportComplete callback when export completes", async () => {
    const onExportComplete = jest.fn();
    let onEventCallback: any;
    (createExportWithSSE as jest.Mock).mockImplementation(
      (projectId, options, onEvent) => {
        onEventCallback = onEvent;
        return { abort: jest.fn() };
      }
    );

    render(
      <ExportProgressSection
        {...defaultProps}
        onExportComplete={onExportComplete}
      />
    );

    const button = screen.getByRole("button", { name: /Create Export/ });
    fireEvent.click(button);

    onEventCallback({
      type: "completed",
      filename: "export_123.zip",
      size_mb: 15.5,
    });

    await waitFor(() => {
      expect(onExportComplete).toHaveBeenCalled();
    });
  });

  it("includes languages in export request when provided", async () => {
    (createExportWithSSE as jest.Mock).mockReturnValue({
      abort: jest.fn(),
    });

    render(
      <ExportProgressSection
        {...defaultProps}
        exportOptions={{
          ...defaultProps.exportOptions,
          languages: ["en", "ja"],
        }}
      />
    );

    const button = screen.getByRole("button", { name: /Create Export/ });
    fireEvent.click(button);

    await waitFor(() => {
      expect(createExportWithSSE).toHaveBeenCalledWith(
        "123",
        expect.objectContaining({
          languages: ["en", "ja"],
        }),
        expect.any(Function),
        expect.any(Function),
        expect.any(Function)
      );
    });
  });

  it("shows Cancel button during export", async () => {
    (createExportWithSSE as jest.Mock).mockReturnValue({
      abort: jest.fn(),
    });

    render(<ExportProgressSection {...defaultProps} />);

    const button = screen.getByRole("button", { name: /Create Export/ });
    fireEvent.click(button);

    await waitFor(() => {
      expect(screen.getByRole("button", { name: /Cancel/ })).toBeInTheDocument();
    });
  });

  it("aborts export when Cancel is clicked", async () => {
    const mockAbortController = { abort: jest.fn() };
    (createExportWithSSE as jest.Mock).mockReturnValue(mockAbortController);

    render(<ExportProgressSection {...defaultProps} />);

    const createButton = screen.getByRole("button", { name: /Create Export/ });
    fireEvent.click(createButton);

    await waitFor(() => {
      const cancelButton = screen.getByRole("button", { name: /Cancel/ });
      fireEvent.click(cancelButton);
    });

    expect(mockAbortController.abort).toHaveBeenCalled();
  });

  it("tracks completed stages", async () => {
    let onEventCallback: any;
    (createExportWithSSE as jest.Mock).mockImplementation(
      (projectId, options, onEvent) => {
        onEventCallback = onEvent;
        return { abort: jest.fn() };
      }
    );

    render(<ExportProgressSection {...defaultProps} />);

    const button = screen.getByRole("button", { name: /Create Export/ });
    fireEvent.click(button);

    onEventCallback({ type: "start", total: 100 });
    onEventCallback({
      type: "category_complete",
      category: "images",
      current: 10,
      total: 100,
    });

    await waitFor(() => {
      expect(screen.getByText("images")).toBeInTheDocument();
    });
  });
});
