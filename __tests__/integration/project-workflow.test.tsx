/**
 * Example integration test for project workflow
 * Tests the complete flow of creating and managing a project
 */

import { mockProjectsDB } from "@/mocks/data/projects";
import { mockScenesDB } from "@/mocks/data/scenes";
import { mockImagesDB } from "@/mocks/data/images";
import { mockAudioDB } from "@/mocks/data/audio";

describe("Project Workflow Integration", () => {
  beforeEach(() => {
    // Reset all mock databases before each test
    mockProjectsDB.reset();
    mockScenesDB.reset();
    mockImagesDB.reset();
    mockAudioDB.reset();
  });

  it("completes full project lifecycle", async () => {
    const {
      createProject,
      getProject,
      getScenes,
      generateScenes,
      getImages,
      generateImages,
      getAudioInfo,
    } = await import("@/lib/api");

    // 1. Create a new project
    const newProject = await createProject({
      channel: "channel-1-jtalk",
      video_id: "999_integration-test",
      title: "Integration Test Project",
    });

    expect(newProject.status).toBe("draft");
    expect(newProject.progress).toBe(0);
    expect(newProject.pending_steps).toContain("script");

    // 2. Generate scenes
    const scenesResult = await generateScenes(newProject.id);
    expect(scenesResult.success).toBe(true);
    expect(scenesResult.scenes).toBeDefined();
    expect(scenesResult.scenes.length).toBeGreaterThan(0);

    // 3. Verify scenes were created
    const scenesData = await getScenes(newProject.id);
    expect(scenesData.scenes.length).toBe(scenesResult.scenes.length);

    // 4. Generate images for all scenes
    const imagesResult = await generateImages(newProject.id);
    expect(imagesResult.message).toContain("Generated");

    // 5. Verify images were generated
    const imagesData = await getImages(newProject.id);
    expect(imagesData.total).toBe(scenesResult.scenes.length);
    expect(imagesData.generated).toBe(scenesResult.scenes.length);

    // 6. Check audio (initially empty for new projects)
    const audioData = await getAudioInfo(newProject.id);
    expect(audioData.exists).toBe(false);

    // 7. Verify project can be retrieved
    const finalProject = await getProject(newProject.id);
    expect(finalProject.id).toBe(newProject.id);
  });

  it("handles partial project completion", async () => {
    const { createProject, generateScenes, getScenes } = await import(
      "@/lib/api"
    );

    // Create project
    const project = await createProject({
      channel: "channel-2-quietshift",
      video_id: "888_partial-test",
    });

    // Only generate scenes, don't complete other steps
    await generateScenes(project.id);

    const scenesData = await getScenes(project.id);
    expect(scenesData.scenes.length).toBeGreaterThan(0);

    // Images should exist but some may not be generated yet
    const { getImages, getAudioInfo } = await import("@/lib/api");
    const imagesData = await getImages(project.id);
    const audioData = await getAudioInfo(project.id);

    // Images are created but may not all be generated
    expect(imagesData.total).toBe(scenesData.scenes.length);
    expect(imagesData.generated).toBeLessThanOrEqual(imagesData.total);

    // Audio should not exist for new projects
    expect(audioData.exists).toBe(false);
  });

  it("maintains data consistency across operations", async () => {
    const { getProjects, createProject } = await import("@/lib/api");

    // Get initial count
    const initialProjects = await getProjects();
    const initialCount = initialProjects.total;

    // Create multiple projects
    await createProject({
      channel: "channel-1-jtalk",
      video_id: "111_test-1",
    });
    await createProject({
      channel: "channel-2-quietshift",
      video_id: "222_test-2",
    });

    // Verify count increased
    const updatedProjects = await getProjects();
    expect(updatedProjects.total).toBe(initialCount + 2);

    // Verify filtering still works
    const jtalkProjects = await getProjects({ channel: "channel-1-jtalk" });
    const quietshiftProjects = await getProjects({
      channel: "channel-2-quietshift",
    });

    expect(
      jtalkProjects.projects.every((p) => p.channel === "channel-1-jtalk")
    ).toBe(true);
    expect(
      quietshiftProjects.projects.every(
        (p) => p.channel === "channel-2-quietshift"
      )
    ).toBe(true);
  });
});
