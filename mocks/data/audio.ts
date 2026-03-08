import type { AudioInfo } from "@/lib/api";
import { mockProjectsDB } from "./projects";

export class MockAudioDB {
  private audio: Map<string, AudioInfo>;

  constructor() {
    this.audio = new Map();
    this.initializeAudio();
  }

  private initializeAudio(): void {
    // Pre-populate audio for projects with progress >= 80%
    const projects = mockProjectsDB.getAll({ page_size: 100 }).projects;
    projects.forEach((project) => {
      if (project.progress >= 80) {
        this.audio.set(project.id, {
          filename: `${project.video_id}.mp3`,
          path: `/projects/${project.id}/audio/${project.video_id}.mp3`,
          exists: true,
          size_mb: 3.2 + Math.random() * 2, // 3.2 - 5.2 MB
          duration_seconds: 180 + Math.floor(Math.random() * 60), // 180-240 seconds
        });
      }
    });
  }

  get(projectId: string): AudioInfo {
    const audio = this.audio.get(projectId);

    if (!audio) {
      // Return empty audio info
      return {
        filename: "",
        path: "",
        exists: false,
      };
    }

    return audio;
  }

  upload(
    projectId: string,
    file: { name: string; size: number }
  ): AudioInfo {
    const audio: AudioInfo = {
      filename: file.name,
      path: `/projects/${projectId}/audio/${file.name}`,
      exists: true,
      size_mb: file.size / (1024 * 1024),
    };

    this.audio.set(projectId, audio);
    return audio;
  }

  delete(projectId: string): boolean {
    return this.audio.delete(projectId);
  }

  reset(): void {
    this.audio.clear();
    this.initializeAudio();
  }
}

export const mockAudioDB = new MockAudioDB();
