"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { createProject, getChannels, getChannel, getSupportedLanguages, type Channel, type CharacterInfo, type ImagenConfig, type TTSConfig, type LLMConfig, type VideoConfig, type SupportedLanguage } from "@/lib/api";
import Link from "next/link";
import ProtectedRoute from "@/components/ProtectedRoute";
import {
  ImagenConfigEditor,
  TTSConfigEditor,
  LLMConfigEditor,
} from "@/components/admin/ConfigEditors";

type ConfigTab = "basic" | "character" | "imagen" | "tts" | "llm" | "video";

// Helper to safely parse JSON values
function safeJsonParse<T>(value: unknown): T | null {
  if (!value) return null;
  if (typeof value === "object") return value as T;
  try {
    return JSON.parse(value as string) as T;
  } catch {
    return null;
  }
}

// Helper to normalize config from nested format (legacy) to flat format (new)
// Handles both: { provider: "gemini", gemini: { model, api_key_env, rate_limit_delay } }
//         and: { provider: "gemini", model, api_key_env, rate_limit_delay }
function normalizeConfig<T extends Record<string, any>>(config: T | null): T | null {
  if (!config) return null;

  // If config has nested provider-specific fields (e.g., gemini sub-object), flatten them
  if (config.provider === "gemini" && config.gemini && typeof config.gemini === "object") {
    const { gemini, ...rest } = config;
    return {
      ...rest,
      ...gemini,
    } as T;
  }

  // If config is already flat, return as-is
  return config;
}

