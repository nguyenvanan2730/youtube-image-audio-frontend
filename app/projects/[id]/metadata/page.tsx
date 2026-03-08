"use client";

import { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import {
  getProject,
  getMetadata,
  createMetadata,
  updateMetadata,
  generateMetadata,
  generateThumbnail,
  type Project,
  type YouTubeMetadata,
} from "@/lib/api";
import { useAuth } from "@/contexts/AuthContext";
import { ProjectLayout } from "@/components/project-layout";
import { MissingChannelLanguageError } from "@/components/MissingChannelLanguageError";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Alert, AlertDescription } from "@/components/ui/alert";

export default function MetadataPage() {
  const params = useParams();
  const router = useRouter();
  const { token } = useAuth();
  const [project, setProject] = useState<Project | null>(null);
  const [metadata, setMetadata] = useState<YouTubeMetadata | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [generating, setGenerating] = useState(false);
  const [generatingThumbnail, setGeneratingThumbnail] = useState(false);
  const [error, setError] = useState<string>("");
  const [successMessage, setSuccessMessage] = useState<string>("");

  // Metadata form fields
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [tags, setTags] = useState<string[]>([]);
  const [tagInput, setTagInput] = useState("");
  const [thumbnailPrompt, setThumbnailPrompt] = useState("");
  const [thumbnailUri, setThumbnailUri] = useState<string | null>(null);

  // Language selection - use channel language if available
  const [language, setLanguage] = useState<string | null>(null);

  useEffect(() => {
    async function fetchData() {
      try {
        const projectData = await getProject(params.id as string);
        setProject(projectData);

        // Set language from channel
        if (projectData.channel_language) {
          setLanguage(projectData.channel_language);
        }

        // Try to load existing metadata (only if language is set)
        if (projectData.channel_language) {
          try {
            const metadataData = await getMetadata(
              params.id as string,
              projectData.channel_language,
              token || undefined
            );
            setMetadata(metadataData);
            setTitle(metadataData.title || "");
            setDescription(metadataData.description || "");
            setTags(metadataData.tags || []);
            setThumbnailPrompt(metadataData.thumbnail_prompt || "");
            setThumbnailUri(metadataData.thumbnail_uri);
          } catch {
            // No metadata exists yet, use project title as default
            setTitle(projectData.title || "");
          }
        } else {
          // Channel has no language - will show error UI
          setTitle(projectData.title || "");
        }
      } catch (err) {
        setError(err instanceof Error ? err.message : "Failed to load data");
      } finally {
        setLoading(false);
      }
    }
    fetchData();
  }, [params.id, language, token]);

  const handleGenerateMetadata = async () => {
    if (!language || !project?.channel_language) {
      setError("Channel language is required for metadata generation");
      return;
    }

    setGenerating(true);
    setError("");
    setSuccessMessage("");

    try {
      const result = await generateMetadata(
        params.id as string,
        { language: project.channel_language, source_language: project.channel_language },
        token || undefined
      );

      if (result.success && result.metadata) {
        setMetadata(result.metadata);
        setTitle(result.metadata.title || "");
        setDescription(result.metadata.description || "");
        setTags(result.metadata.tags || []);
        setThumbnailPrompt(result.metadata.thumbnail_prompt || "");
        setThumbnailUri(result.metadata.thumbnail_uri);
        setSuccessMessage(result.message || "Metadata generated successfully from script");
      } else {
        setError(result.message || "Failed to generate metadata");
      }
      setTimeout(() => setSuccessMessage(""), 3000);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to generate metadata");
    } finally {
      setGenerating(false);
    }
  };

  const handleSave = async () => {
    setSaving(true);
    setError("");
    setSuccessMessage("");

    try {
      const data = {
        title,
        description,
        tags,
        thumbnail_prompt: thumbnailPrompt,
      };

      let result: YouTubeMetadata;
      if (metadata) {
        // Update existing metadata
        result = await updateMetadata(params.id as string, language ?? "en", data, token || undefined);
      } else {
        // Create new metadata
        result = await createMetadata(params.id as string, { ...data, language: language ?? "en" }, token || undefined);
      }

      setMetadata(result);
      setSuccessMessage("Metadata saved successfully");
      setTimeout(() => setSuccessMessage(""), 3000);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to save metadata");
    } finally {
      setSaving(false);
    }
  };

  const handleGenerateThumbnail = async () => {
    setGeneratingThumbnail(true);
    setError("");

    try {
      const result = await generateThumbnail(
        params.id as string,
        language ?? "en",
        thumbnailPrompt || undefined,
        token || undefined
      );

      if (result.success) {
        setSuccessMessage(result.message || "Thumbnail generation started");
        if (result.thumbnail_uri) {
          setThumbnailUri(result.thumbnail_uri);
        }
        if (result.job_id) {
          setSuccessMessage(`Thumbnail generation started. Job ID: ${result.job_id}`);
        }
      } else {
        setError(result.message || "Failed to generate thumbnail");
      }
      setTimeout(() => setSuccessMessage(""), 5000);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to generate thumbnail");
    } finally {
      setGeneratingThumbnail(false);
    }
  };

  const handleAddTag = () => {
    if (tagInput.trim() && !tags.includes(tagInput.trim())) {
      setTags([...tags, tagInput.trim()]);
      setTagInput("");
    }
  };

  const handleRemoveTag = (tagToRemove: string) => {
    setTags(tags.filter((tag) => tag !== tagToRemove));
  };

  if (loading || !project) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary"></div>
      </div>
    );
  }

  // Show error if channel has no language
  if (!project.channel_language) {
    return (
      <ProjectLayout project={project}>
        <MissingChannelLanguageError
          channelId={project.channel_id}
          projectId={Number(project.id)}
          operation="metadata generation"
        />
      </ProjectLayout>
    );
  }

  const titleLength = title.length;
  const descriptionLength = description.length;

  return (
    <ProjectLayout project={project}>
      <div className="p-8">
        <div className="mb-6 flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold text-foreground">YouTube Metadata</h1>
            <p className="text-sm text-muted-foreground mt-1">
              Edit video title, description, tags, and thumbnail
            </p>
          </div>
          <div className="flex gap-2">
            <Button onClick={handleGenerateMetadata} disabled={generating} variant="outline">
              {generating ? "Generating..." : "Generate from Script"}
            </Button>
            <Button onClick={handleSave} disabled={saving}>
              {saving ? "Saving..." : "Save Metadata"}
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

        <div className="space-y-6">
          {/* Title */}
          <div className="bg-card rounded-lg border border-border p-6">
            <div className="flex items-center justify-between mb-2">
              <Label htmlFor="title" className="text-sm font-medium">
                Video Title *
              </Label>
              <Badge variant={titleLength > 100 ? "destructive" : "secondary"}>
                {titleLength} / 100
              </Badge>
            </div>
            <Input
              id="title"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Enter a compelling video title..."
              maxLength={100}
              className="mt-2"
            />
            {titleLength > 100 && (
              <p className="text-xs text-primary mt-1">
                Title should be 100 characters or less for optimal display
              </p>
            )}
          </div>

          {/* Description */}
          <div className="bg-card rounded-lg border border-border p-6">
            <div className="flex items-center justify-between mb-2">
              <Label htmlFor="description" className="text-sm font-medium">
                Description
              </Label>
              <Badge variant={descriptionLength > 5000 ? "destructive" : "secondary"}>
                {descriptionLength} / 5000
              </Badge>
            </div>
            <Textarea
              id="description"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Enter video description...&#10;&#10;Include:&#10;- Video summary&#10;- Key points&#10;- Links and resources&#10;- Call to action"
              className="mt-2 min-h-[200px]"
              maxLength={5000}
            />
            <p className="text-xs text-muted-foreground mt-2">
              First 2-3 lines are most visible in search results
            </p>
          </div>

          {/* Tags */}
          <div className="bg-card rounded-lg border border-border p-6">
            <Label className="text-sm font-medium mb-2 block">Tags</Label>
            <div className="flex gap-2 mb-3">
              <Input
                value={tagInput}
                onChange={(e) => setTagInput(e.target.value)}
                onKeyPress={(e) => e.key === "Enter" && handleAddTag()}
                placeholder="Add a tag..."
                className="flex-1"
              />
              <Button onClick={handleAddTag} variant="outline" size="sm">
                Add Tag
              </Button>
            </div>
            <div className="flex flex-wrap gap-2">
              {tags.length === 0 ? (
                <p className="text-sm text-muted-foreground">No tags added</p>
              ) : (
                tags.map((tag) => (
                  <Badge
                    key={tag}
                    variant="secondary"
                    className="cursor-pointer hover:bg-primary/20"
                    onClick={() => handleRemoveTag(tag)}
                  >
                    {tag} ✕
                  </Badge>
                ))
              )}
            </div>
            <p className="text-xs text-muted-foreground mt-2">
              Add relevant keywords to help viewers find your video
            </p>
          </div>

          {/* Thumbnail */}
          <div className="bg-card rounded-lg border border-border p-6">
            <Label htmlFor="thumbnail" className="text-sm font-medium mb-2 block">
              Thumbnail Prompt
            </Label>
            <Textarea
              id="thumbnail"
              value={thumbnailPrompt}
              onChange={(e) => setThumbnailPrompt(e.target.value)}
              placeholder="Describe the thumbnail you want to generate with AI...&#10;&#10;Example: A vibrant image showing [main subject] with bold text saying '[title]' on a [background color] background"
              className="min-h-[100px]"
            />
            <div className="mt-4 flex gap-2">
              <Button
                variant="outline"
                size="sm"
                onClick={handleGenerateThumbnail}
                disabled={generatingThumbnail || !thumbnailPrompt}
              >
                {generatingThumbnail ? "Generating..." : "Generate Thumbnail"}
              </Button>
              <Button variant="outline" size="sm">
                Upload Custom
              </Button>
            </div>
            {(thumbnailPrompt || thumbnailUri) && (
              <div className="mt-4 p-4 bg-muted rounded border border-border">
                <p className="text-xs text-muted-foreground mb-2">Preview:</p>
                {thumbnailUri ? (
                  <img
                    src={thumbnailUri}
                    alt="Thumbnail preview"
                    className="aspect-video object-cover rounded"
                  />
                ) : (
                  <div className="aspect-video bg-gradient-to-br from-primary to-primary-dark rounded flex items-center justify-center">
                    <p className="text-foreground text-sm">Thumbnail will appear here after generation</p>
                  </div>
                )}
              </div>
            )}
          </div>

          {/* SEO Suggestions */}
          <div className="bg-primary/10 border border-primary/30 rounded-lg p-4">
            <p className="text-sm text-primary font-medium mb-2">SEO Optimization Tips:</p>
            <ul className="text-sm text-muted-foreground space-y-1 ml-4 list-disc">
              <li>Include primary keywords in the first 60 characters of the title</li>
              <li>Front-load important information in the description</li>
              <li>Use 5-8 relevant tags (avoid over-tagging)</li>
              <li>Create eye-catching thumbnails with readable text</li>
              <li>Include timestamps in description for longer videos</li>
            </ul>
          </div>
        </div>

        <div className="mt-6 flex justify-between items-center">
          <Button
            variant="outline"
            onClick={() => router.push(`/projects/${project.id}/subtitles`)}
          >
            ← Back to Subtitles
          </Button>
          <Button onClick={() => router.push(`/projects/${project.id}/export`)}>
            Next: Export Resources →
          </Button>
        </div>
      </div>
    </ProjectLayout>
  );
}
