"use client";

import { useEffect, useState, useMemo, useCallback, useRef } from "react";
import { useParams, useRouter } from "next/navigation";
import { useVirtualizer } from "@tanstack/react-virtual";
import { getProject, getScenes, updateScenes, generateScenesStream, getSceneTranslation, getAuthHeaders, type Project, type SceneFromAPI, type SceneTranslation, type SSEProgressEvent } from "@/lib/api";
import { ProjectLayout } from "@/components/project-layout";
import { MissingChannelLanguageError } from "@/components/MissingChannelLanguageError";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { Alert, AlertDescription } from "@/components/ui/alert";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { ScenesConfigSection } from "./ScenesConfigSection";

const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000";

// Debounce hook
function useDebounce<T>(value: T, delay: number): T {
  const [debouncedValue, setDebouncedValue] = useState<T>(value);

  useEffect(() => {
    const handler = setTimeout(() => {
      setDebouncedValue(value);
    }, delay);

    return () => {
      clearTimeout(handler);
    };
  }, [value, delay]);

  return debouncedValue;
}

type FilterOption = "all" | "with_vocab" | "without_vocab" | "long_text" | "short_text";
type LanguageOption = "ja" | "en" | "vi";

const LANGUAGE_LABELS: Record<LanguageOption, string> = {
  ja: "Japanese",
  en: "English",
  vi: "Vietnamese",
};

