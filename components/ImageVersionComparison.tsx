"use client";

import { useState, useCallback, useEffect } from "react";
import { useParams } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Input } from "@/components/ui/input";
import { Alert, AlertDescription } from "@/components/ui/alert";
import {
  generateImageVersion,
  saveImageVersion,
  updateSceneTranslation,
  getProject,
  getImagenSupportedOptions,
  type ImageInfo,
  type ImageVersionInfo,
  type ImagenSupportedOptions,
} from "@/lib/api";
import { useImageVersionStore } from "@/stores/imageVersionStore";

interface ImageVersionComparisonProps {
  image: ImageInfo;
  projectId: string;
  onClose: () => void;
  onSaved: () => void;
}

export function ImageVersionComparison({
  image,
  projectId,
  onClose,
  onSaved,
}: ImageVersionComparisonProps) {
  // Local state
  const [prompt, setPrompt] = useState(image.prompt || "");
  const [provider, setProvider] = useState<"vertex" | "gemini">("gemini");
  const [model, setModel] = useState<string>("");
  const [seed, setSeed] = useState<string>("");
  const [useRandomSeed, setUseRandomSeed] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);
  const [supportedOptions, setSupportedOptions] = useState<ImagenSupportedOptions | null>(null);
  const [configLoading, setConfigLoading] = useState(true);

  // Scene metadata state
  const [editingMeta, setEditingMeta] = useState(false);
  const [editedDescription, setEditedDescription] = useState(image.scene_description || "");
  const [editedVocab, setEditedVocab] = useState((image.vocab || []).join(", "));
  const [editedEmotion, setEditedEmotion] = useState(image.emotion || "");
  const [savingMeta, setSavingMeta] = useState(false);

  // Zustand store
  const {
    getVersions,
    getSelectedVersion,
    addVersion,
    selectVersion,
    clearVersions,
    isLoading,
    setLoading,
    setError: setStoreError,
  } = useImageVersionStore();

  const versions = getVersions(image.scene_index);
  const selectedVersion = getSelectedVersion(image.scene_index);
  const loading = isLoading(image.scene_index);

  // Load config from project on mount
  useEffect(() => {
    async function loadConfig() {
      try {
        setConfigLoading(true);
        // Load supported options for dropdowns
        const options = await getImagenSupportedOptions();
        setSupportedOptions(options);

        // Load project config to get defaults
        const project = await getProject(projectId);
        if (project.config_imagen) {
          const cfg = project.config_imagen;
          if (cfg.provider) {
            setProvider(cfg.provider as "vertex" | "gemini");
          }
          if (cfg.model) {
            setModel(cfg.model);
          }
        }
      } catch (err) {
        console.error("Failed to load config:", err);
      } finally {
        setConfigLoading(false);
      }
    }
    loadConfig();
  }, [projectId]);

  // Generate new version
  const handleGenerateVersion = async () => {
    setError(null);
    setLoading(image.scene_index, true);

    try {
      const result = await generateImageVersion(projectId, image.scene_index, {
        prompt: prompt || undefined,
        provider,
        model: model || undefined,
        seed: useRandomSeed ? undefined : parseInt(seed) || undefined,
      });

      if (result.success && result.version) {
        addVersion(image.scene_index, result.version);
        setSuccessMessage("Version generated successfully!");
        setTimeout(() => setSuccessMessage(null), 3000);
      } else {
        setError(result.error || "Failed to generate version");
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to generate version");
    } finally {
      setLoading(image.scene_index, false);
    }
  };

  // Save selected version
  const handleSaveVersion = async () => {
    if (!selectedVersion) {
      setError("Please select a version to save");
      return;
    }

    setSaving(true);
    setError(null);

    try {
      await saveImageVersion(projectId, image.scene_index, {
        base64_data: selectedVersion.base64_data,
        prompt: selectedVersion.prompt,
        seed: selectedVersion.seed || undefined,
      });

      // Clear temporary versions
      clearVersions(image.scene_index);

      // Notify parent
      onSaved();
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to save version");
    } finally {
      setSaving(false);
    }
  };

  // Handle close - clear versions and close
  const handleClose = () => {
    clearVersions(image.scene_index);
    onClose();
  };

  // Save metadata edits
  const handleSaveMeta = async () => {
    setSavingMeta(true);
    try {
      const vocabArray = editedVocab
        .split(",")
        .map((v) => v.trim())
        .filter(Boolean);
      await updateSceneTranslation(
        projectId,
        image.scene_index,
        image.language || "ja",
        {
          scene_description: editedDescription,
          vocab: vocabArray,
          emotion: editedEmotion,
        }
      );
      setEditingMeta(false);
      setSuccessMessage("Metadata saved!");
      setTimeout(() => setSuccessMessage(null), 3000);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to save metadata");
    } finally {
      setSavingMeta(false);
    }
  };

  return (
    <div
      className="fixed inset-0 bg-black/70 flex items-center justify-center z-50 p-4"
      onClick={handleClose}
    >
      <div
        className="bg-card rounded-lg max-w-6xl w-full max-h-[95vh] overflow-auto"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="p-4 border-b flex items-center justify-between sticky top-0 bg-card z-10">
          <div>
            <h3 className="text-lg font-semibold">
              Compare Versions - Scene {image.scene_index + 1}
            </h3>
            <p className="text-sm text-muted-foreground">
              Generate and compare multiple versions before saving
            </p>
          </div>
          <Button variant="ghost" size="sm" onClick={handleClose}>
            Close
          </Button>
        </div>

        {/* Error/Success messages */}
        {error && (
          <div className="p-4 pb-0">
            <Alert className="bg-primary/5 border-primary/30">
              <AlertDescription className="text-primary">{error}</AlertDescription>
            </Alert>
          </div>
        )}
        {successMessage && (
          <div className="p-4 pb-0">
            <Alert className="bg-green-50 border-green-200">
              <AlertDescription className="text-emerald-400">
                {successMessage}
              </AlertDescription>
            </Alert>
          </div>
        )}

        <div className="p-4">
          {/* Images comparison grid */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 mb-6">
            {/* Current saved image */}
            <div
              className={`border-2 rounded-lg overflow-hidden ${
                !selectedVersion ? "border-primary" : "border-border"
              }`}
            >
              <div className="bg-muted px-3 py-2 flex items-center justify-between">
                <span className="text-sm font-medium">Current (Saved)</span>
                {!selectedVersion && (
                  <Badge variant="default" className="text-xs">
                    Selected
                  </Badge>
                )}
              </div>
              <div className="aspect-video bg-muted relative">
                {image.exists ? (
                  <img
                    src={`http://localhost:8000/static/${projectId}/${image.path}`}
                    alt={`Scene ${image.scene_index + 1}`}
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <div className="w-full h-full flex items-center justify-center">
                    <p className="text-sm text-muted-foreground">Not generated yet</p>
                  </div>
                )}
              </div>
              <div className="p-3">
                <p className="text-xs text-muted-foreground line-clamp-2">
                  {image.prompt || "No prompt"}
                </p>
                {image.exists && !selectedVersion && (
                  <Button
                    variant="outline"
                    size="sm"
                    className="mt-2 w-full"
                    onClick={() => selectVersion(image.scene_index, null)}
                  >
                    Keep Current
                  </Button>
                )}
              </div>
            </div>

            {/* Generated versions */}
            {versions.map((version) => (
              <div
                key={version.version_id}
                className={`border-2 rounded-lg overflow-hidden cursor-pointer ${
                  selectedVersion?.version_id === version.version_id
                    ? "border-primary"
                    : "border-border hover:border-border"
                }`}
                onClick={() => selectVersion(image.scene_index, version.version_id)}
              >
                <div className="bg-muted px-3 py-2 flex items-center justify-between">
                  <span className="text-sm font-medium">
                    Version {versions.indexOf(version) + 1}
                  </span>
                  <div className="flex items-center gap-2">
                    <Badge variant="outline" className="text-xs">
                      {version.provider}
                    </Badge>
                    {selectedVersion?.version_id === version.version_id && (
                      <Badge variant="default" className="text-xs">
                        Selected
                      </Badge>
                    )}
                  </div>
                </div>
                <div className="aspect-video bg-muted relative">
                  <img
                    src={`data:${version.mime_type};base64,${version.base64_data}`}
                    alt={`Version ${versions.indexOf(version) + 1}`}
                    className="w-full h-full object-cover"
                  />
                </div>
                <div className="p-3">
                  <p className="text-xs text-muted-foreground line-clamp-2">{version.prompt}</p>
                  {version.seed && (
                    <p className="text-xs text-muted-foreground mt-1">Seed: {version.seed}</p>
                  )}
                </div>
              </div>
            ))}

            {/* Loading placeholder */}
            {loading && (
              <div className="border-2 border-dashed border-border rounded-lg overflow-hidden">
                <div className="bg-secondary px-3 py-2">
                  <span className="text-sm font-medium text-muted-foreground">Generating...</span>
                </div>
                <div className="aspect-video bg-muted flex items-center justify-center">
                  <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary" />
                </div>
                <div className="p-3">
                  <div className="h-3 bg-border rounded animate-pulse" />
                </div>
              </div>
            )}
          </div>

          {/* Scene Metadata */}
          <div className="border-t pt-4 mb-4 relative">
            <h4 className="font-medium mb-3">Scene Info</h4>
            <Button
              variant="outline"
              size="sm"
              className="absolute top-4 right-0"
              onClick={() => {
                if (editingMeta) {
                  handleSaveMeta();
                } else {
                  setEditingMeta(true);
                }
              }}
              disabled={savingMeta}
            >
              {savingMeta ? "Saving..." : editingMeta ? "Save" : "Edit"}
            </Button>
            {editingMeta ? (
              <div className="space-y-3">
                {image.text && (
                  <div>
                    <Label className="text-sm text-muted-foreground">Text</Label>
                    <p className="text-sm mt-1">{image.text}</p>
                  </div>
                )}
                <div>
                  <Label className="text-sm text-muted-foreground">Scene Description</Label>
                  <Textarea
                    value={editedDescription}
                    onChange={(e) => setEditedDescription(e.target.value)}
                    className="mt-1"
                    rows={2}
                  />
                </div>
                <div>
                  <Label className="text-sm text-muted-foreground">Vocabulary (comma-separated)</Label>
                  <Input
                    value={editedVocab}
                    onChange={(e) => setEditedVocab(e.target.value)}
                    className="mt-1"
                    placeholder="word1, word2, word3"
                  />
                </div>
                <div>
                  <Label className="text-sm text-muted-foreground">Emotion</Label>
                  <Input
                    value={editedEmotion}
                    onChange={(e) => setEditedEmotion(e.target.value)}
                    className="mt-1"
                    placeholder="e.g. happy, calm, excited"
                  />
                </div>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => {
                    setEditingMeta(false);
                    setEditedDescription(image.scene_description || "");
                    setEditedVocab((image.vocab || []).join(", "));
                    setEditedEmotion(image.emotion || "");
                  }}
                >
                  Cancel
                </Button>
              </div>
            ) : (
              <div className="space-y-2">
                {image.text && (
                  <div>
                    <span className="text-sm text-muted-foreground">Text: </span>
                    <span className="text-sm">{image.text}</span>
                  </div>
                )}
                {(image.scene_description || editedDescription) && (
                  <div>
                    <span className="text-sm text-muted-foreground">Description: </span>
                    <span className="text-sm">{editedDescription || image.scene_description}</span>
                  </div>
                )}
                {(image.vocab?.length || editedVocab) && (
                  <div className="flex items-center gap-1 flex-wrap">
                    <span className="text-sm text-muted-foreground">Vocab: </span>
                    {(editedVocab || (image.vocab || []).join(", "))
                      .split(",")
                      .map((v) => v.trim())
                      .filter(Boolean)
                      .map((word, i) => (
                        <Badge key={i} variant="secondary" className="text-xs">
                          {word}
                        </Badge>
                      ))}
                  </div>
                )}
                {(image.emotion || editedEmotion) && (
                  <div className="flex items-center gap-1">
                    <span className="text-sm text-muted-foreground">Emotion: </span>
                    <Badge variant="outline" className="text-xs">
                      {editedEmotion || image.emotion}
                    </Badge>
                  </div>
                )}
              </div>
            )}
          </div>

          {/* Generation controls */}
          <div className="border-t pt-4">
            <h4 className="font-medium mb-3">Generate New Version</h4>
            <div className="space-y-4">
              {/* Prompt */}
              <div>
                <Label className="text-sm text-muted-foreground">Prompt</Label>
                <Textarea
                  value={prompt}
                  onChange={(e) => setPrompt(e.target.value)}
                  placeholder="Enter image generation prompt..."
                  className="mt-1"
                  rows={3}
                />
              </div>

              {/* Provider, Model and Seed */}
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
                <div>
                  <Label className="text-sm text-muted-foreground">Provider</Label>
                  <Select
                    value={provider}
                    onValueChange={(v) => setProvider(v as "vertex" | "gemini")}
                    disabled={configLoading}
                  >
                    <SelectTrigger className="mt-1">
                      <SelectValue placeholder={configLoading ? "Loading..." : "Select provider"} />
                    </SelectTrigger>
                    <SelectContent>
                      {/* Always show fallback providers */}
                      <SelectItem value="gemini">Gemini API</SelectItem>
                      <SelectItem value="vertex">Vertex AI</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                <div>
                  <Label className="text-sm text-muted-foreground">Model</Label>
                  <Select
                    value={model}
                    onValueChange={setModel}
                    disabled={configLoading}
                  >
                    <SelectTrigger className="mt-1">
                      <SelectValue placeholder={configLoading ? "Loading..." : "Select model"} />
                    </SelectTrigger>
                    <SelectContent>
                      {/* Models from API (object format) */}
                      {supportedOptions?.providers?.[provider]?.models &&
                        Object.entries(supportedOptions.providers[provider].models).map(
                          ([modelId, modelInfo]) => (
                            <SelectItem key={modelId} value={modelId}>
                              {modelInfo.label || modelId}
                            </SelectItem>
                          )
                        )}
                      {/* Fallback if no supportedOptions loaded */}
                      {!supportedOptions?.providers?.[provider]?.models && provider === "gemini" && (
                        <>
                          <SelectItem value="gemini-3-pro-image-preview">Gemini 3 Pro Image</SelectItem>
                          <SelectItem value="gemini-2.5-flash-image">Gemini 2.5 Flash Image</SelectItem>
                        </>
                      )}
                      {!supportedOptions?.providers?.[provider]?.models && provider === "vertex" && (
                        <>
                          <SelectItem value="imagen-4.0-ultra-generate-001">Imagen 4.0 Ultra</SelectItem>
                          <SelectItem value="imagen-4.0-fast-generate-001">Imagen 4.0 Fast</SelectItem>
                        </>
                      )}
                    </SelectContent>
                  </Select>
                </div>

                <div>
                  <Label className="text-sm text-muted-foreground">Seed</Label>
                  <div className="flex items-center gap-2 mt-1">
                    <Input
                      type="number"
                      value={seed}
                      onChange={(e) => setSeed(e.target.value)}
                      placeholder="Random"
                      disabled={useRandomSeed}
                      className="flex-1"
                    />
                    <Button
                      variant={useRandomSeed ? "default" : "outline"}
                      size="sm"
                      onClick={() => setUseRandomSeed(!useRandomSeed)}
                    >
                      Random
                    </Button>
                  </div>
                </div>

                <div className="flex items-end">
                  <Button
                    onClick={handleGenerateVersion}
                    disabled={loading || !prompt.trim() || !model}
                    className="w-full"
                  >
                    {loading ? "Generating..." : "Generate Version"}
                  </Button>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="p-4 border-t bg-secondary flex items-center justify-between sticky bottom-0">
          <div className="text-sm text-muted-foreground">
            {versions.length > 0 ? (
              <>
                {versions.length} version{versions.length > 1 ? "s" : ""} generated
                {selectedVersion && " • 1 selected"}
              </>
            ) : (
              "Generate versions to compare"
            )}
          </div>
          <div className="flex gap-2">
            <Button variant="outline" onClick={handleClose}>
              Cancel
            </Button>
            <Button
              onClick={handleSaveVersion}
              disabled={!selectedVersion || saving}
            >
              {saving ? "Saving..." : "Save Selected"}
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
}
