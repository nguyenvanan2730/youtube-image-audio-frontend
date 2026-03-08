/**
 * Export Options Section Component
 *
 * Provides granular control over export content selection (F2):
 * - Toggle images, audio, translations, and metadata inclusion
 * - Language selection for translations
 * - Visual disabling of unavailable categories
 *
 * Features:
 * - Checkboxes for each export category
 * - Multi-language selection for translations
 * - Automatic disabling of unavailable resources
 * - Real-time option validation
 *
 * @see tasks/051_export-page-redesign/051_write-spec.md Feature F2
 */

"use client";

import { Card } from "@/components/ui/card";
import { Checkbox } from "@/components/ui/checkbox";
import { Label } from "@/components/ui/label";
import { ExportCreateRequest, ExportResourceStatusResponse } from "@/lib/api";

interface ExportOptionsSectionProps {
  exportOptions: ExportCreateRequest;
  onOptionsChange: (options: ExportCreateRequest) => void;
  resourceStatus: ExportResourceStatusResponse | null;
  selectedLanguages: string[];
  onLanguagesChange: (languages: string[]) => void;
}

const SUPPORTED_LANGUAGES = ["en", "vi", "ja"];

export function ExportOptionsSection({
  exportOptions,
  onOptionsChange,
  resourceStatus,
  selectedLanguages,
  onLanguagesChange,
}: ExportOptionsSectionProps) {
  type BooleanOptionKey = "include_images" | "include_audio" | "include_translations" | "include_metadata";

  const handleOptionChange = (key: BooleanOptionKey, value: boolean) => {
    onOptionsChange({
      ...exportOptions,
      [key]: value,
    });
  };

  const handleLanguageToggle = (language: string) => {
    if (selectedLanguages.includes(language)) {
      onLanguagesChange(selectedLanguages.filter((l) => l !== language));
    } else {
      onLanguagesChange([...selectedLanguages, language]);
    }
  };

  const imagesAvailable = resourceStatus?.images.available ?? 0;
  const audioAvailable = resourceStatus?.audio.available ?? 0;
  const metadataAvailable = resourceStatus?.metadata.available ?? 0;
  const translations = resourceStatus?.translations ?? {};

  const imagesDisabled = imagesAvailable === 0;
  const audioDisabled = audioAvailable === 0;
  const metadataDisabled = metadataAvailable === 0;
  const translationsDisabled = Object.keys(translations).length === 0;

  return (
    <Card className="bg-card border-border p-6">
      <h3 className="text-lg font-semibold text-foreground mb-4">Export Options</h3>

      <div className="space-y-6">
        {/* Category Checkboxes */}
        <div className="grid grid-cols-2 gap-4">
          {/* Images */}
          <div
            className={`flex items-center space-x-2 ${imagesDisabled ? "opacity-50 pointer-events-none" : ""}`}
          >
            <Checkbox
              id="include_images"
              checked={exportOptions.include_images && !imagesDisabled}
              onCheckedChange={(checked) =>
                handleOptionChange("include_images", checked as boolean)
              }
              disabled={imagesDisabled}
            />
            <Label
              htmlFor="include_images"
              className="cursor-pointer"
            >
              Include Images
            </Label>
          </div>

          {/* Audio */}
          <div
            className={`flex items-center space-x-2 ${audioDisabled ? "opacity-50 pointer-events-none" : ""}`}
          >
            <Checkbox
              id="include_audio"
              checked={exportOptions.include_audio && !audioDisabled}
              onCheckedChange={(checked) =>
                handleOptionChange("include_audio", checked as boolean)
              }
              disabled={audioDisabled}
            />
            <Label
              htmlFor="include_audio"
              className="cursor-pointer"
            >
              Include Audio
            </Label>
          </div>

          {/* Translations */}
          <div
            className={`flex items-center space-x-2 ${translationsDisabled ? "opacity-50 pointer-events-none" : ""}`}
          >
            <Checkbox
              id="include_translations"
              checked={exportOptions.include_translations && !translationsDisabled}
              onCheckedChange={(checked) =>
                handleOptionChange("include_translations", checked as boolean)
              }
              disabled={translationsDisabled}
            />
            <Label
              htmlFor="include_translations"
              className="cursor-pointer"
            >
              Include Translations
            </Label>
          </div>

          {/* Metadata */}
          <div
            className={`flex items-center space-x-2 ${metadataDisabled ? "opacity-50 pointer-events-none" : ""}`}
          >
            <Checkbox
              id="include_metadata"
              checked={exportOptions.include_metadata && !metadataDisabled}
              onCheckedChange={(checked) =>
                handleOptionChange("include_metadata", checked as boolean)
              }
              disabled={metadataDisabled}
            />
            <Label
              htmlFor="include_metadata"
              className="cursor-pointer"
            >
              Include Metadata
            </Label>
          </div>
        </div>

        {/* Language Selection */}
        {exportOptions.include_translations && !translationsDisabled && (
          <div className="border-t border-border pt-4">
            <Label className="block text-sm font-medium text-foreground mb-3">
              Select Languages ({selectedLanguages.length})
            </Label>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
              {SUPPORTED_LANGUAGES.map((language) => {
                const translationStatus = translations[language];
                const isAvailable = translationStatus && translationStatus.scenes > 0;
                const sceneCount = translationStatus?.scenes ?? 0;

                return (
                  <div
                    key={language}
                    className={`flex items-center space-x-2 ${
                      !isAvailable ? "opacity-50 pointer-events-none" : ""
                    }`}
                  >
                    <Checkbox
                      id={`language_${language}`}
                      checked={selectedLanguages.includes(language)}
                      onCheckedChange={() => handleLanguageToggle(language)}
                      disabled={!isAvailable}
                    />
                    <Label
                      htmlFor={`language_${language}`}
                      className="cursor-pointer text-sm"
                    >
                      {language.toUpperCase()} ({sceneCount})
                    </Label>
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </div>
    </Card>
  );
}
