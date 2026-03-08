import React from "react";
import { render, screen, fireEvent } from "@testing-library/react";
import { ExportOptionsSection } from "../ExportOptionsSection";
import { ExportCreateRequest, ExportResourceStatusResponse } from "@/lib/api";

describe("ExportOptionsSection", () => {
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
    exportOptions: {
      include_images: true,
      include_audio: true,
      include_translations: false,
      include_metadata: false,
    } as ExportCreateRequest,
    onOptionsChange: jest.fn(),
    resourceStatus: mockResourceStatus,
    selectedLanguages: [],
    onLanguagesChange: jest.fn(),
  };

  it("renders all category checkboxes", () => {
    render(<ExportOptionsSection {...defaultProps} />);

    expect(screen.getByLabelText("Include Images")).toBeInTheDocument();
    expect(screen.getByLabelText("Include Audio")).toBeInTheDocument();
    expect(screen.getByLabelText("Include Translations")).toBeInTheDocument();
    expect(screen.getByLabelText("Include Metadata")).toBeInTheDocument();
  });

  it("disables metadata checkbox when no metadata available", () => {
    render(<ExportOptionsSection {...defaultProps} />);
    const metadataCheckbox = screen.getByLabelText("Include Metadata") as HTMLInputElement;
    expect(metadataCheckbox).toBeDisabled();
  });

  it("enables metadata checkbox when available", () => {
    const status = {
      ...mockResourceStatus,
      metadata: { available: 1, total: 1, ready: true },
    };
    render(
      <ExportOptionsSection
        {...defaultProps}
        resourceStatus={status}
      />
    );
    const metadataCheckbox = screen.getByLabelText("Include Metadata") as HTMLInputElement;
    expect(metadataCheckbox).not.toBeDisabled();
  });

  it("calls onOptionsChange when checkbox is toggled", () => {
    const onOptionChange = jest.fn();
    render(
      <ExportOptionsSection
        {...defaultProps}
        onOptionsChange={onOptionChange}
      />
    );

    const imageCheckbox = screen.getByLabelText("Include Images");
    fireEvent.click(imageCheckbox);

    expect(onOptionChange).toHaveBeenCalledWith(
      expect.objectContaining({
        include_images: false,
      })
    );
  });

  it("shows language selection when translations are enabled", () => {
    render(
      <ExportOptionsSection
        {...defaultProps}
        exportOptions={{
          ...defaultProps.exportOptions,
          include_translations: true,
        }}
      />
    );

    expect(screen.getByText(/Select Languages/i)).toBeInTheDocument();
    expect(screen.getByLabelText(/EN \(10\)/)).toBeInTheDocument();
    expect(screen.getByLabelText(/JA \(0\)/)).toBeInTheDocument();
  });

  it("hides language selection when translations are disabled", () => {
    render(
      <ExportOptionsSection
        {...defaultProps}
        exportOptions={{
          ...defaultProps.exportOptions,
          include_translations: false,
        }}
      />
    );

    expect(screen.queryByText(/Select Languages/i)).not.toBeInTheDocument();
  });

  it("calls onLanguagesChange when language is toggled", () => {
    const onLanguagesChange = jest.fn();
    render(
      <ExportOptionsSection
        {...defaultProps}
        exportOptions={{
          ...defaultProps.exportOptions,
          include_translations: true,
        }}
        onLanguagesChange={onLanguagesChange}
      />
    );

    const enCheckbox = screen.getByLabelText(/EN \(10\)/);
    fireEvent.click(enCheckbox);

    expect(onLanguagesChange).toHaveBeenCalledWith(["en"]);
  });

  it("disables languages with no translations", () => {
    render(
      <ExportOptionsSection
        {...defaultProps}
        exportOptions={{
          ...defaultProps.exportOptions,
          include_translations: true,
        }}
      />
    );

    const jaCheckbox = screen.getByLabelText(/JA \(0\)/) as HTMLInputElement;
    expect(jaCheckbox).toBeDisabled();
  });

  it("enables languages with translations", () => {
    render(
      <ExportOptionsSection
        {...defaultProps}
        exportOptions={{
          ...defaultProps.exportOptions,
          include_translations: true,
        }}
      />
    );

    const enCheckbox = screen.getByLabelText(/EN \(10\)/) as HTMLInputElement;
    expect(enCheckbox).not.toBeDisabled();
  });

  it("shows selected language count", () => {
    render(
      <ExportOptionsSection
        {...defaultProps}
        exportOptions={{
          ...defaultProps.exportOptions,
          include_translations: true,
        }}
        selectedLanguages={["en", "ja"]}
      />
    );

    expect(screen.getByText(/Select Languages \(2\)/)).toBeInTheDocument();
  });
});
