/**
 * Configuration schema definitions for all provider fields, tab layouts,
 * and validation rules.
 *
 * This module defines the structure of configuration forms:
 * - PROVIDER_FIELDS: All individual field definitions with metadata
 * - TAB_FIELDS: Which fields appear in each config tab
 * - VALIDATION_RULES: Min/max/options constraints for each field
 *
 * Helper functions:
 * - getFieldsForProvider: Get fields applicable to a specific provider
 * - getFieldsForTab: Get common field definitions for a tab
 * - validateConfigField: Validate a single field value
 */

import type {
  ProviderFieldDefinition,
  TabFieldsDefinition,
  ValidationRule,
  ConfigTabId,
} from '@/components/configurations/types'

// ============================================================================
// PROVIDER_FIELDS
// ============================================================================

/**
 * All provider-specific field definitions, keyed by a unique identifier.
 *
 * Naming convention: `{configType}_{fieldKey}`
 * e.g., `imagen_provider`, `tts_stability`, `llm_temperature`
 */
export const PROVIDER_FIELDS: Readonly<Record<string, ProviderFieldDefinition>> = {
  // -------------------------------------------------------------------------
  // Imagen (Image Generation) Fields
  // -------------------------------------------------------------------------
  imagen_provider: {
    key: 'provider',
    label: 'Provider',
    type: 'select',
    defaultValue: 'gemini',
    description: 'Image generation provider',
    providers: ['gemini', 'vertex'],
    required: true,
  },
  imagen_model: {
    key: 'model',
    label: 'Model',
    type: 'select',
    defaultValue: 'gemini-3-pro-image-preview',
    description: 'Image generation model',
    providers: ['gemini', 'vertex'],
  },
  imagen_api_key_env: {
    key: 'api_key_env',
    label: 'API Key Environment Variable',
    type: 'text',
    defaultValue: 'GOOGLE_API_KEY',
    description: 'Environment variable name for the API key',
    providers: ['gemini'],
    placeholder: 'e.g., GOOGLE_API_KEY',
  },
  imagen_rate_limit_delay: {
    key: 'rate_limit_delay',
    label: 'Rate Limit Delay (seconds)',
    type: 'number',
    defaultValue: 5.0,
    description: 'Delay between requests to avoid rate limits',
    providers: ['gemini'],
    min: 0,
    max: 60,
    step: 0.1,
  },
  imagen_aspect_ratio: {
    key: 'aspect_ratio',
    label: 'Aspect Ratio',
    type: 'select',
    defaultValue: '16:9',
    description: 'Image aspect ratio',
    providers: ['gemini', 'vertex'],
    options: [
      { value: '16:9', label: '16:9 (Landscape)' },
      { value: '9:16', label: '9:16 (Portrait)' },
      { value: '1:1', label: '1:1 (Square)' },
      { value: '4:3', label: '4:3' },
    ],
  },
  imagen_number_of_images: {
    key: 'number_of_images',
    label: 'Number of Images',
    type: 'number',
    defaultValue: 1,
    description: 'Number of images to generate per scene',
    providers: ['gemini', 'vertex'],
    min: 1,
    max: 4,
    step: 1,
  },
  imagen_seed_base: {
    key: 'seed_base',
    label: 'Seed Base',
    type: 'number',
    defaultValue: 2000,
    description: 'Base seed value for reproducible generation',
    providers: ['gemini', 'vertex'],
    min: 0,
    max: 99999,
    step: 1,
  },
  imagen_use_index_as_seed: {
    key: 'use_index_as_seed',
    label: 'Use Index as Seed',
    type: 'checkbox',
    defaultValue: false,
    description: 'Use scene index as seed for deterministic generation',
    providers: ['gemini', 'vertex'],
  },
  imagen_enhance_prompt: {
    key: 'enhance_prompt',
    label: 'Enhance Prompt',
    type: 'checkbox',
    defaultValue: false,
    description: 'Auto-enhance prompts for better quality',
    providers: ['gemini', 'vertex'],
  },
  imagen_output_resolution: {
    key: 'output_resolution',
    label: 'Output Resolution',
    type: 'select',
    defaultValue: '1K',
    description: 'Output image resolution',
    providers: ['gemini', 'vertex'],
    options: [
      { value: '1K', label: '1K' },
      { value: '2K', label: '2K' },
      { value: '4K', label: '4K' },
    ],
  },
  imagen_safety_filter_level: {
    key: 'safety_filter_level',
    label: 'Safety Filter Level',
    type: 'select',
    defaultValue: 'block_few',
    description: 'Content safety filter level',
    providers: ['gemini', 'vertex'],
    options: [
      { value: 'block_none', label: 'Block None' },
      { value: 'block_few', label: 'Block Few' },
      { value: 'block_some', label: 'Block Some' },
      { value: 'block_most', label: 'Block Most' },
    ],
  },
  imagen_person_generation: {
    key: 'person_generation',
    label: 'Person Generation',
    type: 'select',
    defaultValue: 'allow_all',
    description: 'Person generation policy',
    providers: ['gemini', 'vertex'],
    options: [
      { value: 'allow_all', label: 'Allow All' },
      { value: 'allow_adult', label: 'Allow Adult Only' },
      { value: 'block_all', label: 'Block All' },
    ],
  },
  imagen_negative_prompt: {
    key: 'negative_prompt',
    label: 'Negative Prompt',
    type: 'textarea',
    defaultValue: '',
    description: 'Describe what to avoid in generated images',
    providers: ['gemini', 'vertex'],
    placeholder: 'e.g., blurry, low quality, distorted',
  },
  imagen_project_id: {
    key: 'project_id',
    label: 'Vertex AI Project ID',
    type: 'text',
    defaultValue: '',
    description: 'Google Cloud project ID for Vertex AI',
    providers: ['vertex'],
    placeholder: 'e.g., my-project-id',
  },
  imagen_region: {
    key: 'region',
    label: 'Vertex AI Region',
    type: 'text',
    defaultValue: 'us-central1',
    description: 'Google Cloud region for Vertex AI',
    providers: ['vertex'],
    placeholder: 'e.g., us-central1',
  },

  // -------------------------------------------------------------------------
  // TTS (Text-to-Speech) Fields
  // -------------------------------------------------------------------------
  tts_provider: {
    key: 'provider',
    label: 'Provider',
    type: 'select',
    defaultValue: 'google_cloud_tts',
    description: 'Text-to-speech provider',
    providers: ['google_cloud_tts', 'google_vertex', 'google_gemini', 'elevenlabs', 'minimax'],
    required: true,
  },
  tts_model_id: {
    key: 'model_id',
    label: 'Model',
    type: 'select',
    defaultValue: 'Chirp3-HD',
    description: 'TTS model identifier',
    providers: ['google_cloud_tts', 'google_vertex', 'google_gemini', 'elevenlabs', 'minimax'],
  },
  tts_voice_id: {
    key: 'voice_id',
    label: 'Voice ID',
    type: 'select',
    defaultValue: '',
    description: 'Voice identifier for the TTS provider',
    providers: ['elevenlabs', 'minimax'],
    options: [],
    placeholder: 'Select voice',
  },
  tts_language_code: {
    key: 'language_code',
    label: 'Language Code',
    type: 'text',
    defaultValue: 'en-US',
    description: 'Language code for TTS',
    providers: ['google_cloud_tts', 'google_vertex', 'google_gemini', 'elevenlabs', 'minimax'],
    placeholder: 'e.g., ja-JP, vi-VN, en-US',
  },
  tts_output_format: {
    key: 'output_format',
    label: 'Output Format',
    type: 'select',
    defaultValue: 'mp3_44100_128',
    description: 'Audio output format',
    providers: ['elevenlabs', 'minimax', 'google_gemini'],
    options: [
      { value: 'mp3_44100_128', label: 'MP3 44.1kHz 128kbps' },
      { value: 'mp3_44100_192', label: 'MP3 44.1kHz 192kbps' },
      { value: 'pcm_16000', label: 'PCM 16kHz' },
      { value: 'pcm_22050', label: 'PCM 22.05kHz' },
    ],
  },
  tts_stability: {
    key: 'stability',
    label: 'Stability',
    type: 'number',
    defaultValue: 0.5,
    description: 'Voice stability (0 = more variable, 1 = more stable)',
    providers: ['elevenlabs'],
    min: 0,
    max: 1,
    step: 0.05,
  },
  tts_similarity_boost: {
    key: 'similarity_boost',
    label: 'Similarity Boost',
    type: 'number',
    defaultValue: 0.5,
    description: 'Voice similarity to original (0-1)',
    providers: ['elevenlabs'],
    min: 0,
    max: 1,
    step: 0.05,
  },
  tts_style: {
    key: 'style',
    label: 'Style',
    type: 'number',
    defaultValue: 0.75,
    description: 'Voice expressiveness (0-1)',
    providers: ['elevenlabs'],
    min: 0,
    max: 1,
    step: 0.05,
  },
  tts_speaking_rate: {
    key: 'speaking_rate',
    label: 'Speaking Rate',
    type: 'number',
    defaultValue: 1.0,
    description: 'Speech speed multiplier',
    providers: ['google_cloud_tts', 'google_vertex', 'google_gemini'],
    min: 0.25,
    max: 4.0,
    step: 0.05,
  },
  tts_pitch: {
    key: 'pitch',
    label: 'Pitch',
    type: 'number',
    defaultValue: 0,
    description: 'Voice pitch adjustment',
    providers: ['google_cloud_tts', 'google_vertex', 'google_gemini', 'minimax'],
    min: -20,
    max: 20,
    step: 1,
  },
  tts_audio_encoding: {
    key: 'audio_encoding',
    label: 'Audio Encoding',
    type: 'select',
    defaultValue: 'MP3',
    description: 'Audio output encoding format',
    providers: ['google_cloud_tts', 'google_vertex', 'google_gemini'],
    options: [
      { value: 'LINEAR16', label: 'LINEAR16' },
      { value: 'MP3', label: 'MP3' },
      { value: 'OGG_OPUS', label: 'OGG_OPUS' },
    ],
  },
  tts_speed: {
    key: 'speed',
    label: 'Speed',
    type: 'number',
    defaultValue: 1.0,
    description: 'Speech speed',
    providers: ['minimax'],
    min: 0.5,
    max: 2.0,
    step: 0.1,
  },
  tts_vol: {
    key: 'vol',
    label: 'Volume',
    type: 'number',
    defaultValue: 1.0,
    description: 'Volume level',
    providers: ['minimax'],
    min: 0,
    max: 2.0,
    step: 0.1,
  },

  // -------------------------------------------------------------------------
  // LLM (Large Language Model) Fields
  // -------------------------------------------------------------------------
  llm_provider: {
    key: 'provider',
    label: 'Provider',
    type: 'select',
    defaultValue: 'gemini',
    description: 'LLM provider',
    providers: ['gemini', 'deepseek', 'openai', 'claude'],
    required: true,
  },
  llm_model: {
    key: 'model',
    label: 'Model',
    type: 'select',
    defaultValue: 'gemini-2.0-flash',
    description: 'LLM model identifier',
    providers: ['gemini', 'deepseek', 'openai', 'claude'],
  },
  llm_temperature: {
    key: 'temperature',
    label: 'Temperature',
    type: 'number',
    defaultValue: 0.7,
    description: 'Sampling temperature (0 = deterministic, 2 = creative)',
    providers: ['gemini', 'deepseek', 'openai', 'claude'],
    min: 0,
    max: 2,
    step: 0.1,
  },
  llm_max_tokens: {
    key: 'max_tokens',
    label: 'Max Tokens',
    type: 'number',
    defaultValue: 4000,
    description: 'Maximum output tokens',
    providers: ['gemini', 'deepseek', 'openai', 'claude'],
    min: 1,
    max: 128000,
    step: 100,
  },
  llm_max_chars_per_chunk: {
    key: 'max_chars_per_chunk',
    label: 'Max Chars Per Chunk',
    type: 'number',
    defaultValue: 500,
    description: 'Maximum characters per processing chunk',
    providers: ['gemini', 'deepseek', 'openai', 'claude'],
    min: 1,
    max: 10000,
    step: 50,
  },
  llm_system_prompt: {
    key: 'system_prompt',
    label: 'System Prompt',
    type: 'textarea',
    defaultValue: '',
    description: 'System prompt for LLM context',
    providers: ['gemini', 'deepseek', 'openai', 'claude'],
    placeholder: 'e.g., You are an expert in self-improvement...',
  },

  // -------------------------------------------------------------------------
  // Video Fields
  // -------------------------------------------------------------------------
  video_fps: {
    key: 'fps',
    label: 'FPS (Frames Per Second)',
    type: 'number',
    defaultValue: 30,
    description: 'Video frame rate',
    providers: ['video'],
    min: 1,
    max: 60,
    step: 1,
  },
  video_duration_per_scene: {
    key: 'duration_per_scene',
    label: 'Duration Per Scene (seconds)',
    type: 'number',
    defaultValue: 5,
    description: 'Default duration per scene',
    providers: ['video'],
    min: 1,
    max: 30,
    step: 1,
  },
  video_transition: {
    key: 'transition',
    label: 'Transition',
    type: 'select',
    defaultValue: 'fade',
    description: 'Transition effect between scenes',
    providers: ['video'],
    options: [
      { value: 'none', label: 'None' },
      { value: 'fade', label: 'Fade' },
      { value: 'dissolve', label: 'Dissolve' },
      { value: 'wipe', label: 'Wipe' },
      { value: 'slide', label: 'Slide' },
    ],
  },
  video_resolution: {
    key: 'resolution',
    label: 'Resolution',
    type: 'select',
    defaultValue: '1920x1080',
    description: 'Video output resolution',
    providers: ['video'],
    options: [
      { value: '1280x720', label: '720p (1280x720)' },
      { value: '1920x1080', label: '1080p (1920x1080)' },
      { value: '2560x1440', label: '1440p (2560x1440)' },
      { value: '3840x2160', label: '4K (3840x2160)' },
    ],
  },
  video_background_volume: {
    key: 'background_volume',
    label: 'Background Volume',
    type: 'number',
    defaultValue: 0.2,
    description: 'Background music volume (0-1)',
    providers: ['video'],
    min: 0,
    max: 1,
    step: 0.05,
  },
  video_format: {
    key: 'format',
    label: 'Output Format',
    type: 'select',
    defaultValue: 'mp4',
    description: 'Video output format',
    providers: ['video'],
    options: [
      { value: 'mp4', label: 'MP4' },
      { value: 'webm', label: 'WebM' },
      { value: 'mov', label: 'MOV' },
    ],
  },

  // -------------------------------------------------------------------------
  // Subtitle Fields
  // -------------------------------------------------------------------------
  subtitle_min_pause: {
    key: 'min_pause',
    label: 'Min Pause (seconds)',
    type: 'number',
    defaultValue: 0.15,
    description: 'Minimum pause duration for subtitle breaks',
    providers: ['subtitle'],
    min: 0,
    max: 5,
    step: 0.01,
  },
  subtitle_min_chunk_chars: {
    key: 'min_chunk_chars',
    label: 'Min Chunk Characters',
    type: 'number',
    defaultValue: 6,
    description: 'Minimum characters per subtitle chunk',
    providers: ['subtitle'],
    min: 1,
    max: 50,
    step: 1,
  },
  subtitle_max_chars_per_line: {
    key: 'max_chars_per_line',
    label: 'Max Characters Per Line',
    type: 'number',
    defaultValue: 30,
    description: 'Maximum characters per subtitle line',
    providers: ['subtitle'],
    min: 1,
    max: 100,
    step: 1,
  },
  subtitle_whisper_model: {
    key: 'whisper_model',
    label: 'Whisper Model',
    type: 'select',
    defaultValue: 'base',
    description: 'Whisper model for audio transcription',
    providers: ['subtitle'],
    options: [
      { value: 'tiny', label: 'Tiny' },
      { value: 'base', label: 'Base' },
      { value: 'small', label: 'Small' },
      { value: 'medium', label: 'Medium' },
      { value: 'large', label: 'Large' },
    ],
  },
  subtitle_language: {
    key: 'language',
    label: 'Language',
    type: 'text',
    defaultValue: 'en',
    description: 'Subtitle language code',
    providers: ['subtitle'],
    placeholder: 'e.g., ja, vi, en',
  },
  subtitle_voiceover_filename: {
    key: 'voiceover_filename',
    label: 'Voiceover Filename',
    type: 'text',
    defaultValue: 'voiceover_emotion.md',
    description: 'Voiceover file to process for subtitle generation',
    providers: ['subtitle'],
  },

  // -------------------------------------------------------------------------
  // Pipeline Fields
  // -------------------------------------------------------------------------
  pipeline_all_steps: {
    key: 'all_steps',
    label: 'Pipeline Steps',
    type: 'select',
    defaultValue: 'scenes',
    description: 'Ordered list of pipeline steps to execute',
    providers: ['pipeline'],
    options: [
      { value: 'scenes', label: 'Generate Scenes' },
      { value: 'voiceover', label: 'Generate Voiceover' },
      { value: 'audio', label: 'Generate Audio' },
      { value: 'images', label: 'Generate Images' },
      { value: 'scenes_vi', label: 'Translate Scenes' },
      { value: 'caption', label: 'Generate Captions' },
      { value: 'caption_translate', label: 'Translate Captions' },
      { value: 'public', label: 'Publish' },
    ],
  },
}

