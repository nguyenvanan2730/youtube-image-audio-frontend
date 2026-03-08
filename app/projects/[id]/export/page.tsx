/**
 * Export Page Component
 *
 * Provides a comprehensive interface for exporting project resources as ZIP files.
 *
 * Features:
 * - F1: Resource Status Dashboard - Shows real-time availability of exportable resources
 * - F2: Selective Export Content - Choose which content categories to include
 * - F3: On-Demand Translation Generation - Generate translations directly from export page
 * - F4: Export Creation with Real-Time Progress - SSE streaming for live export progress
 * - F5: Download Export - Download generated ZIP files
 *
 * @see tasks/051_export-page-redesign/051_write-spec.md for full specifications
 */

"use client";

import { useParams, useRouter } from "next/navigation";
import { ProjectLayout } from "@/components/project-layout";
import { Button } from "@/components/ui/button";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { ExportConfigSection } from "./ExportConfigSection";
import { ResourceStatusSection } from "./ResourceStatusSection";
import { ExportOptionsSection } from "./ExportOptionsSection";
import { ExportProgressSection } from "./ExportProgressSection";
import { useExportData } from "./useExportData";
import { AlertCircle, Loader2 } from "lucide-react";

export default function ExportPage() {
  const params = useParams();
  const router = useRouter();

  // Use custom hook for data management
  const {
    project,
    setProject,
    resourceStatus,
    loading,
    error,
    setError,
    selectedLanguages,
    setSelectedLanguages,
    exportOptions,
    setExportOptions,
    refreshResources,
  } = useExportData(params.id as string);

  const handleOptionsChange = (newOptions: typeof exportOptions) => {
    setExportOptions(newOptions);
  };

  const handleLanguagesChange = (languages: string[]) => {
    setSelectedLanguages(languages);
  };

  const handleExportComplete = () => {
    // Export completed, could refresh status if needed
    setError("");
  };

  // Get source language from project, fallback to channel language, then "en"
  const sourceLanguage = project?.source_language || project?.channel_language || "en";

  if (loading) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <div className="flex flex-col items-center gap-4">
          <Loader2 className="w-12 h-12 animate-spin text-primary" />
          <p className="text-muted-foreground">Loading export options...</p>
        </div>
      </div>
    );
  }

  if (!project) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <Alert className="max-w-md bg-destructive/10 border-destructive/30">
          <AlertCircle className="h-4 w-4 text-destructive" />
          <AlertDescription className="text-destructive">
            Failed to load project. Please try again.
          </AlertDescription>
        </Alert>
      </div>
    );
  }

  return (
    <ProjectLayout project={project}>
      <div className="p-8">
        {/* Header */}
        <div className="mb-6">
          <h1 className="text-2xl font-bold text-foreground">Export & Download</h1>
          <p className="text-sm text-muted-foreground mt-1">
            Package and download all video resources
          </p>
        </div>

        {/* Error Alert */}
        {error && (
          <Alert className="mb-6 bg-destructive/10 border-destructive/30">
            <AlertCircle className="h-4 w-4 text-destructive" />
            <AlertDescription className="text-destructive">{error}</AlertDescription>
          </Alert>
        )}

        {/* Video Configuration */}
        <div className="mb-6">
          <ExportConfigSection
            project={project}
            onProjectUpdate={(updatedProject) => setProject(updatedProject)}
          />
        </div>

        {/* Resource Status Dashboard */}
        <div className="mb-6">
          <ResourceStatusSection
            projectId={params.id as string}
            resourceStatus={resourceStatus}
            loading={loading}
            onRefresh={refreshResources}
            sourceLanguage={sourceLanguage}
            onTranslationComplete={refreshResources}
          />
        </div>

        {/* Export Options */}
        <div className="mb-6">
          <ExportOptionsSection
            exportOptions={exportOptions}
            onOptionsChange={handleOptionsChange}
            resourceStatus={resourceStatus}
            selectedLanguages={selectedLanguages}
            onLanguagesChange={handleLanguagesChange}
          />
        </div>

        {/* Export Progress & Actions */}
        <div className="mb-6">
          <ExportProgressSection
            projectId={params.id as string}
            exportOptions={{
              ...exportOptions,
              languages: selectedLanguages.length > 0 ? selectedLanguages : undefined,
            }}
            disabled={!resourceStatus}
            onExportComplete={handleExportComplete}
          />
        </div>

        {/* Navigation */}
        <div className="flex justify-between items-center">
          <Button
            variant="outline"
            onClick={() => router.push(`/projects/${project.id}/metadata`)}
          >
            Back to Metadata
          </Button>
          <Button
            variant="outline"
            onClick={() => router.push("/dashboard")}
          >
            Back to Dashboard
          </Button>
        </div>
      </div>
    </ProjectLayout>
  );
}
