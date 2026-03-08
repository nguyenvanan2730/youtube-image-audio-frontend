import { authHandlers } from "./auth";
import { projectHandlers } from "./projects";
import { channelHandlers } from "./channels";
import { sceneHandlers } from "./scenes";
import { imageHandlers } from "./images";
import { audioHandlers } from "./audio";
// Admin handlers are disabled since we're using real backend API
// import { adminHandlers } from "./admin";

export const handlers = [
  ...authHandlers,
  ...projectHandlers,
  ...channelHandlers,
  ...sceneHandlers,
  ...imageHandlers,
  ...audioHandlers,
  // ...adminHandlers,
];
