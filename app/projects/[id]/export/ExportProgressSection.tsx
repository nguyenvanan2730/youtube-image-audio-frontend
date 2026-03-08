/**
 * Export Progress Section Component
 *
 * Manages export creation and download with real-time progress tracking (F4 & F5):
 * - SSE streaming for live progress updates
 * - Stage-by-stage progress display
 * - Error handling and retry functionality
 * - Download interface for completed exports
 *
 * Features:
 * - Real-time progress bar with stage indicators
 * - Server-Sent Events (SSE) for live updates
 * - Automatic download URL generation
 * - Export retry on failure
 * - Progress tracking per category (images, audio, translations, metadata)
 *
 * @see tasks/051_export-page-redesign/051_write-spec.md Feature F4 & F5
 */

"use client";

import { useState, useRef, useEffect } from "react";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { Badge } from "@/components/ui/badge";
import { Alert, AlertDescription } from "@/components/ui/alert";
import {
  createExportWithSSE,
  ExportCreateRequest,
  ExportSSEEvent,
  downloadExportFile,
} from "@/lib/api";
import { AlertCircle, Download, RotateCcw, Loader2 } from "lucide-react";

interface ExportProgressSectionProps {
  projectId: string;
  exportOptions: ExportCreateRequest;
  disabled?: boolean;
  onExportComplete?: () => void;
}

interface ExportState {
  status: "idle" | "exporting" | "completed" | "error";
  progress: number;
  total: number;
  currentStage?: string;
  currentMessage?: string;
  completedStages: string[];
  error?: string;
  result?: {
    filename: string;
    size_mb: number;
    download_url: string;
  };
}

const STAGE_LABELS: Record<string, string> = {
  images: "Processing images",
  audio: "Exporting audio",
  translations: "Exporting translations",
  metadata: "Exporting metadata",
};

