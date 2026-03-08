"use client";

import { useState, useRef, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Checkbox } from "@/components/ui/checkbox";
import { Textarea } from "@/components/ui/textarea";
import { Progress } from "@/components/ui/progress";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Play, Pause, Download, RefreshCw, Loader2, AlertTriangle } from "lucide-react";
import type { SceneAudioInfo } from "@/lib/api";

const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000";

const EMOTIONS = [
  { value: "neutral", label: "Neutral", emoji: "" },
  { value: "happy", label: "Happy", emoji: "" },
  { value: "sad", label: "Sad", emoji: "" },
  { value: "excited", label: "Excited", emoji: "" },
  { value: "serious", label: "Serious", emoji: "" },
  { value: "curious", label: "Curious", emoji: "" },
];

interface SceneAudioItemProps {
  projectId: string;
  scene: SceneAudioInfo;
  language: string;
  isSelected: boolean;
  isGenerating: boolean;
  progress?: { percent: number; message: string };
  onToggleSelect: () => void;
  onGenerate: () => void;
  onRegenerate: () => void;
  onUpdateVoiceOver: (text: string) => void;
  onUpdatePause: (pause: number) => void;
  onUpdateEmotion: (emotion: string) => void;
}

export function SceneAudioItem({
  projectId,
  scene,
  language,
  isSelected,
  isGenerating,
  progress,
  onToggleSelect,
  onGenerate,
  onRegenerate,
  onUpdateVoiceOver,
  onUpdatePause,
  onUpdateEmotion,
}: SceneAudioItemProps) {
  const [isEditing, setIsEditing] = useState(false);
  const [editedVoiceOver, setEditedVoiceOver] = useState(scene.voice_over || "");
  const [isPlaying, setIsPlaying] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const audioRef = useRef<HTMLAudioElement>(null);

  // Reset edited text when scene changes
  useEffect(() => {
    setEditedVoiceOver(scene.voice_over || "");
  }, [scene.voice_over]);

  const handleBlur = () => {
    setIsEditing(false);
    if (editedVoiceOver !== scene.voice_over && editedVoiceOver.trim()) {
      onUpdateVoiceOver(editedVoiceOver);
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "Escape") {
      setIsEditing(false);
      setEditedVoiceOver(scene.voice_over || "");
    }
  };

  const togglePlay = () => {
    if (!audioRef.current) return;
    if (isPlaying) {
      audioRef.current.pause();
    } else {
      audioRef.current.play();
    }
    setIsPlaying(!isPlaying);
  };

  const formatDuration = (ms: number | null) => {
    if (!ms) return "0:00";
    const seconds = Math.floor(ms / 1000);
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins}:${secs.toString().padStart(2, "0")}`;
  };

  const emotionLabel = EMOTIONS.find((e) => e.value === scene.emotion)?.label || "Neutral";

  return (
    <div className="border border-border rounded-lg p-4 bg-card">
      <div className="flex items-start gap-4">
        {/* Checkbox */}
        <Checkbox checked={isSelected} onCheckedChange={onToggleSelect} />

        {/* Scene Info */}
        <div className="flex-1 space-y-3">
          {/* Header */}
          <div className="flex items-center gap-2 flex-wrap">
            <Badge variant="outline">#{scene.scene_index + 1}</Badge>
            {scene.text && (
              <span className="text-sm font-medium text-foreground line-clamp-1">
                {scene.text}
              </span>
            )}

            {/* Emotion Selector */}
            <Select value={scene.emotion || "neutral"} onValueChange={onUpdateEmotion}>
              <SelectTrigger className="w-28 h-7">
                <SelectValue>
                  <span className="text-xs">{emotionLabel}</span>
                </SelectValue>
              </SelectTrigger>
              <SelectContent>
                {EMOTIONS.map((e) => (
                  <SelectItem key={e.value} value={e.value}>
                    {e.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>

            {/* Status Badge */}
            <Badge
              variant={scene.audio_generated ? "default" : "secondary"}
              className="ml-auto"
            >
              {scene.audio_generated ? "Generated" : "Not Generated"}
            </Badge>
          </div>

          {/* Voiceover Text */}
          <div>
            {isEditing ? (
              <Textarea
                value={editedVoiceOver}
                onChange={(e) => setEditedVoiceOver(e.target.value)}
                onBlur={handleBlur}
                onKeyDown={handleKeyDown}
                autoFocus
                className="min-h-[60px] text-sm"
                placeholder="Enter voiceover text..."
              />
            ) : (
              <div
                className="p-2 bg-muted rounded text-sm cursor-pointer hover:bg-muted/80 transition-colors"
                onClick={() => setIsEditing(true)}
              >
                <span className="text-muted-foreground text-xs block mb-1">Voiceover:</span>
                {scene.voice_over ? (
                  <span className="text-foreground">{scene.voice_over}</span>
                ) : (
                  <span className="text-muted-foreground italic">Click to add voiceover text</span>
                )}
              </div>
            )}
          </div>

          {/* Generation Progress */}
          {isGenerating && progress && (
            <div className="space-y-2">
              <div className="flex items-center justify-between text-xs text-muted-foreground">
                <span>{progress.message}</span>
                <span>{progress.percent}%</span>
              </div>
              <Progress value={progress.percent} className="h-1" />
            </div>
          )}

          {/* Audio Player */}
          {scene.audio_generated && scene.audio_uri && !isGenerating && (
            <div className="flex items-center gap-3">
              <Button
                variant="ghost"
                size="icon"
                onClick={togglePlay}
                className="h-8 w-8"
              >
                {isPlaying ? <Pause className="h-4 w-4" /> : <Play className="h-4 w-4" />}
              </Button>

              <div className="flex-1 h-1 bg-muted rounded-full overflow-hidden">
                <div
                  className="h-full bg-primary rounded-full transition-all"
                  style={{
                    width: `${scene.audio_duration_ms ? (currentTime / scene.audio_duration_ms) * 100 : 0}%`,
                  }}
                />
              </div>

              <span className="text-xs text-muted-foreground min-w-[60px]">
                {formatDuration(currentTime)} / {formatDuration(scene.audio_duration_ms)}
              </span>

              <audio
                ref={audioRef}
                src={`${API_BASE_URL}/${scene.audio_uri}`}
                onTimeUpdate={(e) => setCurrentTime(e.currentTarget.currentTime * 1000)}
                onEnded={() => setIsPlaying(false)}
                onError={() => setIsPlaying(false)}
              />
            </div>
          )}

          {/* Actions */}
          <div className="flex items-center gap-2 flex-wrap">
            {scene.audio_generated ? (
              <>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={onRegenerate}
                  disabled={isGenerating}
                >
                  {isGenerating ? (
                    <Loader2 className="h-4 w-4 animate-spin mr-1" />
                  ) : (
                    <RefreshCw className="h-4 w-4 mr-1" />
                  )}
                  Regenerate
                </Button>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={async () => {
                    try {
                      const token = localStorage.getItem("auth_token");
                      const response = await fetch(
                        `${API_BASE_URL}/api/projects/${projectId}/scenes/${scene.scene_index}/audio/download`,
                        {
                          headers: token ? { Authorization: `Bearer ${token}` } : {},
                        }
                      );
                      if (!response.ok) throw new Error("Download failed");
                      const blob = await response.blob();
                      const url = window.URL.createObjectURL(blob);
                      const a = document.createElement("a");
                      a.href = url;
                      a.download = `project-${projectId}-scene-${scene.scene_index}.mp3`;
                      document.body.appendChild(a);
                      a.click();
                      window.URL.revokeObjectURL(url);
                      document.body.removeChild(a);
                    } catch (error) {
                      console.error("Download failed:", error);
                    }
                  }}
                >
                  <Download className="h-4 w-4 mr-1" />
                  Download
                </Button>
              </>
            ) : (
              <Button
                variant="default"
                size="sm"
                onClick={onGenerate}
                disabled={isGenerating || !scene.voice_over}
              >
                {isGenerating ? (
                  <Loader2 className="h-4 w-4 animate-spin mr-1" />
                ) : null}
                Generate
              </Button>
            )}

            {!scene.voice_over && !isGenerating && (
              <span className="text-xs text-muted-foreground flex items-center gap-1">
                <AlertTriangle className="h-3 w-3" />
                No voiceover text
              </span>
            )}

            {/* Pause Selector */}
            <div className="ml-auto flex items-center gap-2">
              <span className="text-xs text-muted-foreground">Pause:</span>
              <Select
                value={scene.pause_after.toString()}
                onValueChange={(v) => onUpdatePause(parseFloat(v))}
              >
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
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
