import { rest } from "msw";
import { mockChannels, mockCharacters } from "../data/channels";

const API_BASE = "http://localhost:8000/api";

export const channelHandlers = [
  // GET /api/channels
  rest.get(`${API_BASE}/channels`, (req, res, ctx) => {
    return res(ctx.status(200), ctx.json({ channels: mockChannels }));
  }),

  // GET /api/channels/:id/characters
  rest.get(`${API_BASE}/channels/:id/characters`, (req, res, ctx) => {
    const channelId = req.params.id as string;
    const characters = mockCharacters[channelId] || [];

    if (characters.length === 0) {
      return res(
        ctx.status(404),
        ctx.json({ detail: "No characters found for this channel" })
      );
    }

    return res(ctx.status(200), ctx.json({ characters }));
  }),
];
