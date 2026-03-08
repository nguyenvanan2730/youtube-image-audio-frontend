/**
 * Centralized language validation and resolution utility for frontend.
 *
 * Enforces consistent language handling pattern:
 * - explicit parameter > channel language > null (error case)
 */

/**
 * Supported language codes.
 */
export const SUPPORTED_LANGUAGES = ['en', 'vi', 'ja'] as const;
export type LanguageCode = (typeof SUPPORTED_LANGUAGES)[number];

/**
 * Resolve language following the priority chain.
 *
 * Resolution priority: explicit parameter > channel language > null
 *
 * @param explicitLanguage - Explicitly provided language code (e.g., from request body)
 * @param channelLanguage - Channel's configured language code
 * @returns Resolved language code, or null if no language available
 *
 * @example
 * resolveLanguage("ja", "en") // returns "ja" (explicit wins)
 * resolveLanguage(null, "en") // returns "en" (channel fallback)
 * resolveLanguage(null, null) // returns null (error case)
 */
export function resolveLanguage(
  explicitLanguage: string | null | undefined,
  channelLanguage: string | null | undefined
): string | null {
  // Explicit language takes priority
  if (explicitLanguage && explicitLanguage.trim() !== '') {
    return explicitLanguage.trim();
  }

  // Fall back to channel language
  if (channelLanguage && channelLanguage.trim() !== '') {
    return channelLanguage.trim();
  }

  // No language available
  return null;
}

/**
 * Validate that language is available. Throws if missing.
 *
 * @param channelLanguage - Channel's configured language code
 * @param context - Optional context string for error message (e.g., "project 21")
 * @returns Validated channel language code
 * @throws Error if channel language is missing or empty
 *
 * @example
 * requireLanguage("en") // returns "en"
 * requireLanguage(null) // throws Error
 */
export function requireLanguage(
  channelLanguage: string | null | undefined,
  context?: string
): string {
  if (!channelLanguage || channelLanguage.trim() === '') {
    throw new Error(
      `Channel language not configured.${context ? ` ${context}.` : ''} Configure channel language in channel settings.`
    );
  }
  return channelLanguage.trim();
}

/**
 * Check if a language code is supported.
 *
 * @param language - Language code to check
 * @returns true if language is supported
 */
export function isLanguageSupported(language: string | null | undefined): language is LanguageCode {
  if (!language) return false;
  return SUPPORTED_LANGUAGES.includes(language.toLowerCase() as LanguageCode);
}

/**
 * Normalize language code (lowercase, trim).
 *
 * @param language - Language code to normalize
 * @returns Normalized language code, or null if not provided
 */
export function normalizeLanguage(language: string | null | undefined): string | null {
  if (!language) return null;
  return language.trim().toLowerCase();
}