export function ExportProgressSection({
  projectId,
  exportOptions,
  disabled = false,
  onExportComplete,
}: ExportProgressSectionProps) {
  const [state, setState] = useState<ExportState>({
    status: "idle",
    progress: 0,
    total: 0,
    completedStages: [],
  });

  const abortControllerRef = useRef<AbortController | null>(null);
  const hasAtLeastOneOption = Object.values(exportOptions).some(
    (v) => typeof v === "boolean" && v === true
  );

  // Cleanup SSE stream on unmount
  useEffect(() => {
    return () => {
      abortControllerRef.current?.abort();
    };
  }, []);

  const handleExport = () => {
    setState({
      status: "exporting",
      progress: 0,
      total: 0,
      completedStages: [],
    });

    abortControllerRef.current = createExportWithSSE(
      projectId,
      exportOptions,
      (event: ExportSSEEvent) => {
        if (event.type === "start") {
          setState((prev) => ({
            ...prev,
            total: event.total ?? 0,
            currentMessage: event.message,
          }));
        } else if (event.type === "progress") {
          setState((prev) => ({
            ...prev,
            progress: event.current ?? 0,
            total: event.total ?? prev.total,
            currentStage: event.stage ? STAGE_LABELS[event.stage] : "Processing",
            currentMessage: event.message,
          }));
        } else if (event.type === "category_complete") {
          setState((prev) => ({
            ...prev,
            progress: event.current ?? 0,
            total: event.total ?? prev.total,
            completedStages: event.category
              ? [...prev.completedStages, event.category]
              : prev.completedStages,
            currentMessage: event.message,
          }));
        } else if (event.type === "completed") {
          setState((prev) => ({
            ...prev,
            status: "completed",
            progress: prev.total,
            result: {
              filename: event.filename ?? "export.zip",
              size_mb: event.size_mb ?? 0,
              download_url: event.download_url ?? "",
            },
            completedStages: ["images", "audio", "translations", "metadata"],
          }));
          onExportComplete?.();
        } else if (event.type === "error") {
          setState((prev) => ({
            ...prev,
            status: "error",
            error: event.message ?? "Export failed",
          }));
        }
      },
      (error: Error) => {
        setState((prev) => ({
          ...prev,
          status: "error",
          error: error.message,
        }));
      },
      () => {
        // Completion is handled by "completed" event
      }
    );
  };

  const handleCancel = () => {
    abortControllerRef.current?.abort();
    setState({
      status: "idle",
      progress: 0,
      total: 0,
      completedStages: [],
    });
  };

  const handleRetry = handleExport;

  const [downloading, setDownloading] = useState(false);

  const handleDownload = async () => {
    if (!state.result) return;

    setDownloading(true);
    try {
      await downloadExportFile(projectId, state.result.filename);
    } catch (error) {
      setState((prev) => ({
        ...prev,
        status: "error",
        error: error instanceof Error ? error.message : "Download failed",
      }));
    } finally {
      setDownloading(false);
    }
  };

  const handleNewExport = () => {
    setState({
      status: "idle",
      progress: 0,
      total: 0,
      completedStages: [],
    });
  };

  const progressPercentage = state.total > 0 ? Math.round((state.progress / state.total) * 100) : 0;

  // Show export button and progress when idle or exporting
  if (state.status === "idle" || state.status === "exporting") {
    return (
      <Card className="bg-card border-border p-6">
        <div className="space-y-4">
          <Button
            onClick={handleExport}
            disabled={disabled || !hasAtLeastOneOption || state.status === "exporting"}
            size="lg"
            className="w-full"
          >
            {state.status === "exporting" ? (
              <>
                <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                Creating Export...
              </>
            ) : (
              "Create Export"
            )}
          </Button>

          {state.status === "exporting" && (
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <div className="text-sm font-medium text-foreground">
                  {state.currentStage || "Preparing export..."}
                </div>
                <Badge variant="outline">{progressPercentage}%</Badge>
              </div>
              <Progress value={progressPercentage} className="h-2" />
              <div className="flex justify-between text-xs text-muted-foreground">
                <span>{state.progress} of {state.total} items processed</span>
                <Button
                  size="sm"
                  variant="ghost"
                  onClick={handleCancel}
                  className="text-xs"
                >
                  Cancel
                </Button>
              </div>

              {state.completedStages.length > 0 && (
                <div className="flex flex-wrap gap-2 mt-2">
                  {["images", "audio", "translations", "metadata"].map((stage) => (
                    <Badge
                      key={stage}
                      variant={
                        state.completedStages.includes(stage) ? "default" : "secondary"
                      }
                      className="capitalize"
                    >
                      {stage}
                    </Badge>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>
      </Card>
    );
  }

  // Show error state
  if (state.status === "error") {
    return (
      <Card className="bg-card border-border p-6">
        <Alert className="bg-destructive/10 border-destructive/30 mb-4">
          <AlertCircle className="h-4 w-4 text-destructive" />
          <AlertDescription className="text-destructive">
            {state.error || "Export failed"}
          </AlertDescription>
        </Alert>
        <Button onClick={handleRetry} size="lg" className="w-full">
          <RotateCcw className="w-4 h-4 mr-2" />
          Retry Export
        </Button>
      </Card>
    );
  }

  // Show completion state
  if (state.status === "completed" && state.result) {
    return (
      <Card className="bg-emerald-600/10 border-emerald-600/30 p-6">
        <div className="space-y-4">
          <div className="space-y-2">
            <h4 className="text-lg font-semibold text-emerald-400">Export Complete!</h4>
            <div className="text-sm text-muted-foreground space-y-1">
              <p>
                <span className="font-medium">File:</span> {state.result.filename}
              </p>
              <p>
                <span className="font-medium">Size:</span> {state.result.size_mb.toFixed(2)} MB
              </p>
            </div>
          </div>

          <div className="flex gap-2">
            <Button
              onClick={handleDownload}
              disabled={downloading}
              size="lg"
              className="flex-1 bg-emerald-600 hover:bg-emerald-700"
            >
              {downloading ? (
                <>
                  <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                  Downloading...
                </>
              ) : (
                <>
                  <Download className="w-4 h-4 mr-2" />
                  Download ZIP
                </>
              )}
            </Button>
            <Button
              onClick={handleNewExport}
              variant="outline"
              size="lg"
              className="flex-1"
            >
              <RotateCcw className="w-4 h-4 mr-2" />
              Create New Export
            </Button>
          </div>
        </div>
      </Card>
    );
  }

  return null;
}
