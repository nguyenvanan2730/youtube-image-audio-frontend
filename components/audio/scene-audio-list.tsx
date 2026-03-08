"use client";

import { useState } from "react";
import { SceneAudioItem } from "./scene-audio-item";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Badge } from "@/components/ui/badge";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Play, Loader2 } from "lucide-react";
import type { SceneAudioInfo } from "@/lib/api";

interface SceneAudioListProps {
  projectId: string;
  scenes: SceneAudioInfo[];
  language: string;
  onGenerateScene: (sceneIndex: number) => void;
  onRegenerateScene: (sceneIndex: number) => void;
  onUpdateVoiceOver: (sceneIndex: number, voiceOver: string) => void;
  onUpdatePause: (sceneIndex: number, pause: number) => void;
  onUpdateEmotion: (sceneIndex: number, emotion: string) => void;
  onUpdateDefaultPause: (pause: number) => void;
  generatingScenes: Set<number>;
  sceneProgress: Map<number, { percent: number; message: string }>;
  // Batch generation props
  onGenerateAllBatch?: () => void;
  onGenerateSelectedBatch?: (indices: number[]) => void;
  onCancelBatch?: () => void;
  onRetryFailed?: () => void;
  isBatchGenerating?: boolean;
  batchProgress?: { current: number; total: number; message: string } | null;
  failedScenes?: Set<number>;
}

