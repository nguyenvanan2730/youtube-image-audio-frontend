"use client";

import { useEffect, useState, useCallback } from "react";
import { useParams, useRouter } from "next/navigation";
import { getProject, type Project } from "@/lib/api";
import { useAuth } from "@/contexts/AuthContext";
import { ProjectLayout } from "@/components/project-layout";
import { DiffViewer } from "@/components/diff-viewer";
import dynamic from "next/dynamic";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Alert, AlertDescription } from "@/components/ui/alert";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { ScriptConfigSection } from "./ScriptConfigSection";

const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000";

// Dynamic import to avoid SSR issues with markdown editor
const MDEditor = dynamic(
  () => import("@uiw/react-md-editor").then((mod) => mod.default),
  { ssr: false }
);

// Translation prompt templates
const PROMPT_TEMPLATES = [
  {
    id: "default",
    name: "Default Translation",
    prompt: "Translate the script naturally while preserving the meaning and tone.",
  },
  {
    id: "formal",
    name: "Formal Style",
    prompt: "Translate using formal language suitable for professional contexts.",
  },
  {
    id: "casual",
    name: "Casual Style",
    prompt: "Translate using casual, conversational language.",
  },
  {
    id: "educational",
    name: "Educational Content",
    prompt: "Translate while ensuring clarity for educational purposes. Keep explanations simple.",
  },
];

interface LanguageOption {
  code: string;
  label: string;
}

