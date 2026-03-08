/**
 * Zustand store for managing temporary image versions.
 *
 * This store holds image versions that are generated for comparison
 * but not yet saved to the database. Versions are stored as base64
 * data in browser memory and cleared when:
 * - User saves a selected version
 * - User navigates away from the page
 * - User explicitly clears versions
 */

import { create } from "zustand";
import { ImageVersionInfo } from "@/lib/api";

interface ImageVersionState {
  // Map: sceneIndex -> versions array
  versions: Record<number, ImageVersionInfo[]>;

  // Map: sceneIndex -> selected version_id (null if none selected)
  selectedVersionId: Record<number, string | null>;

  // Loading state per scene
  loading: Record<number, boolean>;

  // Error state per scene
  error: Record<number, string | null>;

  // Actions
  addVersion: (sceneIndex: number, version: ImageVersionInfo) => void;
  removeVersion: (sceneIndex: number, versionId: string) => void;
  clearVersions: (sceneIndex: number) => void;
  clearAllVersions: () => void;
  selectVersion: (sceneIndex: number, versionId: string | null) => void;
  setLoading: (sceneIndex: number, loading: boolean) => void;
  setError: (sceneIndex: number, error: string | null) => void;

  // Getters
  getVersions: (sceneIndex: number) => ImageVersionInfo[];
  getSelectedVersion: (sceneIndex: number) => ImageVersionInfo | null;
  getVersionCount: (sceneIndex: number) => number;
  hasVersions: (sceneIndex: number) => boolean;
  isLoading: (sceneIndex: number) => boolean;
  getError: (sceneIndex: number) => string | null;
}

export const useImageVersionStore = create<ImageVersionState>((set, get) => ({
  versions: {},
  selectedVersionId: {},
  loading: {},
  error: {},

  addVersion: (sceneIndex, version) => {
    set((state) => {
      const existing = state.versions[sceneIndex] || [];
      // Limit to 10 versions per scene to prevent memory issues
      const newVersions =
        existing.length >= 10
          ? [...existing.slice(1), version]
          : [...existing, version];

      return {
        versions: {
          ...state.versions,
          [sceneIndex]: newVersions,
        },
        // Auto-select the new version
        selectedVersionId: {
          ...state.selectedVersionId,
          [sceneIndex]: version.version_id,
        },
        error: {
          ...state.error,
          [sceneIndex]: null,
        },
      };
    });
  },

  removeVersion: (sceneIndex, versionId) => {
    set((state) => {
      const existing = state.versions[sceneIndex] || [];
      const filtered = existing.filter((v) => v.version_id !== versionId);

      // If removed version was selected, select the last remaining version
      let newSelectedId = state.selectedVersionId[sceneIndex];
      if (newSelectedId === versionId) {
        newSelectedId =
          filtered.length > 0 ? filtered[filtered.length - 1].version_id : null;
      }

      return {
        versions: {
          ...state.versions,
          [sceneIndex]: filtered,
        },
        selectedVersionId: {
          ...state.selectedVersionId,
          [sceneIndex]: newSelectedId,
        },
      };
    });
  },

  clearVersions: (sceneIndex) => {
    set((state) => {
      const { [sceneIndex]: _removed, ...remainingVersions } = state.versions;
      const { [sceneIndex]: _removedSelection, ...remainingSelections } =
        state.selectedVersionId;
      const { [sceneIndex]: _removedError, ...remainingErrors } = state.error;

      return {
        versions: remainingVersions,
        selectedVersionId: remainingSelections,
        error: remainingErrors,
      };
    });
  },

  clearAllVersions: () => {
    set({
      versions: {},
      selectedVersionId: {},
      loading: {},
      error: {},
    });
  },

  selectVersion: (sceneIndex, versionId) => {
    set((state) => ({
      selectedVersionId: {
        ...state.selectedVersionId,
        [sceneIndex]: versionId,
      },
    }));
  },

  setLoading: (sceneIndex, loading) => {
    set((state) => ({
      loading: {
        ...state.loading,
        [sceneIndex]: loading,
      },
    }));
  },

  setError: (sceneIndex, error) => {
    set((state) => ({
      error: {
        ...state.error,
        [sceneIndex]: error,
      },
    }));
  },

  getVersions: (sceneIndex) => {
    return get().versions[sceneIndex] || [];
  },

  getSelectedVersion: (sceneIndex) => {
    const versions = get().versions[sceneIndex] || [];
    const selectedId = get().selectedVersionId[sceneIndex];
    if (!selectedId) return null;
    return versions.find((v) => v.version_id === selectedId) || null;
  },

  getVersionCount: (sceneIndex) => {
    return (get().versions[sceneIndex] || []).length;
  },

  hasVersions: (sceneIndex) => {
    return (get().versions[sceneIndex] || []).length > 0;
  },

  isLoading: (sceneIndex) => {
    return get().loading[sceneIndex] || false;
  },

  getError: (sceneIndex) => {
    return get().error[sceneIndex] || null;
  },
}));
