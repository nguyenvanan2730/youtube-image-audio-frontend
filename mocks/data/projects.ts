import type { Project, ProjectList } from "@/lib/api";

const VIDEO_TOPICS = [
  "watashi-no-yume",
  "gaman-suru-nai",
  "nihongo-benkyou",
  "japanese-culture",
  "tokyo-life",
  "grammar-basics",
  "everyday-conversation",
  "business-japanese",
  "travel-phrases",
  "food-vocabulary",
  "seasonal-expressions",
  "kanji-learning",
  "honorific-speech",
  "casual-conversation",
  "reading-practice",
  "listening-comprehension",
  "writing-practice",
  "pronunciation-guide",
  "particle-usage",
  "verb-conjugation",
  "adjective-forms",
  "counters-numbers",
  "time-expressions",
  "location-directions",
  "family-relationships",
];

function getStatusDistribution(index: number, total: number): "draft" | "in_progress" | "ready" | "archived" {
  if (index < 5) return "draft";
  if (index < 13) return "in_progress";
  if (index < 23) return "ready";
  return "archived";
}

function getProgressForStatus(status: string): number {
  switch (status) {
    case "draft":
      return Math.floor(Math.random() * 21); // 0-20
    case "in_progress":
      return 21 + Math.floor(Math.random() * 60); // 21-80
    case "ready":
      return 100;
    case "archived":
      return 100;
    default:
      return 0;
  }
}

function getChannelDistribution(index: number, total: number): { channel: string; channel_name: string; channel_id: number } {
  if (index < 12) return { channel: "channel-1-jtalk", channel_name: "JTalk", channel_id: 1 };
  if (index < 22) return { channel: "channel-2-quietshift", channel_name: "QuietShift", channel_id: 2 };
  return { channel: "channel-3-custom", channel_name: "CustomChannel", channel_id: 3 };
}

function generateDate(baseDate: Date, daysOffset: number): string {
  const date = new Date(baseDate);
  date.setDate(date.getDate() + daysOffset);
  return date.toISOString();
}

function generateTitle(index: number): string {
  const titles = [
    "Japanese Learning Journey",
    "Daily Conversation Practice",
    "Business Japanese Essentials",
    "Travel Phrases Collection",
    "Food & Restaurant Vocabulary",
    "Seasonal Greetings & Expressions",
    "Kanji Mastery Series",
    "Honorific Language Guide",
    "Casual Speaking Practice",
    "Reading Comprehension Course",
    "Listening Skills Development",
    "Writing Japanese Characters",
    "Perfect Pronunciation Guide",
    "Particle Usage Explained",
    "Verb Conjugation Patterns",
    "Adjective Forms & Usage",
    "Numbers & Counters",
    "Time Expressions",
    "Direction & Location",
    "Family & Relationships",
    "Grammar Fundamentals",
    "N5 Level Preparation",
    "N4 Level Study Guide",
    "N3 Reading Practice",
    "Advanced Conversation",
  ];
  return titles[index % titles.length];
}

function getCompletedSteps(progress: number): string[] {
  const steps: string[] = [];
  if (progress >= 20) steps.push("script");
  if (progress >= 40) steps.push("scenes");
  if (progress >= 60) steps.push("images");
  if (progress >= 80) steps.push("audio");
  if (progress >= 100) steps.push("export");
  return steps;
}

function getPendingSteps(progress: number): string[] {
  const allSteps = ["script", "scenes", "images", "audio", "export"];
  const completed = getCompletedSteps(progress);
  return allSteps.filter((step) => !completed.includes(step));
}

export function generateMockProjects(count: number = 25): Project[] {
  const projects: Project[] = [];
  const now = new Date();

  for (let i = 0; i < count; i++) {
    const status = getStatusDistribution(i, count);
    const progress = getProgressForStatus(status);
    const { channel, channel_name, channel_id } = getChannelDistribution(i, count);

    projects.push({
      id: `project-${String(i + 1).padStart(3, "0")}`,
      channel,
      channel_name,
      channel_id,
      video_id: `${i + 1}_${VIDEO_TOPICS[i % VIDEO_TOPICS.length]}`,
      title: generateTitle(i),
      status,
      progress,
      created_at: generateDate(now, -30 + i),
      updated_at: generateDate(now, -i),
      completed_steps: getCompletedSteps(progress),
      pending_steps: getPendingSteps(progress),
    });
  }

  return projects;
}

export class MockProjectsDB {
  private projects: Project[];

  constructor(initialProjects?: Project[]) {
    this.projects = initialProjects || generateMockProjects(25);
  }

  getAll(filters?: {
    channel?: string;
    status?: string;
    search?: string;
    page?: number;
    page_size?: number;
  }): ProjectList {
    let filtered = [...this.projects];

    if (filters?.channel) {
      filtered = filtered.filter((p) => p.channel === filters.channel);
    }
    if (filters?.status) {
      filtered = filtered.filter((p) => p.status === filters.status);
    }
    if (filters?.search) {
      const searchLower = filters.search.toLowerCase();
      filtered = filtered.filter(
        (p) =>
          p.title.toLowerCase().includes(searchLower) ||
          p.video_id?.toLowerCase().includes(searchLower)
      );
    }

    // Pagination
    const page = filters?.page || 1;
    const pageSize = filters?.page_size || 20;
    const start = (page - 1) * pageSize;
    const paginated = filtered.slice(start, start + pageSize);

    return {
      projects: paginated,
      total: filtered.length,
      page,
      page_size: pageSize,
    };
  }

  getById(id: string): Project | undefined {
    return this.projects.find((p) => p.id === id);
  }

  create(data: {
    channel: string;
    video_id: string;
    title?: string;
  }): Project {
    const newProject: Project = {
      id: `project-${String(this.projects.length + 1).padStart(3, "0")}`,
      channel: data.channel,
      video_id: data.video_id,
      title: data.title || `Project ${this.projects.length + 1}`,
      status: "draft",
      progress: 0,
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
      completed_steps: [],
      pending_steps: ["script", "scenes", "images", "audio", "export"],
    };

    this.projects.push(newProject);
    return newProject;
  }

  update(id: string, updates: Partial<Project>): Project | undefined {
    const index = this.projects.findIndex((p) => p.id === id);
    if (index === -1) return undefined;

    this.projects[index] = {
      ...this.projects[index],
      ...updates,
      updated_at: new Date().toISOString(),
    };

    return this.projects[index];
  }

  delete(id: string): boolean {
    const index = this.projects.findIndex((p) => p.id === id);
    if (index === -1) return false;

    this.projects.splice(index, 1);
    return true;
  }

  reset(): void {
    this.projects = generateMockProjects(25);
  }
}

export const mockProjectsDB = new MockProjectsDB();
