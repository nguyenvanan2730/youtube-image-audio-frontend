"use client";

import { useState, useEffect } from "react";
import { Label } from "@/components/ui/label";
import { Slider } from "@/components/ui/slider";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { ChevronDown, ChevronUp, Loader2, RotateCcw } from "lucide-react";
import {
  getTTSSupportedOptions,
  getSupportedLanguages,
  resetProjectAudioConfig,
  type TTSSupportedOptions,
  type SupportedLanguage,
} from "@/lib/api";

interface VoiceSettings {
  provider: string;
  voiceId: string;
  language: string;
  speakingRate: number;
  stability?: number;
  similarity?: number;
  style?: number;
  pitch?: number;
}

interface VoiceSettingsMetadata {
  provider?: { source: "system" | "channel" | "project"; value: string };
  voiceId?: { source: "system" | "channel" | "project"; value: string };
  language?: { source: "system" | "channel" | "project"; value: string };
  speakingRate?: { source: "system" | "channel" | "project"; value: number };
  stability?: { source: "system" | "channel" | "project"; value: number };
  similarity?: { source: "system" | "channel" | "project"; value: number };
  style?: { source: "system" | "channel" | "project"; value: number };
  pitch?: { source: "system" | "channel" | "project"; value: number };
}

interface VoiceSettingsPanelProps {
  settings: VoiceSettings;
  metadata?: VoiceSettingsMetadata | null;
  projectId: string;
  onSettingsChange: (settings: VoiceSettings) => void;
}

