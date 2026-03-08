"use client";

import { Checkbox } from "@/components/ui/checkbox";
import type { ImageInfo } from "@/lib/api";

interface ImageFilmstripViewProps {
  images: ImageInfo[];
  projectId: string;
  onSelectImage: (image: ImageInfo) => void;
  regenerating: number | null;
  selectionMode: boolean;
  selectedIndices: Set<number>;
  onToggleSelection: (index: number, shiftKey: boolean) => void;
}

export function ImageFilmstripView({
  images,
  projectId,
  onSelectImage,
  regenerating,
  selectionMode,
  selectedIndices,
  onToggleSelection,
}: ImageFilmstripViewProps) {
  return (
    <div className="relative">
      <div className="overflow-x-auto pb-2">
        <div className="flex gap-2 min-w-min px-1 py-1">
          {images.map((image) => (
            <div
              key={image.scene_index}
              className={`flex-shrink-0 w-[120px] cursor-pointer group relative ${
                selectionMode && selectedIndices.has(image.scene_index)
                  ? "ring-2 ring-primary rounded"
                  : ""
              }`}
              onClick={(e) => {
                if (selectionMode) {
                  onToggleSelection(image.scene_index, e.shiftKey);
                } else {
                  onSelectImage(image);
                }
              }}
            >
              {selectionMode && (
                <div
                  className="absolute top-1 left-1 z-10"
                  onClick={(e) => e.stopPropagation()}
                >
                  <Checkbox
                    checked={selectedIndices.has(image.scene_index)}
                    onCheckedChange={() => onToggleSelection(image.scene_index, false)}
                    className="h-3.5 w-3.5"
                  />
                </div>
              )}
              <p className="text-[10px] text-muted-foreground text-center mb-0.5 truncate">
                Scene {image.scene_index + 1}
              </p>
              <div className="w-[120px] h-[68px] bg-muted rounded overflow-hidden relative">
                {regenerating === image.scene_index && (
                  <div className="absolute inset-0 bg-black/50 flex items-center justify-center z-10">
                    <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-primary" />
                  </div>
                )}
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
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16" />
                    </svg>
                  </div>
                )}
              </div>
              {/* Status dot */}
              <div className="flex justify-center mt-1">
                <div
                  className={`w-2 h-2 rounded-full ${
                    image.exists ? "bg-emerald-500" : "bg-gray-400"
                  }`}
                  title={image.exists ? "Generated" : "Pending"}
                />
              </div>
            </div>
          ))}
        </div>
      </div>
      {images.length > 8 && (
        <div className="absolute right-0 top-0 bottom-0 w-8 bg-gradient-to-l from-background to-transparent pointer-events-none" />
      )}
    </div>
  );
}
