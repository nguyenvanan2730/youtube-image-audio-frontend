/**
 * API client for backend communication
 */

import { getStoredToken } from './auth';
import { parseApiError } from './error-parser';

const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000";

/**
 * Get authorization headers with stored token
 */
export function getAuthHeaders(additionalHeaders: Record<string, string> = {}): Record<string, string> {
  const token = getStoredToken();
  const headers: Record<string, string> = { ...additionalHeaders };

  if (token) {
    headers['Authorization'] = `Bearer ${token}`;
  }

  return headers;
}

// ============================================================
// Image Version Comparison Types
// ============================================================

/**
 * Image version info returned from generate-version endpoint.
 * Contains base64 image data (temporary, not saved to DB).
 */
export interface ImageVersionInfo {
  version_id: string;
  scene_index: number;
  base64_data: string;
  mime_type: string;
  prompt: string;
  seed: number | null;
  provider: string;
  generated_at: string;
}

/**
 * Request to generate a new image version for comparison.
 */
export interface GenerateVersionRequest {
  prompt?: string;
  provider?: "vertex" | "gemini";
  model?: string;
  seed?: number;
}

/**
 * Response from generate-version endpoint.
 */
export interface GenerateVersionResponse {
  success: boolean;
  version: ImageVersionInfo | null;
  error: string | null;
}

/**
 * Request to save a selected version as the canonical image.
 */
export interface SaveImageRequest {
  base64_data: string;
  prompt: string;
  seed?: number;
}

// Configuration interfaces
export interface ImagenConfig {
  provider: "gemini" | "imagen";
  // Flat format fields (new) - for Gemini
  model?: string;
  api_key_env?: string;
  rate_limit_delay?: number;
  // Nested format (legacy) - for backward compatibility
  gemini?: {
    model: string;
    api_key_env: string;
    rate_limit_delay?: number;
  };
  dalle?: {
    model: string;
    api_key_env: string;
  };
  // Common fields
  aspect_ratio?: string;
  number_of_images?: number;
  use_index_as_seed?: boolean;
  seed_base?: number;
  enhance_prompt?: boolean;
  safety_filter_level?: string;
  person_generation?: string;
  output_resolution?: string;
  negative_prompt?: string;
  // Imagen-specific fields
  project_id?: string;
  region?: string;
}

export interface TTSConfig {
  provider: "elevenlabs" | "google";
  voice_id?: string;
  voice_name?: string;
  model_id?: string;
  stability?: number;
  similarity_boost?: number;
  style?: number;
  output_format?: string;
  language_code?: string;
}

export interface LLMConfig {
  provider: "gemini" | "openai" | "deepseek";
  model: string;
  temperature?: number;
  max_tokens?: number;
  max_chars_per_chunk?: number;
}

export interface SubtitleConfig {
  whisper_model?: string;
  language?: string;
  min_pause?: number;
  min_chunk_chars?: number;
  max_chars_per_line?: number;
  voiceover_filename?: string;
  font_size?: number;
  font_color?: string;
  background_color?: string;
  position?: string;
}

export interface VideoConfig {
  resolution?: string;
  fps?: number;
  codec?: string;
  bitrate?: string;
  duration_per_scene?: number;
  transition?: string;
  background_volume?: number;
  format?: string;
}

export interface Project {
  id: string;
  channel_id?: number;
  channel_name?: string;
  channel_language?: string;
  channel?: string;
  source_language?: string;
  video_id?: string;
  title: string;
  description?: string;
  status: "draft" | "in_progress" | "ready" | "published" | "archived";
  progress: number;
  character_key?: string;
  config_imagen?: ImagenConfig | null;
  config_tts?: TTSConfig | null;
  config_llm?: LLMConfig | null;
  config_video?: VideoConfig | null;
  config_subtitle?: SubtitleConfig | null;
  audio_path?: string | null;
  resource_zip_path?: string | null;
  completed_steps: string[];
  pending_steps: string[];
  scene_count?: number;
  total_duration_ms?: number | null;
  created_at: string;
  updated_at: string;
  user_role?: string;
}

export interface ProjectList {
  projects: Project[];
  total: number;
  page: number;
  page_size: number;
}

export interface CharacterReferenceImage {
  url: string;
  label: string; // "front" | "back" | "side" | "emotion" | "other"
}

export interface CharacterInfo {
  key: string;
  name: string;
  name_jp?: string;
  name_vi?: string;
  description?: string;
  voice_id?: string;
  seed?: number;
  reference_images?: CharacterReferenceImage[];
}

export interface VisualStyle {
  style?: string;
  color_palette?: string[];
  font_primary?: string;
  font_secondary?: string;
}

export interface Channel {
  id: number;
  name: string;
  description: string;
  language: string;
  project_count: number;
  user_role: string;
  is_active: boolean;
  characters?: Record<string, CharacterInfo> | null;
  default_character_key?: string | null;
  visual_style?: VisualStyle | null;
  config_imagen?: ImagenConfig | null;
  config_tts?: TTSConfig | null;
  config_llm?: LLMConfig | null;
  config_video?: VideoConfig | null;
  // Legacy fields for backward compatibility
  videoCount?: number;
  characterFile?: string;
}

// Translation for a scene in a specific language
export interface SceneTranslation {
  id: number;
  scene_id: number;
  language: string;
  text: string;
  scene_description: string;
  voice_over: string;
  vocab: string[];
  emotion: string | null;
  created_at: string;
  updated_at: string;
}

// Full scene from API with translations
export interface SceneFromAPI {
  id: number;
  project_id: number;
  scene_index: number;
  image_prompt: string;
  image_uri: string | null;
  image_seed: number | null;
  image_generated: boolean;
  image_generation_config: Record<string, unknown> | null;
  pause_after: string;
  emphasis: boolean;
  pace: string;
  audio_uri: string | null;
  audio_duration_ms: number | null;
  audio_generated: boolean;
  translations: SceneTranslation[];
  created_at: string;
  updated_at: string;
}

// Legacy Scene interface for backward compatibility (flat structure)
export interface Scene {
  index: number;
  text: string;
  vocab: string[];
  scene_description: string;
  voice_over: string;
}

export interface ScenesData {
  scenes: SceneFromAPI[];
}

// Helper to get translation data from a scene
export function getSceneTranslation(scene: SceneFromAPI, language: string): SceneTranslation | undefined {
  return scene.translations?.find(t => t.language === language) || scene.translations?.[0];
}

// Helper to flatten scene for display
export function flattenScene(scene: SceneFromAPI, language: string): Scene {
  const translation = getSceneTranslation(scene, language);
  return {
    index: scene.scene_index,
    text: translation?.text || '',
    vocab: translation?.vocab || [],
    scene_description: translation?.scene_description || '',
    voice_over: translation?.voice_over || '',
  };
}

export interface ImageInfo {
  scene_index: number;
  filename: string;
  path: string;
  prompt: string;
  exists: boolean;
  text?: string | null;
  scene_description?: string | null;
  voice_over?: string | null;
  vocab?: string[] | null;
  emotion?: string | null;
  language?: string | null;
}

export interface ImagesData {
  images: ImageInfo[];
  total: number;
  generated: number;
}

export interface AudioInfo {
  filename: string;
  path: string;
  exists: boolean;
  size_mb?: number;
  duration_seconds?: number;
}

// ============================================================
// Metadata Types
// ============================================================

export interface YouTubeMetadata {
  id: number;
  project_id: number;
  language: string;
  title: string | null;
  description: string | null;
  tags: string[] | null;
  thumbnail_prompt: string | null;
  thumbnail_uri: string | null;
  thumbnail_generated: boolean;
  avatar_hint: string | null;
  avatar_uri: string | null;
  youtube_video_id: string | null;
  published_at: string | null;
  publish_status: "draft" | "scheduled" | "published" | "failed";
  scheduled_at: string | null;
  created_at: string;
  updated_at: string | null;
}

export interface MetadataListResponse {
  metadata: YouTubeMetadata[];
  project_id: number;
  total: number;
}

export interface MetadataGenerateResponse {
  success: boolean;
  message: string;
  metadata: YouTubeMetadata | null;
  note: string | null;
}

