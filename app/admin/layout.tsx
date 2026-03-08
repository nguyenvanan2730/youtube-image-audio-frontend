'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import ProtectedRoute from '@/components/ProtectedRoute'
import { useAuth } from '@/contexts/AuthContext'

export default function AdminLayout({
  children,
}: {
  children: React.ReactNode
}) {
  const pathname = usePathname()
  const { user } = useAuth()

  const navigation = [
    { name: 'Overview', href: '/admin', icon: '📊' },
    { name: 'Channels', href: '/admin/channels', icon: '📺' },
    { name: 'Users', href: '/admin/users', icon: '👥' },
    { name: 'Prompts', href: '/admin/prompts', icon: '📝' },
    { name: 'System Config', href: '/admin/system-config', icon: '🔧' },
    { name: 'Providers', href: '/admin/provider-options', icon: '🔌' },
    { name: 'Settings', href: '/admin/settings', icon: '⚙️' },
  ]

  return (
    <ProtectedRoute requireAdmin={true}>
      <div className="min-h-screen bg-background">
        {/* Header */}
        <header className="bg-card border-b border-border">
          <div className="gradient-header-accent"></div>
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="flex items-center justify-between h-16">
              <div className="flex items-center">
                <Link href="/admin" className="text-xl font-bold text-foreground">
                  Admin Panel
                </Link>
                <span className="ml-3 px-2 py-1 text-xs font-medium bg-gradient-to-r from-primary to-primary-dark text-foreground rounded">
                  Superadmin
                </span>
              </div>
              <Link
                href="/dashboard"
                className="text-sm text-muted-foreground hover:text-foreground transition-colors"
              >
                ← Back to Dashboard
              </Link>
            </div>
          </div>
        </header>

        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
          <div className="flex gap-8">
            {/* Sidebar Navigation */}
            <aside className="w-64 flex-shrink-0">
              <nav className="space-y-1">
                {navigation.map((item) => {
                  const isActive = pathname === item.href
                  return (
                    <Link
                      key={item.name}
                      href={item.href}
                      className={`flex items-center px-4 py-2 text-sm font-medium rounded-lg transition-colors ${
                        isActive
                          ? 'nav-active text-foreground'
                          : 'text-muted-foreground hover:bg-muted/50 hover:text-foreground'
                      }`}
                    >
                      <span className="mr-3">{item.icon}</span>
                      {item.name}
                    </Link>
                  )
                })}
              </nav>

              {/* User Info Card */}
              <div className="mt-8 p-4 gradient-card">
                <p className="text-xs text-muted-foreground mb-1">Logged in as</p>
                <p className="text-sm font-medium text-foreground truncate">
                  {user?.username}
                </p>
                <p className="text-xs text-muted-foreground truncate">{user?.email}</p>
              </div>
            </aside>

            {/* Main Content */}
            <main className="flex-1 min-w-0">{children}</main>
          </div>
        </div>
      </div>
    </ProtectedRoute>
  )
}
