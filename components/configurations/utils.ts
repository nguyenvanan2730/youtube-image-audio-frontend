/**
 * Configuration utility functions for normalizing, denormalizing,
 * formatting, and mapping configuration data.
 *
 * Handles both flat (new) and nested (legacy) config formats transparently.
 */

import type { ConfigTabId, ConfigKey, AnyConfigData } from './types'

// ============================================================================
// Known Provider Keys
// ============================================================================

/**
 * Provider identifier strings that may appear as nested sub-objects
 * in legacy config format. When we encounter these as object-typed
 * keys in a config, we flatten them into the top level.
 */
const KNOWN_PROVIDER_KEYS: ReadonlyArray<string> = [
  'gemini',
  'imagen',
  'elevenlabs',
  'google_cloud',
  'google',
  'minimax',
  'openai',
  'deepseek',
  'claude',
] as const

// ============================================================================
// Provider Display Names
// ============================================================================

const PROVIDER_DISPLAY_NAMES: Readonly<Record<string, string>> = {
  gemini: 'Gemini',
  imagen: 'Imagen',
  elevenlabs: 'ElevenLabs',
  google_cloud: 'Google Cloud',
  google: 'Google',
  minimax: 'MiniMax',
  openai: 'OpenAI',
  deepseek: 'DeepSeek',
  claude: 'Claude',
}

// ============================================================================
// Tab to ConfigKey Mapping
// ============================================================================

const TAB_CONFIG_MAP: Readonly<Record<string, ConfigKey>> = {
  imagen: 'config_imagen',
  tts: 'config_tts',
  script: 'config_llm',
  scenes: 'config_llm',
  subtitle: 'config_subtitle',
  video: 'config_video',
  pipeline: 'config_pipeline',
}

// ============================================================================
// normalizeConfig
// ============================================================================

/**
 * Converts a config from nested (legacy) format to flat format.
 *
 * In the nested format, provider-specific fields live under a sub-object
 * keyed by the provider name:
 * ```
 * { provider: "gemini", gemini: { model: "...", api_key_env: "..." }, aspect_ratio: "16:9" }
 * ```
 *
 * In the flat format, all fields live at the top level:
 * ```
 * { provider: "gemini", model: "...", api_key_env: "...", aspect_ratio: "16:9" }
 * ```
 *
 * If the config is already flat, it is returned unchanged.
 * Top-level fields take priority over nested fields on conflict.
 *
 * @param config - The config object (flat or nested)
 * @returns A new flat config object
 */
export function normalizeConfig(
  config: AnyConfigData | null | undefined
): Record<string, unknown> {
  if (!config || typeof config !== 'object') {
    return {}
  }

  const result: Record<string, unknown> = {}
  const providerKey =
    typeof config.provider === 'string' ? config.provider : null

  // First pass: extract fields from nested provider sub-objects
  for (const [key, value] of Object.entries(config)) {
    if (
      KNOWN_PROVIDER_KEYS.includes(key) &&
      value !== null &&
      typeof value === 'object' &&
      !Array.isArray(value)
    ) {
      // This is a nested provider sub-object -- extract its fields
      for (const [nestedKey, nestedValue] of Object.entries(
        value as Record<string, unknown>
      )) {
        // Only set if not already present (top-level wins later)
        if (!(nestedKey in result)) {
          result[nestedKey] = nestedValue
        }
      }
    }
  }

  // Second pass: copy all top-level non-provider-object fields
  // These override anything extracted from nested objects
  for (const [key, value] of Object.entries(config)) {
    if (
      KNOWN_PROVIDER_KEYS.includes(key) &&
      value !== null &&
      typeof value === 'object' &&
      !Array.isArray(value)
    ) {
      // Skip nested provider sub-objects (already extracted)
      continue
    }
    result[key] = value
  }

  return result
}

// ============================================================================
// denormalizeConfig
// ============================================================================

/**
 * Converts a flat config back to the original format for saving.
 *
 * If the original config used nested format (had a provider sub-object),
 * the function re-nests the provider-specific fields back under that key.
 * If the original was flat or null, the current config is returned as-is.
 *
 * If the provider has changed from the original, the nested format is
 * not applied since the original sub-object key no longer matches.
 *
 * @param current - The current flat config
 * @param original - The original config (to detect format)
 * @returns Config in the same format as the original
 */