export interface ThumbnailGenerateResponse {
  success: boolean;
  message: string;
  thumbnail_uri: string | null;
  job_id: number | null;
  note: string | null;
}

// ============================================================
// Image Generation Types
// ============================================================

export interface ImageGenerateResponse {
  message: string;
  status: string;
  job_id: number | null;
  scene_indices: number[] | null;
  note: string | null;
}

// ============================================================
// Audio Generation Types
// ============================================================

export interface AudioGenerateResponse {
  success: boolean;
  message: string;
  job_id: number | null;
  scene_indices: number[] | null;
  note: string | null;
}

// ============================================================
// Admin Types
// ============================================================

export interface User {
  id: number;
  email: string;
  display_name: string | null;
  is_active: boolean;
  is_superadmin: boolean;
  created_at: string;
  updated_at: string | null;
}

export interface UserChannel {
  channel_id: number;
  channel_name: string;
  role: "viewer" | "editor" | "admin";
}

export interface UserWithChannels extends User {
  channels: UserChannel[];
}

export interface ChannelWithMembers {
  id: number;
  name: string;
  description: string | null;
  language: string;
  created_at: string;
  members: {
    user_id: number;
    email: string;
    display_name: string | null;
    role: string;
  }[];
}

/**
 * Fetch all projects with optional filters
 */
export async function getProjects(
  params?: {
    channel?: string;
    status?: string;
    search?: string;
    page?: number;
    page_size?: number;
  }
): Promise<ProjectList> {
  const searchParams = new URLSearchParams();

  if (params?.channel) searchParams.set("channel", params.channel);
  if (params?.status) searchParams.set("status", params.status);
  if (params?.search) searchParams.set("search", params.search);
  if (params?.page) searchParams.set("page", params.page.toString());
  if (params?.page_size) searchParams.set("page_size", params.page_size.toString());

  const url = `${API_BASE_URL}/api/projects?${searchParams}`;
  const headers = getAuthHeaders();

  const response = await fetch(url, { headers });

  if (!response.ok) {
    throw new Error(`Failed to fetch projects: ${response.statusText}`);
  }

  return response.json();
}

/**
 * Get a single project by ID
 */
export async function getProject(projectId: string): Promise<Project> {
  const headers = getAuthHeaders();

  const response = await fetch(`${API_BASE_URL}/api/projects/${projectId}`, { headers });

  if (!response.ok) {
    throw new Error(`Failed to fetch project: ${response.statusText}`);
  }

  return response.json();
}

/**
 * Create a new project
 */
export async function createProject(
  data: {
    channel_id: number;
    title: string;
    description?: string;
    character_key?: string;
    source_language: string;
    config_imagen?: ImagenConfig;
    config_tts?: TTSConfig;
    config_llm?: LLMConfig;
    config_video?: VideoConfig;
  }
): Promise<Project> {
  const headers = getAuthHeaders({
    "Content-Type": "application/json",
  });

  const response = await fetch(`${API_BASE_URL}/api/projects`, {
    method: "POST",
    headers,
    body: JSON.stringify(data),
  });

  if (!response.ok) {
    const error = await response.json();
    throw new Error(error.detail || "Failed to create project");
  }

  return response.json();
}

/**
 * Update an existing project
 */
export async function updateProject(
  projectId: string,
  data: {
    title?: string;
    description?: string;
    status?: "draft" | "in_progress" | "ready" | "published" | "archived";
    progress?: number;
    character_key?: string;
    config_imagen?: ImagenConfig | null;
    config_tts?: TTSConfig | null;
    config_llm?: LLMConfig | null;
    config_video?: VideoConfig | null;
    config_subtitle?: SubtitleConfig | null;
    audio_path?: string | null;
    resource_zip_path?: string | null;
    completed_steps?: string[];
    pending_steps?: string[];
    scene_count?: number;
    total_duration_ms?: number | null;
  }
): Promise<Project> {
  const headers = getAuthHeaders({
    "Content-Type": "application/json",
  });

  const response = await fetch(`${API_BASE_URL}/api/projects/${projectId}`, {
    method: "PUT",
    headers,
    body: JSON.stringify(data),
  });

  if (!response.ok) {
    const error = await response.json();
    throw new Error(error.detail || "Failed to update project");
  }

  return response.json();
}

/**
 * Delete a project (soft delete)
 */
export async function deleteProject(projectId: string): Promise<void> {
  const headers = getAuthHeaders();

  const response = await fetch(`${API_BASE_URL}/api/projects/${projectId}`, {
    method: "DELETE",
    headers,
  });

  if (!response.ok) {
    const error = await response.json();
    throw new Error(error.detail || "Failed to delete project");
  }
}

/**
 * Fetch all channels
 */
export async function getChannels(): Promise<{ channels: Channel[] }> {
  const headers = getAuthHeaders();

  const response = await fetch(`${API_BASE_URL}/api/channels`, { headers });

  if (!response.ok) {
    throw new Error(`Failed to fetch channels: ${response.statusText}`);
  }

  return response.json();
}

/**
 * Fetch a single channel by ID
 */
export async function getChannel(channelId: number): Promise<Channel> {
  const headers = getAuthHeaders();

  const response = await fetch(`${API_BASE_URL}/api/channels/${channelId}`, { headers });

  if (!response.ok) {
    throw new Error(`Failed to fetch channel: ${response.statusText}`);
  }

  return response.json();
}

/**
 * Format date for display
 */
export function formatDate(dateString: string): string {
  const date = new Date(dateString);
  const now = new Date();
  const diffMs = now.getTime() - date.getTime();
  const diffMins = Math.floor(diffMs / 60000);
  const diffHours = Math.floor(diffMs / 3600000);
  const diffDays = Math.floor(diffMs / 86400000);

  if (diffMins < 1) return "just now";
  if (diffMins < 60) return `${diffMins} minutes ago`;
  if (diffHours < 24) return `${diffHours} hours ago`;
  if (diffDays < 7) return `${diffDays} days ago`;

  return date.toLocaleDateString();
}

/**
 * Get status badge color
 */
export function getStatusColor(
  status: string
): "gray" | "blue" | "green" | "orange" {
  switch (status) {
    case "draft":
      return "gray";
    case "in_progress":
      return "blue";
    case "ready":
      return "green";
    case "archived":
      return "orange";
    default:
      return "gray";
  }
}

/**
 * Get scenes for a project
 */
export async function getScenes(projectId: string, language?: string): Promise<ScenesData> {
  const headers = getAuthHeaders();
  const url = language
    ? `${API_BASE_URL}/api/projects/${projectId}/scenes?lang=${encodeURIComponent(language)}`
    : `${API_BASE_URL}/api/projects/${projectId}/scenes`;

  const response = await fetch(url, { headers });

  if (!response.ok) {
    throw new Error(`Failed to fetch scenes: ${response.statusText}`);
  }

  return response.json();
}

/**
 * Update scenes for a project
 */
export async function updateScenes(projectId: string, data: ScenesData): Promise<{ message: string; count: number }> {
  const headers = getAuthHeaders({
    "Content-Type": "application/json",
  });

  const response = await fetch(`${API_BASE_URL}/api/projects/${projectId}/scenes`, {
    method: "PUT",
    headers,
    body: JSON.stringify(data),
  });

  if (!response.ok) {
    const error = await response.json();
    throw new Error(error.detail || "Failed to update scenes");
  }

  return response.json();
}

/**
 * Update a scene translation (scene_description, vocab, emotion, etc.)
 */
export async function updateSceneTranslation(
  projectId: string,
  sceneIndex: number,
  language: string,
  data: { scene_description?: string; vocab?: string[]; emotion?: string }
): Promise<void> {
  const headers = getAuthHeaders({
    "Content-Type": "application/json",
  });

  const response = await fetch(
    `${API_BASE_URL}/api/projects/${projectId}/scenes/${sceneIndex}/translations/${language}`,
    {
      method: "PUT",
      headers,
      body: JSON.stringify(data),
    }
  );

  if (!response.ok) {
    const error = await response.json();
    throw new Error(error.detail || "Failed to update scene translation");
  }
}

