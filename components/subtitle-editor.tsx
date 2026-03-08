"use client";

import { useState, useMemo } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { TimeInput, parseTimeToMs, formatMsToTime, DurationDisplay } from "./time-input";

export interface SubtitleEntry {
  index: number;
  startTime: string;
  endTime: string;
  text: string;
}

interface SubtitleEditorProps {
  entries: SubtitleEntry[];
  onChange: (entries: SubtitleEntry[]) => void;
  onActiveIndexChange?: (index: number | null) => void;
}

/**
 * Parse SRT content into subtitle entries
 */
export function parseSRT(content: string): SubtitleEntry[] {
  const entries: SubtitleEntry[] = [];
  const blocks = content.trim().split(/\n\n+/);

  for (const block of blocks) {
    const lines = block.trim().split("\n");
    if (lines.length < 3) continue;

    const index = parseInt(lines[0]);
    if (isNaN(index)) continue;

    const timeMatch = lines[1].match(
      /(\d{2}:\d{2}:\d{2},\d{3})\s*-->\s*(\d{2}:\d{2}:\d{2},\d{3})/
    );
    if (!timeMatch) continue;

    const text = lines.slice(2).join("\n");

    entries.push({
      index,
      startTime: timeMatch[1],
      endTime: timeMatch[2],
      text,
    });
  }

  return entries;
}

/**
 * Serialize subtitle entries back to SRT format
 */
export function serializeSRT(entries: SubtitleEntry[]): string {
  return entries
    .map(
      (entry, idx) =>
        `${idx + 1}\n${entry.startTime} --> ${entry.endTime}\n${entry.text}`
    )
    .join("\n\n");
}

/**
 * Table-based subtitle editor component
 */
export function SubtitleEditor({
  entries,
  onChange,
  onActiveIndexChange,
}: SubtitleEditorProps) {
  const [editingIndex, setEditingIndex] = useState<number | null>(null);

  const handleUpdate = (
    index: number,
    field: keyof SubtitleEntry,
    value: string | number
  ) => {
    const updated = entries.map((entry, idx) =>
      idx === index ? { ...entry, [field]: value } : entry
    );
    onChange(updated);
  };

  const handleAddEntry = () => {
    const lastEntry = entries[entries.length - 1];
    let newStartTime = "00:00:00,000";
    let newEndTime = "00:00:05,000";

    if (lastEntry) {
      const lastEndMs = parseTimeToMs(lastEntry.endTime);
      newStartTime = formatMsToTime(lastEndMs);
      newEndTime = formatMsToTime(lastEndMs + 5000);
    }

    const newEntry: SubtitleEntry = {
      index: entries.length + 1,
      startTime: newStartTime,
      endTime: newEndTime,
      text: "",
    };

    onChange([...entries, newEntry]);
    setEditingIndex(entries.length);
  };

  const handleDeleteEntry = (index: number) => {
    const updated = entries
      .filter((_, idx) => idx !== index)
      .map((entry, idx) => ({ ...entry, index: idx + 1 }));
    onChange(updated);
    setEditingIndex(null);
  };

  const handleInsertBefore = (index: number) => {
    const currentEntry = entries[index];
    const prevEntry = entries[index - 1];

    let newStartTime = "00:00:00,000";
    let newEndTime = currentEntry.startTime;

    if (prevEntry) {
      const prevEndMs = parseTimeToMs(prevEntry.endTime);
      const currentStartMs = parseTimeToMs(currentEntry.startTime);
      const midPoint = Math.floor((prevEndMs + currentStartMs) / 2);
      newStartTime = formatMsToTime(prevEndMs);
      newEndTime = formatMsToTime(midPoint);
    }

    const newEntry: SubtitleEntry = {
      index: index + 1,
      startTime: newStartTime,
      endTime: newEndTime,
      text: "",
    };

    const updated = [
      ...entries.slice(0, index),
      newEntry,
      ...entries.slice(index),
    ].map((entry, idx) => ({ ...entry, index: idx + 1 }));

    onChange(updated);
    setEditingIndex(index);
  };

  const handleRowClick = (index: number) => {
    setEditingIndex(index);
    onActiveIndexChange?.(index);
  };

  return (
    <div className="space-y-4">
      <div className="flex justify-between items-center">
        <p className="text-sm text-muted-foreground">
          {entries.length} subtitle{entries.length !== 1 ? "s" : ""}
        </p>
        <Button onClick={handleAddEntry} size="sm" variant="outline">
          + Add Subtitle
        </Button>
      </div>

      <div className="border rounded-lg overflow-hidden">
        <Table>
          <TableHeader>
            <TableRow className="bg-muted">
              <TableHead className="w-12">#</TableHead>
              <TableHead className="w-36">Start Time</TableHead>
              <TableHead className="w-36">End Time</TableHead>
              <TableHead className="w-16">Dur.</TableHead>
              <TableHead>Text</TableHead>
              <TableHead className="w-24">Actions</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {entries.length === 0 ? (
              <TableRow>
                <TableCell colSpan={6} className="text-center py-8 text-muted-foreground">
                  No subtitles yet. Click &quot;Add Subtitle&quot; or generate from audio.
                </TableCell>
              </TableRow>
            ) : (
              entries.map((entry, idx) => (
                <TableRow
                  key={idx}
                  className={`cursor-pointer ${
                    editingIndex === idx ? "bg-primary/10" : "hover:bg-muted"
                  }`}
                  onClick={() => handleRowClick(idx)}
                >
                  <TableCell className="font-mono text-sm text-muted-foreground">
                    {entry.index}
                  </TableCell>
                  <TableCell>
                    {editingIndex === idx ? (
                      <TimeInput
                        value={entry.startTime}
                        onChange={(value) => handleUpdate(idx, "startTime", value)}
                        className="w-32"
                      />
                    ) : (
                      <span className="font-mono text-sm">{entry.startTime}</span>
                    )}
                  </TableCell>
                  <TableCell>
                    {editingIndex === idx ? (
                      <TimeInput
                        value={entry.endTime}
                        onChange={(value) => handleUpdate(idx, "endTime", value)}
                        className="w-32"
                      />
                    ) : (
                      <span className="font-mono text-sm">{entry.endTime}</span>
                    )}
                  </TableCell>
                  <TableCell>
                    <DurationDisplay startTime={entry.startTime} endTime={entry.endTime} />
                  </TableCell>
                  <TableCell>
                    {editingIndex === idx ? (
                      <Textarea
                        value={entry.text}
                        onChange={(e) => handleUpdate(idx, "text", e.target.value)}
                        className="min-h-[60px] text-sm"
                        onClick={(e) => e.stopPropagation()}
                      />
                    ) : (
                      <p className="text-sm line-clamp-2">{entry.text}</p>
                    )}
                  </TableCell>
                  <TableCell onClick={(e) => e.stopPropagation()}>
                    <div className="flex gap-1">
                      <Button
                        size="sm"
                        variant="ghost"
                        onClick={() => handleInsertBefore(idx)}
                        title="Insert before"
                        className="h-7 w-7 p-0"
                      >
                        +
                      </Button>
                      <Button
                        size="sm"
                        variant="ghost"
                        onClick={() => handleDeleteEntry(idx)}
                        className="h-7 w-7 p-0 text-primary hover:text-primary"
                        title="Delete"
                      >
                        ×
                      </Button>
                    </div>
                  </TableCell>
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
      </div>
    </div>
  );
}
