"use client";

import { useEffect, useMemo, useState } from "react";
import { getProjects, getChannels, formatDate, type Project, type Channel } from "@/lib/api";
import Link from "next/link";
import ProtectedRoute from "@/components/ProtectedRoute";
import UserMenu from "@/components/UserMenu";
import { useAuth } from "@/contexts/AuthContext";

function DashboardContent() {
  const { token } = useAuth();
  const [projects, setProjects] = useState<Project[]>([]);
  const [channels, setChannels] = useState<Channel[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [sortField, setSortField] = useState<keyof Project>("created_at");
  const [sortOrder, setSortOrder] = useState<"asc" | "desc">("desc");
  const [stats, setStats] = useState({
    total: 0,
    inProgress: 0,
    ready: 0,
    successRate: 0,
  });

  const handleSort = (field: keyof Project) => {
    if (sortField === field) {
      setSortOrder(sortOrder === "asc" ? "desc" : "asc");
    } else {
      setSortField(field);
      setSortOrder("asc");
    }
  };

  const sortedProjects = useMemo(() => {
    return [...projects].sort((a, b) => {
      let aVal: string | number;
      let bVal: string | number;

      switch (sortField) {
        case "channel_name":
          aVal = (a.channel_name || "").toLowerCase();
          bVal = (b.channel_name || "").toLowerCase();
          break;
        case "title":
          aVal = a.title.toLowerCase();
          bVal = b.title.toLowerCase();
          break;
        case "status":
          aVal = a.status;
          bVal = b.status;
          break;
        case "progress":
          aVal = a.progress;
          bVal = b.progress;
          break;
        case "created_at":
          aVal = new Date(a.created_at).getTime();
          bVal = new Date(b.created_at).getTime();
          break;
        case "updated_at":
          aVal = new Date(a.updated_at).getTime();
          bVal = new Date(b.updated_at).getTime();
          break;
        default:
          return 0;
      }

      if (aVal < bVal) return sortOrder === "asc" ? -1 : 1;
      if (aVal > bVal) return sortOrder === "asc" ? 1 : -1;
      return 0;
    });
  }, [projects, sortField, sortOrder]);

  useEffect(() => {
    async function fetchData() {
      if (!token) return;

      try {
        setLoading(true);
        const [projectsData, channelsData] = await Promise.all([
          getProjects({ page_size: 20 }),
          getChannels(),
        ]);

        setProjects(projectsData.projects);
        setChannels(channelsData.channels);

        // Calculate stats
        const total = projectsData.total;
        const inProgress = projectsData.projects.filter(
          (p) => p.status === "in_progress"
        ).length;
        const ready = projectsData.projects.filter((p) => p.status === "ready").length;
        const successRate = total > 0 ? Math.round((ready / total) * 100) : 0;

        setStats({ total, inProgress, ready, successRate });
      } catch (err) {
        setError(err instanceof Error ? err.message : "Failed to load data");
      } finally {
        setLoading(false);
      }
    }

    fetchData();
  }, [token]);

  if (loading) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary mx-auto mb-4"></div>
          <p className="text-muted-foreground">Loading dashboard...</p>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <div className="bg-primary/10 border border-primary/30 rounded-lg p-6 max-w-md">
          <h2 className="text-primary font-semibold mb-2">Error</h2>
          <p className="text-primary/70">{error}</p>
          <button
            onClick={() => window.location.reload()}
            className="mt-4 px-4 py-2 gradient-primary-btn rounded-lg"
          >
            Retry
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background">
      {/* Top Bar */}
      <header className="bg-card border-b border-border">
        <div className="container mx-auto px-6 py-4 flex items-center justify-between">
          <div className="flex items-center gap-4">
            <h1 className="text-2xl font-bold text-foreground">
              YouTube Video Production
            </h1>
          </div>
          <div className="flex items-center gap-4">
            <Link
              href="/projects/new"
              className="px-4 py-2 gradient-primary-btn rounded-lg"
            >
              + New Project
            </Link>
            <UserMenu />
          </div>
        </div>
      </header>

      <main className="container mx-auto px-6 py-8">
        {/* Welcome Section */}
        <div className="mb-8">
          <h2 className="text-3xl font-bold text-foreground mb-2">Welcome Back!</h2>
          <p className="text-muted-foreground">
            Manage your video production projects all in one place
          </p>
          <div className="gradient-header-accent mt-4 rounded-full"></div>
        </div>

        {/* Quick Stats */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-6 mb-8">
          <div className="gradient-card p-6">
            <div className="text-3xl font-bold text-primary">{stats.total}</div>
            <div className="text-sm text-muted-foreground mt-1">Total Projects</div>
          </div>
          <div className="gradient-card p-6">
            <div className="text-3xl font-bold text-amber-400">{stats.inProgress}</div>
            <div className="text-sm text-muted-foreground mt-1">In Progress</div>
          </div>
          <div className="gradient-card p-6">
            <div className="text-3xl font-bold text-emerald-400">{stats.ready}</div>
            <div className="text-sm text-muted-foreground mt-1">Ready to Publish</div>
          </div>
          <div className="gradient-card p-6">
            <div className="text-3xl font-bold text-sky-400">
              {stats.successRate}%
            </div>
            <div className="text-sm text-muted-foreground mt-1">Success Rate</div>
          </div>
        </div>

        {/* Projects Table */}
        <div className="gradient-card overflow-hidden">
          <div className="p-6 border-b border-border">
            <h3 className="text-xl font-semibold text-foreground">Recent Projects</h3>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full">
              <thead className="bg-gradient-to-r from-muted to-secondary border-b border-primary/30">
                <tr>
                  <th
                    className="px-6 py-3 text-left text-xs font-medium text-muted-foreground uppercase tracking-wider cursor-pointer select-none hover:text-foreground transition-colors"
                    onClick={() => handleSort("channel_name")}
                  >
                    Channel {sortField === "channel_name" && (
                      <span className="text-primary">{sortOrder === "asc" ? "↑" : "↓"}</span>
                    )}
                  </th>
                  <th
                    className="px-6 py-3 text-left text-xs font-medium text-muted-foreground uppercase tracking-wider cursor-pointer select-none hover:text-foreground transition-colors"
                    onClick={() => handleSort("title")}
                  >
                    Title {sortField === "title" && (
                      <span className="text-primary">{sortOrder === "asc" ? "↑" : "↓"}</span>
                    )}
                  </th>
                  <th
                    className="px-6 py-3 text-left text-xs font-medium text-muted-foreground uppercase tracking-wider cursor-pointer select-none hover:text-foreground transition-colors"
                    onClick={() => handleSort("status")}
                  >
                    Status {sortField === "status" && (
                      <span className="text-primary">{sortOrder === "asc" ? "↑" : "↓"}</span>
                    )}
                  </th>
                  <th
                    className="px-6 py-3 text-left text-xs font-medium text-muted-foreground uppercase tracking-wider cursor-pointer select-none hover:text-foreground transition-colors"
                    onClick={() => handleSort("progress")}
                  >
                    Progress {sortField === "progress" && (
                      <span className="text-primary">{sortOrder === "asc" ? "↑" : "↓"}</span>
                    )}
                  </th>
                  <th
                    className="px-6 py-3 text-left text-xs font-medium text-muted-foreground uppercase tracking-wider cursor-pointer select-none hover:text-foreground transition-colors"
                    onClick={() => handleSort("created_at")}
                  >
                    Created {sortField === "created_at" && (
                      <span className="text-primary">{sortOrder === "asc" ? "↑" : "↓"}</span>
                    )}
                  </th>
                  <th
                    className="px-6 py-3 text-left text-xs font-medium text-muted-foreground uppercase tracking-wider cursor-pointer select-none hover:text-foreground transition-colors"
                    onClick={() => handleSort("updated_at")}
                  >
                    Last Modified {sortField === "updated_at" && (
                      <span className="text-primary">{sortOrder === "asc" ? "↑" : "↓"}</span>
                    )}
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-muted-foreground uppercase tracking-wider">
                    Actions
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {sortedProjects.map((project, idx) => (
                  <tr key={project.id} className={`hover:bg-primary/5 transition-colors ${idx % 2 === 0 ? 'bg-card' : 'bg-accent'}`}>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <span className="text-sm font-medium text-foreground">
                        {project.channel_name || "—"}
                      </span>
                    </td>
                    <td className="px-6 py-4">
                      <span className="text-sm text-foreground">{project.title}</span>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <span
                        className={`inline-flex px-2 py-1 text-xs font-semibold rounded-full ${
                          project.status === "ready"
                            ? "bg-emerald-600/20 text-emerald-400"
                            : project.status === "in_progress"
                            ? "bg-amber-600/20 text-amber-400"
                            : "bg-muted text-muted-foreground"
                        }`}
                      >
                        {project.status === "in_progress"
                          ? "In Progress"
                          : project.status === "ready"
                          ? "Ready"
                          : "Draft"}
                      </span>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div className="flex items-center gap-2">
                        <div className="w-24 bg-muted rounded-full h-2">
                          <div
                            className="bg-gradient-to-r from-primary to-primary-dark h-2 rounded-full"
                            style={{ width: `${project.progress}%` }}
                          />
                        </div>
                        <span className="text-sm text-muted-foreground">
                          {project.progress}%
                        </span>
                      </div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <span className="text-sm text-muted-foreground">
                        {new Date(project.created_at).toLocaleDateString("en-GB")}
                      </span>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <span className="text-sm text-muted-foreground">
                        {formatDate(project.updated_at)}
                      </span>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <Link
                        href={`/projects/${project.id}`}
                        className="text-primary hover:text-primary/80 text-sm font-medium transition-colors"
                      >
                        Continue →
                      </Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {projects.length === 0 && (
            <div className="p-12 text-center">
              <p className="text-muted-foreground mb-4">No projects yet</p>
              <Link
                href="/projects/new"
                className="inline-block px-4 py-2 gradient-primary-btn rounded-lg"
              >
                Create Your First Project
              </Link>
            </div>
          )}
        </div>
      </main>
    </div>
  );
}

export default function DashboardPage() {
  return (
    <ProtectedRoute>
      <DashboardContent />
    </ProtectedRoute>
  );
}
