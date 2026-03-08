// MSW 1.x uses 'msw' as the main entry point
import { setupWorker } from "msw";
import { handlers } from "./handlers";

export const worker = setupWorker(...handlers);

// Enable detailed logging in development
// Note: MSW 1.x has different event signatures than 2.x
// Keeping logging simple to avoid compatibility issues
if (process.env.NODE_ENV === "development") {
  console.log("[MSW] Worker initialized in development mode");
}
