"use client";

import { useEffect, useState, useCallback } from "react";
import { useParams, useRouter } from "next/navigation";
import { getProject, getAudioInfo, type Project, type AudioInfo } from "@/lib/api";
import { ProjectLayout } from "@/components/project-layout";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Progress } from "@/components/ui/progress";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  SubtitleEditor,
  SubtitleEntry,
  parseSRT,
  serializeSRT,
} from "@/components/subtitle-editor";
import { SubtitlePreview } from "@/components/subtitle-preview";
import { SubtitleConfigSection } from "./SubtitleConfigSection";

const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000";

type Language = "ja" | "en" | "vi";

const LANGUAGE_LABELS: Record<Language, string> = {
  ja: "Japanese",
  en: "English",
  vi: "Vietnamese",
};

export default function SubtitlesPage() {
  const params = useParams();
  const router = useRouter();
  const [project, setProject] = useState<Project | null>(null);
  const [audioInfo, setAudioInfo] = useState<AudioInfo | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [generating, setGenerating] = useState(false);
  const [error, setError] = useState<string>("");
  const [successMessage, setSuccessMessage] = useState<string>("");
  const [activeTab, setActiveTab] = useState("generate");

  // Subtitle state
  const [entries, setEntries] = useState<SubtitleEntry[]>([]);
  const [selectedLanguage, setSelectedLanguage] = useState<Language>("ja");
  const [availableLanguages, setAvailableLanguages] = useState<Language[]>([]);
  const [activeSubtitleIndex, setActiveSubtitleIndex] = useState<number | null>(null);

  // Job progress state
  const [jobId, setJobId] = useState<string | null>(null);
  const [progress, setProgress] = useState(0);
  const [jobMessage, setJobMessage] = useState<string>("");
  const [jobCompleted, setJobCompleted] = useState(false);

  // Check which language files exist
  const checkAvailableLanguages = useCallback(async () => {
    const available: Language[] = [];
    const languages: Language[] = ["ja", "en", "vi"];

    for (const lang of languages) {
      try {
        const response = await fetch(
          `${API_BASE_URL}/api/projects/${params.id}/subtitles/${lang}`
        );
        if (response.ok) {
          const data = await response.json();
          if (data.exists) {
            available.push(lang);
          }
        }
      } catch {
        // Language not available
      }
    }

    setAvailableLanguages(available);
  }, [params.id]);

  // Load subtitles for a specific language
  const loadSubtitles = useCallback(async (lang: Language) => {
    try {
      const response = await fetch(
        `${API_BASE_URL}/api/projects/${params.id}/subtitles/${lang}`
      );
      if (response.ok) {
        const data = await response.json();
        if (data.exists && data.content) {
          const parsed = parseSRT(data.content);
          setEntries(parsed);
          setSelectedLanguage(lang);
        } else {
          setEntries([]);
        }
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load subtitles");
    }
  }, [params.id]);

  useEffect(() => {
    async function fetchData() {
      try {
        const [projectData, audio] = await Promise.all([
          getProject(params.id as string),
          getAudioInfo(params.id as string),
        ]);
        setProject(projectData);
        setAudioInfo(audio);

        // Check available languages
        await checkAvailableLanguages();

        // Load default language subtitles
        await loadSubtitles("ja");
      } catch (err) {
        setError(err instanceof Error ? err.message : "Failed to load data");
      } finally {
        setLoading(false);
      }
    }
    fetchData();
  }, [params.id, checkAvailableLanguages, loadSubtitles]);

  // Poll job progress
  useEffect(() => {
    if (!jobId) return;

    const interval = setInterval(async () => {
      try {
        const response = await fetch(
          `${API_BASE_URL}/api/jobs/${jobId}`,
          { headers: { "Content-Type": "application/json" } }
        );
        if (!response.ok) return;

        const job = await response.json();
        setProgress(job.progress || 0);
        setJobMessage(job.current_step || "");

        if (job.status === "completed") {
          clearInterval(interval);
          setSuccessMessage("Subtitles generated successfully!");
          setGenerating(false);
          setJobId(null);
          setJobCompleted(true);
        } else if (job.status === "failed") {
          clearInterval(interval);
          setError(job.error || "Subtitle generation failed");
          setGenerating(false);
          setJobId(null);
        }
      } catch {
        // Silently retry on network errors
      }
    }, 2000);

    return () => clearInterval(interval);
  }, [jobId]);

  // Reload data after job completes
  useEffect(() => {
    if (!jobCompleted) return;
    setJobCompleted(false);
    loadSubtitles(selectedLanguage);
    checkAvailableLanguages();
  }, [jobCompleted, selectedLanguage, loadSubtitles, checkAvailableLanguages]);

  const handleGenerate = async () => {
    if (!project) return;

    setGenerating(true);
    setError("");
    setSuccessMessage("");

    try {
      // Parse project ID
      const [channel, ...videoIdParts] = project.id.split("_");
      const videoId = videoIdParts.join("_");

      // Start the caption pipeline job
      const response = await fetch(`${API_BASE_URL}/api/v1/pipeline/run`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          channel,
          video_id: videoId,
          steps: ["caption", "caption_translate"],
          options: {},
        }),
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.detail || "Failed to start subtitle generation");
      }

      const jobData = await response.json();
      setJobId(jobData.id);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to generate subtitles");
      setGenerating(false);
    }
  };

  const handleSave = async () => {
    setSaving(true);
    setError("");
    setSuccessMessage("");

    try {
      const srtContent = serializeSRT(entries);

      const response = await fetch(
        `${API_BASE_URL}/api/projects/${params.id}/subtitles/${selectedLanguage}`,
        {
          method: "PUT",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({ content: srtContent }),
        }
      );

      if (!response.ok) {
        throw new Error("Failed to save subtitles");
      }

      setSuccessMessage(`${LANGUAGE_LABELS[selectedLanguage]} subtitles saved successfully`);
      setTimeout(() => setSuccessMessage(""), 3000);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to save subtitles");
    } finally {
      setSaving(false);
    }
  };

  const handleLanguageChange = (lang: Language) => {
    setSelectedLanguage(lang);
    loadSubtitles(lang);
  };

  if (loading || !project) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary"></div>
      </div>
    );
  }

  const audioUrl = audioInfo?.exists
    ? `${API_BASE_URL}/static/${params.id}/${audioInfo.path}`
    : undefined;

  return (
    <ProjectLayout project={project}>
      <div className="p-8">
        <div className="mb-6 flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold text-foreground">Subtitle Editor</h1>
            <p className="text-sm text-muted-foreground mt-1">
              Generate and edit video subtitles in multiple languages
            </p>
          </div>
          <div className="flex gap-2 items-center">
            {/* Language Selector */}
            {availableLanguages.length > 0 && (
              <Select value={selectedLanguage} onValueChange={(v: Language) => handleLanguageChange(v)}>
                <SelectTrigger className="w-[140px]">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {(["ja", "en", "vi"] as Language[]).map((lang) => (
                    <SelectItem
                      key={lang}
                      value={lang}
                      disabled={!availableLanguages.includes(lang)}
                    >
                      {LANGUAGE_LABELS[lang]}
                      {availableLanguages.includes(lang) && " ✓"}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            )}
            <Button onClick={handleSave} disabled={saving || entries.length === 0}>
              {saving ? "Saving..." : "Save Subtitles"}
            </Button>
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

        {/* Generation Progress */}
        {generating && (
          <div className="bg-card rounded-lg border border-border p-6 mb-6">
            <div className="flex items-center justify-between mb-4">
              <div>
                <p className="text-sm font-medium text-muted-foreground">
                  {jobMessage || "Generating subtitles..."}
                </p>
              </div>
              <div className="flex items-center gap-2">
                <span className="w-2 h-2 bg-emerald-400 rounded-full animate-pulse" />
                <Badge>{progress}%</Badge>
              </div>
            </div>
            <Progress value={progress} className="h-2" />
          </div>
        )}

        {/* Subtitle Configuration Section */}
        <div className="mb-6">
          <SubtitleConfigSection
            project={project}
            onProjectUpdate={(updatedProject) => setProject(updatedProject)}
          />
        </div>

        <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
          <TabsList className="mb-4">
            <TabsTrigger value="generate">Generate</TabsTrigger>
            <TabsTrigger value="editor">Editor</TabsTrigger>
            <TabsTrigger value="preview">Preview</TabsTrigger>
          </TabsList>

          {/* Generate Tab */}
          <TabsContent value="generate" className="space-y-4">
            <div className="bg-card rounded-lg border border-border p-6">
              <h3 className="text-lg font-semibold text-foreground mb-4">
                Generate Subtitles from Audio
              </h3>

              {!audioInfo?.exists ? (
                <div className="text-center py-8">
                  <p className="text-muted-foreground mb-4">No audio file available</p>
                  <Button
                    variant="outline"
                    onClick={() => router.push(`/projects/${project.id}/audio`)}
                  >
                    Go to Audio Page
                  </Button>
                </div>
              ) : (
                <div className="space-y-4">
                  <div className="bg-muted rounded-lg p-4">
                    <p className="text-sm text-muted-foreground mb-2">Audio file ready:</p>
                    <p className="text-sm font-medium text-foreground">{audioInfo.filename}</p>
                    {audioInfo.duration_seconds && (
                      <p className="text-xs text-muted-foreground mt-1">
                        Duration: {Math.floor(audioInfo.duration_seconds / 60)}:
                        {Math.floor(audioInfo.duration_seconds % 60)
                          .toString()
                          .padStart(2, "0")}
                      </p>
                    )}
                  </div>

                  <div className="bg-primary/10 border border-primary/30 rounded-lg p-4">
                    <p className="text-sm text-primary mb-2 font-medium">
                      Generation Process:
                    </p>
                    <ol className="text-sm text-muted-foreground space-y-1 ml-4">
                      <li>1. Transcribe audio using Whisper API</li>
                      <li>2. Generate Japanese captions with timestamps</li>
                      <li>3. Translate to English and Vietnamese</li>
                      <li>4. Save all caption files</li>
                    </ol>
                  </div>

                  <div className="flex justify-center">
                    <Button
                      onClick={handleGenerate}
                      disabled={generating}
                      size="lg"
                      className="bg-primary hover:bg-primary-dark"
                    >
                      {generating ? "Generating..." : "Generate Subtitles"}
                    </Button>
                  </div>
                </div>
              )}
            </div>

            {/* Available Languages */}
            {availableLanguages.length > 0 && (
              <div className="bg-card rounded-lg border border-border p-6">
                <h3 className="text-lg font-semibold text-foreground mb-4">
                  Available Subtitles
                </h3>
                <div className="flex gap-3">
                  {availableLanguages.map((lang) => (
                    <Badge
                      key={lang}
                      variant="outline"
                      className="px-4 py-2 text-sm cursor-pointer hover:bg-muted"
                      onClick={() => {
                        handleLanguageChange(lang);
                        setActiveTab("editor");
                      }}
                    >
                      {LANGUAGE_LABELS[lang]}
                    </Badge>
                  ))}
                </div>
              </div>
            )}
          </TabsContent>

          {/* Editor Tab */}
          <TabsContent value="editor" className="space-y-4">
            <div className="bg-card rounded-lg border border-border p-4">
              <SubtitleEditor
                entries={entries}
                onChange={setEntries}
                onActiveIndexChange={setActiveSubtitleIndex}
              />
            </div>
          </TabsContent>

          {/* Preview Tab */}
          <TabsContent value="preview" className="space-y-4">
            <div className="bg-card rounded-lg border border-border p-4">
              <SubtitlePreview
                entries={entries}
                audioUrl={audioUrl}
                onActiveIndexChange={setActiveSubtitleIndex}
                activeIndex={activeSubtitleIndex}
              />
            </div>
          </TabsContent>
        </Tabs>

        <div className="mt-6 flex justify-between items-center">
          <Button variant="outline" onClick={() => router.push(`/projects/${project.id}/audio`)}>
            Back to Audio
          </Button>
          <Button onClick={() => router.push(`/projects/${project.id}/metadata`)}>
            Next: Add Metadata
          </Button>
        </div>
      </div>
    </ProjectLayout>
  );
}
