"use client";

import { LayoutGrid, List, Film } from "lucide-react";
import { Button } from "@/components/ui/button";

export type ViewMode = "grid" | "list" | "filmstrip";

const STORAGE_KEY = "imageGallery_viewMode";

export function getStoredViewMode(): ViewMode {
  if (typeof window === "undefined") return "grid";
  const stored = localStorage.getItem(STORAGE_KEY);
  if (stored === "grid" || stored === "list" || stored === "filmstrip") return stored;
  return "grid";
}

export function storeViewMode(mode: ViewMode) {
  localStorage.setItem(STORAGE_KEY, mode);
}

interface ViewModeToggleProps {
  mode: ViewMode;
  onChange: (mode: ViewMode) => void;
}

export function ViewModeToggle({ mode, onChange }: ViewModeToggleProps) {
  const modes: { value: ViewMode; icon: React.ReactNode; label: string }[] = [
    { value: "grid", icon: <LayoutGrid className="w-4 h-4" />, label: "Grid" },
    { value: "list", icon: <List className="w-4 h-4" />, label: "List" },
    { value: "filmstrip", icon: <Film className="w-4 h-4" />, label: "Filmstrip" },
  ];

  return (
    <div className="flex border border-border rounded-md overflow-hidden">
      {modes.map((m) => (
        <Button
          key={m.value}
          variant={mode === m.value ? "default" : "ghost"}
          size="sm"
          className="rounded-none px-2.5"
          onClick={() => onChange(m.value)}
          title={m.label}
        >
          {m.icon}
        </Button>
      ))}
    </div>
  );
}