/**
 * Generate scenes from script using AI (synchronous - returns all at once)
 */
// SSE Event Types for scene generation streaming
export interface SSEStartEvent {
  type: "start";
  total_chunks: number;
  message: string;
}

export interface SSEProgressEvent {
  type: "progress";
  chunk: number;
  total_chunks: number;
  scenes_in_chunk: number;
  message: string;
}

export interface SSECompletedEvent {
  type: "completed";
  count: number;
  message: string;
}

export interface SSEErrorEvent {
  type: "error";
  message: string;
}

export type SSEEvent = SSEStartEvent | SSEProgressEvent | SSECompletedEvent | SSEErrorEvent;

/**
 * Generate scenes from script using AI with SSE streaming for progress updates.
 *
 * Uses Server-Sent Events to provide real-time progress as each chunk is processed.
 *
 * @param projectId - The project ID
 * @param callbacks - Event callbacks for start, progress, complete, and error events
 * @returns AbortController to cancel the stream if needed
 *
 * @example
 * const controller = generateScenesStream(projectId, {
 *   onStart: (data) => console.log(`Processing ${data.total_chunks} chunks`),
 *   onProgress: (data) => setProgress(data.chunk / data.total_chunks * 100),
 *   onComplete: (data) => console.log(`Generated ${data.count} scenes`),
 *   onError: (error) => console.error(error.message),
 * });
 *
 * // To cancel:
 * controller.abort();
 */
export function generateScenesStream(
  projectId: string,
  callbacks: {
    onStart?: (data: SSEStartEvent) => void;
    onProgress?: (data: SSEProgressEvent) => void;
    onComplete?: (data: SSECompletedEvent) => void;
    onError?: (error: SSEErrorEvent | Error) => void;
  }
): AbortController {
  const controller = new AbortController();

  // Dynamic import to avoid SSR issues
  import("@microsoft/fetch-event-source").then(({ fetchEventSource }) => {
    const token = getStoredToken();

    fetchEventSource(`${API_BASE_URL}/api/projects/${projectId}/scenes/generate/stream`, {
      method: "POST",
      headers: {
        "Authorization": token ? `Bearer ${token}` : "",
        "Content-Type": "application/json",
      },
      signal: controller.signal,
      onmessage(event) {
        if (!event.data) return;

        try {
          const data = JSON.parse(event.data) as SSEEvent;

          switch (data.type) {
            case "start":
              callbacks.onStart?.(data);
              break;
            case "progress":
              callbacks.onProgress?.(data);
              break;
            case "completed":
              callbacks.onComplete?.(data);
              break;
            case "error":
              callbacks.onError?.(data);
              break;
          }
        } catch (e) {
          console.error("Failed to parse SSE event:", e);
        }
      },
      onerror(err) {
        callbacks.onError?.(err instanceof Error ? err : new Error("SSE connection failed"));
        throw err; // Rethrow to stop retrying
      },
      openWhenHidden: true, // Keep connection open when tab is hidden
    });
  }).catch((err) => {
    callbacks.onError?.(err instanceof Error ? err : new Error("Failed to load SSE library"));
  });

  return controller;
}

/**
 * Image generation SSE event types
 */
export interface ImageSSEStartEvent {
  type: "start";
  total_images: number;
  message: string;
}

export interface ImageSSEProgressEvent {
  type: "progress";
  current: number;
  total: number;
  scene_index: number;
  message: string;
}

export interface ImageSSEImageCompleteEvent {
  type: "image_complete";
  scene_index: number;
  image_uri: string;
  current: number;
  total: number;
}

export interface ImageSSECompletedEvent {
  type: "completed";
  count: number;
  total: number;
  message: string;
}

export interface ImageSSEErrorEvent {
  type: "error";
  scene_index?: number;
  message: string;
}

export type ImageSSEEvent =
  | ImageSSEStartEvent
  | ImageSSEProgressEvent
  | ImageSSEImageCompleteEvent
  | ImageSSECompletedEvent
  | ImageSSEErrorEvent;

/**
 * Generate images for scenes using AI with SSE streaming for progress updates.
 *
 * Uses Server-Sent Events to provide real-time progress as each image is generated.
 *
 * @param projectId - The project ID
 * @param sceneIndices - Optional array of scene indices to generate images for (null = all scenes)
 * @param callbacks - Event callbacks for start, progress, image_complete, complete, and error events
 * @returns AbortController to cancel the stream if needed
 *
 * @example
 * const controller = generateImagesStream(projectId, null, {
 *   onStart: (data) => console.log(`Generating ${data.total_images} images`),
 *   onProgress: (data) => setProgress(data.current / data.total * 100),
 *   onImageComplete: (data) => console.log(`Image ${data.scene_index} done`),
 *   onComplete: (data) => console.log(`Generated ${data.count}/${data.total} images`),
 *   onError: (error) => console.error(error.message),
 * });
 *
 * // To cancel:
 * controller.abort();
 */
export function generateImagesStream(
  projectId: string,
  sceneIndices: number[] | null,
  callbacks: {
    onStart?: (data: ImageSSEStartEvent) => void;
    onProgress?: (data: ImageSSEProgressEvent) => void;
    onImageComplete?: (data: ImageSSEImageCompleteEvent) => void;
    onComplete?: (data: ImageSSECompletedEvent) => void;
    onError?: (error: ImageSSEErrorEvent | Error) => void;
  }
): AbortController {
  const controller = new AbortController();

  // Dynamic import to avoid SSR issues
  import("@microsoft/fetch-event-source").then(({ fetchEventSource }) => {
    const token = getStoredToken();

    fetchEventSource(`${API_BASE_URL}/api/projects/${projectId}/images/generate/stream`, {
      method: "POST",
      headers: {
        "Authorization": token ? `Bearer ${token}` : "",
        "Content-Type": "application/json",
      },
      body: sceneIndices ? JSON.stringify({ scene_indices: sceneIndices }) : undefined,
      signal: controller.signal,
      onmessage(event) {
        if (!event.data) return;

        try {
          const data = JSON.parse(event.data) as ImageSSEEvent;

          switch (data.type) {
            case "start":
              callbacks.onStart?.(data);
              break;
            case "progress":
              callbacks.onProgress?.(data);
              break;
            case "image_complete":
              callbacks.onImageComplete?.(data);
              break;
            case "completed":
              callbacks.onComplete?.(data);
              break;
            case "error":
              callbacks.onError?.(data);
              break;
          }
        } catch (e) {
          console.error("Failed to parse SSE event:", e);
        }
      },
      onerror(err) {
        callbacks.onError?.(err instanceof Error ? err : new Error("SSE connection failed"));
        throw err; // Rethrow to stop retrying
      },
      openWhenHidden: true, // Keep connection open when tab is hidden
    });
  }).catch((err) => {
    callbacks.onError?.(err instanceof Error ? err : new Error("Failed to load SSE library"));
  });

  return controller;
}


/**
 * Get images for a project
 */
export async function getImages(projectId: string): Promise<ImagesData> {
  const headers = getAuthHeaders();

  const response = await fetch(`${API_BASE_URL}/api/projects/${projectId}/images`, { headers });

  if (!response.ok) {
    throw new Error(`Failed to fetch images: ${response.statusText}`);
  }

  return response.json();
}

/**
 * Generate images for a project
 */
export async function generateImages(projectId: string, sceneIndices?: number[]): Promise<{ message: string; job_id?: string }> {
  const headers = getAuthHeaders({
    "Content-Type": "application/json",
  });

  const response = await fetch(`${API_BASE_URL}/api/projects/${projectId}/images/generate`, {
    method: "POST",
    headers,
    body: JSON.stringify({ scene_indices: sceneIndices }),
  });

  if (!response.ok) {
    const error = await response.json();
    throw new Error(error.detail || "Failed to generate images");
  }

  return response.json();
}

/**
 * Get audio info for a project
 */
export async function getAudioInfo(projectId: string): Promise<AudioInfo> {
  const headers = getAuthHeaders();

  const response = await fetch(`${API_BASE_URL}/api/projects/${projectId}/audio`, { headers });

  if (!response.ok) {
    throw new Error(`Failed to fetch audio info: ${response.statusText}`);
  }

  return response.json();
}

