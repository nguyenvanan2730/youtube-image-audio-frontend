"use client";

import { Badge } from "@/components/ui/badge";
import { Checkbox } from "@/components/ui/checkbox";
import type { ImageInfo } from "@/lib/api";

interface ImageGridViewProps {
  images: ImageInfo[];
  projectId: string;
  onSelectImage: (image: ImageInfo) => void;
  regenerating: number | null;
  selectionMode: boolean;
  selectedIndices: Set<number>;
  onToggleSelection: (index: number, shiftKey: boolean) => void;
}

export function ImageGridView({
  images,
  projectId,
  onSelectImage,
  regenerating,
  selectionMode,
  selectedIndices,
  onToggleSelection,
}: ImageGridViewProps) {
  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
      {images.map((image) => (
        <div
          key={image.scene_index}
          className={`bg-card rounded-lg border overflow-hidden hover:shadow-lg hover:shadow-primary/5 transition-shadow cursor-pointer relative ${
            selectionMode && selectedIndices.has(image.scene_index)
              ? "ring-2 ring-primary border-primary"
              : "border-border"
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
              className="absolute top-2 left-2 z-10"
              onClick={(e) => e.stopPropagation()}
            >
              <Checkbox
                checked={selectedIndices.has(image.scene_index)}
                onCheckedChange={() => onToggleSelection(image.scene_index, false)}
              />
            </div>
          )}
          <div className="aspect-video bg-muted relative">
            {regenerating === image.scene_index && (
              <div className="absolute inset-0 bg-black/50 flex items-center justify-center z-10">
                <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary" />
              </div>
            )}
            {image.exists ? (
              <img
                src={`http://localhost:8000/static/${projectId}/${image.path}`}
                alt={`Scene ${image.scene_index + 1}`}
                className="w-full h-full object-cover"
                loading="lazy"
                onError={(e) => {
                  const target = e.target as HTMLImageElement;
                  target.src =
                    "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='200' height='200'%3E%3Crect fill='%23ddd' width='200' height='200'/%3E%3Ctext x='50%25' y='50%25' dominant-baseline='middle' text-anchor='middle' font-family='monospace' font-size='16' fill='%23999'%3EImage Not Found%3C/text%3E%3C/svg%3E";
                }}
              />
            ) : (
              <div className="w-full h-full flex flex-col items-center justify-center">
                <svg
                  className="w-12 h-12 text-muted-foreground mb-2"
                  fill="none"
                  stroke="currentColor"
                  viewBox="0 0 24 24"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z"
                  />
                </svg>
                <p className="text-xs text-muted-foreground">Not Generated</p>
              </div>
            )}
          </div>
          <div className="p-3">
            <div className="flex items-center justify-between mb-2">
              <p className="text-sm font-medium text-foreground">
                Scene {image.scene_index + 1}
              </p>
              <Badge variant={image.exists ? "default" : "secondary"}>
                {image.exists ? "Generated" : "Pending"}
              </Badge>
            </div>
            <p className="text-xs text-muted-foreground line-clamp-2">
              {image.text || image.scene_description || image.prompt}
            </p>
          </div>
        </div>
      ))}
    </div>
  );
}
