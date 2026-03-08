"use client";

import { useState, useRef } from "react";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { Badge } from "@/components/ui/badge";
import { Play, Pause, Download, Loader2, Music } from "lucide-react";

const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000";

interface CombinedAudioSectionProps {
  projectId: string;
  audioPath: string | null;
  totalDurationMs: number | null;
  canCombine: boolean;
  missingCount: number;
  totalScenes: number;
  onCombine: () => void;
  isCombining: boolean;
  combineProgress: { current: number; total: number; message: string } | null;
  canDownloadVoiceover?: boolean;
  onDownloadVoiceover?: () => Promise<void>;
  isDownloadingVoiceover?: boolean;
}

export function CombinedAudioSection({
  projectId,
  audioPath,
  totalDurationMs,
  canCombine,
  missingCount,
  totalScenes,
  onCombine,
  isCombining,
  combineProgress,
  canDownloadVoiceover = false,
  onDownloadVoiceover,
  isDownloadingVoiceover = false,
}: CombinedAudioSectionProps) {
  const [isPlaying, setIsPlaying] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const audioRef = useRef<HTMLAudioElement>(null);

  const togglePlay = () => {
    if (!audioRef.current) return;
    if (isPlaying) {
      audioRef.current.pause();
    } else {
      audioRef.current.play();
    }
    setIsPlaying(!isPlaying);
  };

  const handleSeek = (e: React.MouseEvent<HTMLDivElement>) => {
    if (!audioRef.current || !totalDurationMs) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const percent = (e.clientX - rect.left) / rect.width;
    const newTime = (percent * totalDurationMs) / 1000;
    audioRef.current.currentTime = newTime;
    setCurrentTime(newTime * 1000);
  };

  const formatDuration = (ms: number | null) => {
    if (!ms) return "0:00";
    const seconds = Math.floor(ms / 1000);
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins}:${secs.toString().padStart(2, "0")}`;
  };

  return (
    <div className="bg-card border border-border rounded-lg p-4 space-y-4">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <Music className="h-5 w-5 text-muted-foreground" />
          <h3 className="text-lg font-semibold">Combined Audio</h3>
        </div>
        {audioPath && <Badge variant="default">Ready</Badge>}
      </div>

      {/* Combine Progress */}
      {isCombining && combineProgress && (
        <div className="space-y-2">
          <div className="flex items-center justify-between text-sm">
            <span className="text-muted-foreground">{combineProgress.message}</span>
            <span className="text-muted-foreground">
              {combineProgress.current}/{combineProgress.total}
            </span>
          </div>
          <Progress
            value={(combineProgress.current / combineProgress.total) * 100}
            className="h-2"
          />
        </div>
      )}

      {/* No Combined Audio Yet */}
      {!audioPath && !isCombining && (
        <div className="text-center py-6">
          <p className="text-muted-foreground mb-4">
            Combine all scene audio into a single file
          </p>
          <Button
            onClick={onCombine}
            disabled={!canCombine}
            size="lg"
          >
            Combine All Audio
          </Button>
          {!canCombine && missingCount > 0 && (
            <p className="text-sm text-muted-foreground mt-2">
              {missingCount} of {totalScenes} scene(s) don&apos;t have audio yet
            </p>
          )}
          {totalScenes === 0 && (
            <p className="text-sm text-muted-foreground mt-2">
              No scenes available
            </p>
          )}
        </div>
      )}

      {/* Audio Player */}
      {audioPath && !isCombining && (
        <div className="space-y-4">
          <div className="flex items-center gap-3">
            <Button
              variant="ghost"
              size="icon"
              onClick={togglePlay}
              className="h-12 w-12"
            >
              {isPlaying ? (
                <Pause className="h-6 w-6" />
              ) : (
                <Play className="h-6 w-6" />
              )}
            </Button>

            <div
              className="flex-1 h-2 bg-muted rounded-full cursor-pointer overflow-hidden"
              onClick={handleSeek}
            >
              <div
                className="h-full bg-primary rounded-full transition-all"
                style={{
                  width: `${totalDurationMs ? (currentTime / totalDurationMs) * 100 : 0}%`,
                }}
              />
            </div>

            <span className="text-sm text-muted-foreground min-w-[100px] text-right">
              {formatDuration(currentTime)} / {formatDuration(totalDurationMs)}
            </span>

            <audio
              ref={audioRef}
              src={`${API_BASE_URL}/${audioPath}`}
              onTimeUpdate={(e) =>
                setCurrentTime(e.currentTarget.currentTime * 1000)
              }
              onEnded={() => setIsPlaying(false)}
              onError={() => setIsPlaying(false)}
            />
          </div>

          <div className="flex gap-2">
            <Button
              variant="outline"
              size="sm"
              onClick={async () => {
                try {
                  const token = localStorage.getItem("auth_token");
                  const response = await fetch(
                    `${API_BASE_URL}/api/projects/${projectId}/audio/download`,
                    {
                      headers: token ? { Authorization: `Bearer ${token}` } : {},
                    }
                  );
                  if (!response.ok) throw new Error("Download failed");
                  const blob = await response.blob();
                  const url = window.URL.createObjectURL(blob);
                  const a = document.createElement("a");
                  a.href = url;
                  a.download = `project-${projectId}-combined-audio.mp3`;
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
              Download Combined
            </Button>
            <Button
              variant="outline"
              size="sm"
              disabled={!canDownloadVoiceover || isDownloadingVoiceover}
              onClick={() => {
                if (onDownloadVoiceover) {
                  onDownloadVoiceover();
                }
              }}
            >
              {isDownloadingVoiceover ? (
                <Loader2 className="h-4 w-4 animate-spin mr-1" />
              ) : (
                <Download className="h-4 w-4 mr-1" />
              )}
              {isDownloadingVoiceover
                ? "Downloading..."
                : "Download Voiceover Script"}
            </Button>
            <Button
              variant="ghost"
              size="sm"
              onClick={onCombine}
              disabled={isCombining || !canCombine}
            >
              {isCombining ? (
                <Loader2 className="h-4 w-4 animate-spin mr-1" />
              ) : null}
              Recombine
            </Button>
          </div>
        </div>
      )}
    </div>
  );
}
