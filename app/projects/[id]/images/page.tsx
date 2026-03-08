"use client";

import { useEffect, useState, useCallback, useRef } from "react";
import { useParams, useRouter } from "next/navigation";
import {
  getProject,
  getImages,
  generateImagesStream,
  regenerateImageStream,
  updateImage,
  updateProject,
  saveImageVersion,
  updateSceneTranslation,
  type Project,
  type ImageInfo,
} from "@/lib/api";
import { useAuth } from "@/contexts/AuthContext";
import { ProjectLayout } from "@/components/project-layout";
import { ImageVersionComparison } from "@/components/ImageVersionComparison";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Progress } from "@/components/ui/progress";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { ViewModeToggle, getStoredViewMode, storeViewMode } from "@/components/images/ViewModeToggle";
import type { ViewMode } from "@/components/images/ViewModeToggle";
import { ImageGridView } from "@/components/images/ImageGridView";
import { ImageListView } from "@/components/images/ImageListView";
import { ImageFilmstripView } from "@/components/images/ImageFilmstripView";
import { SelectionToolbar } from "@/components/images/SelectionToolbar";
import { ImageUploadDialog } from "@/components/images/ImageUploadDialog";
import { DownloadProgressDialog } from "@/components/images/DownloadProgressDialog";
import { ImageConfigSection } from "./ImageConfigSection";
import { SquareDashed, X } from "lucide-react";

