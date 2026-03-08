import { rest } from "msw";
import { mockAudioDB } from "../data/audio";

const API_BASE = "http://localhost:8000/api";

export const audioHandlers = [
  // GET /api/projects/:id/audio
  rest.get(`${API_BASE}/projects/:id/audio`, (req, res, ctx) => {
    const projectId = req.params.id as string;
    const audio = mockAudioDB.get(projectId);

    return res(ctx.status(200), ctx.json(audio));
  }),

  // POST /api/projects/:id/audio/upload - Simple success
  rest.post(
    `${API_BASE}/projects/:id/audio/upload`,
    async (req, res, ctx) => {
      const projectId = req.params.id as string;

      // Mock file upload - just return success
      const audio = mockAudioDB.upload(projectId, {
        name: "test-audio.mp3",
        size: 5000000, // 5MB
      });

      return res(
        ctx.status(200),
        ctx.json({
          message: "Audio uploaded successfully",
          filename: audio.filename,
          size_mb: audio.size_mb,
        })
      );
    }
  ),

  // DELETE /api/projects/:id/audio
  rest.delete(`${API_BASE}/projects/:id/audio`, (req, res, ctx) => {
    const projectId = req.params.id as string;
    const deleted = mockAudioDB.delete(projectId);

    if (!deleted) {
      return res(
        ctx.status(404),
        ctx.json({ detail: "No audio file found for this project" })
      );
    }

    return res(
      ctx.status(200),
      ctx.json({
        message: "Audio deleted successfully",
      })
    );
  }),
];
