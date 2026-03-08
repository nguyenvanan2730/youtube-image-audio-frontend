"use client";

import { useState, useEffect, useRef } from "react";
import { Input } from "@/components/ui/input";

interface TimeInputProps {
  value: string; // Format: "HH:MM:SS,mmm" or "00:00:00,000"
  onChange: (value: string) => void;
  className?: string;
}

/**
 * Parse SRT time format to milliseconds
 * Format: HH:MM:SS,mmm (e.g., "00:01:30,500")
 */
export function parseTimeToMs(time: string): number {
  const match = time.match(/(\d{2}):(\d{2}):(\d{2}),(\d{3})/);
  if (!match) return 0;

  const [, hours, minutes, seconds, ms] = match;
  return (
    parseInt(hours) * 3600000 +
    parseInt(minutes) * 60000 +
    parseInt(seconds) * 1000 +
    parseInt(ms)
  );
}

/**
 * Format milliseconds to SRT time format
 */
export function formatMsToTime(ms: number): string {
  const hours = Math.floor(ms / 3600000);
  const minutes = Math.floor((ms % 3600000) / 60000);
  const seconds = Math.floor((ms % 60000) / 1000);
  const milliseconds = ms % 1000;

  return `${String(hours).padStart(2, "0")}:${String(minutes).padStart(
    2,
    "0"
  )}:${String(seconds).padStart(2, "0")},${String(milliseconds).padStart(3, "0")}`;
}

/**
 * Time input component for SRT timestamps
 */
export function TimeInput({ value, onChange, className = "" }: TimeInputProps) {
  const [localValue, setLocalValue] = useState(value);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    setLocalValue(value);
  }, [value]);

  const handleBlur = () => {
    // Validate and format on blur
    const ms = parseTimeToMs(localValue);
    const formatted = formatMsToTime(ms);
    setLocalValue(formatted);
    onChange(formatted);
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "Enter") {
      handleBlur();
      inputRef.current?.blur();
    }
  };

  return (
    <Input
      ref={inputRef}
      type="text"
      value={localValue}
      onChange={(e) => setLocalValue(e.target.value)}
      onBlur={handleBlur}
      onKeyDown={handleKeyDown}
      placeholder="00:00:00,000"
      className={`font-mono text-sm ${className}`}
    />
  );
}

/**
 * Duration display component
 */
export function DurationDisplay({
  startTime,
  endTime,
}: {
  startTime: string;
  endTime: string;
}) {
  const startMs = parseTimeToMs(startTime);
  const endMs = parseTimeToMs(endTime);
  const durationMs = endMs - startMs;

  const seconds = (durationMs / 1000).toFixed(1);

  return (
    <span className="text-xs text-muted-foreground">
      {seconds}s
    </span>
  );
}