export default function ScenesPage() {
  const params = useParams();
  const router = useRouter();
  const [project, setProject] = useState<Project | null>(null);
  const [scenes, setScenes] = useState<SceneFromAPI[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [generating, setGenerating] = useState(false);
  const [editingIndex, setEditingIndex] = useState<number | null>(null);
  const [error, setError] = useState<string>("");
  const [successMessage, setSuccessMessage] = useState<string>("");

  // SSE generation progress state
  const [generationProgress, setGenerationProgress] = useState({
    current: 0,
    total: 0,
    message: "",
  });
  const abortControllerRef = useRef<AbortController | null>(null);

  // Ref to prevent double-fetch in StrictMode
  const initialLoadDone = useRef(false);

  // Ref for virtual scrolling container
  const tableContainerRef = useRef<HTMLDivElement>(null);

  // Search and filter state
  const [searchQuery, setSearchQuery] = useState("");
  const [filterOption, setFilterOption] = useState<FilterOption>("all");

  // Language toggle state - from channel language
  const [selectedLanguage, setSelectedLanguage] = useState<LanguageOption | null>(null);
  const [availableLanguages, setAvailableLanguages] = useState<LanguageOption[]>([]);
  const [loadingLanguage, setLoadingLanguage] = useState(false);

  // Debounce search query
  const debouncedSearchQuery = useDebounce(searchQuery, 300);

  // Check available languages dynamically from API
  const checkAvailableLanguages = useCallback(async (projectId: string) => {
    try {
      const response = await fetch(
        `${API_BASE_URL}/api/projects/${projectId}/scenes/languages/available`,
        { headers: getAuthHeaders() }
      );
      if (response.ok) {
        const data = await response.json();
        setAvailableLanguages(data.languages || []);
      } else {
        setAvailableLanguages([]);
      }
    } catch {
      // Failed to fetch available languages
      setAvailableLanguages([]);
    }
  }, []);

  // Load scenes for selected language
  const loadScenesForLanguage = useCallback(async (lang: LanguageOption) => {
    setLoadingLanguage(true);
    try {
      const url = lang === "ja"
        ? `${API_BASE_URL}/api/projects/${params.id}/scenes`
        : `${API_BASE_URL}/api/projects/${params.id}/scenes?lang=${lang}`;

      const response = await fetch(url, { headers: getAuthHeaders() });
      if (response.ok) {
        const data = await response.json();
        setScenes(data.scenes || []);
        setSelectedLanguage(lang);
      } else {
        setError(`Failed to load ${LANGUAGE_LABELS[lang]} scenes`);
        // Fall back to Japanese
        if (lang !== "ja") {
          setSelectedLanguage("ja");
          const jaScenes = await getScenes(params.id as string, "ja");
          setScenes(jaScenes.scenes);
        }
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load scenes");
    } finally {
      setLoadingLanguage(false);
    }
  }, [params.id]);

  useEffect(() => {
    // Prevent double-fetch in StrictMode
    if (initialLoadDone.current) return;
    initialLoadDone.current = true;

    async function fetchData() {
      try {
        const projectData = await getProject(params.id as string);
        setProject(projectData);

        let scenesData = null;
        // Set selected language from channel language
        if (projectData.channel_language) {
          setSelectedLanguage(projectData.channel_language as LanguageOption);
          setAvailableLanguages([projectData.channel_language as LanguageOption]);

          // Fetch scenes with channel language
          scenesData = await getScenes(params.id as string, projectData.channel_language);
          setScenes(scenesData.scenes);
        } else {
          // No channel language - will show error UI
          setScenes([]);
        }

        // Check available languages in background (lazy - only after initial data load)
        checkAvailableLanguages(params.id as string);

        // Auto-generate scenes if none exist - use SSE for real-time progress
        if (scenesData && scenesData.scenes.length === 0) {
          setGenerating(true);
          setError("");
          setGenerationProgress({ current: 0, total: 0, message: "Starting generation..." });

          abortControllerRef.current = generateScenesStream(params.id as string, {
            onStart: (data) => {
              setGenerationProgress({
                current: 0,
                total: data.total_chunks,
                message: data.message,
              });
            },
            onProgress: (data) => {
              setGenerationProgress({
                current: data.chunk,
                total: data.total_chunks,
                message: data.message,
              });
            },
            onComplete: async (data) => {
              try {
                const refreshedScenes = await getScenes(params.id as string, projectData.channel_language);
                setScenes(refreshedScenes.scenes);
                setSuccessMessage(`Auto-generated ${data.count} scenes from script`);
                setTimeout(() => setSuccessMessage(""), 5000);
              } catch (refreshErr) {
                setError(refreshErr instanceof Error ? refreshErr.message : "Failed to load generated scenes");
              } finally {
                setGenerating(false);
                setGenerationProgress({ current: 0, total: 0, message: "" });
                abortControllerRef.current = null;
              }
            },
            onError: (err) => {
              setError(err.message || "Failed to auto-generate scenes");
              setGenerating(false);
              setGenerationProgress({ current: 0, total: 0, message: "" });
              abortControllerRef.current = null;
            },
          });
        }
      } catch (err) {
        setError(err instanceof Error ? err.message : "Failed to load data");
      } finally {
        setLoading(false);
      }
    }
    fetchData();
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [params.id]);

  // Helper to get translation for current language
  const getTranslation = useCallback((scene: SceneFromAPI): SceneTranslation | undefined => {
    return selectedLanguage ? getSceneTranslation(scene, selectedLanguage ?? "") : undefined;
  }, [selectedLanguage]);

  // Filter and search scenes
  const filteredScenes = useMemo(() => {
    let result = [...scenes];

    // Apply search filter
    if (debouncedSearchQuery.trim()) {
      const query = debouncedSearchQuery.toLowerCase();
      result = result.filter((scene) => {
        const translation = getSceneTranslation(scene, selectedLanguage ?? "");
        const vocabArray = translation?.vocab || [];
        const searchFields = [
          translation?.text,
          translation?.scene_description,
          translation?.voice_over,
          scene.image_prompt,
          ...vocabArray,
        ];
        return searchFields.some((field) =>
          field?.toLowerCase().includes(query)
        );
      });
    }

    // Apply category filter
    switch (filterOption) {
      case "with_vocab": {
        result = result.filter((scene) => {
          const translation = getSceneTranslation(scene, selectedLanguage ?? "");
          return translation?.vocab && translation.vocab.length > 0;
        });
        break;
      }
      case "without_vocab": {
        result = result.filter((scene) => {
          const translation = getSceneTranslation(scene, selectedLanguage ?? "");
          return !translation?.vocab || translation.vocab.length === 0;
        });
        break;
      }
      case "long_text": {
        result = result.filter((scene) => {
          const translation = getSceneTranslation(scene, selectedLanguage ?? "");
          return translation?.text && translation.text.length > 100;
        });
        break;
      }
      case "short_text": {
        result = result.filter((scene) => {
          const translation = getSceneTranslation(scene, selectedLanguage ?? "");
          return translation?.text && translation.text.length <= 100;
        });
        break;
      }
    }

    return result;
  }, [scenes, debouncedSearchQuery, filterOption, selectedLanguage]);

  // Virtual scrolling for performance with large lists (200+ scenes)
  const rowVirtualizer = useVirtualizer({
    count: filteredScenes.length,
    getScrollElement: () => tableContainerRef.current,
    estimateSize: () => 120, // Estimated row height in pixels
    overscan: 5, // Number of items to render outside visible area
  });

  // Get original index for editing
  const getOriginalIndex = useCallback((scene: SceneFromAPI) => {
    return scenes.findIndex((s) => s.scene_index === scene.scene_index);
  }, [scenes]);

  const handleSave = async () => {
    if (!scenes.length) {
      setError("No scenes to save");
      return;
    }

    setSaving(true);
    setError("");
    setSuccessMessage("");

    try {
      const result = await updateScenes(params.id as string, { scenes });
      setSuccessMessage(`Successfully saved ${result.count} scenes`);
      setEditingIndex(null);

      setTimeout(() => setSuccessMessage(""), 3000);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to save scenes");
    } finally {
      setSaving(false);
    }
  };

  const handleFieldChange = (originalIdx: number, field: string, value: string | string[]) => {
    const updatedScenes = [...scenes];
    const scene = updatedScenes[originalIdx];

    // Find or create translation for current language
    const translationIdx = scene.translations?.findIndex(t => t.language === selectedLanguage);

    if (translationIdx !== undefined && translationIdx >= 0) {
      // Update existing translation
      scene.translations[translationIdx] = {
        ...scene.translations[translationIdx],
        [field]: value,
      };
    } else if (scene.translations && scene.translations.length > 0) {
      // Update first translation if no match for selected language
      scene.translations[0] = {
        ...scene.translations[0],
        [field]: value,
      };
    }

    updatedScenes[originalIdx] = scene;
    setScenes(updatedScenes);
  };

  const handleAddScene = () => {
    const newIndex = scenes.length;
    const now = new Date().toISOString();
    const newScene: SceneFromAPI = {
      id: 0, // Will be assigned by backend
      project_id: parseInt(params.id as string),
      scene_index: newIndex,
      image_prompt: "",
      image_uri: null,
      image_seed: null,
      image_generated: false,
      image_generation_config: null,
      pause_after: "1.0",
      emphasis: false,
      pace: "normal",
      audio_uri: null,
      audio_duration_ms: null,
      audio_generated: false,
      translations: [{
        id: 0,
        scene_id: 0,
        language: selectedLanguage ?? "en",
        text: "",
        scene_description: "",
        voice_over: "",
        vocab: [],
        emotion: null,
        created_at: now,
        updated_at: now,
      }],
      created_at: now,
      updated_at: now,
    };
    setScenes([...scenes, newScene]);
    // Clear filters to show the new scene
    setSearchQuery("");
    setFilterOption("all");
    setEditingIndex(newIndex);
  };

  const handleDeleteScene = (originalIdx: number) => {
    const updatedScenes = scenes.filter((_, i) => i !== originalIdx);
    const reindexedScenes = updatedScenes.map((scene, i) => ({
      ...scene,
      scene_index: i,
    }));
    setScenes(reindexedScenes);
    setEditingIndex(null);
  };

  const handleGenerateScenes = async () => {
    setGenerating(true);
    setError("");
    setSuccessMessage("");
    setGenerationProgress({ current: 0, total: 0, message: "Starting generation..." });

    // Cancel any existing stream
    if (abortControllerRef.current) {
      abortControllerRef.current.abort();
    }

    abortControllerRef.current = generateScenesStream(params.id as string, {
      onStart: (data) => {
        setGenerationProgress({
          current: 0,
          total: data.total_chunks,
          message: data.message,
        });
      },
      onProgress: (data: SSEProgressEvent) => {
        setGenerationProgress({
          current: data.chunk,
          total: data.total_chunks,
          message: data.message,
        });
      },
      onComplete: async (data) => {
        // Refresh scenes from database
        try {
          const scenesData = await getScenes(params.id as string, selectedLanguage || "ja");
          setScenes(scenesData.scenes);
          setSuccessMessage(`Successfully generated ${data.count} scenes from script`);
          // Clear filters to show all generated scenes
          setSearchQuery("");
          setFilterOption("all");
          setTimeout(() => setSuccessMessage(""), 5000);
        } catch (err) {
          setError(err instanceof Error ? err.message : "Failed to load generated scenes");
        } finally {
          setGenerating(false);
          setGenerationProgress({ current: 0, total: 0, message: "" });
          abortControllerRef.current = null;
        }
      },
      onError: (err) => {
        const message = err.message || "Failed to generate scenes";
        setError(message);
        setGenerating(false);
        setGenerationProgress({ current: 0, total: 0, message: "" });
        abortControllerRef.current = null;
      },
    });
  };

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      if (abortControllerRef.current) {
        abortControllerRef.current.abort();
      }
    };
  }, []);

  const clearFilters = () => {
    setSearchQuery("");
    setFilterOption("all");
  };

  // Loading state with better UX
  if (loading || !project) {
    return (
      <div className="min-h-screen bg-background">
        <div className="p-8 max-w-7xl mx-auto">
          {/* Header skeleton */}
          <div className="mb-6 flex items-center justify-between">
            <div>
              <div className="h-8 w-48 bg-border rounded animate-pulse"></div>
              <div className="h-4 w-64 bg-border rounded animate-pulse mt-2"></div>
            </div>
            <div className="flex gap-2">
              <div className="h-10 w-48 bg-border rounded animate-pulse"></div>
              <div className="h-10 w-28 bg-border rounded animate-pulse"></div>
            </div>
          </div>

          {/* Loading card */}
          <div className="bg-card rounded-lg border border-border p-8">
            <div className="flex flex-col items-center justify-center py-12">
              <div className="relative">
                <div className="animate-spin rounded-full h-16 w-16 border-4 border-border border-t-primary"></div>
              </div>
              <h3 className="mt-6 text-lg font-medium text-foreground">Loading scenes...</h3>
              <p className="mt-2 text-sm text-muted-foreground">Please wait while we load your project data</p>
            </div>
          </div>

          {/* Table skeleton */}
          <div className="mt-6 bg-card rounded-lg border border-border overflow-hidden">
            <div className="p-4 border-b border-border">
              <div className="flex gap-4">
                <div className="h-10 w-32 bg-border rounded animate-pulse"></div>
                <div className="h-10 flex-1 bg-border rounded animate-pulse"></div>
                <div className="h-10 w-40 bg-border rounded animate-pulse"></div>
              </div>
            </div>
            {[1, 2, 3].map((i) => (
              <div key={i} className="p-4 border-b border-border">
                <div className="flex gap-4">
                  <div className="h-6 w-8 bg-border rounded animate-pulse"></div>
                  <div className="h-6 flex-1 bg-border rounded animate-pulse"></div>
                  <div className="h-6 w-24 bg-border rounded animate-pulse"></div>
                  <div className="h-6 w-32 bg-border rounded animate-pulse"></div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    );
  }

  const isFiltered = searchQuery.trim() !== "" || filterOption !== "all";

  // Show error if project or channel language not set
  if (!project || !project.channel_language) {
    return (
      <ProjectLayout project={project || undefined}>
        <MissingChannelLanguageError
          channelId={project?.channel_id}
          projectId={project?.id ? Number(project.id) : undefined}
          operation="scene generation and editing"
        />
      </ProjectLayout>
    );
  }

  return (
    <ProjectLayout project={project}>
      <div className="p-8">
        <div className="mb-6 flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold text-foreground">Scene Editor</h1>
            <p className="text-sm text-muted-foreground mt-1">
              Edit scene descriptions, voice-overs, and vocabulary
            </p>
          </div>
          <div className="flex gap-2">
            <Button
              onClick={handleGenerateScenes}
              variant="default"
              disabled={generating}
              className="bg-primary hover:bg-primary-dark"
            >
              {generating ? "Generating..." : "Auto Generate from Script"}
            </Button>
            <Button
              onClick={handleAddScene}
              variant="outline"
            >
              + Add Scene
            </Button>
            <Button
              onClick={handleSave}
              disabled={saving || scenes.length === 0}
            >
              {saving ? "Saving..." : "Save All Changes"}
            </Button>
          </div>
        </div>

        {/* Scenes LLM Configuration Summary & Edit */}
        <div className="mb-6">
          <ScenesConfigSection
            project={project}
            onProjectUpdate={(updatedProject) => setProject(updatedProject)}
          />
        </div>

        {/* Generation Progress Bar */}
        {generating && generationProgress.total > 0 && (
          <div className="mb-6 bg-card rounded-lg border border-border p-4">
            <div className="flex items-center justify-between mb-2">
              <span className="text-sm font-medium text-muted-foreground">
                Generating scenes...
              </span>
              <span className="text-sm text-muted-foreground">
                {generationProgress.current}/{generationProgress.total} chunks
              </span>
            </div>
            <div className="w-full bg-muted rounded-full h-2.5">
              <div
                className="bg-primary h-2.5 rounded-full transition-all duration-300"
                style={{
                  width: `${(generationProgress.current / generationProgress.total) * 100}%`,
                }}
              />
            </div>
            <p className="text-sm text-muted-foreground mt-2">{generationProgress.message}</p>
          </div>
        )}

        {/* Search and Filter Bar */}
        <div className="mb-6 bg-card rounded-lg border border-border p-4">
          <div className="flex flex-wrap gap-4 items-center">
            {/* Language Toggle */}
            {availableLanguages.length > 1 && (
              <div className="flex items-center gap-1 bg-muted rounded-lg p-1">
                {availableLanguages.map((lang) => (
                  <Button
                    key={lang}
                    variant={selectedLanguage === lang ? "default" : "ghost"}
                    size="sm"
                    onClick={() => loadScenesForLanguage(lang)}
                    disabled={loadingLanguage}
                    className={`px-3 ${
                      selectedLanguage === lang
                        ? "bg-primary text-foreground"
                        : "text-muted-foreground hover:text-muted-foreground"
                    }`}
                  >
                    {lang.toUpperCase()}
                  </Button>
                ))}
              </div>
            )}

            {/* Search Input */}
            <div className="flex-1 min-w-[250px]">
              <div className="relative">
                <svg
                  className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-muted-foreground"
                  fill="none"
                  stroke="currentColor"
                  viewBox="0 0 24 24"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z"
                  />
                </svg>
                <Input
                  placeholder="Search text, description, voice-over, vocab..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="pl-10"
                />
              </div>
            </div>

            {/* Filter Dropdown */}
            <div className="w-[180px]">
              <Select value={filterOption} onValueChange={(value: FilterOption) => setFilterOption(value)}>
                <SelectTrigger>
                  <SelectValue placeholder="Filter by..." />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Scenes</SelectItem>
                  <SelectItem value="with_vocab">With Vocabulary</SelectItem>
                  <SelectItem value="without_vocab">Without Vocabulary</SelectItem>
                  <SelectItem value="long_text">Long Text (&gt;100 chars)</SelectItem>
                  <SelectItem value="short_text">Short Text (&lt;=100 chars)</SelectItem>
                </SelectContent>
              </Select>
            </div>

            {/* Clear Filters Button */}
            {isFiltered && (
              <Button variant="ghost" onClick={clearFilters} className="text-muted-foreground">
                Clear Filters
              </Button>
            )}
          </div>

          {/* Results Count */}
          <div className="mt-3 flex items-center justify-between">
            <div className="flex items-center gap-3">
              <p className="text-sm text-muted-foreground">
                {isFiltered ? (
                  <>
                    Showing <span className="font-semibold">{filteredScenes.length}</span> of{" "}
                    <span className="font-semibold">{scenes.length}</span> scenes
                  </>
                ) : (
                  <>
                    Total: <span className="font-semibold">{scenes.length}</span> scenes
                  </>
                )}
              </p>
              {selectedLanguage && selectedLanguage !== "ja" && (
                <Badge variant="outline" className="text-primary border-primary/30">
                  {LANGUAGE_LABELS[selectedLanguage]}
                </Badge>
              )}
              {loadingLanguage && (
                <span className="text-sm text-muted-foreground">Loading...</span>
              )}
            </div>
            {debouncedSearchQuery && (
              <Badge variant="secondary">
                Searching: &quot;{debouncedSearchQuery}&quot;
              </Badge>
            )}
          </div>
        </div>

        {error && (
          <Alert className="mb-4 bg-primary/10 border-primary/30">
            <AlertDescription className="text-primary">{error}</AlertDescription>
          </Alert>
        )}

        {successMessage && (
          <Alert className="mb-4 bg-emerald-600/10 border-emerald-600/30">
            <AlertDescription className="text-emerald-400">{successMessage}</AlertDescription>
          </Alert>
        )}

        {scenes.length === 0 && generating ? (
          /* Auto-generation in progress - show detailed progress */
          <div className="bg-card rounded-lg border border-border p-8">
            <div className="flex flex-col items-center justify-center py-8">
              {/* Animated icon */}
              <div className="relative mb-6">
                <div className="absolute inset-0 rounded-full bg-primary/20 animate-ping opacity-25"></div>
                <div className="relative bg-primary/20 rounded-full p-4">
                  <svg className="w-12 h-12 text-primary animate-pulse" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9.663 17h4.673M12 3v1m6.364 1.636l-.707.707M21 12h-1M4 12H3m3.343-5.657l-.707-.707m2.828 9.9a5 5 0 117.072 0l-.548.547A3.374 3.374 0 0014 18.469V19a2 2 0 11-4 0v-.531c0-.895-.356-1.754-.988-2.386l-.548-.547z" />
                  </svg>
                </div>
              </div>

              <h3 className="text-xl font-semibold text-foreground mb-2">
                Generating Scenes from Script
              </h3>
              <p className="text-muted-foreground mb-6 text-center max-w-md">
                AI is analyzing your script and creating scene descriptions, voice-overs, and vocabulary...
              </p>

              {/* Progress indicator */}
              {generationProgress.total > 0 ? (
                <div className="w-full max-w-md">
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-sm font-medium text-muted-foreground">
                      Processing chunks...
                    </span>
                    <span className="text-sm text-primary font-medium">
                      {generationProgress.current}/{generationProgress.total}
                    </span>
                  </div>
                  <div className="w-full bg-muted rounded-full h-3 overflow-hidden">
                    <div
                      className="bg-gradient-to-r from-primary to-primary-dark h-3 rounded-full transition-all duration-500 ease-out"
                      style={{
                        width: `${(generationProgress.current / generationProgress.total) * 100}%`,
                      }}
                    />
                  </div>
                  <p className="text-sm text-muted-foreground mt-3 text-center">
                    {generationProgress.message}
                  </p>
                </div>
              ) : (
                <div className="flex items-center gap-3 text-muted-foreground">
                  <div className="animate-spin rounded-full h-5 w-5 border-2 border-border border-t-primary"></div>
                  <span>Initializing generation...</span>
                </div>
              )}

              {/* Estimated time hint */}
              <p className="text-xs text-muted-foreground mt-6">
                This may take 30-60 seconds depending on script length
              </p>
            </div>
          </div>
        ) : scenes.length === 0 ? (
          <div className="text-center py-12 bg-card rounded-lg border border-border">
            <p className="text-muted-foreground mb-4">No scenes found</p>
            <p className="text-sm text-muted-foreground mb-6">
              Generate scenes from your script or add them manually
            </p>
            <div className="flex gap-3 justify-center">
              <Button
                onClick={handleGenerateScenes}
                disabled={generating}
                className="bg-primary hover:bg-primary-dark"
              >
                {generating ? "Generating..." : "Auto Generate from Script"}
              </Button>
              <Button onClick={handleAddScene} variant="outline">
                Add First Scene Manually
              </Button>
            </div>
          </div>
        ) : filteredScenes.length === 0 ? (
          <div className="text-center py-12 bg-card rounded-lg border border-border">
            <p className="text-muted-foreground mb-4">No scenes match your search criteria</p>
            <Button variant="outline" onClick={clearFilters}>
              Clear Filters
            </Button>
          </div>
        ) : (
          <div className="bg-card rounded-lg border border-border">
            {/* Virtualized scrolling container */}
            <div
              ref={tableContainerRef}
              className="overflow-auto"
              style={{ maxHeight: "70vh" }}
            >
              <Table>
                <TableHeader className="sticky top-0 bg-card z-10">
                  <TableRow>
                    <TableHead className="w-16">#</TableHead>
                    <TableHead className="w-64">Text</TableHead>
                    <TableHead className="w-48">Vocabulary</TableHead>
                    <TableHead className="w-32">Emotion</TableHead>
                    <TableHead className="w-96">Scene Description</TableHead>
                    <TableHead className="w-64">Voice Over</TableHead>
                    <TableHead className="w-32">Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {/* Virtual spacer for items before visible area */}
                  {rowVirtualizer.getVirtualItems().length > 0 && (
                    <tr>
                      <td
                        colSpan={7}
                        style={{ height: rowVirtualizer.getVirtualItems()[0]?.start ?? 0 }}
                      />
                    </tr>
                  )}
                  {rowVirtualizer.getVirtualItems().map((virtualRow) => {
                    const scene = filteredScenes[virtualRow.index];
                    const originalIdx = getOriginalIndex(scene);
                    const isEditing = editingIndex === originalIdx;
                    const translation = getTranslation(scene);

                    return (
                      <TableRow
                        key={scene.scene_index}
                        data-index={virtualRow.index}
                        ref={rowVirtualizer.measureElement}
                      >
                        <TableCell className="font-medium">{scene.scene_index + 1}</TableCell>
                        <TableCell>
                          {isEditing ? (
                            <Textarea
                              value={translation?.text || ''}
                              onChange={(e) => handleFieldChange(originalIdx, "text", e.target.value)}
                              className="min-h-[80px]"
                            />
                          ) : (
                            <div className="text-sm">{translation?.text || ''}</div>
                          )}
                        </TableCell>
                        <TableCell>
                          {isEditing ? (
                            <Input
                              value={(translation?.vocab || []).join(", ")}
                              onChange={(e) =>
                                handleFieldChange(
                                  originalIdx,
                                  "vocab",
                                  e.target.value.split(",").map((v) => v.trim())
                                )
                              }
                              placeholder="word1, word2, word3"
                            />
                          ) : (
                            <div className="flex flex-wrap gap-1">
                              {(translation?.vocab || []).map((word, i) => (
                                <Badge key={i} variant="secondary" className="text-xs">
                                  {word}
                                </Badge>
                              ))}
                            </div>
                          )}
                        </TableCell>
                        {/* Emotion Cell */}
                        <TableCell>
                          {isEditing ? (
                            <Input
                              value={translation?.emotion || ''}
                              onChange={(e) => handleFieldChange(originalIdx, "emotion", e.target.value)}
                              placeholder="e.g., happy, sad, neutral"
                              className="w-full"
                            />
                          ) : (
                            <div className="text-sm">
                              {translation?.emotion ? (
                                <Badge variant="outline" className="text-xs">
                                  {translation.emotion}
                                </Badge>
                              ) : (
                                <span className="text-muted-foreground">-</span>
                              )}
                            </div>
                          )}
                        </TableCell>
                        <TableCell>
                          {isEditing ? (
                            <Textarea
                              value={translation?.scene_description || ''}
                              onChange={(e) =>
                                handleFieldChange(originalIdx, "scene_description", e.target.value)
                              }
                              className="min-h-[120px]"
                            />
                          ) : (
                            <div className="text-sm text-muted-foreground line-clamp-3">
                              {translation?.scene_description || ''}
                            </div>
                          )}
                        </TableCell>
                        <TableCell>
                          {isEditing ? (
                            <Textarea
                              value={translation?.voice_over || ''}
                              onChange={(e) => handleFieldChange(originalIdx, "voice_over", e.target.value)}
                              className="min-h-[80px]"
                            />
                          ) : (
                            <div className="text-sm">{translation?.voice_over || ''}</div>
                          )}
                        </TableCell>
                        <TableCell>
                          <div className="flex gap-2">
                            {isEditing ? (
                              <Button
                                size="sm"
                                variant="outline"
                                onClick={() => setEditingIndex(null)}
                              >
                                Done
                              </Button>
                            ) : (
                              <Button
                                size="sm"
                                variant="ghost"
                                onClick={() => setEditingIndex(originalIdx)}
                              >
                                Edit
                              </Button>
                            )}
                            <Button
                              size="sm"
                              variant="ghost"
                              onClick={() => handleDeleteScene(originalIdx)}
                              className="text-primary hover:text-primary"
                            >
                              Delete
                            </Button>
                          </div>
                        </TableCell>
                      </TableRow>
                    );
                  })}
                  {/* Virtual spacer for items after visible area */}
                  {rowVirtualizer.getVirtualItems().length > 0 && (
                    <tr>
                      <td
                        colSpan={7}
                        style={{
                          height:
                            rowVirtualizer.getTotalSize() -
                            (rowVirtualizer.getVirtualItems()[rowVirtualizer.getVirtualItems().length - 1]?.end ?? 0),
                        }}
                      />
                    </tr>
                  )}
                </TableBody>
              </Table>
            </div>
          </div>
        )}

        <div className="mt-6 flex justify-between items-center">
          <p className="text-sm text-muted-foreground">
            Total scenes: <span className="font-semibold">{scenes.length}</span>
          </p>
          <Button
            onClick={() => router.push(`/projects/${project.id}/images`)}
            disabled={scenes.length === 0}
          >
            Next: Generate Images
          </Button>
        </div>
      </div>
    </ProjectLayout>
  );
}