// ============================================================================
// TAB_FIELDS
// ============================================================================

/**
 * Defines which fields appear in each configuration tab.
 *
 * `common` fields are always shown, regardless of provider selection.
 * `providerSpecific` fields are shown only when the corresponding
 * provider is selected.
 */
export const TAB_FIELDS: Readonly<Record<string, TabFieldsDefinition>> = {
  imagen: {
    common: [
      'imagen_provider',
      'imagen_model',
      'imagen_aspect_ratio',
      'imagen_number_of_images',
      'imagen_seed_base',
      'imagen_use_index_as_seed',
      'imagen_enhance_prompt',
      'imagen_output_resolution',
      'imagen_safety_filter_level',
      'imagen_person_generation',
      'imagen_negative_prompt',
    ],
    providerSpecific: {
      gemini: [
        'imagen_api_key_env',
        'imagen_rate_limit_delay',
      ],
      vertex: [
        'imagen_project_id',
        'imagen_region',
      ],
    },
  },

  tts: {
    common: [
      'tts_provider',
      'tts_model_id',
      'tts_language_code',
    ],
    providerSpecific: {
      google_cloud_tts: [
        'tts_speaking_rate',
        'tts_pitch',
        'tts_audio_encoding',
      ],
      google_vertex: [
        'tts_speaking_rate',
        'tts_pitch',
        'tts_audio_encoding',
      ],
      google_gemini: [
        'tts_speaking_rate',
        'tts_pitch',
        'tts_audio_encoding',
        'tts_output_format',
      ],
      elevenlabs: [
        'tts_stability',
        'tts_similarity_boost',
        'tts_style',
        'tts_output_format',
      ],
      minimax: [
        'tts_speed',
        'tts_vol',
        'tts_pitch',
        'tts_output_format',
      ],
    },
  },

  script: {
    common: [
      'llm_provider',
      'llm_model',
      'llm_temperature',
      'llm_max_tokens',
      'llm_max_chars_per_chunk',
      'llm_system_prompt',
    ],
  },

  scenes: {
    common: [
      'llm_provider',
      'llm_model',
      'llm_temperature',
      'llm_max_tokens',
      'llm_max_chars_per_chunk',
      'llm_system_prompt',
    ],
  },

  subtitle: {
    common: [
      'subtitle_min_pause',
      'subtitle_min_chunk_chars',
      'subtitle_max_chars_per_line',
      'subtitle_whisper_model',
      'subtitle_language',
      'subtitle_voiceover_filename',
    ],
  },

  video: {
    common: [
      'video_fps',
      'video_duration_per_scene',
      'video_transition',
      'video_resolution',
      'video_background_volume',
      'video_format',
    ],
  },

  pipeline: {
    common: [
      'pipeline_all_steps',
    ],
  },
}

