"use client";

import { useState, useEffect, useRef, useCallback } from "react";
import { ChevronDown, ChevronUp, Check } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";

const EXAMPLE_PRESETS = {
  Quality: ["blurry", "low quality", "pixelated", "jpeg artifacts", "noise"],
  Anatomy: ["distorted face", "extra limbs", "bad anatomy", "deformed hands"],
  Style: ["watermark", "text", "signature", "logo", "border"],
};

interface NegativePromptSectionProps {
  value: string;
  onSave: (value: string) => Promise<void>;
}

export function NegativePromptSection({ value: initialValue, onSave }: NegativePromptSectionProps) {
  const [expanded, setExpanded] = useState(false);
  const [text, setText] = useState(initialValue);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const debounceRef = useRef<NodeJS.Timeout | null>(null);

  useEffect(() => {
    setText(initialValue);
  }, [initialValue]);

  const debounceSave = useCallback(
    (newValue: string) => {
      if (debounceRef.current) clearTimeout(debounceRef.current);
      debounceRef.current = setTimeout(async () => {
        setSaving(true);
        try {
          await onSave(newValue);
          setSaved(true);
          setTimeout(() => setSaved(false), 2000);
        } catch {
          // Error handled by parent
        } finally {
          setSaving(false);
        }
      }, 2000);
    },
    [onSave]
  );

  const handleChange = (newValue: string) => {
    setText(newValue);
    debounceSave(newValue);
  };

  const appendKeyword = (keyword: string) => {
    const newText = text ? `${text}, ${keyword}` : keyword;
    setText(newText);
    debounceSave(newText);
  };

  return (
    <div className="bg-card rounded-lg border border-border mb-4">
      <button
        className="w-full flex items-center justify-between px-4 py-3 text-left"
        onClick={() => setExpanded(!expanded)}
      >
        <div className="flex items-center gap-2">
          <span className="text-sm font-medium text-foreground">Negative Prompt</span>
          {text && !expanded && (
            <span className="text-xs text-muted-foreground truncate max-w-[300px]">
              {text}
            </span>
          )}
          {saved && (
            <span className="text-xs text-emerald-500 flex items-center gap-0.5">
              <Check className="w-3 h-3" /> Saved
            </span>
          )}
          {saving && (
            <span className="text-xs text-muted-foreground">Saving...</span>
          )}
          {text.length > 500 && (
            <Badge variant="secondary" className="text-xs">
              {text.length} chars
            </Badge>
          )}
        </div>
        {expanded ? (
          <ChevronUp className="w-4 h-4 text-muted-foreground" />
        ) : (
          <ChevronDown className="w-4 h-4 text-muted-foreground" />
        )}
      </button>
      {expanded && (
        <div className="px-4 pb-4 space-y-3">
          <Textarea
            value={text}
            onChange={(e) => handleChange(e.target.value)}
            placeholder="Enter negative prompt keywords (e.g., blurry, low quality, watermark...)"
            rows={3}
            className="resize-none text-sm"
          />
          <div className="space-y-2">
            {Object.entries(EXAMPLE_PRESETS).map(([group, keywords]) => (
              <div key={group} className="flex flex-wrap items-center gap-1.5">
                <span className="text-xs text-muted-foreground font-medium w-16">
                  {group}:
                </span>
                {keywords.map((kw) => (
                  <Button
                    key={kw}
                    variant="outline"
                    size="sm"
                    className="h-6 text-xs px-2"
                    onClick={() => appendKeyword(kw)}
                  >
                    {kw}
                  </Button>
                ))}
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
