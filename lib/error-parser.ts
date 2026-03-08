/**
 * Utility functions for parsing API errors into user-friendly messages.
 * Handles FastAPI/Pydantic validation errors and other error formats.
 */

interface ValidationError {
  type: string;
  loc: (string | number)[];
  msg: string;
  input?: unknown;
}

interface ApiError {
  detail?: string | ValidationError[] | unknown;
}

/**
 * Parse FastAPI error responses into user-friendly error messages.
 *
 * Handles:
 * - Pydantic validation errors (422 responses with array of errors)
 * - String error messages
 * - Unknown error formats
 *
 * @param error - Error object from API response
 * @returns User-friendly error message string
 *
 * @example
 * // Pydantic validation error
 * parseApiError({
 *   detail: [
 *     { type: "missing", loc: ["body", "voice_id"], msg: "Field required" }
 *   ]
 * })
 * // Returns: "voice_id: Field required"
 *
 * @example
 * // String error
 * parseApiError({ detail: "Scene not found" })
 * // Returns: "Scene not found"
 */
export function parseApiError(error: unknown): string {
  if (!error || typeof error !== 'object') {
    return 'An unexpected error occurred';
  }

  const apiError = error as ApiError;

  if (!('detail' in apiError)) {
    return 'An unexpected error occurred';
  }

  const detail = apiError.detail;

  // Handle Pydantic validation errors (array format)
  if (Array.isArray(detail)) {
    const messages = detail
      .map((err: ValidationError) => {
        // Extract field name from location path, skipping 'body' prefix
        const field = err.loc?.slice(1).join('.') || 'field';
        return `${field}: ${err.msg}`;
      })
      .filter(Boolean);

    return messages.length > 0
      ? messages.join(', ')
      : 'Validation error occurred';
  }

  // Handle string error messages
  if (typeof detail === 'string') {
    return detail;
  }

  // Fallback for unknown error formats
  return 'An unexpected error occurred';
}
