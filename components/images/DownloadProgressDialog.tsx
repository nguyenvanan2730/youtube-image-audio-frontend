"use client";

import { Progress } from "@/components/ui/progress";

interface DownloadProgressDialogProps {
  current: number;
  total: number;
  visible: boolean;
}

export function DownloadProgressDialog({
  current,
  total,
  visible,
}: DownloadProgressDialogProps) {
  if (!visible) return null;

  return (
    <div className="fixed inset-0 bg-black/70 flex items-center justify-center z-50">
      <div className="bg-card rounded-lg p-6 max-w-sm w-full mx-4">
        <h3 className="text-sm font-semibold mb-3">Preparing Download...</h3>
        <Progress value={total > 0 ? (current / total) * 100 : 0} className="h-2 mb-2" />
        <p className="text-xs text-muted-foreground">
          {current}/{total} images
        </p>
      </div>
    </div>
  );
}
