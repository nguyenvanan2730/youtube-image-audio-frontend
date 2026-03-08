import { defineConfig, devices } from "@playwright/test";

export default defineConfig({
  // Task 040 - Admin Prompts Management E2E Tests
  testDir: "../tasks/040_admin-user-prompt-management-frontend/tests/e2e",
  fullyParallel: false, // Run serially to avoid race conditions
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 2 : 0,
  workers: process.env.CI ? 1 : undefined,
  reporter: "html",
  timeout: 60000, // 60 seconds per test
  use: {
    baseURL: "http://localhost:3000",
    trace: "on-first-retry",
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