/**
 * Upload audio file for a project
 */
export async function uploadAudio(projectId: string, file: File): Promise<{ message: string; filename: string; size_mb: number }> {
  const formData = new FormData();
  formData.append("file", file);

  const headers = getAuthHeaders();

  const response = await fetch(`${API_BASE_URL}/api/projects/${projectId}/audio/upload`, {
    method: "POST",
    headers,
    body: formData,
  });

  if (!response.ok) {
    const error = await response.json();
    throw new Error(error.detail || "Failed to upload audio");
  }

  return response.json();
}

/**
 * Delete audio file for a project
 */
export async function deleteAudio(projectId: string): Promise<{ message: string }> {
  const headers = getAuthHeaders();

  const response = await fetch(`${API_BASE_URL}/api/projects/${projectId}/audio`, {
    method: "DELETE",
    headers,
  });

  if (!response.ok) {
    const error = await response.json();
    throw new Error(error.detail || "Failed to delete audio");
  }

  return response.json();
}

// ============================================================
// Metadata API Functions
// ============================================================

/**
 * Get all metadata for a project (by language)
 */
export async function getMetadataList(projectId: string, token?: string): Promise<MetadataListResponse> {
  const headers: HeadersInit = {};
  if (token) {
    headers["Authorization"] = `Bearer ${token}`;
  }

  const response = await fetch(`${API_BASE_URL}/api/projects/${projectId}/metadata`, {
    headers,
  });

  if (!response.ok) {
    throw new Error(`Failed to fetch metadata: ${response.statusText}`);
  }

  return response.json();
}

/**
 * Get metadata for a specific language
 */
export async function getMetadata(projectId: string, language: string, token?: string): Promise<YouTubeMetadata> {
  const headers: HeadersInit = {};
  if (token) {
    headers["Authorization"] = `Bearer ${token}`;
  }

  const response = await fetch(`${API_BASE_URL}/api/projects/${projectId}/metadata/${language}`, {
    headers,
  });

  if (!response.ok) {
    if (response.status === 404) {
      throw new Error(`Metadata not found for language '${language}'`);
    }
    throw new Error(`Failed to fetch metadata: ${response.statusText}`);
  }

  return response.json();
}

/**
 * Create metadata for a language
 */
export async function createMetadata(
  projectId: string,
  data: {
    language?: string;
    title?: string;
    description?: string;
    tags?: string[];
    thumbnail_prompt?: string;
    avatar_hint?: string;
  },
  token?: string
): Promise<YouTubeMetadata> {
  const headers: HeadersInit = {
    "Content-Type": "application/json",
  };
  if (token) {
    headers["Authorization"] = `Bearer ${token}`;
  }

  const response = await fetch(`${API_BASE_URL}/api/projects/${projectId}/metadata`, {
    method: "POST",
    headers,
    body: JSON.stringify(data),
  });

  if (!response.ok) {
    const error = await response.json();
    throw new Error(error.detail || "Failed to create metadata");
  }

  return response.json();
}

/**
 * Update metadata for a language
 */
export async function updateMetadata(
  projectId: string,
  language: string,
  data: {
    title?: string;
    description?: string;
    tags?: string[];
    thumbnail_prompt?: string;
    thumbnail_uri?: string;
    thumbnail_generated?: boolean;
    avatar_hint?: string;
    avatar_uri?: string;
    youtube_video_id?: string;
    publish_status?: "draft" | "scheduled" | "published" | "failed";
    scheduled_at?: string;
  },
  token?: string
): Promise<YouTubeMetadata> {
  const headers: HeadersInit = {
    "Content-Type": "application/json",
  };
  if (token) {
    headers["Authorization"] = `Bearer ${token}`;
  }

  const response = await fetch(`${API_BASE_URL}/api/projects/${projectId}/metadata/${language}`, {
    method: "PUT",
    headers,
    body: JSON.stringify(data),
  });

  if (!response.ok) {
    const error = await response.json();
    throw new Error(error.detail || "Failed to update metadata");
  }

  return response.json();
}

/**
 * Delete metadata for a language
 */
export async function deleteMetadata(projectId: string, language: string, token?: string): Promise<void> {
  const headers: HeadersInit = {};
  if (token) {
    headers["Authorization"] = `Bearer ${token}`;
  }

  const response = await fetch(`${API_BASE_URL}/api/projects/${projectId}/metadata/${language}`, {
    method: "DELETE",
    headers,
  });

  if (!response.ok) {
    const error = await response.json();
    throw new Error(error.detail || "Failed to delete metadata");
  }
}

/**
 * Generate metadata using LLM
 */
export async function generateMetadata(
  projectId: string,
  options?: {
    language?: string;
    source_language?: string;
  },
  token?: string
): Promise<MetadataGenerateResponse> {
  const headers: HeadersInit = {
    "Content-Type": "application/json",
  };
  if (token) {
    headers["Authorization"] = `Bearer ${token}`;
  }

  const response = await fetch(`${API_BASE_URL}/api/projects/${projectId}/metadata/generate`, {
    method: "POST",
    headers,
    body: JSON.stringify(options || {}),
  });

  if (!response.ok) {
    const error = await response.json();
    throw new Error(error.detail || "Failed to generate metadata");
  }

  return response.json();
}

/**
 * Generate thumbnail image
 */
export async function generateThumbnail(
  projectId: string,
  language: string,
  prompt?: string,
  token?: string
): Promise<ThumbnailGenerateResponse> {
  const headers: HeadersInit = {
    "Content-Type": "application/json",
  };
  if (token) {
    headers["Authorization"] = `Bearer ${token}`;
  }

  const response = await fetch(`${API_BASE_URL}/api/projects/${projectId}/metadata/${language}/thumbnail/generate`, {
    method: "POST",
    headers,
    body: JSON.stringify({ prompt }),
  });

  if (!response.ok) {
    const error = await response.json();
    throw new Error(error.detail || "Failed to generate thumbnail");
  }

  return response.json();
}

// ============================================================
// Enhanced Image API Functions
// ============================================================

/**
 * Regenerate a single image with SSE streaming
 */
export function regenerateImageStream(
  projectId: string,
  sceneIndex: number,
  callbacks: {
    onStart?: (data: ImageSSEStartEvent) => void;
    onProgress?: (data: ImageSSEProgressEvent) => void;
    onImageComplete?: (data: ImageSSEImageCompleteEvent) => void;
    onComplete?: (data: ImageSSECompletedEvent) => void;
    onError?: (error: ImageSSEErrorEvent | Error) => void;
  },
  prompt?: string,
): AbortController {
  const controller = new AbortController();

  import("@microsoft/fetch-event-source").then(({ fetchEventSource }) => {
    const token = getStoredToken();

    fetchEventSource(`${API_BASE_URL}/api/projects/${projectId}/images/${sceneIndex}/regenerate`, {
      method: "POST",
      headers: {
        "Authorization": token ? `Bearer ${token}` : "",
        "Content-Type": "application/json",
      },
      body: prompt ? JSON.stringify({ prompt }) : undefined,
      signal: controller.signal,
      onmessage(event) {
        if (!event.data) return;

        try {
          const data = JSON.parse(event.data) as ImageSSEEvent;

          switch (data.type) {
            case "start":
              callbacks.onStart?.(data);
              break;
            case "progress":
              callbacks.onProgress?.(data);
              break;
            case "image_complete":
              callbacks.onImageComplete?.(data);
              break;
            case "completed":
              callbacks.onComplete?.(data);
              break;
            case "error":
              callbacks.onError?.(data);
              break;
          }
        } catch (e) {
          console.error("Failed to parse SSE event:", e);
        }
      },
      onerror(err) {
        callbacks.onError?.(err instanceof Error ? err : new Error("SSE connection failed"));
        throw err;
      },
      openWhenHidden: true,
    });
  }).catch((err) => {
    callbacks.onError?.(err instanceof Error ? err : new Error("Failed to load SSE library"));
  });

  return controller;
}

/**
 * Update image info (prompt, URI, etc.)
 */
