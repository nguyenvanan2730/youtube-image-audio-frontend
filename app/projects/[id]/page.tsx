"use client";

import { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import { getProject, type Project } from "@/lib/api";
import Link from "next/link";

const PIPELINE_STEPS = [
  { id: "script", label: "Script", emoji: "📝" },
  { id: "scenes", label: "Scenes", emoji: "🎬" },
  { id: "images", label: "Images", emoji: "🖼️" },
  { id: "audio", label: "Audio", emoji: "🎵" },
  { id: "subtitles", label: "Subtitles", emoji: "💬" },
  { id: "metadata", label: "Metadata", emoji: "📋" },
  { id: "export", label: "Export", emoji: "📦" },
];

export default function ProjectOverviewPage() {
  const params = useParams();
  const projectId = params.id as string;

  const [project, setProject] = useState<Project | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    async function fetchProject() {
      try {
        const data = await getProject(projectId);
        setProject(data);
      } catch (err) {
        setError(err instanceof Error ? err.message : "Failed to load project");
      } finally {
        setLoading(false);
      }
    }

    fetchProject();
  }, [projectId]);

  if (loading) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary mx-auto mb-4"></div>
          <p className="text-muted-foreground">Loading project...</p>
        </div>
      </div>
    );
  }

  if (error || !project) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <div className="bg-primary/10 border border-primary/30 rounded-lg p-6 max-w-md">
          <h2 className="text-primary font-semibold mb-2">Error</h2>
          <p className="text-primary">{error || "Project not found"}</p>
          <Link
            href="/dashboard"
            className="mt-4 inline-block px-4 py-2 gradient-primary-btn text-foreground rounded"
          >
            Back to Dashboard
          </Link>
        </div>
      </div>
    );
  }

  const currentStepIndex = PIPELINE_STEPS.findIndex(
    (step) => !project.completed_steps.includes(step.id)
  );

  return (
    <div className="min-h-screen bg-background">
      {/* Top Bar */}
      <header className="bg-card border-b border-border">
        <div className="container mx-auto px-6 py-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-4">
              <Link
                href="/dashboard"
                className="text-muted-foreground hover:text-foreground"
              >
                ← Back to Dashboard
              </Link>
              <div className="border-l border-border pl-4">
                <div className="text-sm text-muted-foreground">Project</div>
                <div className="font-semibold text-foreground">{project.video_id}</div>
              </div>
            </div>
            <div className="flex items-center gap-4">
              <div className="text-sm text-muted-foreground">
                Progress: {project.progress}%
              </div>
              <div className="w-32 bg-muted rounded-full h-2">
                <div
                  className="bg-gradient-to-r from-primary to-primary-dark h-2 rounded-full"
                  style={{ width: `${project.progress}%` }}
                />
              </div>
            </div>
          </div>
        </div>
      </header>

      <main className="container mx-auto px-6 py-8">
        <div className="max-w-5xl mx-auto">
          {/* Project Info */}
          <div className="mb-8">
            <h1 className="text-3xl font-bold text-foreground mb-2">
              {project.title}
            </h1>
            <div className="flex items-center gap-4 text-sm text-muted-foreground">
              <span>
                Channel:{" "}
                {project.channel === "channel-1-jtalk" ? "JTalk" : "QuietShift"}
              </span>
              <span>•</span>
              <span>Created: {new Date(project.created_at).toLocaleDateString()}</span>
              <span>•</span>
              <span
                className={`inline-flex px-2 py-1 text-xs font-semibold rounded-full ${
                  project.status === "ready"
                    ? "bg-emerald-600/20 text-emerald-400"
                    : project.status === "in_progress"
                    ? "bg-amber-600/20 text-amber-400"
                    : "bg-border text-muted-foreground"
                }`}
              >
                {project.status === "in_progress"
                  ? "In Progress"
                  : project.status === "ready"
                  ? "Ready"
                  : "Draft"}
              </span>
            </div>
          </div>

          {/* Pipeline Progress */}
          <div className="gradient-card p-8 mb-8">
            <h2 className="text-xl font-semibold text-foreground mb-6">
              Production Pipeline
            </h2>

            {/* Stepper */}
            <div className="flex items-center justify-between mb-8">
              {PIPELINE_STEPS.map((step, index) => {
                const isCompleted = project.completed_steps.includes(step.id);
                const isCurrent = index === currentStepIndex;

                return (
                  <div key={step.id} className="flex items-center flex-1">
                    <Link
                      href={`/projects/${projectId}/${step.id}`}
                      className="flex flex-col items-center flex-1 group cursor-pointer"
                    >
                      <div
                        className={`w-12 h-12 rounded-full flex items-center justify-center text-xl transition-transform group-hover:scale-110 ${
                          isCompleted
                            ? "bg-emerald-600 text-foreground"
                            : isCurrent
                            ? "bg-primary text-foreground animate-pulse"
                            : "bg-border text-muted-foreground"
                        }`}
                      >
                        {isCompleted ? "✓" : step.emoji}
                      </div>
                      <div className="mt-2 text-xs font-medium text-muted-foreground text-center group-hover:text-primary">
                        {step.label}
                      </div>
                    </Link>
                    {index < PIPELINE_STEPS.length - 1 && (
                      <div
                        className={`h-1 flex-1 ${
                          isCompleted ? "bg-emerald-600" : "bg-border"
                        }`}
                      />
                    )}
                  </div>
                );
              })}
            </div>

            {/* Current Step Info */}
            {currentStepIndex >= 0 && currentStepIndex < PIPELINE_STEPS.length && (
              <Link
                href={`/projects/${projectId}/${PIPELINE_STEPS[currentStepIndex].id}`}
                className="block bg-primary/10 border border-primary/30 rounded-lg p-4 hover:bg-primary/20 transition-colors"
              >
                <p className="text-sm text-foreground font-medium">
                  Current Step: {PIPELINE_STEPS[currentStepIndex].label}
                </p>
                <p className="text-sm text-muted-foreground mt-1">
                  Click here to continue working on this step →
                </p>
              </Link>
            )}
          </div>

          {/* Resource Status */}
          <div className="gradient-card p-8 mb-8">
            <h2 className="text-xl font-semibold text-foreground mb-6">
              Resource Status
            </h2>

            <div className="space-y-3">
              {PIPELINE_STEPS.map((step) => {
                const isCompleted = project.completed_steps.includes(step.id);
                return (
                  <Link
                    key={step.id}
                    href={`/projects/${projectId}/${step.id}`}
                    className="flex items-center justify-between py-3 border-b border-border last:border-0 hover:bg-primary/5 rounded px-3 -mx-3 transition-colors"
                  >
                    <div className="flex items-center gap-3">
                      <span className="text-xl">{step.emoji}</span>
                      <div>
                        <div className="font-medium text-foreground">
                          {step.label}
                        </div>
                      </div>
                    </div>
                    <div className="flex items-center gap-3">
                      {isCompleted ? (
                        <span className="text-emerald-400 font-medium">✓ Completed</span>
                      ) : (
                        <span className="text-muted-foreground">Pending</span>
                      )}
                      <span className="text-muted-foreground">→</span>
                    </div>
                  </Link>
                );
              })}
            </div>
          </div>

          {/* Next Steps */}
          <div className="gradient-card p-8">
            <h2 className="text-xl font-semibold text-foreground mb-4">
              Next Steps
            </h2>
            <div className="space-y-2 mb-6">
              {project.pending_steps.slice(0, 3).map((step) => (
                <div key={step} className="flex items-center gap-2 text-muted-foreground">
                  <span className="text-primary">•</span>
                  <span className="capitalize">{step.replace("_", " ")}</span>
                </div>
              ))}
            </div>

            {currentStepIndex >= 0 && currentStepIndex < PIPELINE_STEPS.length && (
              <div className="bg-primary/10 border border-primary/30 rounded-lg p-6 text-center">
                <p className="text-muted-foreground mb-4">
                  Ready to continue with{" "}
                  <strong className="text-foreground">{PIPELINE_STEPS[currentStepIndex].label}</strong>?
                </p>
                <Link
                  href={`/projects/${projectId}/${PIPELINE_STEPS[currentStepIndex].id}`}
                  className="inline-block px-8 py-3 gradient-primary-btn text-foreground rounded-lg font-medium text-lg"
                >
                  Continue to {PIPELINE_STEPS[currentStepIndex].label} →
                </Link>
              </div>
            )}

            {project.progress === 100 && (
              <div className="bg-emerald-600/10 border border-emerald-600/30 rounded-lg p-4 text-center">
                <p className="text-emerald-400 font-semibold mb-2">
                  🎉 Project Complete!
                </p>
                <p className="text-muted-foreground text-sm">
                  All steps have been completed. You can now export and download your
                  resources.
                </p>
              </div>
            )}
          </div>
        </div>
      </main>
    </div>
  );
}