export default function ScriptEditorPage() {
  const params = useParams();
  const router = useRouter();
  const projectId = params.id as string;
  const { token } = useAuth();

  // Helper function to get authorization headers
  const getAuthHeaders = useCallback(
    (additionalHeaders: Record<string, string> = {}): Record<string, string> => {
      const headers: Record<string, string> = { ...additionalHeaders };
      if (token) {
        headers["Authorization"] = `Bearer ${token}`;
      }
      return headers;
    },
    [token]
  );

  const [project, setProject] = useState<Project | null>(null);
  const [script, setScript] = useState("");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [lastSaved, setLastSaved] = useState<Date | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [verifying, setVerifying] = useState(false);
  const [improving, setImproving] = useState(false);
  const [translating, setTranslating] = useState(false);

  // Language state
  const [scriptLanguage, setScriptLanguage] = useState<string>("en");
  const [supportedLanguages, setSupportedLanguages] = useState<LanguageOption[]>([]);

  // Diff viewer state
  const [showDiff, setShowDiff] = useState(false);
  const [diffOriginal, setDiffOriginal] = useState("");
  const [diffModified, setDiffModified] = useState("");
  const [diffTitle, setDiffTitle] = useState("");
  const [diffDescription, setDiffDescription] = useState("");

  // Translation panel state
  const [showTranslationPanel, setShowTranslationPanel] = useState(false);
  const [selectedPromptTemplate, setSelectedPromptTemplate] = useState("default");
  const [customPrompt, setCustomPrompt] = useState("");
  const [targetLanguage, setTargetLanguage] = useState("en");

  // Stats
  const wordCount = script.split(/\s+/).filter((w) => w.length > 0).length;
  const charCount = script.length;

  // Get language label from code
  const getLanguageLabel = (code: string): string => {
    const lang = supportedLanguages.find((l) => l.code === code);
    return lang?.label || code.toUpperCase();
  };

  // Fetch supported languages
  useEffect(() => {
    const fallbackLanguages: LanguageOption[] = [
      { code: "en", label: "English" },
      { code: "vi", label: "Vietnamese" },
      { code: "ja", label: "Japanese" },
    ];

    async function fetchLanguages() {
      try {
        const response = await fetch(
          `${API_BASE_URL}/api/config/supported-languages`,
          { headers: getAuthHeaders() }
        );
        if (response.ok) {
          const data: LanguageOption[] = await response.json();
          setSupportedLanguages(data);
        } else {
          setSupportedLanguages(fallbackLanguages);
        }
      } catch {
        setSupportedLanguages(fallbackLanguages);
      }
    }
    fetchLanguages();
  }, [getAuthHeaders]);

  // Fetch project and script
  useEffect(() => {
    async function fetchData() {
      try {
        const projectData = await getProject(projectId);
        setProject(projectData);

        // Use channel_language as default script language
        const defaultLang = projectData.channel_language || "en";
        setScriptLanguage(defaultLang);

        // Set target language to something different from default
        if (defaultLang !== "en") {
          setTargetLanguage("en");
        } else {
          setTargetLanguage("vi");
        }

        // Fetch script content for the default language
        const response = await fetch(
          `${API_BASE_URL}/api/projects/${projectId}/scripts/${defaultLang}`,
          { headers: getAuthHeaders() }
        );
        if (response.ok) {
          const data = await response.json();
          setScript(data.content || "");
        }
      } catch (err) {
        setError(err instanceof Error ? err.message : "Failed to load project");
      } finally {
        setLoading(false);
      }
    }

    fetchData();
  }, [projectId, getAuthHeaders]);

  // Auto-save effect
  useEffect(() => {
    if (!script || loading) return;

    const timer = setTimeout(async () => {
      await saveScript();
    }, 2000);

    return () => clearTimeout(timer);
  }, [script, loading, scriptLanguage]);

  // Update custom prompt when template changes
  useEffect(() => {
    const template = PROMPT_TEMPLATES.find((t) => t.id === selectedPromptTemplate);
    if (template) {
      setCustomPrompt(template.prompt);
    }
  }, [selectedPromptTemplate]);

  // Handle language change
  async function handleLanguageChange(newLang: string) {
    // Save current script first
    if (script && project) {
      const saved = await saveScript();
      if (!saved) return; // Abort switch if save failed
    }

    setScriptLanguage(newLang);
    setScript("");
    setLastSaved(null);

    // Update target language to avoid source==target
    if (targetLanguage === newLang) {
      const otherLang = supportedLanguages.find((l) => l.code !== newLang);
      if (otherLang) setTargetLanguage(otherLang.code);
    }

    // Load script for the new language
    try {
      const response = await fetch(
        `${API_BASE_URL}/api/projects/${projectId}/scripts/${newLang}`,
        { headers: getAuthHeaders() }
      );
      if (response.ok) {
        const data = await response.json();
        setScript(data.content || "");
      }
    } catch {
      // No script for this language yet, keep empty
    }
  }

  async function saveScript(): Promise<boolean> {
    if (!project) return true;
    try {
      setSaving(true);
      const response = await fetch(
        `${API_BASE_URL}/api/projects/${projectId}/scripts/${scriptLanguage}`,
        {
          method: "PUT",
          headers: getAuthHeaders({ "Content-Type": "application/json" }),
          body: JSON.stringify({ content: script }),
        }
      );

      if (!response.ok) throw new Error("Failed to save script");

      setLastSaved(new Date());
      return true;
    } catch (err) {
      console.error("Failed to save:", err);
      setError("Failed to save script. Please try again.");
      return false;
    } finally {
      setSaving(false);
    }
  }

  async function handleVerifyScript() {
    if (!project) return;
    try {
      setError(null);
      setVerifying(true);

      const response = await fetch(
        `${API_BASE_URL}/api/projects/${projectId}/scripts/${scriptLanguage}/verify`,
        {
          method: "POST",
          headers: getAuthHeaders(),
        }
      );

      if (!response.ok) throw new Error("Failed to verify script");

      const data = await response.json();

      if (data.success && data.improved_content) {
        setDiffOriginal(script);
        setDiffModified(data.improved_content);
        setDiffTitle("Script Verification Results");
        setDiffDescription(
          "The AI has analyzed your script and suggested improvements. Review the changes below."
        );
        setShowDiff(true);
      } else if (data.result) {
        alert(`Verification Result:\n\n${data.result}`);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to verify script");
    } finally {
      setVerifying(false);
    }
  }

  async function handleImproveScript() {
    if (!project) return;
    try {
      setError(null);
      setImproving(true);

      const response = await fetch(
        `${API_BASE_URL}/api/projects/${projectId}/scripts/${scriptLanguage}/verify`,
        {
          method: "POST",
          headers: getAuthHeaders(),
        }
      );

      if (!response.ok) throw new Error("Failed to improve script");

      const data = await response.json();

      if (data.success && data.improved_content) {
        setDiffOriginal(script);
        setDiffModified(data.improved_content);
        setDiffTitle("Improved Script");
        setDiffDescription(
          "Review the AI-suggested improvements to your script."
        );
        setShowDiff(true);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to improve script");
    } finally {
      setImproving(false);
    }
  }

  async function handleTranslateScript() {
    if (!project) return;
    try {
      setError(null);
      setTranslating(true);

      const response = await fetch(
        `${API_BASE_URL}/api/projects/${projectId}/scripts/${scriptLanguage}/translate`,
        {
          method: "POST",
          headers: getAuthHeaders({ "Content-Type": "application/json" }),
          body: JSON.stringify({
            target_language: targetLanguage,
          }),
        }
      );

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.detail || "Failed to translate script");
      }

      const data = await response.json();

      if (data.success) {
        setShowTranslationPanel(false);
        alert(`Translation to ${getLanguageLabel(targetLanguage)} completed successfully!`);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to translate script");
    } finally {
      setTranslating(false);
    }
  }

  function handleAcceptDiff() {
    setScript(diffModified);
    setShowDiff(false);
  }

  function handleRejectDiff() {
    setShowDiff(false);
  }

  async function handleNextStep() {
    await saveScript();
    router.push(`/projects/${projectId}/scenes`);
  }

  if (loading) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary mx-auto mb-4"></div>
          <p className="text-muted-foreground">Loading...</p>
        </div>
      </div>
    );
  }

  if (!project) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <Alert variant="destructive" className="max-w-md">
          <AlertDescription>
            {error || "Project not found"}
          </AlertDescription>
        </Alert>
      </div>
    );
  }

  return (
    <ProjectLayout project={project}>
      <div className="p-8">
        {/* Header */}
        <div className="mb-6">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h1 className="text-3xl font-bold text-foreground">Script Editor</h1>
              <p className="text-muted-foreground mt-1">
                Write or paste your video script
              </p>
            </div>
            <div className="flex items-center gap-3">
              {saving && (
                <span className="text-sm text-muted-foreground">Saving...</span>
              )}
              {lastSaved && !saving && (
                <span className="text-sm text-muted-foreground">
                  Last saved: {lastSaved.toLocaleTimeString()}
                </span>
              )}
            </div>
          </div>

          {error && (
            <Alert variant="destructive" className="mb-4">
              <AlertDescription>{error}</AlertDescription>
            </Alert>
          )}
        </div>

        {/* Script LLM Configuration Summary & Edit */}
        <div className="mb-6">
          <ScriptConfigSection
            project={project}
            onProjectUpdate={(updatedProject) => setProject(updatedProject)}
          />
        </div>

        {/* Editor */}
        <div className="mb-6">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center justify-between">
                <span>{getLanguageLabel(scriptLanguage)} Script</span>
                <div className="flex items-center gap-2">
                  <Label className="text-sm font-normal text-muted-foreground">Language:</Label>
                  <Select value={scriptLanguage} onValueChange={handleLanguageChange}>
                    <SelectTrigger className="w-[160px]">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {supportedLanguages.map((lang) => (
                        <SelectItem key={lang.code} value={lang.code}>
                          {lang.label}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              </CardTitle>
            </CardHeader>
            <CardContent className="p-6">
              <div data-color-mode="dark">
                <MDEditor
                  value={script}
                  onChange={(val) => setScript(val || "")}
                  height={500}
                  preview="edit"
                  hideToolbar={false}
                />
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Translation Panel */}
        {showTranslationPanel && (
          <Card className="mb-6 border-primary/30 bg-primary/10">
            <CardHeader>
              <CardTitle className="text-lg">Translation Settings</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label>Target Language</Label>
                  <Select value={targetLanguage} onValueChange={setTargetLanguage}>
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {supportedLanguages
                        .filter((lang) => lang.code !== scriptLanguage)
                        .map((lang) => (
                          <SelectItem key={lang.code} value={lang.code}>
                            {lang.label}
                          </SelectItem>
                        ))}
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-2">
                  <Label>Prompt Template</Label>
                  <Select value={selectedPromptTemplate} onValueChange={setSelectedPromptTemplate}>
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {PROMPT_TEMPLATES.map((template) => (
                        <SelectItem key={template.id} value={template.id}>
                          {template.name}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              </div>

              <div className="space-y-2">
                <Label>Custom Prompt</Label>
                <Textarea
                  value={customPrompt}
                  onChange={(e) => setCustomPrompt(e.target.value)}
                  placeholder="Enter custom instructions for translation..."
                  rows={3}
                />
              </div>

              <div className="flex gap-2">
                <Button
                  onClick={handleTranslateScript}
                  disabled={translating || !script}
                >
                  {translating ? "Translating..." : "Start Translation"}
                </Button>
                <Button
                  variant="outline"
                  onClick={() => setShowTranslationPanel(false)}
                >
                  Cancel
                </Button>
              </div>
            </CardContent>
          </Card>
        )}

        {/* Stats */}
        <div className="flex items-center justify-between mb-6">
          <div className="text-sm text-muted-foreground">
            <span className="font-medium">Words:</span> {wordCount} |{" "}
            <span className="font-medium">Characters:</span> {charCount}
          </div>
        </div>

        {/* Actions */}
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <Button
              variant="outline"
              onClick={() => setScript("")}
              disabled={!script}
            >
              Clear
            </Button>
            <Button
              variant="outline"
              onClick={handleVerifyScript}
              disabled={verifying || !script}
            >
              {verifying ? "Verifying..." : "Verify Script"}
            </Button>
            <Button
              variant="outline"
              onClick={handleImproveScript}
              disabled={improving || !script}
              className="bg-primary/10 hover:bg-primary/20 border-primary/30 text-primary"
            >
              {improving ? "Improving..." : "Improve with AI"}
            </Button>
            <Button
              variant="outline"
              onClick={() => setShowTranslationPanel(!showTranslationPanel)}
              disabled={!script}
            >
              Translate
            </Button>
          </div>
          <Button onClick={handleNextStep} size="lg">
            Next: Generate Scenes
          </Button>
        </div>

        {/* Info Card */}
        <Card className="mt-8 bg-primary/10 border-primary/30">
          <CardHeader>
            <CardTitle className="text-lg">Tips</CardTitle>
          </CardHeader>
          <CardContent className="text-sm text-muted-foreground space-y-2">
            <p>Use markdown formatting for headers, lists, and emphasis</p>
            <p>Script auto-saves every 2 seconds</p>
            <p>Click &quot;Verify Script&quot; to check quality and get AI suggestions</p>
            <p>Click &quot;Improve with AI&quot; to get enhanced version with diff view</p>
            <p>Use the language selector to switch between script languages</p>
            <p>Click &quot;Translate&quot; to translate your script to another language</p>
          </CardContent>
        </Card>
      </div>

      {/* Diff Viewer Modal */}
      <DiffViewer
        open={showDiff}
        onClose={() => setShowDiff(false)}
        originalText={diffOriginal}
        modifiedText={diffModified}
        title={diffTitle}
        description={diffDescription}
        onAccept={handleAcceptDiff}
        onReject={handleRejectDiff}
      />
    </ProjectLayout>
  );
}