export function VoiceSettingsPanel({
  settings,
  metadata,
  projectId,
  onSettingsChange,
}: VoiceSettingsPanelProps) {
  const [showAdvanced, setShowAdvanced] = useState(false);
  const [ttsOptions, setTtsOptions] = useState<TTSSupportedOptions | null>(null);
  const [languages, setLanguages] = useState<SupportedLanguage[]>([]);
  const [loading, setLoading] = useState(true);
  const [resetting, setResetting] = useState(false);

  // Fetch TTS options and languages on mount
  useEffect(() => {
    async function loadOptions() {
      try {
        setLoading(true);
        const [tts, langs] = await Promise.all([
          getTTSSupportedOptions(),
          getSupportedLanguages(),
        ]);
        setTtsOptions(tts);
        setLanguages(langs);
      } catch (err) {
        console.error("Failed to load TTS options:", err);
        throw new Error("Failed to fetch supported languages from API");
      } finally {
        setLoading(false);
      }
    }
    loadOptions();
  }, []);

  // Normalize language code helper function
  const normalizeLanguage = (lang: string) => lang.split('-')[0].toLowerCase();

  // Get providers list from options
  // Extract all voices from all models for each provider
  const providers = ttsOptions?.providers
    ? Object.entries(ttsOptions.providers).map(([id, info]) => {
        const voices: Array<{
          id: string;
          name: string;
          language: string;
        }> = [];

        // Flatten voices from all models
        if (info.models && typeof info.models === "object") {
          Object.values(info.models).forEach((model: any) => {
            if (model.voices && Array.isArray(model.voices)) {
              voices.push(...model.voices);
            }
          });
        }

        return {
          id,
          name: info.label,
          voices,
        };
      })
    : [];

  // Get voices for current provider and language
  const currentProvider = providers.find((p) => p.id === settings.provider);
  const allVoices = currentProvider?.voices || [];
  // Filter voices by language, handling both "en" and "en-US" formats
  const matchingVoices = allVoices.filter((v) =>
    normalizeLanguage(v.language) === normalizeLanguage(settings.language || '')
  );
  const displayVoices = matchingVoices.length > 0 ? matchingVoices : allVoices;

  const updateSetting = <K extends keyof VoiceSettings>(
    key: K,
    value: VoiceSettings[K]
  ) => {
    onSettingsChange({ ...settings, [key]: value });
  };

  // When provider changes, reset voice to first matching language
  const handleProviderChange = (provider: string) => {
    const providerInfo = providers.find((p) => p.id === provider);
    const voices = providerInfo?.voices || [];
    const matchingVoice = voices.find((v) =>
      normalizeLanguage(v.language) === normalizeLanguage(settings.language || '')
    );
    const firstVoice = matchingVoice?.id || voices[0]?.id || "";
    onSettingsChange({ ...settings, provider, voiceId: firstVoice });
  };

  // When language changes, update voice to match
  const handleLanguageChange = (language: string) => {
    const providerInfo = providers.find((p) => p.id === settings.provider);
    const voices = providerInfo?.voices || [];
    const matchingVoice = voices.find((v) =>
      normalizeLanguage(v.language) === normalizeLanguage(language || '')
    );
    const newVoiceId = matchingVoice?.id || "";
    onSettingsChange({ ...settings, language, voiceId: newVoiceId });
  };

  // Helper to get source badge color
  const getSourceBadgeVariant = (source?: string) => {
    if (!source) return "secondary";
    switch (source) {
      case "system":
        return "secondary";
      case "channel":
        return "default";
      case "project":
        return "outline";
      default:
        return "secondary";
    }
  };

  // Helper to get source label
  const getSourceLabel = (source?: string) => {
    if (!source) return null;
    switch (source) {
      case "system":
        return "System Default";
      case "channel":
        return "Channel Default";
      case "project":
        return "Project Override";
      default:
        return null;
    }
  };

  // Reset to channel defaults
  const handleResetToChannel = async () => {
    try {
      setResetting(true);
      const newConfig = await resetProjectAudioConfig(projectId, "channel");

      // Map backend response to frontend format
      const newSettings = {
        provider: newConfig.provider || settings.provider,
        voiceId: newConfig.voice_id || "",
        language: newConfig.language || settings.language,
        speakingRate: newConfig.speaking_rate ?? settings.speakingRate,
        stability: newConfig.stability ?? settings.stability,
        similarity: newConfig.similarity ?? settings.similarity,
        style: newConfig.style ?? settings.style,
        pitch: newConfig.pitch ?? settings.pitch,
      };

      onSettingsChange(newSettings);
      // Reload page to refresh metadata
      window.location.reload();
    } catch (err) {
      console.error("Failed to reset config:", err);
      alert("Failed to reset to channel defaults");
    } finally {
      setResetting(false);
    }
  };

  if (loading) {
    return (
      <div className="bg-card border border-border rounded-lg p-4 flex items-center justify-center">
        <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
        <span className="ml-2 text-muted-foreground">Loading voice settings...</span>
      </div>
    );
  }

  return (
    <div className="bg-card border border-border rounded-lg p-4 space-y-4">
      <div className="flex items-center justify-between">
        <h3 className="text-lg font-semibold">Voice Settings</h3>
        {metadata && (
          <Button
            variant="ghost"
            size="sm"
            onClick={handleResetToChannel}
            disabled={resetting}
          >
            {resetting ? (
              <Loader2 className="h-4 w-4 animate-spin mr-2" />
            ) : (
              <RotateCcw className="h-4 w-4 mr-2" />
            )}
            Reset to Channel Defaults
          </Button>
        )}
      </div>

      {/* Basic Settings */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        {/* Provider */}
        <div className="space-y-2">
          <div className="flex items-center justify-between">
            <Label>Provider</Label>
            {metadata?.provider && (
              <Badge variant={getSourceBadgeVariant(metadata.provider.source)} className="text-xs">
                {getSourceLabel(metadata.provider.source)}
              </Badge>
            )}
          </div>
          <Select
            value={settings.provider}
            onValueChange={handleProviderChange}
          >
            <SelectTrigger>
              <SelectValue placeholder="Select provider" />
            </SelectTrigger>
            <SelectContent>
              {providers.map((p) => (
                <SelectItem key={p.id} value={p.id}>
                  {p.name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        {/* Voice */}
        <div className="space-y-2">
          <div className="flex items-center justify-between">
            <Label>Voice</Label>
            {metadata?.voiceId && (
              <Badge variant={getSourceBadgeVariant(metadata.voiceId.source)} className="text-xs">
                {getSourceLabel(metadata.voiceId.source)}
              </Badge>
            )}
          </div>
          <Select
            value={settings.voiceId}
            onValueChange={(v) => updateSetting("voiceId", v)}
          >
            <SelectTrigger>
              <SelectValue placeholder="Select voice" />
            </SelectTrigger>
            <SelectContent>
              {displayVoices.length === 0 ? (
                <SelectItem value="__no_voices__" disabled>
                  No voices configured
                </SelectItem>
              ) : (
                displayVoices.map((v) => (
                  <SelectItem key={v.id} value={v.id}>
                    {v.name} {v.language !== settings.language && `(${v.language})`}
                  </SelectItem>
                ))
              )}
            </SelectContent>
          </Select>
          <p className="text-xs text-muted-foreground">
            Leave empty to use channel config
          </p>
        </div>

        {/* Language */}
        <div className="space-y-2">
          <div className="flex items-center justify-between">
            <Label>Language</Label>
            {metadata?.language && (
              <Badge variant={getSourceBadgeVariant(metadata.language.source)} className="text-xs">
                {getSourceLabel(metadata.language.source)}
              </Badge>
            )}
          </div>
          <Select
            value={settings.language}
            onValueChange={handleLanguageChange}
          >
            <SelectTrigger>
              <SelectValue placeholder="Select language" />
            </SelectTrigger>
            <SelectContent>
              {languages.map((l) => (
                <SelectItem key={l.code} value={l.code}>
                  {l.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        {/* Speaking Rate */}
        <div className="space-y-2">
          <div className="flex justify-between items-center">
            <Label>Speed</Label>
            <div className="flex items-center gap-2">
              {metadata?.speakingRate && (
                <Badge variant={getSourceBadgeVariant(metadata.speakingRate.source)} className="text-xs">
                  {getSourceLabel(metadata.speakingRate.source)}
                </Badge>
              )}
              <span className="text-sm text-muted-foreground">
                {settings.speakingRate.toFixed(1)}x
              </span>
            </div>
          </div>
          <Slider
            value={[settings.speakingRate]}
            onValueChange={([v]) => updateSetting("speakingRate", v)}
            min={0.5}
            max={2.0}
            step={0.1}
          />
        </div>
      </div>

      {/* Advanced Settings Toggle */}
      <Button
        variant="ghost"
        size="sm"
        className="w-full justify-between"
        onClick={() => setShowAdvanced(!showAdvanced)}
      >
        Advanced Settings
        {showAdvanced ? (
          <ChevronUp className="h-4 w-4" />
        ) : (
          <ChevronDown className="h-4 w-4" />
        )}
      </Button>

      {/* Advanced Settings Content */}
      {showAdvanced && (
        <div className="grid grid-cols-2 md:grid-cols-3 gap-4 pt-4">
          {/* ElevenLabs specific */}
          {settings.provider === "elevenlabs" && (
            <>
              <div className="space-y-2">
                <div className="flex justify-between">
                  <Label>Stability</Label>
                  <span className="text-sm text-muted-foreground">
                    {(settings.stability ?? 0.5).toFixed(2)}
                  </span>
                </div>
                <Slider
                  value={[settings.stability ?? 0.5]}
                  onValueChange={([v]) => updateSetting("stability", v)}
                  min={0}
                  max={1}
                  step={0.05}
                />
                <p className="text-xs text-muted-foreground">
                  Higher = more consistent
                </p>
              </div>
              <div className="space-y-2">
                <div className="flex justify-between">
                  <Label>Similarity</Label>
                  <span className="text-sm text-muted-foreground">
                    {(settings.similarity ?? 0.75).toFixed(2)}
                  </span>
                </div>
                <Slider
                  value={[settings.similarity ?? 0.75]}
                  onValueChange={([v]) => updateSetting("similarity", v)}
                  min={0}
                  max={1}
                  step={0.05}
                />
                <p className="text-xs text-muted-foreground">
                  Higher = closer to original voice
                </p>
              </div>
              <div className="space-y-2">
                <div className="flex justify-between">
                  <Label>Style</Label>
                  <span className="text-sm text-muted-foreground">
                    {(settings.style ?? 0.0).toFixed(2)}
                  </span>
                </div>
                <Slider
                  value={[settings.style ?? 0.0]}
                  onValueChange={([v]) => updateSetting("style", v)}
                  min={0}
                  max={1}
                  step={0.05}
                />
                <p className="text-xs text-muted-foreground">
                  Higher = more expressive
                </p>
              </div>
            </>
          )}

          {/* Google specific */}
          {settings.provider === "google" && (
            <div className="space-y-2">
              <div className="flex justify-between">
                <Label>Pitch</Label>
                <span className="text-sm text-muted-foreground">
                  {settings.pitch ?? 0}
                </span>
              </div>
              <Slider
                value={[settings.pitch ?? 0]}
                onValueChange={([v]) => updateSetting("pitch", v)}
                min={-20}
                max={20}
                step={1}
              />
              <p className="text-xs text-muted-foreground">
                Adjust voice pitch
              </p>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