function NewProjectContent() {
  const router = useRouter();
  const [channels, setChannels] = useState<Channel[]>([]);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<ConfigTab>("basic");

  const [formData, setFormData] = useState({
    channel_id: 0,
    title: "",
    description: "",
    character_key: "",
    source_language: "",
  });

  // Characters from selected channel
  const [characters, setCharacters] = useState<Record<string, CharacterInfo>>({});

  // Supported languages from system config
  const [supportedLanguages, setSupportedLanguages] = useState<SupportedLanguage[]>([]);

  // Configuration states (pre-filled from channel defaults)
  const [imagenConfig, setImagenConfig] = useState<ImagenConfig | null>(null);
  const [ttsConfig, setTTSConfig] = useState<TTSConfig | null>(null);
  const [llmConfig, setLLMConfig] = useState<LLMConfig | null>(null);
  const [loadingConfigs, setLoadingConfigs] = useState(true);
  const [videoConfig, setVideoConfig] = useState<VideoConfig>({
    resolution: "1920x1080",
    fps: 30,
    codec: "h264",
    bitrate: "5000k",
  });


  // Load channel detail and pre-fill configs when channel changes
  async function loadChannelConfig(channelId: number) {
    try {
      setLoadingConfigs(true);
      const channel = await getChannel(channelId);

      // STRICT VALIDATION: Channel must have a language configured
      if (!channel.language) {
        setError("Selected channel does not have a language configured. Please configure the channel language first.");
        return;
      }

      // Pre-fill characters
      setCharacters(channel.characters || {});

      // Auto-select default_character_key if available
      if (channel.default_character_key) {
        setFormData((prev) => ({
          ...prev,
          character_key: prev.character_key || channel.default_character_key || "",
          source_language: channel.language || "",
        }));
      } else {
        setFormData((prev) => ({
          ...prev,
          character_key: "",
          source_language: channel.language || "",
        }));
      }

      // Pre-fill configs from channel defaults, normalizing from nested to flat format
      setImagenConfig(normalizeConfig<ImagenConfig>(safeJsonParse<ImagenConfig>(channel.config_imagen)));
      setTTSConfig(safeJsonParse<TTSConfig>(channel.config_tts));
      setLLMConfig(safeJsonParse<LLMConfig>(channel.config_llm));

      if (channel.config_video) {
        const videoConfigValue = safeJsonParse<VideoConfig>(channel.config_video);
        if (videoConfigValue) {
          setVideoConfig(videoConfigValue);
        }
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load channel configuration");
    } finally {
      setLoadingConfigs(false);
    }
  }

  useEffect(() => {
    async function fetchInitialData() {
      try {
        // Fetch channels
        const data = await getChannels();
        setChannels(data.channels);

        // Fetch supported languages from system config
        try {
          const languages = await getSupportedLanguages();
          if (!languages || languages.length === 0) {
            throw new Error("No supported languages configured in system");
          }
          setSupportedLanguages(languages);
        } catch (err) {
          setError(err instanceof Error ? err.message : "Failed to load supported languages from system config");
          // DO NOT set any fallback values - error message shows to user
        }

        // Set default channel and load its config
        if (data.channels.length > 0) {
          const defaultChannel = data.channels[0];
          setFormData((prev) => ({
            ...prev,
            channel_id: defaultChannel.id,
          }));
          await loadChannelConfig(defaultChannel.id);
        }
      } catch (err) {
        setError(err instanceof Error ? err.message : "Failed to load channels");
      } finally {
        setLoading(false);
      }
    }

    fetchInitialData();
  }, []);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);

    // Validation
    if (!formData.channel_id) {
      setError("Please select a channel");
      return;
    }

    if (!formData.title || formData.title.trim() === "") {
      setError("Please enter a project title");
      return;
    }

    if (!formData.source_language) {
      setError("Source language is required");
      return;
    }

    try {
      setSubmitting(true);

      const project = await createProject({
        channel_id: formData.channel_id,
        title: formData.title,
        description: formData.description || undefined,
        character_key: formData.character_key || undefined,
        source_language: formData.source_language,
        config_imagen: imagenConfig || undefined,
        config_tts: ttsConfig || undefined,
        config_llm: llmConfig || undefined,
        config_video: videoConfig,
      });

      // Redirect to project overview
      router.push(`/projects/${project.id}`);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to create project");
      setSubmitting(false);
    }
  }

  if (loading) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <div className="text-center">
          <div data-testid="loading-spinner" className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary mx-auto mb-4"></div>
          <p className="text-muted-foreground">Loading...</p>
        </div>
      </div>
    );
  }

  const tabs = [
    { id: 'basic' as ConfigTab, label: 'Basic Info', icon: '📝' },
    { id: 'character' as ConfigTab, label: 'Character', icon: '👤' },
    { id: 'imagen' as ConfigTab, label: 'Image Gen', icon: '🖼️' },
    { id: 'tts' as ConfigTab, label: 'TTS', icon: '🔊' },
    { id: 'llm' as ConfigTab, label: 'LLM', icon: '🤖' },
    { id: 'video' as ConfigTab, label: 'Video', icon: '🎬' },
  ];

  return (
    <div className="min-h-screen bg-background">
      {/* Top Bar */}
      <header className="bg-card border-b border-border">
        <div className="container mx-auto px-6 py-4">
          <div className="flex items-center gap-4">
            <Link
              href="/dashboard"
              className="text-muted-foreground hover:text-foreground"
            >
              ← Back to Dashboard
            </Link>
          </div>
        </div>
      </header>

      <main className="container mx-auto px-6 py-8">
        <div className="max-w-6xl mx-auto">
          <div className="mb-8">
            <h1 className="text-3xl font-bold text-foreground mb-2">
              Create New Video Project
            </h1>
            <p className="text-muted-foreground">
              Set up a new video production project with custom configurations
            </p>
          </div>

          <div className="gradient-card">
            {/* Tabs */}
            <div className="border-b border-border">
              <div className="flex overflow-x-auto">
                {tabs.map((tab) => (
                  <button
                    key={tab.id}
                    type="button"
                    data-testid={`tab-${tab.id}`}
                    onClick={() => setActiveTab(tab.id)}
                    className={`flex items-center gap-2 px-6 py-3 text-sm font-medium whitespace-nowrap ${
                      activeTab === tab.id
                        ? 'border-b-2 border-primary text-foreground'
                        : 'text-muted-foreground hover:text-foreground'
                    }`}
                  >
                    <span>{tab.icon}</span>
                    <span>{tab.label}</span>
                  </button>
                ))}
              </div>
            </div>

            <form onSubmit={handleSubmit}>
              <div className="p-8">
                {/* Basic Info Tab */}
                {activeTab === "basic" && (
                  <div className="space-y-6">
                    {/* Channel Selection */}
                    <div>
                      <label className="block text-sm font-medium text-muted-foreground mb-2">
                        Channel <span className="text-primary">*</span>
                      </label>
                      <div className="space-y-3">
                        {channels.map((channel) => (
                          <label
                            key={channel.id}
                            className="flex items-start gap-3 p-4 border border-border rounded-lg hover:border-primary/50 cursor-pointer"
                          >
                            <input
                              type="radio"
                              name="channel"
                              value={channel.id}
                              checked={formData.channel_id === channel.id}
                              onChange={(e) => {
                                const channelId = Number(e.target.value);
                                setFormData({
                                  ...formData,
                                  channel_id: channelId,
                                  character_key: "",
                                });
                                loadChannelConfig(channelId);
                              }}
                              className="mt-1"
                            />
                            <div className="flex-1">
                              <div className="font-semibold text-foreground">
                                {channel.name}
                              </div>
                              <div className="text-sm text-muted-foreground">
                                {channel.description}
                              </div>
                              <div className="text-xs text-muted-foreground mt-1">
                                {channel.project_count} projects • {channel.language.toUpperCase()}
                              </div>
                            </div>
                          </label>
                        ))}
                      </div>
                    </div>

                    {/* Source Language - Auto-filled from channel, editable */}
                    <div>
                      <label
                        htmlFor="source_language"
                        className="block text-sm font-medium text-muted-foreground mb-2"
                      >
                        Source Language <span className="text-primary">*</span>
                      </label>
                      <select
                        id="source_language"
                        required
                        value={formData.source_language}
                        onChange={(e) =>
                          setFormData({ ...formData, source_language: e.target.value })
                        }
                        disabled={!formData.channel_id}
                        className="w-full px-4 py-2 bg-muted border border-border text-foreground focus:border-primary focus:ring-2 focus:ring-ring/30 rounded-lg disabled:opacity-50 disabled:cursor-not-allowed"
                      >
                        <option value="">Select language...</option>
                        {supportedLanguages.map((lang) => (
                          <option key={lang.code} value={lang.code}>
                            {lang.label} ({lang.code})
                          </option>
                        ))}
                      </select>
                      <p className="text-xs text-muted-foreground mt-1">
                        The primary language of this project&apos;s content. Auto-filled from channel.
                      </p>
                    </div>

                    {/* Title */}
                    <div>
                      <label
                        htmlFor="title"
                        className="block text-sm font-medium text-muted-foreground mb-2"
                      >
                        Project Title <span className="text-primary">*</span>
                      </label>
                      <input
                        type="text"
                        id="title"
                        value={formData.title}
                        onChange={(e) =>
                          setFormData({ ...formData, title: e.target.value })
                        }
                        placeholder="リンの東京日常｜第1話：初めての出勤"
                        className="w-full px-4 py-2 bg-muted border border-border text-foreground placeholder:text-muted-foreground focus:border-primary focus:ring-2 focus:ring-ring/30 rounded-lg"
                        required
                      />
                    </div>

                    {/* Description */}
                    <div>
                      <label
                        htmlFor="description"
                        className="block text-sm font-medium text-muted-foreground mb-2"
                      >
                        Description <span className="text-muted-foreground">(Optional)</span>
                      </label>
                      <textarea
                        id="description"
                        value={formData.description}
                        onChange={(e) =>
                          setFormData({ ...formData, description: e.target.value })
                        }
                        placeholder="Brief description of the video content..."
                        rows={3}
                        className="w-full px-4 py-2 bg-muted border border-border text-foreground placeholder:text-muted-foreground focus:border-primary focus:ring-2 focus:ring-ring/30 rounded-lg"
                      />
                    </div>
                  </div>
                )}

                {/* Character Tab */}
                {activeTab === "character" && (
                  <div className="space-y-6">
                    <div className="pb-4 border-b border-border">
                      <h3 className="text-lg font-semibold text-foreground">Character Selection</h3>
                      <p className="text-sm text-muted-foreground mt-1">
                        Choose a character for image generation consistency
                      </p>
                    </div>

                    <div>
                      {Object.keys(characters).length > 0 ? (
                        <div className="space-y-3">
                          <label className="flex items-center p-4 border border-border rounded-lg hover:border-primary/50 cursor-pointer transition-colors">
                            <input
                              type="radio"
                              name="character"
                              value=""
                              checked={formData.character_key === ""}
                              onChange={(e) =>
                                setFormData({ ...formData, character_key: e.target.value })
                              }
                              className="w-4 h-4"
                            />
                            <div className="ml-3">
                              <span className="text-foreground font-medium">No character selected</span>
                              <p className="text-xs text-muted-foreground mt-1">Use default settings</p>
                            </div>
                          </label>
                          {Object.entries(characters).map(([key, char]: [string, any]) => (
                            <label
                              key={key}
                              className="flex items-start gap-4 p-4 border border-border rounded-lg hover:border-primary/50 cursor-pointer transition-colors"
                            >
                              <input
                                type="radio"
                                name="character"
                                value={key}
                                checked={formData.character_key === key}
                                onChange={(e) =>
                                  setFormData({ ...formData, character_key: e.target.value })
                                }
                                className="mt-2 w-4 h-4 flex-shrink-0"
                              />
                              <div className="flex-1 min-w-0">
                                <div className="font-semibold text-foreground">{char.name}</div>
                                <div className="text-xs text-muted-foreground mt-1">Key: {key}</div>
                                {char.character?.basic_info && (
                                  <div className="text-sm text-muted-foreground mt-2">
                                    {char.character.basic_info}
                                  </div>
                                )}
                                {(char.character?.face || char.character?.hair || char.character?.clothing) && (
                                  <div className="text-xs text-muted-foreground mt-2 space-y-1">
                                    {char.character?.hair && (
                                      <div><span className="font-medium">Hair:</span> {char.character.hair}</div>
                                    )}
                                    {char.character?.face && (
                                      <div><span className="font-medium">Face:</span> {char.character.face}</div>
                                    )}
                                    {char.character?.clothing && (
                                      <div><span className="font-medium">Clothing:</span> {char.character.clothing}</div>
                                    )}
                                  </div>
                                )}
                              </div>
                            </label>
                          ))}
                        </div>
                      ) : (
                        <div className="p-8 bg-card rounded-lg border border-border text-center">
                          <p className="text-sm text-muted-foreground mb-2">No characters available for this channel</p>
                          <p className="text-xs text-muted-foreground">
                            Define characters in the channel settings first
                          </p>
                        </div>
                      )}
                    </div>
                  </div>
                )}

                {/* Image Generation Config Tab */}
                {activeTab === "imagen" && (
                  loadingConfigs ? (
                    <div className="flex items-center justify-center h-64">
                      <div className="text-center">
                        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary mx-auto mb-4"></div>
                        <p className="text-muted-foreground">Loading configuration...</p>
                      </div>
                    </div>
                  ) : imagenConfig ? (
                    <ImagenConfigEditor
                      config={imagenConfig}
                      onChange={(config) => setImagenConfig(config as ImagenConfig)}
                    />
                  ) : (
                    <div className="p-8 text-center">
                      <p className="text-muted-foreground">No image generation configuration available</p>
                    </div>
                  )
                )}

                {/* TTS Config Tab */}
                {activeTab === "tts" && (
                  loadingConfigs ? (
                    <div className="flex items-center justify-center h-64">
                      <div className="text-center">
                        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary mx-auto mb-4"></div>
                        <p className="text-muted-foreground">Loading configuration...</p>
                      </div>
                    </div>
                  ) : ttsConfig ? (
                    <TTSConfigEditor
                      config={ttsConfig}
                      onChange={(config) => setTTSConfig(config as TTSConfig)}
                    />
                  ) : (
                    <div className="p-8 text-center">
                      <p className="text-muted-foreground">No TTS configuration available</p>
                    </div>
                  )
                )}

                {/* LLM Config Tab */}
                {activeTab === "llm" && (
                  loadingConfigs ? (
                    <div className="flex items-center justify-center h-64">
                      <div className="text-center">
                        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary mx-auto mb-4"></div>
                        <p className="text-muted-foreground">Loading configuration...</p>
                      </div>
                    </div>
                  ) : llmConfig ? (
                    <LLMConfigEditor
                      config={llmConfig}
                      onChange={(config) => setLLMConfig(config as LLMConfig)}
                    />
                  ) : (
                    <div className="p-8 text-center">
                      <p className="text-muted-foreground">No LLM configuration available</p>
                    </div>
                  )
                )}

                {/* Video Config Tab */}
                {activeTab === "video" && (
                  <div className="space-y-6">
                    <h3 className="text-lg font-semibold text-foreground">Video Settings</h3>
                    <div className="grid grid-cols-2 gap-6">
                      <div>
                        <label className="block text-sm font-medium text-muted-foreground mb-2">Resolution</label>
                        <select
                          value={videoConfig?.resolution || '1920x1080'}
                          onChange={(e) => setVideoConfig({ ...videoConfig, resolution: e.target.value })}
                          className="w-full px-3 py-2 bg-muted border border-border text-foreground rounded-lg focus:ring-2 focus:ring-ring/30 focus:border-primary"
                        >
                          <option value="1280x720">1280x720 (720p)</option>
                          <option value="1920x1080">1920x1080 (1080p)</option>
                          <option value="3840x2160">3840x2160 (4K)</option>
                        </select>
                      </div>
                      <div>
                        <label className="block text-sm font-medium text-muted-foreground mb-2">Frame Rate (FPS)</label>
                        <select
                          value={videoConfig?.fps || 30}
                          onChange={(e) => setVideoConfig({ ...videoConfig, fps: parseInt(e.target.value) })}
                          className="w-full px-3 py-2 bg-muted border border-border text-foreground rounded-lg focus:ring-2 focus:ring-ring/30 focus:border-primary"
                        >
                          <option value={24}>24 FPS</option>
                          <option value={30}>30 FPS</option>
                          <option value={60}>60 FPS</option>
                        </select>
                      </div>
                      <div>
                        <label className="block text-sm font-medium text-muted-foreground mb-2">Codec</label>
                        <select
                          value={videoConfig?.codec || 'h264'}
                          onChange={(e) => setVideoConfig({ ...videoConfig, codec: e.target.value })}
                          className="w-full px-3 py-2 bg-muted border border-border text-foreground rounded-lg focus:ring-2 focus:ring-ring/30 focus:border-primary"
                        >
                          <option value="h264">H.264</option>
                          <option value="h265">H.265</option>
                          <option value="vp9">VP9</option>
                        </select>
                      </div>
                      <div>
                        <label className="block text-sm font-medium text-muted-foreground mb-2">Bitrate</label>
                        <input
                          type="text"
                          value={videoConfig?.bitrate || '5000k'}
                          onChange={(e) => setVideoConfig({ ...videoConfig, bitrate: e.target.value })}
                          placeholder="e.g., 5000k"
                          className="w-full px-3 py-2 bg-muted border border-border text-foreground placeholder:text-muted-foreground rounded-lg focus:ring-2 focus:ring-ring/30 focus:border-primary"
                        />
                      </div>
                    </div>
                  </div>
                )}

                {/* Error Message */}
                {error && (
                  <div data-testid="error-message" role="alert" className="bg-primary/10 border border-primary/30 rounded-lg p-4 mt-6">
                    <p className="text-sm text-primary">{error}</p>
                  </div>
                )}
              </div>

              {/* Actions */}
              <div className="flex items-center justify-between px-8 py-4 bg-card border-t border-border">
                <Link
                  href="/dashboard"
                  className="px-6 py-2 text-muted-foreground hover:text-foreground"
                >
                  Cancel
                </Link>
                <button
                  type="submit"
                  data-testid="submit-project"
                  disabled={submitting}
                  className="px-6 py-2 gradient-primary-btn text-foreground rounded-lg disabled:opacity-50 disabled:cursor-not-allowed font-medium"
                >
                  {submitting ? "Creating..." : "Create Project"}
                </button>
              </div>
            </form>
          </div>
        </div>
      </main>
    </div>
  );
}

export default function NewProjectPage() {
  return (
    <ProtectedRoute>
      <NewProjectContent />
    </ProtectedRoute>
  );
}
