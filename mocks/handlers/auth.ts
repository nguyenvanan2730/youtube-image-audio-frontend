import { rest } from "msw";

const API_BASE = "http://localhost:8000/api";

export const authHandlers = [
  // POST /api/auth/login
  rest.post(`${API_BASE}/auth/login`, (req, res, ctx) => {
    return res(
      ctx.status(200),
      ctx.json({
        access_token: "mock-test-token",
        token_type: "bearer",
      })
    );
  }),

  // GET /api/auth/me
  rest.get(`${API_BASE}/auth/me`, (req, res, ctx) => {
    return res(
      ctx.status(200),
      ctx.json({
        id: 1,
        username: "admin",
        email: "admin@example.com",
        full_name: "Admin User",
        is_active: true,
        is_superadmin: true,
        created_at: "2024-01-01T00:00:00Z",
      })
    );
  }),
];
