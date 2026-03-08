import { rest } from "msw";
import { mockProjectsDB } from "../data/projects";

const API_BASE = "http://localhost:8000/api";

export const projectHandlers = [
  // GET /api/projects - List projects with filters
  rest.get(`${API_BASE}/projects`, (req, res, ctx) => {
    const channel = req.url.searchParams.get("channel") || undefined;
    const status = req.url.searchParams.get("status") || undefined;
    const search = req.url.searchParams.get("search") || undefined;
    const page = Number(req.url.searchParams.get("page")) || 1;
    const page_size = Number(req.url.searchParams.get("page_size")) || 20;

    // Check for error scenario flag
    if (req.url.searchParams.get("_mock_error") === "true") {
      return res(
        ctx.status(500),
        ctx.json({ detail: "Failed to fetch projects from database" })
      );
    }

    const result = mockProjectsDB.getAll({
      channel,
      status,
      search,
      page,
      page_size,
    });
    return res(ctx.status(200), ctx.json(result));
  }),

  // GET /api/projects/:id - Get single project
  rest.get(`${API_BASE}/projects/:id`, (req, res, ctx) => {
    const project = mockProjectsDB.getById(req.params.id as string);

    if (!project) {
      return res(ctx.status(404), ctx.json({ detail: "Project not found" }));
    }

    return res(ctx.status(200), ctx.json(project));
  }),

  // POST /api/projects - Create project (instant success)
  rest.post(`${API_BASE}/projects`, async (req, res, ctx) => {
    const body = await req.json();

    // Basic validation
    if (!body.channel || !body.video_id) {
      return res(
        ctx.status(422),
        ctx.json({ detail: "Missing required fields: channel and video_id" })
      );
    }

    const newProject = mockProjectsDB.create(body);

    return res(ctx.status(201), ctx.json(newProject));
  }),
];
