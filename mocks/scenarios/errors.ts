import { rest } from "msw";

const API_BASE = "http://localhost:8000/api";

/**
 * Error scenario handlers for testing error states in the UI
 * Use these in tests via: server.use(errorScenarios.networkError)
 */
export const errorScenarios = {
  // Network errors (connection failure)
  networkError: rest.get(`${API_BASE}/projects`, (req, res) => {
    return res.networkError("Failed to connect");
  }),

  // Server errors (500)
  serverError: rest.get(`${API_BASE}/projects`, (req, res, ctx) => {
    return res(
      ctx.status(500),
      ctx.json({ detail: "Internal server error" })
    );
  }),

  // Not found (404)
  projectNotFound: rest.get(`${API_BASE}/projects/:id`, (req, res, ctx) => {
    return res(ctx.status(404), ctx.json({ detail: "Project not found" }));
  }),

  // Validation errors (422)
  validationError: rest.post(`${API_BASE}/projects`, (req, res, ctx) => {
    return res(
      ctx.status(422),
      ctx.json({
        detail: "Invalid video_id format. Must match pattern: number_text",
      })
    );
  }),

  // Scene generation failures (503)
  sceneGenerationError: rest.post(
    `${API_BASE}/projects/:id/scenes/generate`,
    (req, res, ctx) => {
      return res(
        ctx.status(503),
        ctx.json({ detail: "Failed to generate scenes: AI service unavailable" })
      );
    }
  ),

  // Image generation failures (503)
  imageGenerationError: rest.post(
    `${API_BASE}/projects/:id/images/generate`,
    (req, res, ctx) => {
      return res(
        ctx.status(503),
        ctx.json({ detail: "Failed to generate images: AI service unavailable" })
      );
    }
  ),

  // Upload errors (413 - file too large)
  uploadFileTooLarge: rest.post(
    `${API_BASE}/projects/:id/audio/upload`,
    (req, res, ctx) => {
      return res(
        ctx.status(413),
        ctx.json({ detail: "File too large. Maximum size is 50MB" })
      );
    }
  ),

  // Upload errors (422 - wrong format)
  uploadWrongFormat: rest.post(
    `${API_BASE}/projects/:id/audio/upload`,
    (req, res, ctx) => {
      return res(
        ctx.status(422),
        ctx.json({ detail: "Invalid file format. Only MP3 files are supported" })
      );
    }
  ),

  // Channels not available
  channelsUnavailable: rest.get(`${API_BASE}/channels`, (req, res, ctx) => {
    return res(
      ctx.status(503),
      ctx.json({ detail: "Channel service temporarily unavailable" })
    );
  }),

  // Unauthorized (401)
  unauthorized: rest.get(`${API_BASE}/projects`, (req, res, ctx) => {
    return res(
      ctx.status(401),
      ctx.json({ detail: "Authentication required" })
    );
  }),

  // Forbidden (403)
  forbidden: rest.get(`${API_BASE}/projects/:id`, (req, res, ctx) => {
    return res(
      ctx.status(403),
      ctx.json({ detail: "You don't have permission to access this project" })
    );
  }),
};

/**
 * Helper function to use error scenarios in tests
 * @example
 * import { server } from '@/mocks/server';
 * import { useErrorScenario } from '@/mocks/scenarios/errors';
 *
 * test('handles server error', async () => {
 *   server.use(useErrorScenario('serverError'));
 *   // ... test code
 * });
 */
export function useErrorScenario(
  scenario: keyof typeof errorScenarios
): ReturnType<typeof rest.get> {
  return errorScenarios[scenario];
}
