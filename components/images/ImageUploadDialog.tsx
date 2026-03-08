"use client";

import { useState, useCallback } from "react";
import { useDropzone } from "react-dropzone";
import { Upload, X, AlertTriangle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";

const ASPECT_DIMENSIONS: Record<string, { w: number; h: number }> = {
  "16:9": { w: 1344, h: 768 },
  "9:16": { w: 768, h: 1344 },
  "1:1": { w: 1024, h: 1024 },
  "4:3": { w: 1152, h: 864 },
};

interface ImageUploadDialogProps {
  aspectRatio: string;
  onUpload: (base64: string) => Promise<void>;
  onClose: () => void;
}

interface FilePreview {
  file: File;
  preview: string;
  width: number;
  height: number;
}

function resizeImage(
  img: HTMLImageElement,
  targetW: number,
  targetH: number
): string {
  const canvas = document.createElement("canvas");
  canvas.width = targetW;
  canvas.height = targetH;
  const ctx = canvas.getContext("2d")!;

  // Fill white background (handles transparent PNGs)
  ctx.fillStyle = "#ffffff";
  ctx.fillRect(0, 0, targetW, targetH);

  // Center crop calculation
  const srcAspect = img.width / img.height;
  const dstAspect = targetW / targetH;
  let sx = 0, sy = 0, sw = img.width, sh = img.height;

  if (srcAspect > dstAspect) {
    sw = img.height * dstAspect;
    sx = (img.width - sw) / 2;
  } else {
    sh = img.width / dstAspect;
    sy = (img.height - sh) / 2;
  }

  ctx.drawImage(img, sx, sy, sw, sh, 0, 0, targetW, targetH);
  return canvas.toDataURL("image/png").split(",")[1];
}

export function ImageUploadDialog({
  aspectRatio,
  onUpload,
  onClose,
}: ImageUploadDialogProps) {
  const [filePreview, setFilePreview] = useState<FilePreview | null>(null);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState("");

  const target = ASPECT_DIMENSIONS[aspectRatio] || ASPECT_DIMENSIONS["16:9"];

  const onDrop = useCallback((acceptedFiles: File[]) => {
    const file = acceptedFiles[0];
    if (!file) return;

    setError("");

    if (file.size > 10 * 1024 * 1024) {
      setError("File exceeds 10MB limit");
      return;
    }

    if (!file.type.startsWith("image/")) {
      setError("File is not an image");
      return;
    }

    const reader = new FileReader();
    reader.onload = () => {
      const img = new Image();
      img.onload = () => {
        setFilePreview({
          file,
          preview: URL.createObjectURL(file),
          width: img.width,
          height: img.height,
        });
      };
      img.src = reader.result as string;
    };
    reader.readAsDataURL(file);
  }, []);

  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    onDrop,
    accept: {
      "image/png": [".png"],
      "image/jpeg": [".jpg", ".jpeg"],
      "image/webp": [".webp"],
    },
    maxFiles: 1,
  });

  const handleUpload = async () => {
    if (!filePreview) return;
    setUploading(true);
    setError("");

    try {
      const img = new Image();
      img.crossOrigin = "anonymous";
      await new Promise<void>((resolve, reject) => {
        img.onload = () => resolve();
        img.onerror = reject;
        img.src = filePreview.preview;
      });

      const base64 = resizeImage(img, target.w, target.h);
      await onUpload(base64);
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Upload failed");
    } finally {
      setUploading(false);
    }
  };

  const needsResize =
    filePreview &&
    (filePreview.width !== target.w || filePreview.height !== target.h);

  const lowQuality = filePreview && (filePreview.width < 512 || filePreview.height < 512);

  return (
    <div className="fixed inset-0 bg-black/70 flex items-center justify-center z-50 p-4" onClick={onClose}>
      <div className="bg-card rounded-lg max-w-md w-full" onClick={(e) => e.stopPropagation()}>
        <div className="flex items-center justify-between p-4 border-b border-border">
          <h3 className="text-lg font-semibold">Upload Image</h3>
          <Button variant="ghost" size="sm" onClick={onClose}>
            <X className="w-4 h-4" />
          </Button>
        </div>

        <div className="p-4 space-y-4">
          {!filePreview ? (
            <div
              {...getRootProps()}
              className={`border-2 border-dashed rounded-lg p-8 text-center cursor-pointer transition-colors ${
                isDragActive
                  ? "border-primary bg-primary/5"
                  : "border-border hover:border-primary/50"
              }`}
            >
              <input {...getInputProps()} />
              <Upload className="w-10 h-10 text-muted-foreground mx-auto mb-3" />
              <p className="text-sm text-muted-foreground">
                Drag & drop an image, or click to select
              </p>
              <p className="text-xs text-muted-foreground mt-1">
                PNG, JPG, WebP (max 10MB)
              </p>
            </div>
          ) : (
            <div className="space-y-3">
              <div className="aspect-video bg-muted rounded-lg overflow-hidden">
                <img
                  src={filePreview.preview}
                  alt="Preview"
                  className="w-full h-full object-contain"
                />
              </div>
              <div className="text-sm space-y-1">
                <p className="text-foreground font-medium truncate">
                  {filePreview.file.name}
                </p>
                <p className="text-muted-foreground text-xs">
                  {(filePreview.file.size / 1024 / 1024).toFixed(2)} MB •{" "}
                  {filePreview.width} × {filePreview.height}px
                </p>
                {needsResize && (
                  <p className="text-xs text-amber-500">
                    Will resize to {target.w}×{target.h} ({aspectRatio})
                  </p>
                )}
                {lowQuality && (
                  <div className="flex items-center gap-1 text-xs text-amber-500">
                    <AlertTriangle className="w-3 h-3" />
                    Quality may be poor (source &lt; 512px)
                  </div>
                )}
              </div>
              <Button
                variant="outline"
                size="sm"
                onClick={() => setFilePreview(null)}
                className="w-full"
              >
                Choose different file
              </Button>
            </div>
          )}

          {error && (
            <Badge variant="destructive" className="text-xs">
              {error}
            </Badge>
          )}

          {filePreview && (
            <div className="flex gap-2">
              <Button variant="outline" className="flex-1" onClick={onClose}>
                Cancel
              </Button>
              <Button className="flex-1" onClick={handleUpload} disabled={uploading}>
                {uploading ? "Uploading..." : "Upload & Replace"}
              </Button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