// ============================================================================
// VALIDATION_RULES
// ============================================================================

/**
 * Validation rules for configuration fields.
 * Each rule specifies constraints that field values must satisfy.
 */
export const VALIDATION_RULES: Readonly<Record<string, ValidationRule>> = {
  // Imagen rules
  imagen_provider: {
    field: 'provider',
    required: true,
    options: ['gemini', 'vertex'],
    message: 'Provider must be one of: gemini, vertex',
  },
  imagen_number_of_images: {
    field: 'number_of_images',
    min: 1,
    max: 4,
    message: 'Number of images must be between 1 and 4',
  },
  imagen_rate_limit_delay: {
    field: 'rate_limit_delay',
    min: 0,
    max: 60,
    message: 'Rate limit delay must be between 0 and 60 seconds',
  },

  // TTS rules
  tts_provider: {
    field: 'provider',
    required: true,
    options: ['google_cloud_tts', 'google_vertex', 'google_gemini', 'elevenlabs', 'minimax'],
    message: 'Provider must be a supported TTS provider',
  },
  tts_stability: {
    field: 'stability',
    min: 0,
    max: 1,
    message: 'Stability must be between 0 and 1',
  },
  tts_similarity_boost: {
    field: 'similarity_boost',
    min: 0,
    max: 1,
    message: 'Similarity boost must be between 0 and 1',
  },
  tts_style: {
    field: 'style',
    min: 0,
    max: 1,
    message: 'Style must be between 0 and 1',
  },
  tts_speaking_rate: {
    field: 'speaking_rate',
    min: 0.25,
    max: 4.0,
    message: 'Speaking rate must be between 0.25 and 4.0',
  },
  tts_pitch: {
    field: 'pitch',
    min: -20,
    max: 20,
    message: 'Pitch must be between -20 and 20',
  },

  // LLM rules
  llm_provider: {
    field: 'provider',
    required: true,
    options: ['gemini', 'deepseek', 'openai', 'claude'],
    message: 'Provider must be a supported LLM provider',
  },
  llm_temperature: {
    field: 'temperature',
    min: 0,
    max: 2,
    message: 'Temperature must be between 0 and 2',
  },
  llm_max_tokens: {
    field: 'max_tokens',
    min: 1,
    max: 128000,
    message: 'Max tokens must be between 1 and 128000',
  },

  // Video rules
  video_fps: {
    field: 'fps',
    min: 1,
    max: 60,
    message: 'FPS must be between 1 and 60',
  },
  video_duration_per_scene: {
    field: 'duration_per_scene',
    min: 1,
    max: 30,
    message: 'Duration per scene must be between 1 and 30 seconds',
  },
  video_background_volume: {
    field: 'background_volume',
    min: 0,
    max: 1,
    message: 'Background volume must be between 0 and 1',
  },

  // Subtitle rules
  subtitle_min_pause: {
    field: 'min_pause',
    min: 0,
    max: 5,
    message: 'Min pause must be between 0 and 5 seconds',
  },
  subtitle_min_chunk_chars: {
    field: 'min_chunk_chars',
    min: 1,
    max: 50,
    message: 'Min chunk chars must be between 1 and 50',
  },
  subtitle_max_chars_per_line: {
    field: 'max_chars_per_line',
    min: 1,
    max: 100,
    message: 'Max chars per line must be between 1 and 100',
  },
}

