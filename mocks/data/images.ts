import type { ImageInfo, ImagesData } from "@/lib/api";
import { mockProjectsDB } from "./projects";
import { mockScenesDB } from "./scenes";

export function generateMockImages(
  projectId: string,
  sceneCount: number
): ImagesData {
  const images: ImageInfo[] = [];
  // Randomly generate some images (not all) for realism
  const generatedCount = Math.floor(sceneCount * 0.6); // ~60% generated

  for (let i = 0; i < sceneCount; i++) {
    const exists = i < generatedCount;
    images.push({
      scene_index: i + 1,
      filename: `scene_${String(i + 1).padStart(3, "0")}.png`,
      path: `/projects/${projectId}/images/scene_${String(i + 1).padStart(3, "0")}.png`,
      prompt: `Generate an educational image for scene ${i + 1}: A peaceful Japanese learning environment with clear visual elements for language comprehension.`,
      exists,
    });
  }

  return {
    images,
    total: sceneCount,
    generated: generatedCount,
  };
}

export class MockImagesDB {
  private images: Map<string, ImagesData>;

  constructor() {
    this.images = new Map();
    this.initializeImages();
  }

  private initializeImages(): void {
    // Pre-populate images for projects with progress >= 40%
    const projects = mockProjectsDB.getAll({ page_size: 100 }).projects;
    projects.forEach((project) => {
      if (project.progress >= 40) {
        const scenesData = mockScenesDB.get(project.id);
        const sceneCount = scenesData.scenes.length;
        if (sceneCount > 0) {
          const imagesData = generateMockImages(project.id, sceneCount);
          // For projects at 100%, all images should exist
          if (project.progress === 100) {
            imagesData.images.forEach((img) => (img.exists = true));
            imagesData.generated = imagesData.total;
          }
          this.images.set(project.id, imagesData);
        }
      }
    });
  }

  get(projectId: string): ImagesData {
    let imagesData = this.images.get(projectId);

    if (!imagesData) {
      // Generate based on scenes if available
      const scenesData = mockScenesDB.get(projectId);
      const sceneCount = scenesData.scenes.length;

      if (sceneCount > 0) {
        imagesData = generateMockImages(projectId, sceneCount);
        this.images.set(projectId, imagesData);
      } else {
        // No scenes yet, return empty
        imagesData = {
          images: [],
          total: 0,
          generated: 0,
        };
      }
    }

    return imagesData;
  }

  generate(projectId: string, sceneIndices?: number[]): ImagesData {
    const imagesData = this.get(projectId);

    if (sceneIndices && sceneIndices.length > 0) {
      // Generate specific scenes
      sceneIndices.forEach((idx) => {
        const image = imagesData.images.find((img) => img.scene_index === idx);
        if (image) {
          image.exists = true;
        }
      });
      imagesData.generated = imagesData.images.filter(
        (img) => img.exists
      ).length;
    } else {
      // Generate all images
      imagesData.images.forEach((img) => (img.exists = true));
      imagesData.generated = imagesData.total;
    }

    this.images.set(projectId, imagesData);
    return imagesData;
  }

  delete(projectId: string): boolean {
    return this.images.delete(projectId);
  }

  reset(): void {
    this.images.clear();
    this.initializeImages();
  }
}

export const mockImagesDB = new MockImagesDB();
