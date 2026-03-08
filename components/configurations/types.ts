/**
 * TypeScript interfaces for project-wide configuration settings UI.
 *
 * Covers all config types: Imagen, TTS, LLM, Video, Subtitle, Pipeline.
 * Supports both flat (new) and nested (legacy) data formats.
 */

// ============================================================================
// Config Tab Types
// ============================================================================

/** All available configuration tab identifiers */
export type ConfigTabId =
  | 'imagen'
  | 'tts'
  | 'script'
  | 'scenes'
  | 'subtitle'
  | 'video'
  | 'pipeline'
  | 'characters'

/** The backend config_key values used in API calls */
export type ConfigKey =
  | 'config_imagen'
  | 'config_tts'
  | 'config_llm'
  | 'config_video'
  | 'config_subtitle'
  | 'config_pipeline'

/** Provider identifier strings */
export type ImagenProvider = 'gemini' | 'imagen'
export type TTSProvider = 'elevenlabs' | 'google_cloud' | 'google' | 'minimax'
export type LLMProvider = 'gemini' | 'deepseek' | 'openai' | 'claude'

/** Union of all provider identifiers */
export type ProviderType = ImagenProvider | TTSProvider | LLMProvider

// ============================================================================
// Field Definitions
// ============================================================================

/** Supported input types for configuration fields */
export type FieldInputType =
  | 'text'
  | 'number'
  | 'select'
  | 'checkbox'
  | 'slider'
  | 'textarea'

/** Definition of a single configuration field */
export interface FieldDefinition {
  /** Unique key for this field within its config section */
  readonly key: string
  /** Human-readable label */
  readonly label: string
  /** UI input type */
  readonly type: FieldInputType
  /** Default value when none is set */
  readonly defaultValue: string | number | boolean
  /** Optional description or help text */
  readonly description?: string
  /** Minimum value for number/slider fields */
  readonly min?: number
  /** Maximum value for number/slider fields */
  readonly max?: number
  /** Step increment for number/slider fields */
  readonly step?: number
  /** Available options for select fields */
  readonly options?: ReadonlyArray<SelectOption>
  /** Whether this field is required */
  readonly required?: boolean
  /** Placeholder text for text/textarea inputs */
  readonly placeholder?: string
}

/** Option for select dropdowns */
export interface SelectOption {
  readonly value: string
  readonly label: string
}

/** Provider-specific field definition (extends base with provider scope) */
export interface ProviderFieldDefinition extends FieldDefinition {
  /** Which provider(s) this field applies to */
  readonly providers: ReadonlyArray<string>
}

// ============================================================================
// Validation
// ============================================================================

/** Validation rule for a configuration field */
export interface ValidationRule {
  readonly field: string
  readonly min?: number
  readonly max?: number
  readonly required?: boolean
  readonly pattern?: string
  readonly options?: ReadonlyArray<string>
  readonly message?: string
}

/** Validation result for a single field */
export interface ValidationError {
  readonly field: string
  readonly message: string
}

// ============================================================================
// Config Data Shapes (Flat Format)
// ============================================================================

/** Image generation configuration (flat format) */
export interface ImagenConfigData {
  readonly provider: ImagenProvider
  readonly model?: string
  readonly api_key_env?: string
  readonly rate_limit_delay?: number
  readonly aspect_ratio?: string
  readonly number_of_images?: number
  readonly use_index_as_seed?: boolean
  readonly seed_base?: number
  readonly enhance_prompt?: boolean
  readonly safety_filter_level?: string
  readonly person_generation?: string
  readonly output_resolution?: string
  readonly negative_prompt?: string
  readonly guidance_scale?: number
  readonly project_id?: string
  readonly region?: string
  readonly [key: string]: unknown
}

/** TTS configuration (flat format, common across providers) */
export interface TTSConfigData {
  readonly provider: TTSProvider
  readonly voice_id?: string
  readonly voice_name?: string
  readonly model_id?: string
  readonly language_code?: string
  readonly output_format?: string
  readonly stability?: number
  readonly similarity_boost?: number
  readonly style?: number
  readonly speaking_rate?: number
  readonly pitch?: number
  readonly audio_encoding?: string
  readonly speed?: number
  readonly vol?: number
  readonly project_id?: string
  readonly [key: string]: unknown
}

