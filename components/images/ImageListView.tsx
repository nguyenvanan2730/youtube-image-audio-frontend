"use client";

import { Badge } from "@/components/ui/badge";
import { Checkbox } from "@/components/ui/checkbox";
import { Button } from "@/components/ui/button";
import { Eye, ArrowUpDown } from "lucide-react";
import type { ImageInfo } from "@/lib/api";
import { useState } from "react";

type SortKey = "scene_index" | "status";
type SortDir = "asc" | "desc";

interface ImageListViewProps {
  images: ImageInfo[];
  projectId: string;
  onSelectImage: (image: ImageInfo) => void;
  regenerating: number | null;
  selectionMode: boolean;
  selectedIndices: Set<number>;
  onToggleSelection: (index: number, shiftKey: boolean) => void;
}

export function ImageListView({
  images,
  projectId,
  onSelectImage,
  regenerating,
  selectionMode,
  selectedIndices,
  onToggleSelection,
}: ImageListViewProps) {
  const [sortKey, setSortKey] = useState<SortKey>("scene_index");
  const [sortDir, setSortDir] = useState<SortDir>("asc");

  const toggleSort = (key: SortKey) => {
    if (sortKey === key) {
      setSortDir(sortDir === "asc" ? "desc" : "asc");
    } else {
      setSortKey(key);
      setSortDir("asc");
    }
  };

  const sortedImages = [...images].sort((a, b) => {
    let cmp = 0;
    if (sortKey === "scene_index") {
      cmp = a.scene_index - b.scene_index;
    } else if (sortKey === "status") {
      cmp = (a.exists ? 1 : 0) - (b.exists ? 1 : 0);
    }
    return sortDir === "asc" ? cmp : -cmp;
  });

  return (
    <div className="border border-border rounded-lg overflow-hidden">
      <table className="w-full text-sm">
        <thead>
          <tr className="bg-muted/50 border-b border-border">
            {selectionMode && <th className="w-10 px-3 py-2"></th>}
            <th className="w-20 px-3 py-2 text-left text-muted-foreground font-medium">
              Thumb
            </th>
            <th
              className="w-24 px-3 py-2 text-left text-muted-foreground font-medium cursor-pointer select-none"
              onClick={() => toggleSort("scene_index")}
            >
              <span className="flex items-center gap-1">
                Scene # <ArrowUpDown className="w-3 h-3" />
              </span>
            </th>
            <th
              className="w-28 px-3 py-2 text-left text-muted-foreground font-medium cursor-pointer select-none"
              onClick={() => toggleSort("status")}
            >
              <span className="flex items-center gap-1">
                Status <ArrowUpDown className="w-3 h-3" />
              </span>
            </th>
            <th className="px-3 py-2 text-left text-muted-foreground font-medium">
              Description
            </th>
            <th className="w-16 px-3 py-2 text-left text-muted-foreground font-medium">
              Actions
            </th>
          </tr>
        </thead>
        <tbody>
          {sortedImages.map((image) => (
            <tr
              key={image.scene_index}
              className={`border-b border-border hover:bg-muted/30 transition-colors ${
                selectionMode && selectedIndices.has(image.scene_index)
                  ? "bg-primary/5"
                  : ""
              }`}
            >
              {selectionMode && (
                <td className="px-3 py-2">
                  <Checkbox
                    checked={selectedIndices.has(image.scene_index)}
                    onCheckedChange={() => onToggleSelection(image.scene_index, false)}
                  />
                </td>
              )}
              <td className="px-3 py-2">
                <div className="w-[80px] h-[45px] bg-muted rounded overflow-hidden flex-shrink-0">
                  {image.exists ? (
                    <img
                      src={`http://localhost:8000/static/${projectId}/${image.path}`}
                      alt={`Scene ${image.scene_index + 1}`}
                      className="w-full h-full object-cover"
                      loading="lazy"
                    />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center">
                      <svg className="w-4 h-4 text-muted-foreground" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14" />
                      </svg>
                    </div>
                  )}
                </div>
              </td>
              <td className="px-3 py-2 font-medium">{image.scene_index + 1}</td>
              <td className="px-3 py-2">
                <Badge variant={image.exists ? "default" : "secondary"} className="text-xs">
                  {regenerating === image.scene_index
                    ? "Generating..."
                    : image.exists
                    ? "Generated"
                    : "Pending"}
                </Badge>
              </td>
              <td className="px-3 py-2">
                <p className="text-xs text-muted-foreground truncate max-w-[300px]">
                  {image.text || image.scene_description || image.prompt || "—"}
                </p>
              </td>
              <td className="px-3 py-2">
                <Button
                  variant="ghost"
                  size="sm"
                  className="h-7 w-7 p-0"
                  onClick={() => onSelectImage(image)}
                  title="View details"
                >
                  <Eye className="w-4 h-4" />
                </Button>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
