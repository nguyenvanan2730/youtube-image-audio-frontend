import { defineConfig, devices } from "@playwright/test";

export default defineConfig({
  // Keep e2e tests co-located with the Task specs/docs.
  // This path is relative to `frontend/`.
  testDir: "../tasks",
  testMatch: "**/tests/e2e/**/*.spec.ts",
  fullyParallel: false, // Run serially to avoid race conditions
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 2 : 0,
  workers: process.env.CI ? 1 : undefined,
  reporter: "html",
  timeout: 60000, // 60 seconds per test
  use: {
    baseURL: "http://localhost:3004",
    trace: "on-first-retry",
  },
  webServer: {
    command: "npm run dev",
    url: "http://localhost:3004",
    reuseExistingServer: true,
    timeout: 120000,
  },
  projects: [
    {
      name: "chromium",
      use: { ...devices["Desktop Chrome"] },
    },
  ],
  // Server should already be running - don't start a new one
  // webServer: {
  //   command: "pnpm dev",
  //   url: "http://localhost:3000",
  //   reuseExistingServer: true,
  // },
});
