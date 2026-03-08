"use client";

import { Button } from "@/components/ui/button";
import { CheckSquare, Square, AlertCircle, Clock, Zap, Download, Trash2 } from "lucide-react";
import type { ImageInfo } from "@/lib/api";

interface SelectionToolbarProps {
  images: ImageInfo[];
  selectedIndices: Set<number>;
  onSelectAll: () => void;
  onDeselectAll: () => void;
  onSelectPending: () => void;
  onSelectFailed: () => void;
  onGenerateSelected: () => void;
  onDownloadZip: () => void;
  onResetToPending: () => void;
  generating: boolean;
  processing: boolean;
}

export function SelectionToolbar({
  images,
  selectedIndices,
  onSelectAll,
  onDeselectAll,
  onSelectPending,
  onSelectFailed,
  onGenerateSelected,
  onDownloadZip,
  onResetToPending,
  generating,
  processing,
}: SelectionToolbarProps) {
  if (selectedIndices.size === 0) return null;

  const selectedCount = selectedIndices.size;
  const totalCount = images.length;
  const hasGeneratedSelected = images.some(
    (img) => selectedIndices.has(img.scene_index) && img.exists
  );

  return (
    <div className="fixed bottom-0 left-0 right-0 z-40 bg-card border-t border-border p-3 shadow-lg animate-in slide-in-from-bottom-2">
      <div className="max-w-7xl mx-auto flex items-center justify-between gap-4 flex-wrap">
        <div className="flex items-center gap-2">
          <span className="text-sm font-medium text-foreground">
            Selected: {selectedCount}/{totalCount}
          </span>
          <div className="flex gap-1">
            <Button variant="ghost" size="sm" onClick={onSelectAll} disabled={processing}>
              <CheckSquare className="w-3.5 h-3.5 mr-1" /> All
            </Button>
            <Button variant="ghost" size="sm" onClick={onDeselectAll} disabled={processing}>
              <Square className="w-3.5 h-3.5 mr-1" /> None
            </Button>
            <Button variant="ghost" size="sm" onClick={onSelectPending} disabled={processing}>
              <Clock className="w-3.5 h-3.5 mr-1" /> Pending
            </Button>
            <Button variant="ghost" size="sm" onClick={onSelectFailed} disabled={processing}>
              <AlertCircle className="w-3.5 h-3.5 mr-1" /> Failed
            </Button>
          </div>
          <Button
            size="sm"
            variant="ghost"
            onClick={onResetToPending}
            disabled={processing}
            title="Reset selected to pending"
            className="text-destructive hover:text-destructive hover:bg-destructive/10"
          >
            <Trash2 className="w-3.5 h-3.5 mr-1" /> Reset
          </Button>
        </div>
        <div className="flex gap-2">
          <Button
            size="sm"
            variant="outline"
            onClick={onDownloadZip}
            disabled={!hasGeneratedSelected || processing}
            title="Download selected images as ZIP"
          >
            <Download className="w-3.5 h-3.5 mr-1" /> Download ZIP
          </Button>
          <Button
            size="sm"
            onClick={onGenerateSelected}
            disabled={generating || processing}
          >
            <Zap className="w-3.5 h-3.5 mr-1" /> Generate Selected
          </Button>
        </div>
      </div>
    </div>
  );
}
