import {
  getProjects,
  getProject,
  createProject,
  getChannels,
} from "@/lib/api";
import { server } from "@/mocks/server";
import { errorScenarios } from "@/mocks/scenarios/errors";

describe("API Client", () => {
  describe("getProjects", () => {
    it("fetches projects successfully", async () => {
      const result = await getProjects();

      expect(result).toHaveProperty("projects");
      expect(result).toHaveProperty("total");
      expect(Array.isArray(result.projects)).toBe(true);
      expect(result.projects.length).toBeGreaterThan(0);
    });

    it("filters projects by channel", async () => {
      const result = await getProjects({ channel: "channel-1-jtalk" });

      result.projects.forEach((project) => {
        expect(project.channel).toBe("channel-1-jtalk");
      });
    });

    it("filters projects by status", async () => {
      const result = await getProjects({ status: "ready" });

      result.projects.forEach((project) => {
        expect(project.status).toBe("ready");
      });
    });

    it("handles pagination", async () => {
      const page1 = await getProjects({ page: 1, page_size: 5 });
      const page2 = await getProjects({ page: 2, page_size: 5 });

      expect(page1.projects.length).toBeLessThanOrEqual(5);
      expect(page2.projects.length).toBeLessThanOrEqual(5);

      if (page1.projects.length > 0 && page2.projects.length > 0) {
        expect(page1.projects[0].id).not.toBe(page2.projects[0].id);
      }
    });

    it("handles server errors", async () => {
      server.use(errorScenarios.serverError);

      await expect(getProjects()).rejects.toThrow();
    });
  });

  describe("getProject", () => {
    it("fetches single project by ID", async () => {
      const project = await getProject("project-001");

      expect(project.id).toBe("project-001");
      expect(project).toHaveProperty("title");
      expect(project).toHaveProperty("status");
      expect(project).toHaveProperty("channel");
    });

    it("throws error for non-existent project", async () => {
      await expect(getProject("non-existent")).rejects.toThrow();
    });
  });

  describe("createProject", () => {
    it("creates new project successfully", async () => {
      const newProject = await createProject({
        channel: "channel-1-jtalk",
        video_id: "99_test-video",
        title: "Test Project",
      });

      expect(newProject).toHaveProperty("id");
      expect(newProject.channel).toBe("channel-1-jtalk");
      expect(newProject.video_id).toBe("99_test-video");
      expect(newProject.status).toBe("draft");
      expect(newProject.progress).toBe(0);
    });

    it("handles validation errors", async () => {
      server.use(errorScenarios.validationError);

      await expect(
        createProject({
          channel: "channel-1-jtalk",
          video_id: "invalid",
        })
      ).rejects.toThrow();
    });
  });

  describe("getChannels", () => {
    it("fetches all channels", async () => {
      const result = await getChannels();

      expect(result).toHaveProperty("channels");
      expect(Array.isArray(result.channels)).toBe(true);
      expect(result.channels.length).toBeGreaterThan(0);

      // Check channel structure
      const channel = result.channels[0];
      expect(channel).toHaveProperty("id");
      expect(channel).toHaveProperty("name");
      expect(channel).toHaveProperty("description");
    });

    it("handles service unavailable error", async () => {
      server.use(errorScenarios.channelsUnavailable);

      await expect(getChannels()).rejects.toThrow();
    });
  });
});
