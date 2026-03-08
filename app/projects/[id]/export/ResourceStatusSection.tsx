/**
 * Resource Status Section Component
 *
 * Displays real-time availability status of all exportable resources (F1):
 * - Images: Number of scenes with generated images
 * - Audio: Combined audio file availability
 * - Translations: Per-language translation status with scene counts
 * - Metadata: YouTube metadata availability
 *
 * Features:
 * - Real-time status updates via refresh button
 * - On-demand translation generation (F3)
 * - Visual indicators for ready/incomplete resources
 * - Progress tracking for translation generation
 *
 * @see tasks/051_export-page-redesign/051_write-spec.md Feature F1 & F3
 */

"use client";

import { useState } from "react";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { ExportResourceStatusResponse, translateScenes } from "@/lib/api";
import { AlertCircle, RefreshCw, Loader2 } from "lucide-react";

interface ResourceStatusSectionProps {
  projectId: string;
  resourceStatus: ExportResourceStatusResponse | null;
  loading: boolean;
  onRefresh: () => Promise<void>;
  sourceLanguage?: string;
  onTranslationComplete?: () => Promise<void>;
}

const DEFAULT_TRANSLATE_FIELDS = ["text", "scene_description", "voice_over", "vocab"];

export function ResourceStatusSection({
  projectId,
  resourceStatus,
  loading,
  onRefresh,
  sourceLanguage = "en",
  onTranslationComplete,
}: ResourceStatusSectionProps) {
  const [translatingLanguage, setTranslatingLanguage] = useState<string | null>(null);
  const [translationError, setTranslationError] = useState<string | null>(null);
  const [refreshing, setRefreshing] = useState(false);

  const handleRefresh = async () => {
    setRefreshing(true);
    try {
      await onRefresh();
      setTranslationError(null);
    } catch (error) {
      setTranslationError(error instanceof Error ? error.message : "Failed to refresh");
    } finally {
      setRefreshing(false);
    }
  };

  const handleTranslate = async (targetLanguage: string) => {
    setTranslatingLanguage(targetLanguage);
    setTranslationError(null);

    try {
      const response = await translateScenes(
        projectId,
        sourceLanguage,
        targetLanguage,
        DEFAULT_TRANSLATE_FIELDS
      );

      if (!response.success) {
        throw new Error(response.message || "Translation failed");
      }

      // Refresh resource status to show updated translation counts
      await onTranslationComplete?.();
    } catch (error) {
      setTranslationError(error instanceof Error ? error.message : "Translation failed");
    } finally {
      setTranslatingLanguage(null);
    }
  };

  if (!resourceStatus) {
    return null;
  }

  const { images, audio, metadata, translations } = resourceStatus;
  const imagesPercentage = images.total > 0 ? Math.round((images.available / images.total) * 100) : 0;
  const audioReady = audio.available > 0;
  const metadataReady = metadata.available > 0;

  return (
    <Card className="bg-card border-border p-6">
      <div className="flex items-center justify-between mb-4">
        <h3 className="text-lg font-semibold text-foreground">Resource Status</h3>
        <Button
          variant="outline"
          size="sm"
          onClick={handleRefresh}
          disabled={refreshing || loading}
        >
          {refreshing ? (
            <>
              <Loader2 className="w-4 h-4 mr-2 animate-spin" />
              Refreshing...
            </>
          ) : (
            <>
              <RefreshCw className="w-4 h-4 mr-2" />
              Refresh
            </>
          )}
        </Button>
      </div>

      {translationError && (
        <div className="mb-4 p-3 rounded border border-destructive/30 bg-destructive/10 flex gap-2">
          <AlertCircle className="w-4 h-4 text-destructive mt-0.5 flex-shrink-0" />
          <div className="text-sm text-destructive">{translationError}</div>
        </div>
      )}

      <div className="space-y-4">
        {/* Images */}
        <div className="border-b border-border pb-4 last:border-0">
          <div className="flex items-center justify-between mb-2">
            <span className="text-sm font-medium text-foreground">Images</span>
            <Badge variant={images.ready ? "default" : "secondary"}>
              {images.available}/{images.total} ready
            </Badge>
          </div>
          <Progress value={imagesPercentage} className="h-2" />
          <p className="text-xs text-muted-foreground mt-1">{imagesPercentage}% of scenes have images</p>
        </div>

        {/* Audio */}
        <div className="border-b border-border pb-4 last:border-0">
          <div className="flex items-center justify-between">
            <span className="text-sm font-medium text-foreground">Audio</span>
            <Badge variant={audioReady ? "default" : "secondary"}>
              {audioReady ? "Ready" : "Missing"}
            </Badge>
          </div>
          <p className="text-xs text-muted-foreground mt-1">
            {audioReady ? "Combined audio file available" : "No audio file available"}
          </p>
        </div>

        {/* Translations */}
        {Object.keys(translations).length > 0 && (
          <div className="border-b border-border pb-4 last:border-0">
            <p className="text-sm font-medium text-foreground mb-3">Translations</p>
            <div className="space-y-2">
              {Object.entries(translations).map(([language, status]) => (
                <div
                  key={language}
                  className="flex items-center justify-between p-2 rounded border border-border hover:bg-muted/50"
                >
                  <div>
                    <span className="text-sm font-medium text-foreground">
                      {language.toUpperCase()}
                    </span>
                    <p className="text-xs text-muted-foreground">
                      {status.scenes} scene{status.scenes !== 1 ? "s" : ""} translated
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <Badge variant={status.ready ? "default" : "secondary"}>
                      {status.ready ? "Ready" : "Incomplete"}
                    </Badge>
                    {!status.ready && status.can_generate && (
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => handleTranslate(language)}
                        disabled={translatingLanguage !== null}
                      >
                        {translatingLanguage === language ? (
                          <>
                            <Loader2 className="w-3 h-3 mr-1 animate-spin" />
                            Translating...
                          </>
                        ) : (
                          "Generate"
                        )}
                      </Button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Metadata */}
        <div>
          <div className="flex items-center justify-between">
            <span className="text-sm font-medium text-foreground">Metadata</span>
            <Badge variant={metadataReady ? "default" : "secondary"}>
              {metadata.available}/{metadata.total} ready
            </Badge>
          </div>
          <p className="text-xs text-muted-foreground mt-1">
            {metadataReady ? "YouTube metadata available" : "YouTube metadata not available"}
          </p>
        </div>
      </div>
    </Card>
  );
}
