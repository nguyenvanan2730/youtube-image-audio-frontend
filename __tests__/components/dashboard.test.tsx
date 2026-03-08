/**
 * Example dashboard component test
 * Note: This is a basic example. Actual tests will depend on the dashboard component implementation.
 */

import { render, screen, waitFor } from "@/lib/test-utils";
import { server } from "@/mocks/server";
import { errorScenarios } from "@/mocks/scenarios/errors";

// This is a placeholder test since we don't have the actual DashboardPage component structure
describe("Dashboard Page (Example)", () => {
  it("example test - MSW handlers are working", async () => {
    // This test verifies that MSW is set up correctly
    const { getProjects } = await import("@/lib/api");
    const result = await getProjects();

    expect(result.projects.length).toBeGreaterThan(0);
    expect(result.total).toBeGreaterThan(0);
  });

  it("example test - error scenarios work", async () => {
    server.use(errorScenarios.serverError);

    const { getProjects } = await import("@/lib/api");

    await expect(getProjects()).rejects.toThrow();
  });

  // TODO: Add actual component tests when dashboard is implemented
  // Example structure:
  //
  // it('renders loading state initially', () => {
  //   render(<DashboardPage />);
  //   expect(screen.getByText(/loading/i)).toBeInTheDocument();
  // });
  //
  // it('displays projects after loading', async () => {
  //   render(<DashboardPage />);
  //   await waitFor(() => {
  //     expect(screen.getByText(/JTalk/i)).toBeInTheDocument();
  //   });
  // });
});
