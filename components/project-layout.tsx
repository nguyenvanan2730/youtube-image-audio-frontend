"use client";

import Link from "next/link";
import { useParams, usePathname } from "next/navigation";
import { type Project } from "@/lib/api";
import { cn } from "@/lib/utils";
import { Progress } from "@/components/ui/progress";

interface ProjectLayoutProps {
  children: React.ReactNode;
  project: Project;
}

const PIPELINE_STEPS = [
  { id: "script", label: "Script", path: "script", icon: "📝" },
  { id: "scenes", label: "Scenes", path: "scenes", icon: "🎬" },
  { id: "images", label: "Images", path: "images", icon: "🖼️" },
  { id: "audio", label: "Audio", path: "audio", icon: "🎵" },
  { id: "subtitles", label: "Subtitles", path: "subtitles", icon: "💬" },
  { id: "metadata", label: "Metadata", path: "metadata", icon: "📋" },
  { id: "export", label: "Export", path: "export", icon: "📦" },
];

export function ProjectLayout({ children, project }: ProjectLayoutProps) {
  const pathname = usePathname();
  const params = useParams();

  return (
    <div className="min-h-screen bg-background flex">
      {/* Sidebar */}
      <aside className="w-64 gradient-sidebar border-r border-border flex-shrink-0">
        <div className="sticky top-0 h-screen flex flex-col">
          {/* Logo/Home */}
          <div className="p-6 border-b border-border">
            <Link href="/dashboard" className="block">
              <h1 className="text-xl font-bold text-foreground">Video Production</h1>
              <p className="text-sm text-muted-foreground mt-1">YouTube Creator</p>
            </Link>
          </div>

          {/* Project Info */}
          <div className="p-6 border-b border-border">
            <div className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-2">
              Current Project
            </div>
            <Link href={`/projects/${project.id}`} className="block group">
              <div className="font-medium text-foreground truncate group-hover:text-primary">
                {project.video_id}
              </div>
              <div className="text-sm text-muted-foreground truncate">{project.title}</div>
              <div className="mt-2">
                <Progress value={project.progress} className="h-1" />
                <div className="text-xs text-muted-foreground mt-1">{project.progress}% complete</div>
              </div>
            </Link>
          </div>

          {/* Pipeline Steps */}
          <nav className="flex-1 overflow-y-auto p-4">
            <div className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-3 px-2">
              Pipeline
            </div>
            <div className="space-y-1">
              {PIPELINE_STEPS.map((step) => {
                const isCompleted = project.completed_steps.includes(step.id);
                const isActive = pathname?.includes(`/${step.path}`);
                const isPending = project.pending_steps.includes(step.id);

                return (
                  <Link
                    key={step.id}
                    href={`/projects/${project.id}/${step.path}`}
                    className={cn(
                      "flex items-center gap-3 px-3 py-2 rounded-lg text-sm font-medium transition-colors",
                      isActive
                        ? "nav-active text-foreground bg-gradient-to-r from-primary/20 to-transparent"
                        : isCompleted
                        ? "text-muted-foreground hover:bg-muted/50 hover:text-foreground"
                        : "text-muted-foreground hover:bg-muted/50 hover:text-muted-foreground"
                    )}
                  >
                    <span className="text-lg">{step.icon}</span>
                    <span className="flex-1">{step.label}</span>
                    {isCompleted && <span className="text-primary text-xs">✓</span>}
                    {!isCompleted && isPending && (
                      <span className="w-2 h-2 bg-muted rounded-full"></span>
                    )}
                  </Link>
                );
              })}
            </div>
          </nav>

          {/* Bottom Actions */}
          <div className="p-4 border-t border-border">
            <Link
              href="/dashboard"
              className="block w-full px-4 py-2 text-center text-sm text-muted-foreground hover:text-foreground hover:bg-muted rounded-lg border border-border transition-colors"
            >
              ← Back to Dashboard
            </Link>
          </div>
        </div>
      </aside>

      {/* Main Content */}
      <main className="flex-1 overflow-y-auto">{children}</main>
    </div>
  );
}
