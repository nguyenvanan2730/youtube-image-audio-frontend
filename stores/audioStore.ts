/**
 * Zustand store for managing audio generation state.
 *
 * This store handles:
 * - Voice settings (persisted across sessions)
 * - Generation state tracking per scene
 * - Combine audio progress
 * - Pending regeneration state
 */

import { create } from "zustand";
import { persist } from "zustand/middleware";

interface VoiceSettings {
  provider: string | null;
  voiceId: string | null;
  language: string | null;
  speakingRate: number | null;
  // Advanced settings (ElevenLabs specific)
  stability?: number | null;
  similarity?: number | null;
  style?: number | null;
  // Google TTS specific
  pitch?: number | null;
}

interface VoiceSettingsMetadata {
  provider?: { source: "system" | "channel" | "project"; value: string };
  voiceId?: { source: "system" | "channel" | "project"; value: string };
  language?: { source: "system" | "channel" | "project"; value: string };
  speakingRate?: { source: "system" | "channel" | "project"; value: number };
  stability?: { source: "system" | "channel" | "project"; value: number };
  similarity?: { source: "system" | "channel" | "project"; value: number };
  style?: { source: "system" | "channel" | "project"; value: number };
  pitch?: { source: "system" | "channel" | "project"; value: number };
}

interface PendingRegeneration {
  tempUri: string;
  originalUri: string;
  durationMs: number;
}

interface AudioState {
  // Voice settings (persisted)
  voiceSettings: VoiceSettings;
  voiceSettingsMetadata: VoiceSettingsMetadata | null;
  setVoiceSettings: (settings: VoiceSettings) => void;
  setVoiceSettingsWithMetadata: (settings: VoiceSettings, metadata: VoiceSettingsMetadata | null) => void;

  // Generation state per scene
  generatingScenes: Set<number>;
  sceneProgress: Map<number, { percent: number; message: string }>;
  addGeneratingScene: (index: number) => void;
  removeGeneratingScene: (index: number) => void;
  updateSceneProgress: (index: number, percent: number, message: string) => void;
  clearGeneratingScenes: () => void;

  // Batch generation state
  isBatchGenerating: boolean;
  batchProgress: { current: number; total: number; message: string } | null;
  failedScenes: Set<number>;
  batchAbortController: (() => void) | null;
  startBatchGeneration: (total: number, abortFn: () => void) => void;
  updateBatchProgress: (current: number, total: number, message: string) => void;
  completeBatchGeneration: () => void;
  addFailedScene: (sceneIndex: number) => void;
  clearFailedScenes: () => void;
  abortBatchGeneration: () => void;

  // Combine state
  isCombining: boolean;
  combineProgress: { current: number; total: number; message: string } | null;
  setIsCombining: (value: boolean) => void;
  setCombineProgress: (progress: { current: number; total: number; message: string } | null) => void;

  // Regeneration state
  pendingRegeneration: Map<number, PendingRegeneration>;
  setPendingRegeneration: (sceneIndex: number, data: PendingRegeneration | null) => void;
  clearPendingRegeneration: (sceneIndex: number) => void;
  hasPendingRegeneration: (sceneIndex: number) => boolean;

  // Error handling
  errors: Map<number, string>;
  setError: (sceneIndex: number, error: string | null) => void;
  clearErrors: () => void;
}

export const useAudioStore = create<AudioState>()(
  persist(
    (set, get) => ({
      // Voice settings - populated from API, never hardcoded
      voiceSettings: {
        provider: null,
        voiceId: null,
        language: null,
        speakingRate: null,
        stability: null,
        similarity: null,
        style: null,
        pitch: null,
      },
      voiceSettingsMetadata: null,
      setVoiceSettings: (settings) => set({ voiceSettings: settings }),
      setVoiceSettingsWithMetadata: (settings, metadata) =>
        set({ voiceSettings: settings, voiceSettingsMetadata: metadata }),

      // Generation state
      generatingScenes: new Set(),
      sceneProgress: new Map(),

      addGeneratingScene: (index) =>
        set((state) => ({
          generatingScenes: new Set([...state.generatingScenes, index]),
          sceneProgress: new Map(state.sceneProgress).set(index, { percent: 0, message: "Starting..." }),
        })),

      removeGeneratingScene: (index) =>
        set((state) => {
          const newSet = new Set(state.generatingScenes);
          newSet.delete(index);
          const newProgress = new Map(state.sceneProgress);
          newProgress.delete(index);
          return { generatingScenes: newSet, sceneProgress: newProgress };
        }),

      updateSceneProgress: (index, percent, message) =>
        set((state) => ({
          sceneProgress: new Map(state.sceneProgress).set(index, { percent, message }),
        })),

      clearGeneratingScenes: () =>
        set({ generatingScenes: new Set(), sceneProgress: new Map() }),

      // Batch generation state
      isBatchGenerating: false,
      batchProgress: null,
      failedScenes: new Set(),
      batchAbortController: null,

      startBatchGeneration: (total, abortFn) =>
        set({
          isBatchGenerating: true,
          batchProgress: { current: 0, total, message: "Starting batch generation..." },
          failedScenes: new Set(),
          batchAbortController: abortFn,
        }),

      updateBatchProgress: (current, total, message) =>
        set({
          batchProgress: { current, total, message },
        }),

      completeBatchGeneration: () =>
        set({
          isBatchGenerating: false,
          batchProgress: null,
          batchAbortController: null,
        }),

      addFailedScene: (sceneIndex) =>
        set((state) => ({
          failedScenes: new Set([...state.failedScenes, sceneIndex]),
        })),

      clearFailedScenes: () =>
        set({ failedScenes: new Set() }),

      abortBatchGeneration: () => {
        const { batchAbortController } = get();
        if (batchAbortController) {
          batchAbortController();
        }
        set({
          isBatchGenerating: false,
          batchProgress: null,
          batchAbortController: null,
        });
      },

      // Combine state
      isCombining: false,
      combineProgress: null,
      setIsCombining: (value) => set({ isCombining: value }),
      setCombineProgress: (progress) => set({ combineProgress: progress }),

      // Regeneration state
      pendingRegeneration: new Map(),

      setPendingRegeneration: (sceneIndex, data) =>
        set((state) => {
          const newMap = new Map(state.pendingRegeneration);
          if (data) {
            newMap.set(sceneIndex, data);
          } else {
            newMap.delete(sceneIndex);
          }
          return { pendingRegeneration: newMap };
        }),

      clearPendingRegeneration: (sceneIndex) =>
        set((state) => {
          const newMap = new Map(state.pendingRegeneration);
          newMap.delete(sceneIndex);
          return { pendingRegeneration: newMap };
        }),

      hasPendingRegeneration: (sceneIndex) => {
        return get().pendingRegeneration.has(sceneIndex);
      },

      // Error handling
      errors: new Map(),

      setError: (sceneIndex, error) =>
        set((state) => {
          const newErrors = new Map(state.errors);
          if (error) {
            newErrors.set(sceneIndex, error);
          } else {
            newErrors.delete(sceneIndex);
          }
          return { errors: newErrors };
        }),

      clearErrors: () => set({ errors: new Map() }),
    }),
    {
      name: "audio-settings",
      // Only persist voice settings
      partialize: (state) => ({ voiceSettings: state.voiceSettings }),
    }
  )
);