export async function updateImage(
  projectId: string,
  sceneIndex: number,
  data: {
    image_uri?: string;
    image_seed?: number;
    image_generated?: boolean;
    image_prompt?: string;
  },
  token?: string
): Promise<ImageInfo> {
  const headers: HeadersInit = {
    "Content-Type": "application/json",
  };
  if (token) {
    headers["Authorization"] = `Bearer ${token}`;
  }

  const params = new URLSearchParams();
  if (data.image_uri !== undefined) params.set("image_uri", data.image_uri);
  if (data.image_seed !== undefined) params.set("image_seed", data.image_seed.toString());
  if (data.image_generated !== undefined) params.set("image_generated", data.image_generated.toString());
  if (data.image_prompt !== undefined) params.set("image_prompt", data.image_prompt);

  const response = await fetch(`${API_BASE_URL}/api/projects/${projectId}/images/${sceneIndex}?${params}`, {
    method: "PUT",
    headers,
  });

  if (!response.ok) {
    const error = await response.json();
    throw new Error(error.detail || "Failed to update image");
  }

  return response.json();
}

// ============================================================
// Image Version Comparison API Functions
// ============================================================

/**
 * Generate a new image version for comparison.
 *
 * Returns base64-encoded image data. Does NOT persist to database.
 * Frontend stores versions temporarily for comparison.
 */
export async function generateImageVersion(
  projectId: string,
  sceneIndex: number,
  request: GenerateVersionRequest = {}
): Promise<GenerateVersionResponse> {
  const headers = getAuthHeaders({
    "Content-Type": "application/json",
  });

  const response = await fetch(
    `${API_BASE_URL}/api/projects/${projectId}/images/${sceneIndex}/generate-version`,
    {
      method: "POST",
      headers,
      body: JSON.stringify(request),
    }
  );

  if (!response.ok) {
    const error = await response.json();
    return {
      success: false,
      version: null,
      error: error.detail || "Failed to generate image version",
    };
  }

  return response.json();
}

/**
 * Save a selected image version as the canonical image.
 *
 * This persists the image to filesystem and updates the database.
 * Used after comparing multiple versions to save the preferred one.
 */
export async function saveImageVersion(
  projectId: string,
  sceneIndex: number,
  request: SaveImageRequest
): Promise<ImageInfo> {
  const headers = getAuthHeaders({
    "Content-Type": "application/json",
  });

  const response = await fetch(
    `${API_BASE_URL}/api/projects/${projectId}/images/${sceneIndex}/save`,
    {
      method: "POST",
      headers,
      body: JSON.stringify(request),
    }
  );

  if (!response.ok) {
    const error = await response.json();
    throw new Error(error.detail || "Failed to save image version");
  }

  return response.json();
}

// ============================================================
// Config API Functions
// ============================================================

/**
 * TTS provider info from system config
 */
export interface TTSProviderInfo {
  label: string;
  models: string[];
  voices?: { id: string; name: string; language: string }[];
}

/**
 * TTS supported options from system config
 */
export interface TTSSupportedOptions {
  providers: Record<string, TTSProviderInfo>;
}

/**
 * Supported language info
 */
export interface SupportedLanguage {
  code: string;
  label: string;
}

/**
 * Get TTS supported options from system config
 */
export async function getTTSSupportedOptions(): Promise<TTSSupportedOptions> {
  const response = await fetch(
    `${API_BASE_URL}/api/config/supported-options?config_type=tts`,
    { headers: getAuthHeaders() }
  );
  if (!response.ok) {
    throw new Error("Failed to fetch TTS options");
  }
  const data = await response.json();
  return data.tts || { providers: {} };
}

/**
 * Get supported languages from system config
 */
export async function getSupportedLanguages(): Promise<SupportedLanguage[]> {
  const response = await fetch(
    `${API_BASE_URL}/api/config/supported-languages`,
    { headers: getAuthHeaders() }
  );
  if (!response.ok) {
    throw new Error(`Failed to fetch supported languages: ${response.statusText}`);
  }
  return response.json();
}

/**
 * Model info structure for Imagen
 */
export interface ImagenModelInfo {
  tier: number;
  label: string;
  endpoint: string;
  parameters: Record<string, unknown>;
}

/**
 * Provider info structure for Imagen
 */
export interface ImagenProviderInfo {
  label: string;
  models: Record<string, ImagenModelInfo>;
}

/**
 * Imagen supported options from system config
 */
export interface ImagenSupportedOptions {
  providers: Record<string, ImagenProviderInfo>;
}

/**
 * Get Imagen supported options from system config
 */
export async function getImagenSupportedOptions(): Promise<ImagenSupportedOptions> {
  const response = await fetch(
    `${API_BASE_URL}/api/config/supported-options?config_type=imagen`,
    { headers: getAuthHeaders() }
  );
  if (!response.ok) {
    throw new Error("Failed to fetch Imagen options");
  }
  const data = await response.json();
  return data.imagen || { providers: {} };
}

/**
 * Provider info structure for LLM
 */
export interface LLMProviderInfo {
  label: string;
  models: string[];
}

/**
 * LLM supported options from system config
 */
export interface LLMSupportedOptions {
  providers: Record<string, LLMProviderInfo>;
}

/**
 * Get LLM supported options from system config
 */
export async function getLLMSupportedOptions(): Promise<LLMSupportedOptions> {
  const response = await fetch(
    `${API_BASE_URL}/api/config/supported-options?config_type=llm`,
    { headers: getAuthHeaders() }
  );
  if (!response.ok) {
    throw new Error("Failed to fetch LLM options");
  }
  const data = await response.json();
  return data.llm || { providers: {} };
}

// ============================================================
// Enhanced Audio API Functions
// ============================================================

/**
 * Audio configuration with optional metadata showing source hierarchy
 */
export interface AudioConfigMetadata {
  source: "system" | "channel" | "project";
  value: any;
}

export interface AudioConfigWithMetadata {
  provider?: string;
  voice_id?: string;
  language?: string;
  speaking_rate?: number;
  stability?: number;
  similarity?: number;
  style?: number;
  pitch?: number;
  _metadata?: Record<string, AudioConfigMetadata>;
}

/**
 * Get effective TTS configuration for a project
 */
export async function getProjectAudioConfig(
  projectId: string,
  includeMetadata: boolean = false
): Promise<AudioConfigWithMetadata> {
  const url = `${API_BASE_URL}/api/projects/${projectId}/audio/config?include_metadata=${includeMetadata}`;
  const response = await fetch(url, {
    headers: getAuthHeaders(),
  });

  if (!response.ok) {
    throw new Error(`Failed to fetch audio config: ${response.statusText}`);
  }

  return response.json();
}

/**
 * Update project-level TTS configuration
 */
export async function updateProjectAudioConfig(
  projectId: string,
  configUpdate: Record<string, any>
): Promise<AudioConfigWithMetadata> {
  const url = `${API_BASE_URL}/api/projects/${projectId}/audio/config`;
  const response = await fetch(url, {
    method: "POST",
    headers: {
      ...getAuthHeaders(),
      "Content-Type": "application/json",
    },
    body: JSON.stringify(configUpdate),
  });

  if (!response.ok) {
    throw new Error(`Failed to update audio config: ${response.statusText}`);
  }

  return response.json();
}

/**
 * Reset TTS configuration to defaults
 */
export async function resetProjectAudioConfig(
  projectId: string,
  level: "channel" | "system" = "channel"
): Promise<AudioConfigWithMetadata> {
  const url = `${API_BASE_URL}/api/projects/${projectId}/audio/config/reset?level=${level}`;
  const response = await fetch(url, {
    method: "POST",
    headers: getAuthHeaders(),
  });

  if (!response.ok) {
    throw new Error(`Failed to reset audio config: ${response.statusText}`);
  }

  return response.json();
}

/**
 * Scene audio info returned from API
 */
export interface SceneAudioInfo {
  scene_index: number;
  audio_uri: string | null;
  audio_duration_ms: number | null;
  audio_generated: boolean;
  voice_over: string | null;
  emotion: string | null;
  text: string | null;
  pause_after: number;
}

/**
 * Generate audio using TTS
 */