export function denormalizeConfig(
  current: AnyConfigData | null | undefined,
  original: AnyConfigData | null | undefined
): Record<string, unknown> {
  if (!current || typeof current !== 'object') {
    return {}
  }

  if (!original || typeof original !== 'object') {
    return { ...current }
  }

  // Find the nested provider key in the original
  const originalProvider =
    typeof original.provider === 'string' ? original.provider : null
  const currentProvider =
    typeof current.provider === 'string' ? current.provider : null

  // If provider changed, don't try to restore old nested format
  if (originalProvider !== currentProvider) {
    return { ...current }
  }

  // Find which provider key was nested in the original
  let nestedProviderKey: string | null = null
  let originalNestedKeys: ReadonlyArray<string> = []

  for (const key of KNOWN_PROVIDER_KEYS) {
    const value = original[key]
    if (
      value !== null &&
      value !== undefined &&
      typeof value === 'object' &&
      !Array.isArray(value)
    ) {
      nestedProviderKey = key
      originalNestedKeys = Object.keys(value as Record<string, unknown>)
      break
    }
  }

  // If no nested format was used originally, return flat
  if (!nestedProviderKey) {
    return { ...current }
  }

  // Rebuild the nested format
  const result: Record<string, unknown> = {}
  const nestedObj: Record<string, unknown> = {}

  for (const [key, value] of Object.entries(current)) {
    if (originalNestedKeys.includes(key)) {
      // This field belongs inside the nested provider object
      nestedObj[key] = value
    } else if (key === 'voice_id' || key === 'voice_name') {
      // Always nest voice-related fields if we're using nested format
      // (even if they weren't in the original)
      nestedObj[key] = value
    } else {
      result[key] = value
    }
  }

  result[nestedProviderKey] = nestedObj

  return result
}

// ============================================================================
// getProviderDisplayName
// ============================================================================

/**
 * Converts a provider identifier to a human-readable display name.
 *
 * @param provider - Provider identifier string (e.g., "elevenlabs")
 * @returns Human-readable name (e.g., "ElevenLabs")
 */
export function getProviderDisplayName(provider: string): string {
  if (!provider) {
    return ''
  }

  const known = PROVIDER_DISPLAY_NAMES[provider]
  if (known) {
    return known
  }

  // Fallback: capitalize first letter
  return provider.charAt(0).toUpperCase() + provider.slice(1)
}

// ============================================================================
// getTabConfigType
// ============================================================================

/**
 * Maps a configuration tab ID to the corresponding backend config_key.
 *
 * Multiple tabs can map to the same config key (e.g., both "script" and
 * "scenes" tabs use "config_llm").
 *
 * @param tabId - The UI tab identifier
 * @returns The config_key string, or null for tabs without a config key
 */
export function getTabConfigType(tabId: ConfigTabId | string): ConfigKey | null {
  return TAB_CONFIG_MAP[tabId] ?? null
}

// ============================================================================
// formatConfigValue
// ============================================================================

/**
 * Formats a configuration value for human-readable display.
 *
 * Handles strings, numbers, booleans, arrays, objects, null, and undefined.
 * When fieldKey is "provider", applies provider display name formatting.
 *
 * @param value - The raw config value
 * @param fieldKey - Optional field key for context-specific formatting
 * @returns Formatted display string
 */
export function formatConfigValue(
  value: unknown,
  fieldKey?: string
): string {
  if (value === null || value === undefined) {
    return 'Not set'
  }

  if (typeof value === 'boolean') {
    return value ? 'Yes' : 'No'
  }

  if (Array.isArray(value)) {
    return value.length === 0 ? 'None' : value.join(', ')
  }

  if (typeof value === 'object') {
    return JSON.stringify(value)
  }

  if (typeof value === 'number') {
    // If fieldKey is "provider", this is unusual but handle gracefully
    return String(value)
  }

  // String value
  if (fieldKey === 'provider' && typeof value === 'string') {
    return getProviderDisplayName(value)
  }

  return String(value)
}
