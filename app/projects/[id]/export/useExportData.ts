/**
 * Custom hook for managing export page data and state.
 *
 * Handles loading project and resource status data, auto-selecting ready languages,
 * and providing refresh functionality for the export page.
 *
 * @param projectId - The project ID to load data for
 * @returns Export data state and handlers
 */

import { useEffect, useState } from "react";
import {
  getProject,
  getExportResourceStatus,
  type Project,
  type ExportResourceStatusResponse,
  type ExportCreateRequest,
} from "@/lib/api";

export interface UseExportDataReturn {
  project: Project | null;
  setProject: (project: Project | null) => void;
  resourceStatus: ExportResourceStatusResponse | null;
  loading: boolean;
  error: string;
  setError: (error: string) => void;
  selectedLanguages: string[];
  setSelectedLanguages: (languages: string[]) => void;
  exportOptions: ExportCreateRequest;
  setExportOptions: (options: ExportCreateRequest) => void;
  refreshResources: () => Promise<void>;
}

/**
 * Hook for managing export page data and state
 */
export function useExportData(projectId: string): UseExportDataReturn {
  const [project, setProject] = useState<Project | null>(null);
  const [resourceStatus, setResourceStatus] = useState<ExportResourceStatusResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string>("");
  const [selectedLanguages, setSelectedLanguages] = useState<string[]>([]);
  const [exportOptions, setExportOptions] = useState<ExportCreateRequest>({
    include_images: true,
    include_audio: true,
    include_translations: true,
    include_metadata: false,
  });

  // Load project and resource status on mount
  useEffect(() => {
    async function fetchData() {
      try {
        setLoading(true);
        setError("");

        // Fetch project and resource status in parallel
        const [projectData, resourceData] = await Promise.all([
          getProject(projectId),
          getExportResourceStatus(projectId),
        ]);

        setProject(projectData);
        setResourceStatus(resourceData);

        // Auto-select languages that are ready
        const readyLanguages = Object.entries(resourceData.translations)
          .filter(([, status]) => status.ready)
          .map(([lang]) => lang);
        setSelectedLanguages(readyLanguages);
      } catch (err) {
        setError(err instanceof Error ? err.message : "Failed to load project data");
      } finally {
        setLoading(false);
      }
    }

    fetchData();
  }, [projectId]);

  // Refresh resource status
  const refreshResources = async () => {
    try {
      const resourceData = await getExportResourceStatus(projectId);
      setResourceStatus(resourceData);

      // Auto-select newly translated languages
      const readyLanguages = Object.entries(resourceData.translations)
        .filter(([, status]) => status.ready)
        .map(([lang]) => lang);
      setSelectedLanguages(readyLanguages);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to refresh resource status");
    }
  };

  return {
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
  };
}