export async function generateAudio(
  projectId: string,
  options?: {
    scene_indices?: number[];
    language?: string;
  },
  token?: string
): Promise<AudioGenerateResponse> {
  const headers: HeadersInit = {
    "Content-Type": "application/json",
  };
  if (token) {
    headers["Authorization"] = `Bearer ${token}`;
  }

  const response = await fetch(`${API_BASE_URL}/api/projects/${projectId}/audio/generate`, {
    method: "POST",
    headers,
    body: JSON.stringify(options || {}),
  });

  if (!response.ok) {
    const error = await response.json();
    throw new Error(error.detail || "Failed to generate audio");
  }

  return response.json();
}

/**
 * Get scene audio list for a project
 */
export async function getSceneAudioList(
  projectId: string,
  language?: string
): Promise<SceneAudioInfo[]> {
  const url = language
    ? `${API_BASE_URL}/api/projects/${projectId}/audio/scenes?language=${language}`
    : `${API_BASE_URL}/api/projects/${projectId}/audio/scenes`;

  const response = await fetch(url, { headers: getAuthHeaders() });
  if (!response.ok) {
    const error = await response.json();
    throw new Error(error.detail || "Failed to fetch scene audio list");
  }
  return response.json();
}

/**
 * Update voiceover text for a scene
 */
export async function updateSceneVoiceOver(
  projectId: string,
  sceneIndex: number,
  voiceOver: string,
  language?: string
): Promise<SceneAudioInfo> {
  const response = await fetch(
    `${API_BASE_URL}/api/projects/${projectId}/scenes/${sceneIndex}`,
    {
      method: "PATCH",
      headers: { ...getAuthHeaders(), "Content-Type": "application/json" },
      body: JSON.stringify({ voice_over: voiceOver, ...(language && { language }) }),
    }
  );
  if (!response.ok) {
    const error = await response.json();
    throw new Error(error.detail || "Failed to update voice over");
  }
  return response.json();
}

/**
 * Update pause duration after a scene
 */
export async function updateScenePause(
  projectId: string,
  sceneIndex: number,
  pauseAfter: number
): Promise<SceneAudioInfo> {
  const response = await fetch(
    `${API_BASE_URL}/api/projects/${projectId}/scenes/${sceneIndex}`,
    {
      method: "PATCH",
      headers: { ...getAuthHeaders(), "Content-Type": "application/json" },
      body: JSON.stringify({ pause_after: pauseAfter }),
    }
  );
  if (!response.ok) {
    const error = await response.json();
    throw new Error(error.detail || "Failed to update pause");
  }
  return response.json();
}

/**
 * Update emotion tag for a scene
 */
export async function updateSceneEmotion(
  projectId: string,
  sceneIndex: number,
  emotion: string,
  language?: string
): Promise<SceneAudioInfo> {
  const response = await fetch(
    `${API_BASE_URL}/api/projects/${projectId}/scenes/${sceneIndex}`,
    {
      method: "PATCH",
      headers: { ...getAuthHeaders(), "Content-Type": "application/json" },
      body: JSON.stringify({ emotion, ...(language && { language }) }),
    }
  );
  if (!response.ok) {
    const error = await response.json();
    throw new Error(error.detail || "Failed to update emotion");
  }
  return response.json();
}

/**
 * Update default pause for all scenes
 */
export async function updateDefaultPause(
  projectId: string,
  pauseAfter: number
): Promise<{ message: string; operations: { pause_after: { updated_count: number; value: number } } }> {
  const response = await fetch(
    `${API_BASE_URL}/api/projects/${projectId}/scenes/batch`,
    {
      method: "PATCH",
      headers: { ...getAuthHeaders(), "Content-Type": "application/json" },
      body: JSON.stringify({ pause_after: pauseAfter }),
    }
  );
  if (!response.ok) {
    const error = await response.json();
    throw new Error(error.detail || "Failed to update default pause");
  }
  return response.json();
}

/**
 * SSE event handler type for audio generation
 */
export type AudioSSEEvent = {
  type: "start" | "progress" | "completed" | "error";
  scene_index?: number;
  percent?: number;
  message?: string;
  audio_uri?: string;
  duration_ms?: number;
  temp_uri?: string;
  original_uri?: string;
  is_regeneration?: boolean;
  current?: number;
  total?: number;
  count?: number; // Number of successfully generated scenes (for batch completion)
  audio_path?: string;
  total_duration_ms?: number;
  scene_count?: number;
  output_file?: string; // Output file path for batch generation
  total_scenes?: number; // Total scenes to generate (for batch start)
};

/**
 * Generate audio for a single scene with SSE streaming
 */
export function generateSceneAudioStream(
  projectId: string,
  sceneIndex: number,
  settings: {
    language: string;
    provider: string;
    voice_id?: string;
    speaking_rate: number;
  },
  onEvent: (event: AudioSSEEvent) => void
): () => void {
  const url = `${API_BASE_URL}/api/projects/${projectId}/scenes/${sceneIndex}/audio/generate`;
  const controller = new AbortController();

  fetch(url, {
    method: "POST",
    headers: { ...getAuthHeaders(), "Content-Type": "application/json" },
    body: JSON.stringify(settings),
    signal: controller.signal,
  })
    .then(async (response) => {
      if (!response.ok) {
        const error = await response.json();
        const message = parseApiError(error);
        onEvent({ type: "error", message });
        return;
      }

      const reader = response.body?.getReader();
      if (!reader) return;

      const decoder = new TextDecoder();
      let buffer = "";

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;

        buffer += decoder.decode(value, { stream: true });
        const lines = buffer.split("\n");
        buffer = lines.pop() || "";

        for (const line of lines) {
          if (line.startsWith("data: ")) {
            try {
              const data = JSON.parse(line.slice(6));
              onEvent(data);
            } catch {
              // Ignore parse errors
            }
          }
        }
      }
    })
    .catch((error) => {
      if (error.name !== "AbortError") {
        onEvent({ type: "error", message: error.message });
      }
    });

  return () => controller.abort();
}

/**
 * Regenerate audio for a scene with SSE streaming
 */
export function regenerateSceneAudioStream(
  projectId: string,
  sceneIndex: number,
  settings: {
    language: string;
    provider: string;
    voice_id?: string;
    speaking_rate: number;
  },
  onEvent: (event: AudioSSEEvent) => void
): () => void {
  const url = `${API_BASE_URL}/api/projects/${projectId}/scenes/${sceneIndex}/audio/regenerate`;
  const controller = new AbortController();

  fetch(url, {
    method: "POST",
    headers: { ...getAuthHeaders(), "Content-Type": "application/json" },
    body: JSON.stringify(settings),
    signal: controller.signal,
  })
    .then(async (response) => {
      if (!response.ok) {
        const error = await response.json();
        const message = parseApiError(error);
        onEvent({ type: "error", message });
        return;
      }

      const reader = response.body?.getReader();
      if (!reader) return;

      const decoder = new TextDecoder();
      let buffer = "";

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;

        buffer += decoder.decode(value, { stream: true });
        const lines = buffer.split("\n");
        buffer = lines.pop() || "";

        for (const line of lines) {
          if (line.startsWith("data: ")) {
            try {
              const data = JSON.parse(line.slice(6));
              onEvent(data);
            } catch {
              // Ignore parse errors
            }
          }
        }
      }
    })
    .catch((error) => {
      if (error.name !== "AbortError") {
        onEvent({ type: "error", message: error.message });
      }
    });

  return () => controller.abort();
}

/**
 * Generate audio for multiple scenes (batch) with SSE streaming
 *
 * @param projectId - Project ID
 * @param sceneIndices - Array of scene indices to generate (null = all scenes)
 * @param settings - TTS settings (language, provider, voice, rate)
 * @param onEvent - Callback for SSE events
 * @returns Cleanup function to abort the SSE connection
 */
