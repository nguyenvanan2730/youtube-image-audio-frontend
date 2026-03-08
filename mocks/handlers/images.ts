import { rest } from "msw";
import { mockImagesDB } from "../data/images";

const API_BASE = "http://localhost:8000/api";

export const imageHandlers = [
  // GET /api/projects/:id/images
  rest.get(`${API_BASE}/projects/:id/images`, (req, res, ctx) => {
    const projectId = req.params.id as string;
    const images = mockImagesDB.get(projectId);

    return res(ctx.status(200), ctx.json(images));
  }),

  // POST /api/projects/:id/images/generate - Instant success
  rest.post(
    `${API_BASE}/projects/:id/images/generate`,
    async (req, res, ctx) => {
      const projectId = req.params.id as string;
      const body = await req.json<{ scene_indices?: number[] }>();

      const images = mockImagesDB.generate(projectId, body.scene_indices);

      const count = body.scene_indices
        ? body.scene_indices.length
        : images.total;

      return res(
        ctx.status(200),
        ctx.json({
          message: `Generated ${count} image(s) successfully`,
          generated: images.generated,
          total: images.total,
        })
      );
    }
  ),
];
