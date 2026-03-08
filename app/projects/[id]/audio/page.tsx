"use client";

import { useEffect, useCallback, useState } from "react";
import { useParams, useRouter } from "next/navigation";

import { ProjectLayout } from "@/components/project-layout";
import {
  SceneAudioList,
  CombinedAudioSection,
} from "@/components/audio";
import { useAudioStore } from "@/stores/audioStore";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Play, Loader2 } from "lucide-react";
import {
  getProject,
  getAudioInfo,
  getSceneAudioList,
  updateSceneVoiceOver,
  updateScenePause,
  updateSceneEmotion,
  updateDefaultPause,
  generateSceneAudioStream,
  generateAudioBatch,
  combineAudioStream,
  getProjectAudioConfig,
  downloadVoiceoverScript,
  type Project,
  type AudioInfo,
  type SceneAudioInfo,
} from "@/lib/api";
import { AudioConfigSection } from "./AudioConfigSection";

export default function AudioPage() {
  const params = useParams();
  const router = useRouter();
  const projectId = params.id as string;

  // Local state for data
  const [project, setProject] = useState<Project | null>(null);
  const [audioInfo, setAudioInfo] = useState<AudioInfo | null>(null);
  const [scenes, setScenes] = useState<SceneAudioInfo[]>([]);
  const [loading, setLoading] = useState(true);
  const [scenesLoading, setScenesLoading] = useState(false);

  const [error, setError] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);
  const [isDownloadingVoiceover, setIsDownloadingVoiceover] = useState(false);

  const {
    voiceSettings,
    setVoiceSettingsWithMetadata,
    generatingScenes,
    sceneProgress,
    addGeneratingScene,
    removeGeneratingScene,
    updateSceneProgress,
    isBatchGenerating,
    batchProgress,
    failedScenes,
    startBatchGeneration,
    updateBatchProgress,
    completeBatchGeneration,
    addFailedScene,
    clearFailedScenes,
    abortBatchGeneration,
    isCombining,
    setIsCombining,
    combineProgress,
    setCombineProgress,
    setError: setSceneError,
    clearErrors,
  } = useAudioStore();

  // Load project data and effective audio config from backend
  useEffect(() => {
    async function loadProject() {
      try {
        setLoading(true);
        const [projectData, audioConfig] = await Promise.all([
          getProject(projectId),
          getProjectAudioConfig(projectId, true), // Include metadata
        ]);
        setProject(projectData);

        // Extract metadata from config
        const metadata = audioConfig._metadata || {};
        delete audioConfig._metadata;

        // Map backend config keys to frontend format
        // All values come from API - no fallback defaults
        const newSettings = {
          provider: audioConfig.provider || null,
          voiceId: audioConfig.voice_id || null,
          language: projectData.channel_language || null,
          speakingRate: audioConfig.speaking_rate ?? null,
          stability: audioConfig.stability ?? null,
          similarity: audioConfig.similarity ?? null,
          style: audioConfig.style ?? null,
          pitch: audioConfig.pitch ?? null,
        };

        // Map metadata keys to frontend format
        const newMetadata = {
          provider: metadata.provider,
          voiceId: metadata.voice_id,
          language: metadata.language,
          speakingRate: metadata.speaking_rate,
          stability: metadata.stability,
          similarity: metadata.similarity,
          style: metadata.style,
          pitch: metadata.pitch,
        };

        setVoiceSettingsWithMetadata(newSettings, newMetadata);
      } catch (err) {
        console.error("Failed to load project config:", err);
        setError(err instanceof Error ? err.message : "Failed to load project");
      } finally {
        setLoading(false);
      }
    }
    loadProject();
    // Only run on initial load - don't re-run when voiceSettings changes
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [projectId]);

  // Update voiceSettings when project config_tts changes
  useEffect(() => {
    if (project?.config_tts) {
      const audioConfig = project.config_tts as Record<string, any>;
      const newSettings = {
        provider: audioConfig.provider || null,
        voiceId: audioConfig.voice_id || null,
        language: project.channel_language || null,
        speakingRate: audioConfig.speaking_rate ?? null,
        stability: audioConfig.stability ?? null,
        similarity: audioConfig.similarity ?? null,
        style: audioConfig.style ?? null,
        pitch: audioConfig.pitch ?? null,
      };
      setVoiceSettingsWithMetadata(newSettings, {});
    }
  }, [project?.config_tts, project?.channel_language, setVoiceSettingsWithMetadata]);

  // Load audio info
  const loadAudioInfo = useCallback(async () => {
    try {
      const info = await getAudioInfo(projectId);
      setAudioInfo(info);
    } catch (err) {
      console.error("Failed to load audio info:", err);
    }
  }, [projectId]);

  useEffect(() => {
    if (projectId) {
      loadAudioInfo();
    }
  }, [projectId, loadAudioInfo]);

  // Load scene audio list
  const loadScenes = useCallback(async () => {
    try {
      setScenesLoading(true);
      // Always use channel language from project (it's the source of truth)
      const language = project?.channel_language;
      if (!language) {
        setError("Channel language not configured. Configure channel language in channel settings.");
        setScenes([]);
        return;
      }
      const sceneList = await getSceneAudioList(projectId, language);
      setScenes(sceneList);
    } catch (err) {
      console.error("Failed to load scenes:", err);
    } finally {
      setScenesLoading(false);
    }
  }, [projectId, project?.channel_language]);

  useEffect(() => {
    if (projectId) {
      loadScenes();
    }
  }, [projectId, loadScenes]);

  // Clear errors on mount
  useEffect(() => {
    clearErrors();
    setError(null);
  }, [clearErrors]);

  // Auto-hide success message
  useEffect(() => {
    if (successMessage) {
      const timer = setTimeout(() => setSuccessMessage(null), 3000);
      return () => clearTimeout(timer);
    }
  }, [successMessage]);

  // Handle generate single scene
  const handleGenerateScene = useCallback(
    (sceneIndex: number) => {
      // Validate voice settings before generating
      if (!voiceSettings.voiceId) {
        setError("Please select a voice before generating audio");
        return;
      }

      if (!voiceSettings.provider) {
        setError("Please select a TTS provider");
        return;
      }

      if (!voiceSettings.language) {
        setError("Please select a language");
        return;
      }

      addGeneratingScene(sceneIndex);
      setError(null);

      generateSceneAudioStream(
        projectId,
        sceneIndex,
        {
          language: voiceSettings.language,
          provider: voiceSettings.provider,
          voice_id: voiceSettings.voiceId || undefined,
          speaking_rate: voiceSettings.speakingRate ?? 1.0,
        },
        (event) => {
          if (event.type === "progress" && event.percent !== undefined) {
            updateSceneProgress(sceneIndex, event.percent, event.message || "");
          } else if (event.type === "completed") {
            removeGeneratingScene(sceneIndex);
            loadScenes();
            setSuccessMessage(`Scene ${sceneIndex + 1} audio generated`);
          } else if (event.type === "error") {
            removeGeneratingScene(sceneIndex);
            setSceneError(sceneIndex, event.message || "Generation failed");
            setError(event.message || "Generation failed");
          }
        }
      );
    },
    [
      projectId,
      voiceSettings,
      addGeneratingScene,
      removeGeneratingScene,
      updateSceneProgress,
      loadScenes,
      setSceneError,
    ]
  );

  // Handle regenerate (same as generate for now)
  const handleRegenerateScene = useCallback(
    (sceneIndex: number) => {
      handleGenerateScene(sceneIndex);
    },
    [handleGenerateScene]
  );

  // Handle batch generation for all scenes
  const handleGenerateAllBatch = useCallback(() => {
    clearFailedScenes();
    setError(null);

    if (!voiceSettings.language) {
      setError("Please select a language");
      return;
    }

    if (!voiceSettings.provider) {
      setError("Please select a TTS provider");
      return;
    }

    const totalScenes = scenes.filter((s) => s.voice_over).length;
    if (totalScenes === 0) {
      setError("No scenes with voice over text");
      return;
    }

    const abortFn = generateAudioBatch(
      projectId,
      null, // null = all scenes
      {
        language: voiceSettings.language,
        provider: voiceSettings.provider,
        voice_id: voiceSettings.voiceId || undefined,
        speaking_rate: voiceSettings.speakingRate ?? 1.0,
      },
      (event) => {
        if (event.type === "start" && event.total) {
          startBatchGeneration(event.total, abortFn);
        } else if (event.type === "progress" && event.current !== undefined && event.total !== undefined) {
          updateBatchProgress(event.current, event.total, event.message || "Generating...");
        } else if (event.type === "completed") {
          completeBatchGeneration();
          loadScenes();
          loadAudioInfo();
          const totalCount = event.total || totalScenes;
          const failedCount = event.count !== undefined ? totalCount - event.count : 0;
          if (failedCount > 0) {
            setSuccessMessage(`Audio generated for ${event.count} of ${totalCount} scenes (${failedCount} failed)`);
          } else {
            setSuccessMessage(`All ${totalCount} scenes audio generated successfully`);
          }
        } else if (event.type === "error") {
          completeBatchGeneration();
          setError(event.message || "Batch generation failed");
        }
      }
    );
  }, [
    projectId,
    scenes,
    voiceSettings,
    startBatchGeneration,
    updateBatchProgress,
    completeBatchGeneration,
    clearFailedScenes,
    loadScenes,
    loadAudioInfo,
  ]);

  // Handle batch generation for selected scenes
  const handleGenerateSelectedBatch = useCallback(
    (selectedIndices: number[]) => {
      if (selectedIndices.length === 0) {
        setError("No scenes selected");
        return;
      }

      // Validate voice settings before generating
      if (!voiceSettings.voiceId) {
        setError("Please select a voice before generating audio");
        return;
      }

      if (!voiceSettings.provider) {
        setError("Please select a TTS provider");
        return;
      }

      if (!voiceSettings.language) {
        setError("Please select a language");
        return;
      }

      clearFailedScenes();
      setError(null);

      const abortFn = generateAudioBatch(
        projectId,
        selectedIndices,
        {
          language: voiceSettings.language,
          provider: voiceSettings.provider,
          voice_id: voiceSettings.voiceId || undefined,
          speaking_rate: voiceSettings.speakingRate ?? 1.0,
        },
        (event) => {
          if (event.type === "start" && event.total) {
            startBatchGeneration(event.total, abortFn);
          } else if (event.type === "progress" && event.current !== undefined && event.total !== undefined) {
            updateBatchProgress(event.current, event.total, event.message || "Generating...");
          } else if (event.type === "completed") {
            completeBatchGeneration();
            loadScenes();
            loadAudioInfo();
            const totalCount = event.total || selectedIndices.length;
            const failedCount = event.count !== undefined ? totalCount - event.count : 0;
            if (failedCount > 0) {
              setSuccessMessage(`Audio generated for ${event.count} of ${totalCount} scenes (${failedCount} failed)`);
            } else {
              setSuccessMessage(`All ${totalCount} selected scenes audio generated`);
            }
          } else if (event.type === "error") {
            completeBatchGeneration();
            setError(event.message || "Batch generation failed");
          }
        }
      );
    },
    [
      projectId,
      voiceSettings,
      startBatchGeneration,
      updateBatchProgress,
      completeBatchGeneration,
      clearFailedScenes,
      loadScenes,
      loadAudioInfo,
    ]
  );

  // Handle cancel batch generation
  const handleCancelBatch = useCallback(() => {
    abortBatchGeneration();
    setSuccessMessage("Batch generation cancelled");
  }, [abortBatchGeneration]);

  // Handle retry failed scenes
  const handleRetryFailed = useCallback(() => {
    const failedIndices = Array.from(failedScenes);
    if (failedIndices.length === 0) return;

    handleGenerateSelectedBatch(failedIndices);
  }, [failedScenes, handleGenerateSelectedBatch]);

  // Handle voice over update
  const handleUpdateVoiceOver = useCallback(
    async (sceneIndex: number, voiceOver: string) => {
      try {
        await updateSceneVoiceOver(projectId, sceneIndex, voiceOver, voiceSettings.language ?? undefined);
        loadScenes();
      } catch (err) {
        setError(err instanceof Error ? err.message : "Failed to update voiceover");
      }
    },
    [projectId, voiceSettings.language, loadScenes]
  );

  // Handle pause update
  const handleUpdatePause = useCallback(
    async (sceneIndex: number, pause: number) => {
      try {
        await updateScenePause(projectId, sceneIndex, pause);
        loadScenes();
      } catch (err) {
        setError(err instanceof Error ? err.message : "Failed to update pause");
      }
    },
    [projectId, loadScenes]
  );

  // Handle emotion update
  const handleUpdateEmotion = useCallback(
    async (sceneIndex: number, emotion: string) => {
      try {
        await updateSceneEmotion(projectId, sceneIndex, emotion, voiceSettings.language ?? undefined);
        loadScenes();
      } catch (err) {
        setError(err instanceof Error ? err.message : "Failed to update emotion");
      }
    },
    [projectId, voiceSettings.language, loadScenes]
  );

  // Handle default pause update
  const handleUpdateDefaultPause = useCallback(
    async (pause: number) => {
      try {
        const result = await updateDefaultPause(projectId, pause);
        loadScenes();
        const count = result.operations?.pause_after?.updated_count ?? 0;
        setSuccessMessage(`Updated pause for ${count} scenes`);
      } catch (err) {
        setError(err instanceof Error ? err.message : "Failed to update default pause");
      }
    },
    [projectId, loadScenes]
  );

  // Handle combine audio
  const handleCombine = useCallback(() => {
    if (!voiceSettings.language) {
      setError("Please select a language");
      return;
    }

    setIsCombining(true);
    setCombineProgress({ current: 0, total: scenes.length, message: "Starting..." });
    setError(null);

    combineAudioStream(projectId, voiceSettings.language, (event) => {
      if (event.type === "progress" && event.current !== undefined && event.total !== undefined) {
        setCombineProgress({
          current: event.current,
          total: event.total,
          message: event.message || "Processing...",
        });
      } else if (event.type === "completed") {
        setIsCombining(false);
        setCombineProgress(null);
        loadAudioInfo();
        setSuccessMessage("Audio combined successfully");
      } else if (event.type === "error") {
        setIsCombining(false);
        setCombineProgress(null);
        setError(event.message || "Combine failed");
      }
    });
  }, [
    projectId,
    voiceSettings.language,
    scenes.length,
    setIsCombining,
    setCombineProgress,
    loadAudioInfo,
  ]);

  // Handle download voiceover script
  const handleDownloadVoiceover = useCallback(async () => {
    try {
      setIsDownloadingVoiceover(true);
      setError(null);
      await downloadVoiceoverScript(Number(projectId), voiceSettings.language ?? "ja");
      setSuccessMessage("Voiceover script downloaded successfully");
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Failed to download voiceover script"
      );
    } finally {
      setIsDownloadingVoiceover(false);
    }
  }, [projectId, voiceSettings.language]);

  // Calculate combine validation
  const scenesWithAudio = scenes.filter((s) => s.audio_generated).length;
  const canCombine = scenes.length > 0 && scenesWithAudio === scenes.length;
  const missingCount = scenes.length - scenesWithAudio;

  // Can download voiceover if project has scenes with voice_over text
  const canDownloadVoiceover =
    scenes.length > 0 && scenes.some((s) => s.voice_over);

  // Loading state
  if (loading || !project) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary"></div>
      </div>
    );
  }

  return (
    <ProjectLayout project={project}>
      <div className="p-8 space-y-6">
        {/* Header */}
        <div className="flex items-start justify-between">
          <div>
            <h1 className="text-2xl font-bold text-foreground">Audio Management</h1>
            <p className="text-sm text-muted-foreground mt-1">
              Generate and manage voiceover for each scene
            </p>
          </div>

          {/* Generate All Audio Button */}
          <Button
            size="lg"
            onClick={handleGenerateAllBatch}
            disabled={isBatchGenerating || scenes.filter(s => s.voice_over).length === 0}
            className="gap-2"
          >
            {isBatchGenerating ? (
              <>
                <Loader2 className="h-5 w-5 animate-spin" />
                Generating... {batchProgress ? `${batchProgress.current}/${batchProgress.total}` : ""}
              </>
            ) : (
              <>
                <Play className="h-5 w-5" />
                Generate All Audio
              </>
            )}
          </Button>
        </div>

        {/* Alerts */}
        {error && (
          <Alert variant="destructive">
            <AlertDescription>{error}</AlertDescription>
          </Alert>
        )}

        {successMessage && (
          <Alert className="bg-emerald-600/10 border-emerald-600/30">
            <AlertDescription className="text-emerald-400">{successMessage}</AlertDescription>
          </Alert>
        )}

        {/* TTS Configuration Summary & Edit */}
        <AudioConfigSection
          project={project}
          onProjectUpdate={(updatedProject) => setProject(updatedProject)}
        />

        {/* Scene List */}
        {scenesLoading ? (
          <div className="flex items-center justify-center py-12">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
          </div>
        ) : (
          <SceneAudioList
            projectId={projectId}
            scenes={scenes}
            language={voiceSettings.language ?? ""}
            onGenerateScene={handleGenerateScene}
            onRegenerateScene={handleRegenerateScene}
            onUpdateVoiceOver={handleUpdateVoiceOver}
            onUpdatePause={handleUpdatePause}
            onUpdateEmotion={handleUpdateEmotion}
            onUpdateDefaultPause={handleUpdateDefaultPause}
            generatingScenes={generatingScenes}
            sceneProgress={sceneProgress}
            onGenerateAllBatch={handleGenerateAllBatch}
            onGenerateSelectedBatch={handleGenerateSelectedBatch}
            onCancelBatch={handleCancelBatch}
            onRetryFailed={handleRetryFailed}
            isBatchGenerating={isBatchGenerating}
            batchProgress={batchProgress}
            failedScenes={failedScenes}
          />
        )}

        {/* Combined Audio */}
        <CombinedAudioSection
          projectId={projectId}
          audioPath={audioInfo?.path || null}
          totalDurationMs={audioInfo?.duration_seconds ? audioInfo.duration_seconds * 1000 : null}
          canCombine={canCombine}
          missingCount={missingCount}
          totalScenes={scenes.length}
          onCombine={handleCombine}
          isCombining={isCombining}
          combineProgress={combineProgress}
          canDownloadVoiceover={canDownloadVoiceover}
          onDownloadVoiceover={handleDownloadVoiceover}
          isDownloadingVoiceover={isDownloadingVoiceover}
        />

        {/* Navigation */}
        <div className="mt-6 flex justify-between items-center pt-4 border-t border-border">
          <Button
            variant="outline"
            onClick={() => router.push(`/projects/${project.id}/images`)}
          >
            Back to Images
          </Button>
          <Button
            onClick={() => router.push(`/projects/${project.id}/subtitles`)}
            disabled={!audioInfo?.exists}
          >
            Next: Generate Subtitles
          </Button>
        </div>
      </div>
    </ProjectLayout>
  );
}
