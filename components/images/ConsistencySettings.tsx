"use client";

import { useState, useEffect } from "react";
import { ChevronDown, ChevronUp, ExternalLink } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  getChannel,
  type Channel,
  type CharacterInfo,
  type ImagenConfig,
} from "@/lib/api";

interface ConsistencySettingsProps {
  channelId: number | undefined;
  characterKey: string | undefined;
  config: ImagenConfig | null | undefined;
  onSaveConfig: (config: Partial<ImagenConfig>) => Promise<void>;
}

export function ConsistencySettings({
  channelId,
  characterKey,
  config,
  onSaveConfig,
}: ConsistencySettingsProps) {
  const [expanded, setExpanded] = useState(false);
  const [channel, setChannel] = useState<Channel | null>(null);
  const [loading, setLoading] = useState(false);
  const [useIndexAsSeed, setUseIndexAsSeed] = useState(config?.use_index_as_seed ?? false);
  const [seedBase, setSeedBase] = useState(config?.seed_base ?? 2000);

  useEffect(() => {
    if (!channelId || !expanded) return;
    setLoading(true);
    getChannel(channelId)
      .then(setChannel)
      .catch(() => {})
      .finally(() => setLoading(false));
  }, [channelId, expanded]);

  useEffect(() => {
    setUseIndexAsSeed(config?.use_index_as_seed ?? false);
    setSeedBase(config?.seed_base ?? 2000);
  }, [config]);

  const characters = channel?.characters || {};
  const activeCharKey = characterKey || channel?.default_character_key || Object.keys(characters)[0];
  const activeChar: CharacterInfo | undefined = activeCharKey ? characters[activeCharKey] : undefined;
  const colorPalette = channel?.visual_style?.color_palette || [];
  const charSeed = activeChar?.seed ?? seedBase;

  const handleSave = async () => {
    await onSaveConfig({
      use_index_as_seed: useIndexAsSeed,
      seed_base: seedBase,
    });
  };

  if (!channelId) {
    return (
      <div className="bg-card rounded-lg border border-border mb-4 p-4">
        <p className="text-sm text-muted-foreground">
          No channel linked. Link a channel to configure consistency settings.
        </p>
      </div>
    );
  }

  return (
    <div className="bg-card rounded-lg border border-border mb-4">
      <button
        className="w-full flex items-center justify-between px-4 py-3 text-left"
        onClick={() => setExpanded(!expanded)}
      >
        <span className="text-sm font-medium text-foreground">Consistency Settings</span>
        {expanded ? (
          <ChevronUp className="w-4 h-4 text-muted-foreground" />
        ) : (
          <ChevronDown className="w-4 h-4 text-muted-foreground" />
        )}
      </button>

      {expanded && (
        <div className="px-4 pb-4 space-y-5">
          {loading ? (
            <div className="space-y-2 animate-pulse">
              <div className="h-4 bg-border rounded w-32" />
              <div className="h-8 bg-border rounded w-full" />
            </div>
          ) : (
            <>
              {/* Section 1: Seed Control */}
              <div className="space-y-3">
                <h4 className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">
                  Seed Control
                </h4>
                <div className="flex items-center gap-2">
                  <Checkbox
                    id="use-seed"
                    checked={useIndexAsSeed}
                    onCheckedChange={(checked) => setUseIndexAsSeed(!!checked)}
                  />
                  <Label htmlFor="use-seed" className="text-sm cursor-pointer">
                    Lock seed for all scenes
                  </Label>
                </div>
                {useIndexAsSeed && (
                  <div className="space-y-2 ml-6">
                    <div className="flex items-center gap-2">
                      <Label className="text-xs text-muted-foreground w-20">Base Seed:</Label>
                      <Input
                        type="number"
                        value={seedBase}
                        onChange={(e) => setSeedBase(parseInt(e.target.value) || 0)}
                        className="w-28 h-7 text-sm"
                      />
                    </div>
                    <p className="text-xs text-muted-foreground">
                      Preview: Scene 1={charSeed + 0}, Scene 2={charSeed + 1}, Scene 3={charSeed + 2}
                    </p>
                  </div>
                )}
              </div>

              {/* Section 2: Character Reference Images (read-only for now) */}
              <div className="space-y-3">
                <h4 className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">
                  Character Reference
                </h4>
                {activeChar ? (
                  <div className="space-y-2">
                    <p className="text-sm text-foreground">
                      Character: <span className="font-medium">{activeChar.name}</span>
                    </p>
                    {activeChar.reference_images && activeChar.reference_images.length > 0 ? (
                      <div className="grid grid-cols-5 gap-2">
                        {activeChar.reference_images.map((img, i) => (
                          <div key={i} className="relative">
                            <img
                              src={img.url}
                              alt={img.label}
                              className="w-full aspect-square object-cover rounded border border-border"
                            />
                            <span className="absolute bottom-0 left-0 right-0 bg-black/60 text-[9px] text-white text-center py-0.5 rounded-b">
                              {img.label}
                            </span>
                          </div>
                        ))}
                      </div>
                    ) : (
                      <p className="text-xs text-muted-foreground">
                        No reference images uploaded for this character.
                      </p>
                    )}
                    <Button
                      variant="link"
                      size="sm"
                      className="h-auto p-0 text-xs"
                      onClick={() => window.open(`/channels`, "_blank")}
                    >
                      Edit in Channel Settings <ExternalLink className="w-3 h-3 ml-1" />
                    </Button>
                  </div>
                ) : (
                  <p className="text-xs text-muted-foreground">
                    No characters defined.{" "}
                    <Button
                      variant="link"
                      size="sm"
                      className="h-auto p-0 text-xs"
                      onClick={() => window.open(`/channels`, "_blank")}
                    >
                      Configure in Channel Settings <ExternalLink className="w-3 h-3 ml-1" />
                    </Button>
                  </p>
                )}
              </div>

              {/* Section 3: Color Palette (read-only) */}
              <div className="space-y-3">
                <h4 className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">
                  Color Palette
                </h4>
                {colorPalette.length > 0 ? (
                  <div className="flex flex-wrap gap-2">
                    {colorPalette.map((color, i) => (
                      <div key={i} className="flex items-center gap-1">
                        <div
                          className="w-6 h-6 rounded border border-border"
                          style={{ backgroundColor: color }}
                        />
                        <span className="text-xs text-muted-foreground font-mono">
                          {color}
                        </span>
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="text-xs text-muted-foreground">No color palette defined.</p>
                )}
                <Button
                  variant="link"
                  size="sm"
                  className="h-auto p-0 text-xs"
                  onClick={() => window.open(`/channels`, "_blank")}
                >
                  Edit in Channel Settings <ExternalLink className="w-3 h-3 ml-1" />
                </Button>
              </div>

              {/* Save Button */}
              <Button size="sm" onClick={handleSave}>
                Save Seed Settings
              </Button>
            </>
          )}
        </div>
      )}
    </div>
  );
}