export function SceneAudioList({
  projectId,
  scenes,
  language,
  onGenerateScene,
  onRegenerateScene,
  onUpdateVoiceOver,
  onUpdatePause,
  onUpdateEmotion,
  onUpdateDefaultPause,
  generatingScenes,
  sceneProgress,
  onGenerateAllBatch,
  onGenerateSelectedBatch,
  onCancelBatch,
  onRetryFailed,
  isBatchGenerating = false,
  batchProgress = null,
  failedScenes = new Set(),
}: SceneAudioListProps) {
  const [selectedScenes, setSelectedScenes] = useState<Set<number>>(new Set());
  const [skipExisting, setSkipExisting] = useState(true);
  const [defaultPause, setDefaultPause] = useState("1");

  const toggleScene = (index: number) => {
    const newSet = new Set(selectedScenes);
    if (newSet.has(index)) {
      newSet.delete(index);
    } else {
      newSet.add(index);
    }
    setSelectedScenes(newSet);
  };

  const toggleAll = () => {
    if (selectedScenes.size === scenes.length) {
      setSelectedScenes(new Set());
    } else {
      setSelectedScenes(new Set(scenes.map((s) => s.scene_index)));
    }
  };

  const handleGenerateSelected = () => {
    const toGenerate = Array.from(selectedScenes).filter((idx) => {
      const scene = scenes.find((s) => s.scene_index === idx);
      return scene && (!skipExisting || !scene.audio_generated) && scene.voice_over;
    });

    // Use batch API if available, otherwise fallback to individual generation
    if (onGenerateSelectedBatch) {
      onGenerateSelectedBatch(toGenerate);
    } else {
      toGenerate.forEach((idx) => onGenerateScene(idx));
    }
  };

  const handleGenerateAll = () => {
    // Use batch API if available, otherwise fallback to individual generation
    if (onGenerateAllBatch) {
      onGenerateAllBatch();
    } else {
      scenes.forEach((scene) => {
        if ((!skipExisting || !scene.audio_generated) && scene.voice_over) {
          onGenerateScene(scene.scene_index);
        }
      });
    }
  };

  const handleApplyDefaultPause = () => {
    onUpdateDefaultPause(parseFloat(defaultPause));
  };

  const generatedCount = scenes.filter((s) => s.audio_generated).length;
  const withVoiceOverCount = scenes.filter((s) => s.voice_over).length;
  const isAnyGenerating = generatingScenes.size > 0 || isBatchGenerating;
  const failedCount = failedScenes.size;

  return (
    <div className="space-y-4">
      {/* Batch Actions */}
      <div className="flex items-center gap-4 p-4 bg-muted rounded-lg flex-wrap">
        <div className="flex items-center gap-2">
          <Checkbox
            checked={selectedScenes.size === scenes.length && scenes.length > 0}
            onCheckedChange={toggleAll}
          />
          <span className="text-sm text-muted-foreground">Select All</span>
        </div>

        <Button
          variant="outline"
          size="sm"
          onClick={handleGenerateSelected}
          disabled={selectedScenes.size === 0 || isAnyGenerating}
        >
          {isAnyGenerating ? (
            <Loader2 className="h-4 w-4 animate-spin mr-1" />
          ) : (
            <Play className="h-4 w-4 mr-1" />
          )}
          Generate Selected ({selectedScenes.size})
        </Button>

        <Button
          variant="default"
          size="sm"
          onClick={handleGenerateAll}
          disabled={isAnyGenerating || withVoiceOverCount === 0}
        >
          {isAnyGenerating ? (
            <Loader2 className="h-4 w-4 animate-spin mr-1" />
          ) : null}
          Generate All
        </Button>

        <label className="flex items-center gap-2 text-sm">
          <Checkbox
            checked={skipExisting}
            onCheckedChange={(checked) => setSkipExisting(!!checked)}
          />
          Skip existing
        </label>

        {/* Default Pause Setting */}
        <div className="flex items-center gap-2 ml-auto">
          <span className="text-xs text-muted-foreground">Default pause:</span>
          <Select value={defaultPause} onValueChange={setDefaultPause}>
            <SelectTrigger className="w-16 h-7">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {[0.25, 0.5, 0.75, 1, 1.25, 1.5, 1.75, 2, 2.5, 3, 3.5, 4, 4.5, 5, 6, 7, 8, 9, 10].map((v) => (
                <SelectItem key={v} value={v.toString()}>
                  {v}s
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          <Button
            variant="ghost"
            size="sm"
            onClick={handleApplyDefaultPause}
          >
            Apply All
          </Button>
        </div>
      </div>

      {/* Batch Progress Bar */}
      {isBatchGenerating && batchProgress && (
        <div className="p-4 bg-blue-50 dark:bg-blue-950 rounded-lg border border-blue-200 dark:border-blue-800">
          <div className="flex items-center justify-between mb-2">
            <div className="flex items-center gap-2">
              <Loader2 className="h-4 w-4 animate-spin text-blue-600" />
              <span className="text-sm font-medium text-blue-900 dark:text-blue-100">
                {batchProgress.message}
              </span>
            </div>
            {onCancelBatch && (
              <Button
                variant="ghost"
                size="sm"
                onClick={onCancelBatch}
                className="h-7 text-xs"
              >
                Cancel
              </Button>
            )}
          </div>
          <div className="space-y-1">
            <div className="flex items-center justify-between text-xs text-blue-700 dark:text-blue-300">
              <span>
                {batchProgress.current} of {batchProgress.total} scenes
              </span>
              <span>
                {Math.round((batchProgress.current / batchProgress.total) * 100)}%
              </span>
            </div>
            <div className="w-full bg-blue-200 dark:bg-blue-900 rounded-full h-2">
              <div
                className="bg-blue-600 dark:bg-blue-400 h-2 rounded-full transition-all duration-300"
                style={{
                  width: `${(batchProgress.current / batchProgress.total) * 100}%`,
                }}
              />
            </div>
          </div>
        </div>
      )}

      {/* Retry Failed Button */}
      {failedCount > 0 && onRetryFailed && (
        <div className="p-3 bg-red-50 dark:bg-red-950 rounded-lg border border-red-200 dark:border-red-800">
          <div className="flex items-center justify-between">
            <span className="text-sm text-red-900 dark:text-red-100">
              {failedCount} scene{failedCount > 1 ? "s" : ""} failed to generate
            </span>
            <Button
              variant="destructive"
              size="sm"
              onClick={onRetryFailed}
              disabled={isBatchGenerating}
            >
              Retry Failed
            </Button>
          </div>
        </div>
      )}

      {/* Stats */}
      <div className="flex items-center gap-4 text-sm text-muted-foreground">
        <Badge variant="outline">
          {generatedCount}/{scenes.length} generated
        </Badge>
        <Badge variant="outline">
          {withVoiceOverCount}/{scenes.length} with voiceover
        </Badge>
        {isAnyGenerating && (
          <Badge variant="secondary" className="animate-pulse">
            {isBatchGenerating ? `Batch: ${batchProgress?.current || 0}/${batchProgress?.total || 0}` : `${generatingScenes.size} generating...`}
          </Badge>
        )}
      </div>

      {/* Scene List */}
      <div className="space-y-3">
        {scenes.length === 0 ? (
          <div className="text-center py-8 text-muted-foreground">
            No scenes available. Generate scenes first.
          </div>
        ) : (
          scenes.map((scene) => (
            <SceneAudioItem
              key={scene.scene_index}
              projectId={projectId}
              scene={scene}
              language={language}
              isSelected={selectedScenes.has(scene.scene_index)}
              isGenerating={generatingScenes.has(scene.scene_index)}
              progress={sceneProgress.get(scene.scene_index)}
              onToggleSelect={() => toggleScene(scene.scene_index)}
              onGenerate={() => onGenerateScene(scene.scene_index)}
              onRegenerate={() => onRegenerateScene(scene.scene_index)}
              onUpdateVoiceOver={(text) => onUpdateVoiceOver(scene.scene_index, text)}
              onUpdatePause={(pause) => onUpdatePause(scene.scene_index, pause)}
              onUpdateEmotion={(emotion) => onUpdateEmotion(scene.scene_index, emotion)}
            />
          ))
        )}
      </div>
    </div>
  );
}