export function generateAudioBatch(
  projectId: string,
  sceneIndices: number[] | null,
  settings: {
    language: string;
    provider: string;
    voice_id?: string;
    speaking_rate: number;
  },
  onEvent: (event: AudioSSEEvent) => void
): () => void {
  const url = `${API_BASE_URL}/api/projects/${projectId}/audio/generate`;
  const controller = new AbortController();

  fetch(url, {
    method: "POST",
    headers: { ...getAuthHeaders(), "Content-Type": "application/json" },
    body: JSON.stringify({
      scene_indices: sceneIndices,
      language: settings.language,
      provider: settings.provider,
      voice_id: settings.voice_id,
      speaking_rate: settings.speaking_rate,
    }),
    signal: controller.signal,
  })
    .then(async (response) => {
      if (!response.ok) {
        const error = await response.json();
        const message = parseApiError(error);
        onEvent({ type: "error", message });
        return;
      }

      const reader = response.body?.getReader();
      if (!reader) return;

      const decoder = new TextDecoder();
      let buffer = "";

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;

        buffer += decoder.decode(value, { stream: true });
        const lines = buffer.split("\n");
        buffer = lines.pop() || "";

        for (const line of lines) {
          if (line.startsWith("data: ")) {
            try {
              const data = JSON.parse(line.slice(6));
              onEvent(data);
            } catch {
              // Ignore parse errors
            }
          }
        }
      }
    })
    .catch((error) => {
      if (error.name !== "AbortError") {
        onEvent({ type: "error", message: error.message });
      }
    });

  return () => controller.abort();
}

/**
 * Confirm regenerated audio (replace original with temp)
 */
export async function confirmRegeneration(
  projectId: string,
  sceneIndex: number
): Promise<SceneAudioInfo> {
  const response = await fetch(
    `${API_BASE_URL}/api/projects/${projectId}/scenes/${sceneIndex}/audio/confirm`,
    {
      method: "POST",
      headers: getAuthHeaders(),
    }
  );
  if (!response.ok) {
    const error = await response.json();
    throw new Error(error.detail || "Failed to confirm regeneration");
  }
  return response.json();
}

/**
 * Cancel regeneration (keep original, delete temp)
 */
export async function cancelRegeneration(
  projectId: string,
  sceneIndex: number
): Promise<SceneAudioInfo> {
  const response = await fetch(
    `${API_BASE_URL}/api/projects/${projectId}/scenes/${sceneIndex}/audio/cancel`,
    {
      method: "POST",
      headers: getAuthHeaders(),
    }
  );
  if (!response.ok) {
    const error = await response.json();
    throw new Error(error.detail || "Failed to cancel regeneration");
  }
  return response.json();
}

/**
 * Combine all scene audio with SSE streaming
 */
export function combineAudioStream(
  projectId: string,
  language: string,
  onEvent: (event: AudioSSEEvent) => void
): () => void {
  const url = `${API_BASE_URL}/api/projects/${projectId}/audio/combine`;
  const controller = new AbortController();

  fetch(url, {
    method: "POST",
    headers: { ...getAuthHeaders(), "Content-Type": "application/json" },
    body: JSON.stringify({ language }),
    signal: controller.signal,
  })
    .then(async (response) => {
      if (!response.ok) {
        const error = await response.json();
        const message = parseApiError(error);
        onEvent({ type: "error", message });
        return;
      }

      const reader = response.body?.getReader();
      if (!reader) return;

      const decoder = new TextDecoder();
      let buffer = "";

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;

        buffer += decoder.decode(value, { stream: true });
        const lines = buffer.split("\n");
        buffer = lines.pop() || "";

        for (const line of lines) {
          if (line.startsWith("data: ")) {
            try {
              const data = JSON.parse(line.slice(6));
              onEvent(data);
            } catch {
              // Ignore parse errors
            }
          }
        }
      }
    })
    .catch((error) => {
      if (error.name !== "AbortError") {
        onEvent({ type: "error", message: error.message });
      }
    });

  return () => controller.abort();
}

// ============================================================
// Admin API Functions
// ============================================================

/**
 * Get all users (admin only)
 */
export async function getUsers(token: string): Promise<{ users: UserWithChannels[]; total: number }> {
  const response = await fetch(`${API_BASE_URL}/api/admin/users`, {
    headers: {
      Authorization: `Bearer ${token}`,
    },
  });

  if (!response.ok) {
    const error = await response.json();
    throw new Error(error.detail || "Failed to fetch users");
  }

  return response.json();
}

/**
 * Get a single user by ID (admin only)
 */
export async function getUser(userId: number, token: string): Promise<UserWithChannels> {
  const response = await fetch(`${API_BASE_URL}/api/admin/users/${userId}`, {
    headers: {
      Authorization: `Bearer ${token}`,
    },
  });

  if (!response.ok) {
    const error = await response.json();
    throw new Error(error.detail || "Failed to fetch user");
  }

  return response.json();
}

/**
 * Create a new user (admin only)
 */
export async function createUser(
  data: {
    email: string;
    password: string;
    display_name?: string;
    is_active?: boolean;
    is_superadmin?: boolean;
  },
  token: string
): Promise<User> {
  const response = await fetch(`${API_BASE_URL}/api/admin/users`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify(data),
  });

  if (!response.ok) {
    const error = await response.json();
    throw new Error(error.detail || "Failed to create user");
  }

  return response.json();
}

/**
 * Update a user (admin only)
 */
export async function updateUser(
  userId: number,
  data: {
    email?: string;
    display_name?: string;
    is_active?: boolean;
    is_superadmin?: boolean;
    password?: string;
  },
  token: string
): Promise<User> {
  const response = await fetch(`${API_BASE_URL}/api/admin/users/${userId}`, {
    method: "PUT",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify(data),
  });

  if (!response.ok) {
    const error = await response.json();
    throw new Error(error.detail || "Failed to update user");
  }

  return response.json();
}

/**
 * Delete a user (admin only)
 */
export async function deleteUser(userId: number, token: string): Promise<void> {
  const response = await fetch(`${API_BASE_URL}/api/admin/users/${userId}`, {
    method: "DELETE",
    headers: {
      Authorization: `Bearer ${token}`,
    },
  });

  if (!response.ok) {
    const error = await response.json();
    throw new Error(error.detail || "Failed to delete user");
  }
}

/**
 * Assign user to channel with role (admin only)
 */
export async function assignUserToChannel(
  userId: number,
  channelId: number,
  role: "viewer" | "editor" | "admin",
  token: string
): Promise<{ message: string }> {
  const response = await fetch(`${API_BASE_URL}/api/admin/users/${userId}/channels/${channelId}`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify({ role }),
  });

  if (!response.ok) {
    const error = await response.json();
    throw new Error(error.detail || "Failed to assign user to channel");
  }

  return response.json();
}

/**
 * Remove user from channel (admin only)
 */
export async function removeUserFromChannel(
  userId: number,
  channelId: number,
  token: string
): Promise<void> {
  const response = await fetch(`${API_BASE_URL}/api/admin/users/${userId}/channels/${channelId}`, {
    method: "DELETE",
    headers: {
      Authorization: `Bearer ${token}`,
    },
  });

  if (!response.ok) {
    const error = await response.json();
    throw new Error(error.detail || "Failed to remove user from channel");
  }
}

/**
 * Get all channels with members (admin only)
 */
export async function getChannelsAdmin(token: string): Promise<{ channels: ChannelWithMembers[]; total: number }> {
  const response = await fetch(`${API_BASE_URL}/api/admin/channels`, {
    headers: {
      Authorization: `Bearer ${token}`,
    },
  });

  if (!response.ok) {
    const error = await response.json();
    throw new Error(error.detail || "Failed to fetch channels");
  }

  return response.json();
}

/**
 * Create a new channel (admin only)
 */
export async function createChannel(
  data: {
    name: string;
    description?: string;
    language?: string;
  },
  token: string
): Promise<ChannelWithMembers> {
  const response = await fetch(`${API_BASE_URL}/api/admin/channels`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify(data),
  });

  if (!response.ok) {
    const error = await response.json();
    throw new Error(error.detail || "Failed to create channel");
  }

  return response.json();
}

/**
 * Update a channel (admin only)
 */
export async function updateChannel(
  channelId: number,
  data: {
    name?: string;
    description?: string;
    language?: string;
  },
  token: string
): Promise<ChannelWithMembers> {
  const response = await fetch(`${API_BASE_URL}/api/admin/channels/${channelId}`, {
    method: "PUT",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify(data),
  });

  if (!response.ok) {
    const error = await response.json();
    throw new Error(error.detail || "Failed to update channel");
  }

  return response.json();
}