// ============================================================================
// Helper Functions
// ============================================================================

/**
 * Returns field definitions applicable to a specific config type and provider.
 *
 * Filters the PROVIDER_FIELDS to only those matching the config type prefix
 * and whose `providers` array includes the given provider.
 *
 * @param configType - The config type prefix (e.g., "imagen", "tts", "llm")
 * @param provider - The provider identifier (e.g., "gemini", "elevenlabs")
 * @returns Array of matching ProviderFieldDefinition
 */
export function getFieldsForProvider(
  configType: string,
  provider: string
): ReadonlyArray<ProviderFieldDefinition> {
  const prefix = `${configType}_`

  return Object.entries(PROVIDER_FIELDS)
    .filter(([id, field]) => {
      if (!id.startsWith(prefix)) {
        return false
      }
      return field.providers.includes(provider)
    })
    .map(([, field]) => field)
}

/**
 * Returns the common field definitions for a given tab.
 *
 * Looks up the tab in TAB_FIELDS and resolves each field ID
 * to its full ProviderFieldDefinition from PROVIDER_FIELDS.
 *
 * @param tabId - The tab identifier
 * @returns Array of ProviderFieldDefinition for common fields
 */
export function getFieldsForTab(
  tabId: ConfigTabId | string
): ReadonlyArray<ProviderFieldDefinition> {
  const tabDef = TAB_FIELDS[tabId]
  if (!tabDef) {
    return []
  }

  return tabDef.common
    .map((fieldId) => PROVIDER_FIELDS[fieldId])
    .filter((field): field is ProviderFieldDefinition => field !== undefined)
}

/**
 * Validates a single field value against its validation rule.
 *
 * @param fieldId - The field identifier (e.g., "llm_temperature")
 * @param value - The value to validate
 * @returns Error message string if invalid, null if valid
 */
export function validateConfigField(
  fieldId: string,
  value: unknown
): string | null {
  const rule = VALIDATION_RULES[fieldId]
  if (!rule) {
    return null
  }

  // Check required
  if (rule.required && (value === '' || value === null || value === undefined)) {
    return rule.message ?? `${rule.field} is required`
  }

  // Check options (enum validation)
  if (rule.options && rule.options.length > 0) {
    if (typeof value === 'string' && value !== '' && !rule.options.includes(value)) {
      return rule.message ?? `${rule.field} must be one of: ${rule.options.join(', ')}`
    }
  }

  // Check min/max for numbers
  if (typeof value === 'number') {
    if (rule.min !== undefined && value < rule.min) {
      return rule.message ?? `${rule.field} must be at least ${rule.min}`
    }
    if (rule.max !== undefined && value > rule.max) {
      return rule.message ?? `${rule.field} must be at most ${rule.max}`
    }
  }

  return null
}
