"use client";

import { useState, useRef, useEffect, useCallback } from "react";
import { Button } from "@/components/ui/button";
import { Slider } from "@/components/ui/slider";
import { Badge } from "@/components/ui/badge";
import { SubtitleEntry } from "./subtitle-editor";
import { parseTimeToMs } from "./time-input";

interface SubtitlePreviewProps {
  entries: SubtitleEntry[];
  audioUrl?: string;
  onActiveIndexChange?: (index: number | null) => void;
  activeIndex?: number | null;
}

/**
 * Format seconds to display time
 */
function formatTime(seconds: number): string {
  const mins = Math.floor(seconds / 60);
  const secs = Math.floor(seconds % 60);
  return `${mins}:${secs.toString().padStart(2, "0")}`;
}

/**
 * Subtitle preview component with audio sync
 */
export function SubtitlePreview({
  entries,
  audioUrl,
  onActiveIndexChange,
  activeIndex,
}: SubtitlePreviewProps) {
  const audioRef = useRef<HTMLAudioElement>(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [currentSubtitleIndex, setCurrentSubtitleIndex] = useState<number | null>(null);

  // Find current subtitle based on audio time
  const findCurrentSubtitle = useCallback(
    (timeMs: number) => {
      for (let i = 0; i < entries.length; i++) {
        const startMs = parseTimeToMs(entries[i].startTime);
        const endMs = parseTimeToMs(entries[i].endTime);
        if (timeMs >= startMs && timeMs < endMs) {
          return i;
        }
      }
      return null;
    },
    [entries]
  );

  // Update current subtitle on time change
  useEffect(() => {
    const newIndex = findCurrentSubtitle(currentTime * 1000);
    if (newIndex !== currentSubtitleIndex) {
      setCurrentSubtitleIndex(newIndex);
      onActiveIndexChange?.(newIndex);
    }
  }, [currentTime, findCurrentSubtitle, currentSubtitleIndex, onActiveIndexChange]);

  // Audio event handlers
  const handleTimeUpdate = () => {
    if (audioRef.current) {
      setCurrentTime(audioRef.current.currentTime);
    }
  };

  const handleLoadedMetadata = () => {
    if (audioRef.current) {
      setDuration(audioRef.current.duration);
    }
  };

  const handlePlay = () => setIsPlaying(true);
  const handlePause = () => setIsPlaying(false);
  const handleEnded = () => setIsPlaying(false);

  const togglePlay = () => {
    if (!audioRef.current) return;

    if (isPlaying) {
      audioRef.current.pause();
    } else {
      audioRef.current.play();
    }
  };

  const handleSeek = (value: number[]) => {
    if (audioRef.current) {
      audioRef.current.currentTime = value[0];
      setCurrentTime(value[0]);
    }
  };

  // Jump to subtitle
  const jumpToSubtitle = (index: number) => {
    if (audioRef.current && entries[index]) {
      const startMs = parseTimeToMs(entries[index].startTime);
      audioRef.current.currentTime = startMs / 1000;
      setCurrentTime(startMs / 1000);
    }
  };

  // External active index control
  useEffect(() => {
    if (activeIndex !== undefined && activeIndex !== null && activeIndex !== currentSubtitleIndex) {
      jumpToSubtitle(activeIndex);
    }
  }, [activeIndex]);

  const currentSubtitle = currentSubtitleIndex !== null ? entries[currentSubtitleIndex] : null;

  return (
    <div className="space-y-4">
      {/* Audio Player */}
      {audioUrl ? (
        <div className="bg-gray-900 rounded-lg p-4">
          <audio
            ref={audioRef}
            src={audioUrl}
            onTimeUpdate={handleTimeUpdate}
            onLoadedMetadata={handleLoadedMetadata}
            onPlay={handlePlay}
            onPause={handlePause}
            onEnded={handleEnded}
          />

          {/* Current Subtitle Display */}
          <div className="min-h-[80px] flex items-center justify-center mb-4">
            {currentSubtitle ? (
              <p className="text-foreground text-lg text-center px-4 py-2 bg-black/50 rounded">
                {currentSubtitle.text}
              </p>
            ) : (
              <p className="text-muted-foreground text-sm">No subtitle at current time</p>
            )}
          </div>

          {/* Playback Controls */}
          <div className="flex items-center gap-4">
            <Button
              onClick={togglePlay}
              variant="outline"
              size="sm"
              className="w-12 h-12 rounded-full"
            >
              {isPlaying ? (
                <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 20 20">
                  <path
                    fillRule="evenodd"
                    d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zM7 8a1 1 0 012 0v4a1 1 0 11-2 0V8zm5-1a1 1 0 00-1 1v4a1 1 0 102 0V8a1 1 0 00-1-1z"
                    clipRule="evenodd"
                  />
                </svg>
              ) : (
                <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 20 20">
                  <path
                    fillRule="evenodd"
                    d="M10 18a8 8 0 100-16 8 8 0 000 16zM9.555 7.168A1 1 0 008 8v4a1 1 0 001.555.832l3-2a1 1 0 000-1.664l-3-2z"
                    clipRule="evenodd"
                  />
                </svg>
              )}
            </Button>

            <div className="flex-1">
              <Slider
                value={[currentTime]}
                min={0}
                max={duration || 100}
                step={0.1}
                onValueChange={handleSeek}
                className="w-full"
              />
            </div>

            <div className="text-foreground text-sm font-mono min-w-[80px] text-right">
              {formatTime(currentTime)} / {formatTime(duration)}
            </div>
          </div>
        </div>
      ) : (
        <div className="bg-muted rounded-lg p-8 text-center">
          <p className="text-muted-foreground">No audio available</p>
          <p className="text-xs text-muted-foreground mt-1">Upload or generate audio to preview subtitles</p>
        </div>
      )}

      {/* Subtitle List with Sync Highlight */}
      <div className="max-h-[400px] overflow-y-auto border rounded-lg">
        {entries.length === 0 ? (
          <div className="p-8 text-center text-muted-foreground">
            No subtitles to preview
          </div>
        ) : (
          <div className="divide-y">
            {entries.map((entry, idx) => (
              <div
                key={idx}
                onClick={() => jumpToSubtitle(idx)}
                className={`p-3 cursor-pointer transition-colors ${
                  currentSubtitleIndex === idx
                    ? "bg-primary/20 border-l-4 border-primary"
                    : "hover:bg-muted"
                }`}
              >
                <div className="flex items-center gap-2 mb-1">
                  <Badge
                    variant={currentSubtitleIndex === idx ? "default" : "outline"}
                    className="font-mono text-xs"
                  >
                    #{entry.index}
                  </Badge>
                  <span className="text-xs text-muted-foreground font-mono">
                    {entry.startTime.substring(3, 8)} - {entry.endTime.substring(3, 8)}
                  </span>
                </div>
                <p
                  className={`text-sm ${
                    currentSubtitleIndex === idx ? "text-foreground font-medium" : "text-muted-foreground"
                  }`}
                >
                  {entry.text}
                </p>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
