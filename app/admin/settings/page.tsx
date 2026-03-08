'use client'

export default function SettingsPage() {
  return (
    <div>
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-foreground">System Settings</h1>
        <p className="mt-1 text-muted-foreground">Configure system-wide settings and preferences</p>
      </div>

      <div className="bg-primary/10 border border-primary/30 rounded-lg p-8 text-center">
        <div className="text-4xl mb-4">⚙️</div>
        <h2 className="text-lg font-semibold text-foreground mb-2">Coming Soon</h2>
        <p className="text-muted-foreground">
          System settings interface will be available in the next update.
        </p>
        <p className="text-sm text-muted-foreground mt-4">
          For now, configure settings via environment variables or the backend API.
        </p>
      </div>
    </div>
  )
}