/** LLM configuration (flat format) */
export interface LLMConfigData {
  readonly provider: LLMProvider
  readonly model?: string
  readonly temperature?: number
  readonly max_tokens?: number
  readonly max_chars_per_chunk?: number
  readonly system_prompt?: string
  readonly top_p?: number
  readonly frequency_penalty?: number
  readonly presence_penalty?: number
  readonly [key: string]: unknown
}

/** Video configuration */
export interface VideoConfigData {
  readonly fps?: number
  readonly duration_per_scene?: number
  readonly transition?: string
  readonly background_volume?: number
  readonly resolution?: string
  readonly format?: string
  readonly [key: string]: unknown
}

/** Subtitle configuration */
export interface SubtitleConfigData {
  readonly min_pause?: number
  readonly min_chunk_chars?: number
  readonly max_chars_per_line?: number
  readonly whisper_model?: string
  readonly language?: string
  readonly voiceover_filename?: string
  readonly font_size?: number
  readonly font_color?: string
  readonly background_color?: string
  readonly position?: string
  readonly [key: string]: unknown
}

/** Pipeline configuration */
export interface PipelineConfigData {
  readonly all_steps?: ReadonlyArray<string>
  readonly [key: string]: unknown
}

/** Character reference configuration */
export interface CharacterData {
  readonly name: string
  readonly key: string
  readonly reference_images?: ReadonlyArray<string>
  readonly description?: string
  readonly [key: string]: unknown
}

// ============================================================================
// Nested Legacy Format (for backward compatibility)
// ============================================================================

/** Legacy nested Imagen config (provider sub-object format) */
export interface ImagenConfigNested {
  readonly provider: ImagenProvider
  readonly gemini?: Record<string, unknown>
  readonly imagen?: Record<string, unknown>
  readonly [key: string]: unknown
}

/** Generic config that could be either flat or nested */
export type AnyConfigData = Record<string, unknown>

// ============================================================================
// Config Schema
// ============================================================================

/** Schema definition for a config tab: which fields to show and in what order */
export interface TabFieldsDefinition {
  /** Common fields shown regardless of provider */
  readonly common: ReadonlyArray<string>
  /** Provider-specific fields mapped by provider name */
  readonly providerSpecific?: Readonly<Record<string, ReadonlyArray<string>>>
}

/** Complete config schema combining fields, tabs, and validation */
export interface ConfigSchema {
  /** Provider-specific field definitions indexed by field key */
  readonly providerFields: Readonly<Record<string, ProviderFieldDefinition>>
  /** Fields per tab */
  readonly tabFields: Readonly<Record<ConfigTabId, TabFieldsDefinition>>
  /** Validation rules indexed by field key */
  readonly validationRules: Readonly<Record<string, ValidationRule>>
}

// ============================================================================
// Component Props
// ============================================================================

/** Props for the ConfigSummaryCard component */
export interface ConfigSummaryCardProps {
  readonly tabId: ConfigTabId
  readonly label: string
  readonly config: AnyConfigData | null
  readonly onEdit: () => void
}

/** Props for the ConfigEditModal component */
export interface ConfigEditModalProps {
  readonly isOpen: boolean
  readonly onClose: () => void
  readonly tabId: ConfigTabId
  readonly config: AnyConfigData | null
  readonly onSave: (config: AnyConfigData) => void
}

/** Props for the ConfigFormSection component */
export interface ConfigFormSectionProps {
  readonly tabId: ConfigTabId
  readonly title: string
  readonly description?: string
  readonly fieldIds: ReadonlyArray<string>
  readonly formData: Readonly<Record<string, unknown>>
  readonly onFieldChange: (fieldId: string, value: unknown) => void
  readonly errors?: Readonly<Record<string, string>>
  readonly collapsible?: boolean
  readonly defaultExpanded?: boolean
}

/** Props for the ProviderSelector component */
export interface ProviderSelectorProps {
  readonly tabId: ConfigTabId
  readonly provider: string
  readonly model: string
  readonly voiceId?: string
  readonly onProviderChange: (provider: string) => void
  readonly onModelChange: (model: string) => void
  readonly onVoiceChange?: (voiceId: string) => void
  readonly errors?: Readonly<Record<string, string>>
}

/** Props for the CharacterSection component */
export interface CharacterSectionProps {
  readonly character: CharacterData | null | undefined
  readonly channelId: string
}
