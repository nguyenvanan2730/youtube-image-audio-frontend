import type { Scene, ScenesData } from "@/lib/api";
import { mockProjectsDB } from "./projects";

const SCENE_THEMES = [
  "a peaceful Japanese garden with cherry blossoms",
  "a busy Tokyo street intersection",
  "a traditional Japanese classroom",
  "a cozy coffee shop interior",
  "a serene mountain landscape",
  "a modern Japanese apartment",
  "a traditional izakaya restaurant",
  "a subway station platform",
];

const VOCAB_SETS = [
  ["今日", "きょう", "today"],
  ["勉強", "べんきょう", "study"],
  ["友達", "ともだち", "friend"],
  ["美味しい", "おいしい", "delicious"],
  ["楽しい", "たのしい", "fun"],
  ["難しい", "むずかしい", "difficult"],
  ["簡単", "かんたん", "easy"],
  ["大切", "たいせつ", "important"],
];

function getSceneTheme(index: number): string {
  return SCENE_THEMES[index % SCENE_THEMES.length];
}

function getVocabSet(index: number): string[] {
  return VOCAB_SETS[index % VOCAB_SETS.length];
}

export function generateMockScenes(
  projectId: string,
  count: number = 6
): Scene[] {
  const scenes: Scene[] = [];

  for (let i = 1; i <= count; i++) {
    scenes.push({
      index: i,
      text: `今日は${i}番目のシーンです。This is scene ${i} of the lesson. Let's learn together!`,
      vocab: getVocabSet(i - 1),
      scene_description: `A peaceful scene showing ${getSceneTheme(i - 1)}. The atmosphere is calm and educational, perfect for language learning.`,
      voice_over: `Scene ${i}: ${getSceneTheme(i - 1)}. Pay attention to the vocabulary and grammar patterns presented here.`,
    });
  }

  return scenes;
}

export class MockScenesDB {
  private scenes: Map<string, Scene[]>;

  constructor() {
    this.scenes = new Map();
    this.initializeScenes();
  }

  private initializeScenes(): void {
    // Pre-populate scenes for projects with progress >= 20%
    const projects = mockProjectsDB.getAll({ page_size: 100 }).projects;
    projects.forEach((project) => {
      if (project.progress >= 20) {
        const sceneCount = 5 + Math.floor(Math.random() * 4); // 5-8 scenes
        this.scenes.set(project.id, generateMockScenes(project.id, sceneCount));
      }
    });
  }

  get(projectId: string): ScenesData {
    const scenes = this.scenes.get(projectId) || [];
    return { scenes: scenes as unknown as ScenesData["scenes"] };
  }

  update(projectId: string, scenes: Scene[]): void {
    this.scenes.set(projectId, scenes);
  }

  generate(projectId: string, count: number = 6): Scene[] {
    const scenes = generateMockScenes(projectId, count);
    this.scenes.set(projectId, scenes);
    return scenes;
  }

  delete(projectId: string): boolean {
    return this.scenes.delete(projectId);
  }

  reset(): void {
    this.scenes.clear();
    this.initializeScenes();
  }
}

export const mockScenesDB = new MockScenesDB();