export default function ImagesPage() {
  const params = useParams();
  const router = useRouter();
  const { token } = useAuth();
  const [project, setProject] = useState<Project | null>(null);
  const [images, setImages] = useState<ImageInfo[]>([]);
  const [loading, setLoading] = useState(true);
  const [generating, setGenerating] = useState(false);
  const [regenerating, setRegenerating] = useState<number | null>(null);
  const [error, setError] = useState<string>("");
  const [successMessage, setSuccessMessage] = useState<string>("");
  const [selectedImage, setSelectedImage] = useState<ImageInfo | null>(null);
  const [comparingImage, setComparingImage] = useState<ImageInfo | null>(null);
  const [editingPrompt, setEditingPrompt] = useState(false);
  const [editedPrompt, setEditedPrompt] = useState("");
  const [editingMeta, setEditingMeta] = useState(false);
  const [editedDescription, setEditedDescription] = useState("");
  const [editedVocab, setEditedVocab] = useState("");
  const [editedEmotion, setEditedEmotion] = useState("");
  const [streamProgress, setStreamProgress] = useState({
    current: 0,
    total: 0,
    message: "",
  });
  const [streamController, setStreamController] = useState<AbortController | null>(null);

  // F1.6: View Modes
  const [viewMode, setViewMode] = useState<ViewMode>("grid");

  // F2.2: Selection Mode
  const [selectionMode, setSelectionMode] = useState(false);
  const [selectedIndices, setSelectedIndices] = useState<Set<number>>(new Set());
  const lastSelectedRef = useRef<number | null>(null);

  // F3.5: Upload
  const [showUpload, setShowUpload] = useState(false);

  // F4.4: Bulk Actions
  const [processing, setProcessing] = useState(false);
  const [downloadProgress, setDownloadProgress] = useState({ current: 0, total: 0, visible: false });

  // Load stored view mode
  useEffect(() => {
    setViewMode(getStoredViewMode());
  }, []);

  useEffect(() => {
    async function fetchData() {
      try {
        const [projectData, imagesData] = await Promise.all([
          getProject(params.id as string),
          getImages(params.id as string),
        ]);
        setProject(projectData);
        setImages(imagesData.images);
      } catch (err) {
        setError(err instanceof Error ? err.message : "Failed to load data");
      } finally {
        setLoading(false);
      }
    }
    fetchData();
  }, [params.id]);

  // Cleanup stream on unmount
  useEffect(() => {
    return () => {
      if (streamController) {
        streamController.abort();
      }
    };
  }, [streamController]);

  const refreshImages = useCallback(async () => {
    try {
      const imagesData = await getImages(params.id as string);
      setImages(imagesData.images);
    } catch (err) {
      console.error("Failed to refresh images:", err);
    }
  }, [params.id]);

  // --- View Mode ---
  const handleViewModeChange = (mode: ViewMode) => {
    setViewMode(mode);
    storeViewMode(mode);
  };

  // --- Selection Logic ---
  const handleToggleSelection = (index: number, shiftKey: boolean) => {
    setSelectedIndices((prev) => {
      const next = new Set(prev);
      if (shiftKey && lastSelectedRef.current !== null) {
        const start = Math.min(lastSelectedRef.current, index);
        const end = Math.max(lastSelectedRef.current, index);
        images.forEach((img) => {
          if (img.scene_index >= start && img.scene_index <= end) {
            next.add(img.scene_index);
          }
        });
      } else {
        if (next.has(index)) {
          next.delete(index);
        } else {
          next.add(index);
        }
      }
      lastSelectedRef.current = index;
      return next;
    });
  };

  const handleSelectAll = () => {
    setSelectedIndices(new Set(images.map((img) => img.scene_index)));
  };

  const handleDeselectAll = () => {
    setSelectedIndices(new Set());
  };

  const handleSelectPending = () => {
    setSelectedIndices(new Set(images.filter((img) => !img.exists).map((img) => img.scene_index)));
  };

  const handleSelectFailed = () => {
    // In current API, failed images are those that are not generated
    setSelectedIndices(new Set(images.filter((img) => !img.exists).map((img) => img.scene_index)));
  };

  const toggleSelectionMode = () => {
    if (selectionMode) {
      setSelectedIndices(new Set());
      lastSelectedRef.current = null;
    }
    setSelectionMode(!selectionMode);
  };

  // --- Generation ---
  const handleGenerateAll = async () => {
    setGenerating(true);
    setError("");
    setSuccessMessage("");
    setStreamProgress({ current: 0, total: 0, message: "" });

    const controller = generateImagesStream(
      params.id as string,
      null,
      {
        onStart: (data) => {
          setStreamProgress({ current: 0, total: data.total_images, message: data.message });
        },
        onProgress: (data) => {
          setStreamProgress({ current: data.current, total: data.total, message: data.message });
        },
        onImageComplete: async () => {
          await refreshImages();
        },
        onComplete: async (data) => {
          setGenerating(false);
          setStreamController(null);
          setSuccessMessage(data.message);
          await refreshImages();
          setTimeout(() => setSuccessMessage(""), 5000);
        },
        onError: (error) => {
          setGenerating(false);
          setStreamController(null);
          const errorMessage = error instanceof Error ? error.message : error.message;
          setError(errorMessage);
        },
      }
    );
    setStreamController(controller);
  };

  const handleGenerateSelected = async () => {
    if (selectedIndices.size === 0) {
      setError("No images selected");
      setTimeout(() => setError(""), 3000);
      return;
    }

    const hasExisting = images.some(
      (img) => selectedIndices.has(img.scene_index) && img.exists
    );
    if (hasExisting) {
      if (!confirm(`Generate ${selectedIndices.size} image(s)? Existing images will be replaced.`)) return;
    }

    setGenerating(true);
    setError("");
    setSuccessMessage("");
    setStreamProgress({ current: 0, total: 0, message: "" });

    const indices = Array.from(selectedIndices);
    const controller = generateImagesStream(
      params.id as string,
      indices,
      {
        onStart: (data) => {
          setStreamProgress({ current: 0, total: data.total_images, message: data.message });
        },
        onProgress: (data) => {
          setStreamProgress({ current: data.current, total: data.total, message: data.message });
        },
        onImageComplete: async (data) => {
          // Auto deselect successful scenes
          setSelectedIndices((prev) => {
            const next = new Set(prev);
            next.delete(data.scene_index);
            return next;
          });
          await refreshImages();
        },
        onComplete: async (data) => {
          setGenerating(false);
          setStreamController(null);
          setSuccessMessage(data.message);
          await refreshImages();
          setTimeout(() => setSuccessMessage(""), 5000);
        },
        onError: (error) => {
          setGenerating(false);
          setStreamController(null);
          const errorMessage = error instanceof Error ? error.message : error.message;
          setError(errorMessage);
        },
      }
    );
    setStreamController(controller);
  };

  const handleRegenerate = (sceneIndex: number, prompt?: string) => {
    setRegenerating(sceneIndex);
    setError("");
    setSuccessMessage("");
    setStreamProgress({ current: 0, total: 1, message: `Regenerating scene ${sceneIndex}...` });

    regenerateImageStream(
      params.id as string,
      sceneIndex,
      {
        onStart: (data) => {
          setStreamProgress({ current: 0, total: data.total_images, message: data.message });
        },
        onProgress: (data) => {
          setStreamProgress({ current: data.current, total: data.total, message: data.message });
        },
        onImageComplete: async () => {
          await refreshImages();
        },
        onComplete: async (data) => {
          setRegenerating(null);
          setStreamProgress({ current: 0, total: 0, message: "" });
          setSuccessMessage(data.message);
          await refreshImages();
          setTimeout(() => setSuccessMessage(""), 5000);
        },
        onError: (error) => {
          setRegenerating(null);
          setStreamProgress({ current: 0, total: 0, message: "" });
          const errorMessage = error instanceof Error ? error.message : (error as { message: string }).message;
          setError(errorMessage);
        },
      },
      prompt,
    );
  };

  // --- Bulk Actions ---
  const handleResetToPending = async () => {
    if (selectedIndices.size === 0) return;
    if (!confirm(`Reset ${selectedIndices.size} images? Generated files will be removed.`)) return;

    setProcessing(true);
    try {
      const indices = Array.from(selectedIndices);
      for (const idx of indices) {
        await updateImage(params.id as string, idx, { image_generated: false }, token || undefined);
      }
      await refreshImages();
      setSelectedIndices(new Set());
      setSuccessMessage(`Reset ${indices.length} images to pending`);
      setTimeout(() => setSuccessMessage(""), 3000);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to reset images");
    } finally {
      setProcessing(false);
    }
  };

  const handleDownloadZip = async () => {
    const selectedImages = images.filter(
      (img) => selectedIndices.has(img.scene_index) && img.exists
    );
    if (selectedImages.length === 0) {
      setError("No generated images to download");
      setTimeout(() => setError(""), 3000);
      return;
    }

    setDownloadProgress({ current: 0, total: selectedImages.length, visible: true });

    try {
      const JSZip = (await import("jszip")).default;
      const zip = new JSZip();

      for (let i = 0; i < selectedImages.length; i++) {
        const img = selectedImages[i];
        try {
          const resp = await fetch(`http://localhost:8000/static/${params.id}/${img.path}`);
          const blob = await resp.blob();
          zip.file(`scene_${img.scene_index + 1}.png`, blob);
        } catch {
          // Skip failed downloads
        }
        setDownloadProgress((prev) => ({ ...prev, current: i + 1 }));
      }

      const content = await zip.generateAsync({ type: "blob" });
      const url = URL.createObjectURL(content);
      const a = document.createElement("a");
      a.href = url;
      a.download = `${project?.title || "project"}_images.zip`;
      document.body.appendChild(a);
      a.click();
      URL.revokeObjectURL(url);
      document.body.removeChild(a);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to create ZIP");
    } finally {
      setDownloadProgress({ current: 0, total: 0, visible: false });
    }
  };

  // --- Prompt & Upload ---
  const handleEditPrompt = () => {
    if (selectedImage) {
      setEditedPrompt(selectedImage.prompt);
      setEditingPrompt(true);
    }
  };

  const handleSavePrompt = async () => {
    if (!selectedImage) return;
    try {
      await updateImage(
        params.id as string,
        selectedImage.scene_index,
        { image_prompt: editedPrompt },
        token || undefined
      );
      setImages(images.map(img =>
        img.scene_index === selectedImage.scene_index
          ? { ...img, prompt: editedPrompt }
          : img
      ));
      setSelectedImage({ ...selectedImage, prompt: editedPrompt });
      setEditingPrompt(false);
      setSuccessMessage("Prompt updated successfully");
      setTimeout(() => setSuccessMessage(""), 3000);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to update prompt");
    }
  };

  const handleEditMeta = () => {
    if (selectedImage) {
      setEditedDescription(selectedImage.scene_description || "");
      setEditedVocab((selectedImage.vocab || []).join(", "));
      setEditedEmotion(selectedImage.emotion || "");
      setEditingMeta(true);
    }
  };

  const handleSaveMeta = async () => {
    if (!selectedImage) return;
    const language = selectedImage.language || project?.channel_language;
    if (!language) {
      setError("Channel language not configured. Configure channel language in channel settings.");
      return;
    }
    const vocabArray = editedVocab
      .split(",")
      .map(v => v.trim())
      .filter(Boolean);
    try {
      await updateSceneTranslation(
        params.id as string,
        selectedImage.scene_index,
        language,
        {
          scene_description: editedDescription,
          vocab: vocabArray,
          emotion: editedEmotion || undefined,
        }
      );
      const updated: ImageInfo = {
        ...selectedImage,
        scene_description: editedDescription,
        vocab: vocabArray,
        emotion: editedEmotion || null,
      };
      setImages(images.map(img =>
        img.scene_index === selectedImage.scene_index ? updated : img
      ));
      setSelectedImage(updated);
      setEditingMeta(false);
      setSuccessMessage("Scene metadata updated");
      setTimeout(() => setSuccessMessage(""), 3000);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to update metadata");
    }
  };

  const handleUpload = async (base64: string) => {
    if (!selectedImage) return;
    await saveImageVersion(params.id as string, selectedImage.scene_index, {
      base64_data: base64,
      prompt: "User uploaded",
    });
    await refreshImages();
    setSelectedImage(null);
    setSuccessMessage("Image uploaded successfully");
    setTimeout(() => setSuccessMessage(""), 3000);
  };

  const handleDownload = async (image: ImageInfo) => {
    if (!image.exists) return;
    try {
      const imageUrl = `http://localhost:8000/static/${params.id}/${image.path}`;
      const response = await fetch(imageUrl);
      const blob = await response.blob();
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `scene_${image.scene_index + 1}.png`;
      document.body.appendChild(a);
      a.click();
      window.URL.revokeObjectURL(url);
      document.body.removeChild(a);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to download image");
    }
  };


  // Skeleton component
  const ImageSkeleton = () => (
    <div className="bg-card rounded-lg border border-border overflow-hidden animate-pulse">
      <div className="aspect-video bg-border" />
      <div className="p-3 space-y-2">
        <div className="flex items-center justify-between">
          <div className="h-4 bg-border rounded w-1/3" />
          <div className="h-5 bg-border rounded w-16" />
        </div>
        <div className="h-3 bg-border rounded w-full" />
        <div className="h-3 bg-border rounded w-2/3" />
      </div>
    </div>
  );

  if (loading || !project) {
    return (
      <div className="min-h-screen bg-background p-8">
        <div className="mb-6 flex items-center justify-between">
          <div className="animate-pulse">
            <div className="h-8 bg-border rounded w-48 mb-2" />
            <div className="h-4 bg-border rounded w-64" />
          </div>
          <div className="h-10 bg-border rounded w-40 animate-pulse" />
        </div>
        <div className="bg-card rounded-lg border border-border p-6 mb-6 animate-pulse">
          <div className="flex items-center justify-between mb-4">
            <div>
              <div className="h-4 bg-border rounded w-32 mb-2" />
              <div className="h-3 bg-border rounded w-24" />
            </div>
            <div className="h-6 bg-border rounded w-12" />
          </div>
          <div className="h-2 bg-border rounded w-full" />
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
          {[...Array(8)].map((_, i) => (
            <ImageSkeleton key={i} />
          ))}
        </div>
      </div>
    );
  }

  const totalImages = images.length;
  const generatedCount = images.filter((img) => img.exists).length;
  const progressPercent = totalImages > 0 ? (generatedCount / totalImages) * 100 : 0;
  const aspectRatio = project.config_imagen?.aspect_ratio || "16:9";

  return (
    <ProjectLayout project={project}>
      <div className="p-8">
        {/* Header */}
        <div className="mb-6 flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold text-foreground">Image Gallery</h1>
            <p className="text-sm text-muted-foreground mt-1">
              View and manage generated scene images
            </p>
          </div>
          <div className="flex gap-2 items-center">
            <ViewModeToggle mode={viewMode} onChange={handleViewModeChange} />
            <Button
              variant={selectionMode ? "default" : "outline"}
              size="sm"
              onClick={toggleSelectionMode}
              disabled={generating}
            >
              <SquareDashed className="w-4 h-4 mr-1" />
              {selectionMode ? "Exit Select" : "Select"}
            </Button>
            <Button onClick={handleGenerateAll} disabled={generating || totalImages === 0}>
              {generating ? "Generating..." : "Generate All Images"}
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

        {/* SSE Progress */}
        {generating && streamProgress.total > 0 && (
          <div className="bg-primary/10 rounded-lg border border-primary/30 p-6 mb-6">
            <div className="flex items-center justify-between mb-4">
              <div>
                <p className="text-sm font-medium text-primary">Generating Images...</p>
                <p className="text-xs text-primary mt-1">
                  {streamProgress.message || "Processing..."}
                </p>
              </div>
              <Badge variant="secondary" className="bg-primary/20 text-primary">
                {streamProgress.current}/{streamProgress.total}
              </Badge>
            </div>
            <Progress
              value={(streamProgress.current / streamProgress.total) * 100}
              className="h-2 bg-primary/20"
            />
            <p className="text-xs text-muted-foreground mt-2">
              Generated {streamProgress.current} of {streamProgress.total} images
            </p>
          </div>
        )}

        {/* Overall Progress - hide when SSE progress is active */}
        {!(generating && streamProgress.total > 0) && <div className="bg-card rounded-lg border border-border p-6 mb-6">
          <div className="flex items-center justify-between mb-4">
            <div>
              <p className="text-sm font-medium text-muted-foreground">Generation Progress</p>
              <p className="text-xs text-muted-foreground mt-1">
                {generatedCount} of {totalImages} images generated
              </p>
            </div>
            <Badge variant={generatedCount === totalImages ? "default" : "secondary"}>
              {Math.round(progressPercent)}%
            </Badge>
          </div>
          <Progress value={progressPercent} className="h-2" />
        </div>}

        {/* Image Configuration Summary & Edit */}
        <ImageConfigSection
          project={project}
          onProjectUpdate={(updatedProject) => setProject(updatedProject)}
        />

        {/* Image Views */}
        {images.length === 0 ? (
          <div className="text-center py-12 bg-card rounded-lg border border-border">
            <p className="text-muted-foreground mb-4">No scenes found</p>
            <p className="text-sm text-muted-foreground mb-4">
              Create scenes first before generating images
            </p>
            <Button onClick={() => router.push(`/projects/${project.id}/scenes`)}>
              Go to Scene Editor
            </Button>
          </div>
        ) : (
          <>
            {viewMode === "grid" && (
              <ImageGridView
                images={images}
                projectId={params.id as string}
                onSelectImage={setSelectedImage}
                regenerating={regenerating}
                selectionMode={selectionMode}
                selectedIndices={selectedIndices}
                onToggleSelection={handleToggleSelection}
              />
            )}
            {viewMode === "list" && (
              <ImageListView
                images={images}
                projectId={params.id as string}
                onSelectImage={setSelectedImage}
                regenerating={regenerating}
                selectionMode={selectionMode}
                selectedIndices={selectedIndices}
                onToggleSelection={handleToggleSelection}
              />
            )}
            {viewMode === "filmstrip" && (
              <ImageFilmstripView
                images={images}
                projectId={params.id as string}
                onSelectImage={setSelectedImage}
                regenerating={regenerating}
                selectionMode={selectionMode}
                selectedIndices={selectedIndices}
                onToggleSelection={handleToggleSelection}
              />
            )}

            {/* Detail Modal */}
            {selectedImage && (
              <div
                className="fixed inset-0 bg-black/70 flex items-center justify-center z-50 p-4"
                onClick={() => { setSelectedImage(null); setEditingPrompt(false); setEditingMeta(false); }}
              >
                <div
                  className="bg-card rounded-lg max-w-4xl w-full max-h-[90vh] overflow-auto"
                  onClick={(e) => e.stopPropagation()}
                >
                  <div className="p-4 border-b border-border flex items-center justify-between">
                    <h3 className="text-lg font-semibold">Scene {selectedImage.scene_index + 1}</h3>
                    <Button variant="ghost" size="sm" onClick={() => { setSelectedImage(null); setEditingPrompt(false); setEditingMeta(false); }}>
                      <X className="w-4 h-4" />
                    </Button>
                  </div>
                  <div className="p-4 space-y-4">
                    {/* Image */}
                    {selectedImage.exists ? (
                      <img
                        src={`http://localhost:8000/static/${params.id}/${selectedImage.path}`}
                        alt={`Scene ${selectedImage.scene_index + 1}`}
                        className="w-full rounded-lg cursor-zoom-in"
                        onClick={(e) => {
                          const img = e.target as HTMLImageElement;
                          if (img.classList.contains("max-w-none")) {
                            img.classList.remove("max-w-none", "cursor-zoom-out");
                            img.classList.add("w-full", "cursor-zoom-in");
                          } else {
                            img.classList.remove("w-full", "cursor-zoom-in");
                            img.classList.add("max-w-none", "cursor-zoom-out");
                          }
                        }}
                      />
                    ) : (
                      <div className="aspect-video bg-muted flex items-center justify-center rounded-lg">
                        <p className="text-muted-foreground">Image not generated yet</p>
                      </div>
                    )}

                    {/* Scene Metadata */}
                    {editingMeta ? (
                      <div className="space-y-3 bg-muted/50 p-4 rounded-lg">
                        <div>
                          <Label className="text-xs font-medium text-muted-foreground mb-1 block">Scene Description</Label>
                          <Textarea
                            value={editedDescription}
                            onChange={(e) => setEditedDescription(e.target.value)}
                            className="min-h-[80px] text-sm"
                          />
                        </div>
                        <div>
                          <Label className="text-xs font-medium text-muted-foreground mb-1 block">Vocab (comma-separated)</Label>
                          <Textarea
                            value={editedVocab}
                            onChange={(e) => setEditedVocab(e.target.value)}
                            className="min-h-[40px] text-sm"
                            placeholder="word1, word2, word3"
                          />
                        </div>
                        <div>
                          <Label className="text-xs font-medium text-muted-foreground mb-1 block">Emotion</Label>
                          <input
                            type="text"
                            value={editedEmotion}
                            onChange={(e) => setEditedEmotion(e.target.value)}
                            className="w-full h-8 px-3 text-sm rounded-md border border-border bg-background"
                            placeholder="neutral, happy, curious, excited..."
                          />
                        </div>
                        <div className="flex gap-2">
                          <Button size="sm" onClick={handleSaveMeta}>Save</Button>
                          <Button variant="outline" size="sm" onClick={() => setEditingMeta(false)}>Cancel</Button>
                        </div>
                      </div>
                    ) : (
                      <div className="space-y-2 bg-muted/50 p-4 rounded-lg relative">
                        <Button
                          variant="outline"
                          size="sm"
                          className="absolute top-3 right-3 text-xs h-7 px-3"
                          onClick={handleEditMeta}
                        >
                          Edit
                        </Button>
                        {selectedImage.text && (
                          <div>
                            <Label className="text-xs font-medium text-muted-foreground">Text</Label>
                            <p className="text-sm text-foreground">{selectedImage.text}</p>
                          </div>
                        )}
                        <div>
                          <Label className="text-xs font-medium text-muted-foreground">Scene Description</Label>
                          <p className="text-sm text-foreground">{selectedImage.scene_description || "—"}</p>
                        </div>
                        {selectedImage.vocab && selectedImage.vocab.length > 0 && (
                          <div>
                            <Label className="text-xs font-medium text-muted-foreground">Vocab</Label>
                            <div className="flex flex-wrap gap-1 mt-1">
                              {selectedImage.vocab.map((word, i) => (
                                <Badge key={i} variant="secondary" className="text-xs">{word}</Badge>
                              ))}
                            </div>
                          </div>
                        )}
                        {selectedImage.emotion && (
                          <div>
                            <Label className="text-xs font-medium text-muted-foreground">Emotion</Label>
                            <Badge variant="outline" className="text-xs ml-1">{selectedImage.emotion}</Badge>
                          </div>
                        )}
                      </div>
                    )}

                    {/* Action Buttons */}
                    <div className="flex gap-2 flex-wrap pt-2 border-t border-border items-center">
                      <Button
                        size="sm"
                        onClick={() => handleRegenerate(selectedImage.scene_index)}
                        disabled={regenerating === selectedImage.scene_index}
                      >
                        {regenerating === selectedImage.scene_index ? "Regenerating..." : "Regenerate"}
                      </Button>
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => { setComparingImage(selectedImage); setSelectedImage(null); }}
                      >
                        Compare Versions
                      </Button>
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => setShowUpload(true)}
                      >
                        Upload Image
                      </Button>
                      {selectedImage.exists && (
                        <Button variant="ghost" size="sm" className="ml-auto" onClick={() => handleDownload(selectedImage)}>
                          Download
                        </Button>
                      )}
                    </div>
                  </div>
                </div>
              </div>
            )}
          </>
        )}

        {/* Footer */}
        <div className="mt-6 flex justify-between items-center">
          <p className="text-sm text-muted-foreground">
            Generated: <span className="font-semibold">{generatedCount}</span> / {totalImages}
          </p>
          <Button
            onClick={() => router.push(`/projects/${project.id}/audio`)}
            disabled={generatedCount === 0}
          >
            Next: Upload Audio →
          </Button>
        </div>

        {/* Selection Toolbar */}
        {selectionMode && (
          <SelectionToolbar
            images={images}
            selectedIndices={selectedIndices}
            onSelectAll={handleSelectAll}
            onDeselectAll={handleDeselectAll}
            onSelectPending={handleSelectPending}
            onSelectFailed={handleSelectFailed}
            onGenerateSelected={handleGenerateSelected}
            onDownloadZip={handleDownloadZip}
            onResetToPending={handleResetToPending}
            generating={generating}
            processing={processing}
          />
        )}

        {/* Version Comparison Modal */}
        {comparingImage && (
          <ImageVersionComparison
            image={comparingImage}
            projectId={params.id as string}
            onClose={() => setComparingImage(null)}
            onSaved={() => {
              refreshImages();
              setSuccessMessage("Image saved successfully!");
              setTimeout(() => setSuccessMessage(""), 5000);
            }}
          />
        )}

        {/* Upload Dialog */}
        {showUpload && selectedImage && (
          <ImageUploadDialog
            aspectRatio={aspectRatio}
            onUpload={handleUpload}
            onClose={() => setShowUpload(false)}
          />
        )}

        {/* Download Progress */}
        <DownloadProgressDialog
          current={downloadProgress.current}
          total={downloadProgress.total}
          visible={downloadProgress.visible}
        />
      </div>
    </ProjectLayout>
  );
}
