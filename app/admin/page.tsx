"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { useAuth } from "@/contexts/AuthContext";
import { getAdminUsers, getChannels } from "@/lib/admin-api";
import { Button } from "@/components/ui/button";
import { Alert, AlertDescription } from "@/components/ui/alert";

interface AdminStats {
  total_users: number;
  active_users: number;
  total_channels: number;
  active_channels: number;
  total_superadmins: number;
  total_projects: number;
}

export default function AdminDashboard() {
  const router = useRouter();
  const { user, token, isLoading } = useAuth();
  const [stats, setStats] = useState<AdminStats>({
    total_users: 0,
    active_users: 0,
    total_channels: 0,
    active_channels: 0,
    total_superadmins: 0,
    total_projects: 0,
  });
  const [recentUsers, setRecentUsers] = useState<any[]>([]);
  const [channels, setChannels] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string>("");

  useEffect(() => {
    // Redirect if not admin
    if (!isLoading && (!user || !user.is_superadmin)) {
      router.push("/dashboard");
      return;
    }

    async function fetchData() {
      if (!token) return;

      try {
        // Fetch users and channels in parallel
        const [usersData, channelsData] = await Promise.all([
          getAdminUsers({ page: 1, limit: 100 }, token),
          getChannels(token),
        ]);

        // Calculate stats
        const activeUsers = usersData.users.filter((u: any) => u.is_active).length;
        const superadmins = usersData.users.filter((u: any) => u.is_superadmin).length;

        setStats({
          total_users: usersData.total,
          active_users: activeUsers,
          total_channels: channelsData.length,
          active_channels: channelsData.filter((c: any) => c.is_active).length,
          total_superadmins: superadmins,
          total_projects: 0, // Would need to fetch projects separately
        });

        setRecentUsers(usersData.users.slice(0, 3));
        setChannels(channelsData.slice(0, 3));
      } catch (err) {
        setError(err instanceof Error ? err.message : "Failed to load data");
      } finally {
        setLoading(false);
      }
    }

    if (user?.is_superadmin && token) {
      fetchData();
    }
  }, [user, token, isLoading, router]);

  if (isLoading || loading) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary"></div>
      </div>
    );
  }

  if (!user?.is_superadmin) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <div className="text-center">
          <p className="text-muted-foreground">Access denied. Admin privileges required.</p>
          <Button className="mt-4 gradient-primary-btn" onClick={() => router.push("/dashboard")}>
            Go to Dashboard
          </Button>
        </div>
      </div>
    );
  }


  return (
    <div className="min-h-screen bg-background">
      {/* Header */}
      <header className="bg-card border-b border-border">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center h-16">
            <div className="flex items-center">
              <Link href="/dashboard" className="text-muted-foreground hover:text-muted-foreground mr-4">
                ← Back to Dashboard
              </Link>
              <h1 className="text-xl font-bold text-foreground">Admin Panel</h1>
            </div>
            <div className="text-sm text-muted-foreground">
              Logged in as: {user.email}
            </div>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {error && (
          <Alert className="mb-6 bg-primary/10 border-primary/30">
            <AlertDescription className="text-primary">{error}</AlertDescription>
          </Alert>
        )}

        {/* Stats Cards */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
          <div className="gradient-card p-6">
            <div className="flex items-center">
              <div className="p-3 bg-primary/20 rounded-lg">
                <svg
                  className="w-6 h-6 text-primary"
                  fill="none"
                  stroke="currentColor"
                  viewBox="0 0 24 24"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M12 4.354a4 4 0 110 5.292M15 21H3v-1a6 6 0 0112 0v1zm0 0h6v-1a6 6 0 00-9-5.197M13 7a4 4 0 11-8 0 4 4 0 018 0z"
                  />
                </svg>
              </div>
              <div className="ml-4">
                <p className="text-sm font-medium text-muted-foreground">Total Users</p>
                <p className="text-2xl font-bold text-foreground">{stats.total_users}</p>
                <p className="text-xs text-muted-foreground">{stats.active_users} active</p>
              </div>
            </div>
          </div>

          <div className="gradient-card p-6">
            <div className="flex items-center">
              <div className="p-3 bg-emerald-600/20 rounded-lg">
                <svg
                  className="w-6 h-6 text-emerald-400"
                  fill="none"
                  stroke="currentColor"
                  viewBox="0 0 24 24"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M19 11H5m14 0a2 2 0 012 2v6a2 2 0 01-2 2H5a2 2 0 01-2-2v-6a2 2 0 012-2m14 0V9a2 2 0 00-2-2M5 11V9a2 2 0 012-2m0 0V5a2 2 0 012-2h6a2 2 0 012 2v2M7 7h10"
                  />
                </svg>
              </div>
              <div className="ml-4">
                <p className="text-sm font-medium text-muted-foreground">Channels</p>
                <p className="text-2xl font-bold text-foreground">{stats.total_channels}</p>
                <p className="text-xs text-muted-foreground">{stats.active_channels} active</p>
              </div>
            </div>
          </div>

          <div className="gradient-card p-6">
            <div className="flex items-center">
              <div className="p-3 bg-gradient-to-r from-primary/20 to-primary-dark/20 rounded-lg">
                <svg
                  className="w-6 h-6 text-primary"
                  fill="none"
                  stroke="currentColor"
                  viewBox="0 0 24 24"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z"
                  />
                </svg>
              </div>
              <div className="ml-4">
                <p className="text-sm font-medium text-muted-foreground">Superadmins</p>
                <p className="text-2xl font-bold text-foreground">
                  {stats.total_superadmins}
                </p>
                <p className="text-xs text-muted-foreground">Full system access</p>
              </div>
            </div>
          </div>
        </div>

        {/* Quick Links */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {/* User Management */}
          <div className="gradient-card p-6">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-lg font-semibold text-foreground">User Management</h2>
              <Link href="/admin/users">
                <Button className="gradient-primary-btn">Manage Users</Button>
              </Link>
            </div>
            <p className="text-sm text-muted-foreground mb-4">
              Create, edit, and manage user accounts and permissions.
            </p>
            <div className="border-t border-border pt-4">
              <p className="text-sm font-medium text-muted-foreground mb-2">Recent Users:</p>
              <ul className="space-y-2">
                {recentUsers.map((u) => (
                  <li key={u.id} className="flex items-center justify-between text-sm">
                    <span className="text-muted-foreground">{u.email}</span>
                    <span
                      className={`px-2 py-1 rounded text-xs ${
                        u.is_active
                          ? "bg-emerald-600/20 text-emerald-400"
                          : "bg-muted text-muted-foreground"
                      }`}
                    >
                      {u.is_active ? "Active" : "Inactive"}
                    </span>
                  </li>
                ))}
              </ul>
            </div>
          </div>

          {/* Channel Management */}
          <div className="gradient-card p-6">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-lg font-semibold text-foreground">Channel Management</h2>
              <Link href="/admin/channels">
                <Button className="gradient-primary-btn">Manage Channels</Button>
              </Link>
            </div>
            <p className="text-sm text-muted-foreground mb-4">
              Create, edit, and manage YouTube channels and their settings.
            </p>
            <div className="border-t border-border pt-4">
              <p className="text-sm font-medium text-muted-foreground mb-2">Channels:</p>
              <ul className="space-y-2">
                {channels.map((ch) => (
                  <li key={ch.id} className="flex items-center justify-between text-sm">
                    <span className="text-muted-foreground">{ch.name}</span>
                    <span className={`px-2 py-1 rounded text-xs ${
                      ch.is_active
                        ? "bg-emerald-600/20 text-emerald-400"
                        : "bg-muted text-muted-foreground"
                    }`}>
                      {ch.is_active ? "Active" : "Inactive"}
                    </span>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}