/**
 * Delete a channel (admin only)
 */
export async function deleteChannel(channelId: number, token: string): Promise<void> {
  const response = await fetch(`${API_BASE_URL}/api/admin/channels/${channelId}`, {
    method: "DELETE",
    headers: {
      Authorization: `Bearer ${token}`,
    },
  });

  if (!response.ok) {
    const error = await response.json();
    throw new Error(error.detail || "Failed to delete channel");
  }
}

// ============================================================
// Voiceover Script Download
// ============================================================

/**
 * Extract filename from Content-Disposition header.
 * Falls back to default filename if header is missing or malformed.
 *
 * @param contentDisposition - The Content-Disposition header value
 * @returns Extracted filename or fallback default
 */
export function extractFilenameFromHeader(
  contentDisposition: string | null
): string {
  const FALLBACK_FILENAME = "voiceover_script.txt";

  if (!contentDisposition) {
    return FALLBACK_FILENAME;
  }

  const filenamePart = contentDisposition.split("filename=")?.[1];

  if (!filenamePart) {
    return FALLBACK_FILENAME;
  }

  const filename = filenamePart.replaceAll('"', '').trim();

  return filename || FALLBACK_FILENAME;
}

/**
 * Download voiceover script as a text file.
 *
 * Makes a GET request to the backend, extracts the filename from the
 * Content-Disposition header, creates a blob download link, triggers
 * the browser download, and cleans up the object URL.
 *
 * @param projectId - The numeric project ID
 * @param language - Language code to filter translations (e.g. "ja", "vi", "en")
 */
export async function downloadVoiceoverScript(
  projectId: number,
  language: string
): Promise<void> {
  const url = `${API_BASE_URL}/api/projects/${projectId}/audio/voiceover/download?language=${encodeURIComponent(language)}`;
  const headers = getAuthHeaders();

  const response = await fetch(url, { headers });

  if (!response.ok) {
    const error = await response.json();
    throw new Error(error.detail || "Failed to download voiceover script");
  }

  const contentDisposition = response.headers.get("content-disposition");
  const filename = extractFilenameFromHeader(contentDisposition);

  const blob = await response.blob();
  const objectUrl = window.URL.createObjectURL(blob);

  const link = document.createElement("a");
  link.href = objectUrl;
  link.download = filename;
  link.click();

  window.URL.revokeObjectURL(objectUrl);
}

// ============================================================
// Scene Translation API Functions
// ============================================================

/**
 * Response from translate scenes endpoint
 */
export interface ScenesTranslateResponse {
  success: boolean;
  project_id: number;
  source_lang: string;
  target_lang: string;
  translated_count: number;
  created_count: number;
  skipped_count: number;
  message: string;
  data: {
    language: string;
    scenes_processed: number;
    batches_processed: number;
    avg_batch_size: number;
  } | null;
}

/**
 * Translate scenes to a target language
 */
export async function translateScenes(
  projectId: string,
  sourceLang: string,
  targetLang: string,
  fields: string[]
): Promise<ScenesTranslateResponse> {
  const headers = getAuthHeaders({
    "Content-Type": "application/json",
  });

  const response = await fetch(`${API_BASE_URL}/api/projects/${projectId}/scenes/translate`, {
    method: "POST",
    headers,
    body: JSON.stringify({
      source_lang: sourceLang,
      target_lang: targetLang,
      translate_fields: fields,
    }),
  });

  if (!response.ok) {
    let errorMessage = "Failed to translate scenes";
    try {
      const error = await response.json();
      errorMessage = error.detail || errorMessage;
    } catch {
      // Response is not JSON (e.g., proxy error)
    }
    throw new Error(errorMessage);
  }

  return response.json();
}

// ============================================================
// Export Types and Functions
// ============================================================

/**
 * Resource availability status item
 */
export interface ResourceStatusItem {
  available: number;
  total: number;
  ready: boolean;
}

/**
 * Translation status for a single language
 */
export interface TranslationStatusItem {
  scenes: number;
  ready: boolean;
  can_generate: boolean;
}

/**
 * Export resources availability response
 */
export interface ExportResourceStatusResponse {
  images: ResourceStatusItem;
  audio: ResourceStatusItem;
  translations: Record<string, TranslationStatusItem>;
  metadata: ResourceStatusItem;
}

/**
 * Server-sent event from export creation stream
 */
export interface ExportSSEEvent {
  type: "start" | "progress" | "category_complete" | "completed" | "error";
  stage?: "images" | "audio" | "translations" | "metadata";
  category?: string;
  current?: number;
  total?: number;
  message?: string;
  filename?: string;
  size_mb?: number;
  download_url?: string;
}

/**
 * Request to create an export
 */
export interface ExportCreateRequest {
  include_images: boolean;
  include_audio: boolean;
  include_translations: boolean;
  include_metadata: boolean;
  languages?: string[];
}

/**
 * Get export resource availability status
 */
export async function getExportResourceStatus(
  projectId: string
): Promise<ExportResourceStatusResponse> {
  const headers = getAuthHeaders();

  const response = await fetch(`${API_BASE_URL}/api/projects/${projectId}/export/resources`, {
    method: "GET",
    headers,
  });

  if (!response.ok) {
    let errorMessage = "Failed to get export resource status";
    try {
      const error = await response.json();
      errorMessage = error.detail || errorMessage;
    } catch {
      // Response is not JSON
    }
    throw new Error(errorMessage);
  }

  return response.json();
}

/**
 * Create export with SSE streaming
 * Returns an abort controller for cancellation
 */
export function createExportWithSSE(
  projectId: string,
  request: ExportCreateRequest,
  onEvent: (event: ExportSSEEvent) => void,
  onError: (error: Error) => void,
  onComplete: () => void
): AbortController {
  const controller = new AbortController();

  (async () => {
    try {
      const headers = getAuthHeaders({
        "Content-Type": "application/json",
      });

      const response = await fetch(`${API_BASE_URL}/api/projects/${projectId}/export/create`, {
        method: "POST",
        headers,
        body: JSON.stringify(request),
        signal: controller.signal,
      });

      if (!response.ok) {
        let errorMessage = "Failed to create export";
        try {
          const error = await response.json();
          errorMessage = error.detail || errorMessage;
        } catch {
          // Response is not JSON
        }
        throw new Error(errorMessage);
      }

      const reader = response.body?.getReader();
      if (!reader) {
        throw new Error("No response body");
      }

      const decoder = new TextDecoder();
      let buffer = "";

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;

        buffer += decoder.decode(value, { stream: true });
        const lines = buffer.split(/\r?\n/);
        buffer = lines[lines.length - 1];

        for (let i = 0; i < lines.length - 1; i++) {
          const line = lines[i].trim();
          if (line.startsWith("data: ")) {
            try {
              const event = JSON.parse(line.slice(6));
              onEvent(event);
            } catch {
              // Ignore JSON parse errors
            }
          }
        }
      }

      onComplete();
    } catch (error) {
      if (error instanceof Error && error.name !== "AbortError") {
        onError(error);
      }
    }
  })();

  return controller;
}

/**
 * Download export ZIP file with authentication.
 * Fetches the file as a blob with auth headers and triggers browser download.
 */
export async function downloadExportFile(
  projectId: string,
  filename: string
): Promise<void> {
  const url = `${API_BASE_URL}/api/projects/${projectId}/export/download?filename=${encodeURIComponent(filename)}`;
  const headers = getAuthHeaders();

  const response = await fetch(url, { headers });

  if (!response.ok) {
    let errorMessage = "Failed to download export file";
    try {
      const error = await response.json();
      errorMessage = error.detail || errorMessage;
    } catch {
      // Response is not JSON
    }
    throw new Error(errorMessage);
  }

  const blob = await response.blob();
  const objectUrl = window.URL.createObjectURL(blob);

  const link = document.createElement("a");
  link.href = objectUrl;
  link.download = filename;
  link.click();

  window.URL.revokeObjectURL(objectUrl);
}
