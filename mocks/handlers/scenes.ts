import { rest } from "msw";
import { mockScenesDB } from "../data/scenes";
import type { Scene } from "@/lib/api";

const API_BASE = "http://localhost:8000/api";

export const sceneHandlers = [
  // GET /api/projects/:id/scenes
  rest.get(`${API_BASE}/projects/:id/scenes`, (req, res, ctx) => {
    const projectId = req.params.id as string;
    const scenesData = mockScenesDB.get(projectId);

    return res(ctx.status(200), ctx.json(scenesData));
  }),

  // PUT /api/projects/:id/scenes - Update scenes
  rest.put(`${API_BASE}/projects/:id/scenes`, async (req, res, ctx) => {
    const projectId = req.params.id as string;
    const body = await req.json<{ scenes: Scene[] }>();

    if (!body.scenes || !Array.isArray(body.scenes)) {
      return res(
        ctx.status(422),
        ctx.json({ detail: "Invalid request: scenes array required" })
      );
    }

    mockScenesDB.update(projectId, body.scenes);

    return res(
      ctx.status(200),
      ctx.json({
        message: "Scenes updated successfully",
        count: body.scenes.length,
      })
    );
  }),

  // POST /api/projects/:id/scenes/generate - AI generation (instant)
  rest.post(`${API_BASE}/projects/:id/scenes/generate`, (req, res, ctx) => {
    const projectId = req.params.id as string;
    const scenes = mockScenesDB.generate(projectId, 6);

    return res(
      ctx.status(200),
      ctx.json({
        success: true,
        message: "Scenes generated successfully",
        count: scenes.length,
        scenes,
      })
    );
  }),
];
