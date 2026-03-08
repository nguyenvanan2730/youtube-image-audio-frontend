'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { useAuth } from '@/contexts/AuthContext'
import { getChannels, Channel } from '@/lib/api'
import { deleteChannel } from '@/lib/admin-api'

export default function ChannelsListPage() {
  const router = useRouter()
  const { token } = useAuth()
  const [channels, setChannels] = useState<Channel[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [deleteConfirm, setDeleteConfirm] = useState<number | null>(null)
  const [deleting, setDeleting] = useState(false)

  useEffect(() => {
    fetchChannels()
  }, [token])

  async function fetchChannels() {
    if (!token) return

    try {
      setLoading(true)
      const data = await getChannels()
      setChannels(data.channels)
      setError(null)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load channels')
    } finally {
      setLoading(false)
    }
  }

  async function handleDelete(channelId: number) {
    if (!token) return

    try {
      setDeleting(true)
      await deleteChannel(channelId, token)
      await fetchChannels()
      setDeleteConfirm(null)
      setError(null)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to delete channel')
    } finally {
      setDeleting(false)
    }
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="text-muted-foreground">Loading channels...</div>
      </div>
    )
  }

  return (
    <div>
      {/* Header */}
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold text-foreground">Channel Management</h1>
          <p className="mt-1 text-muted-foreground">Create, edit, and manage channels</p>
        </div>
        <Link
          href="/admin/channels/new"
          className="px-4 py-2 gradient-primary-btn rounded-lg transition-colors"
        >
          + Create Channel
        </Link>
      </div>

      {/* Error Alert */}
      {error && (
        <div className="mb-6 bg-primary/10 border border-primary/30 rounded-lg p-4">
          <p className="text-primary">{error}</p>
          <button
            onClick={() => setError(null)}
            className="mt-2 text-sm text-primary hover:text-primary"
          >
            Dismiss
          </button>
        </div>
      )}

      {/* Channels Table */}
      <div className="gradient-card overflow-hidden">
        <table className="min-w-full divide-y divide-border">
          <thead className="bg-gradient-to-r from-muted to-secondary border-b border-primary/30">
            <tr>
              <th className="px-6 py-3 text-left text-xs font-medium text-muted-foreground uppercase tracking-wider">
                Channel
              </th>
              <th className="px-6 py-3 text-left text-xs font-medium text-muted-foreground uppercase tracking-wider">
                Language
              </th>
              <th className="px-6 py-3 text-left text-xs font-medium text-muted-foreground uppercase tracking-wider">
                Projects
              </th>
              <th className="px-6 py-3 text-left text-xs font-medium text-muted-foreground uppercase tracking-wider">
                Status
              </th>
              <th className="px-6 py-3 text-right text-xs font-medium text-muted-foreground uppercase tracking-wider">
                Actions
              </th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border">
            {channels.length === 0 ? (
              <tr>
                <td colSpan={5} className="px-6 py-12 text-center text-muted-foreground">
                  No channels found. Create your first channel to get started.
                </td>
              </tr>
            ) : (
              channels.map((channel, index) => (
                <tr key={channel.id} className={`hover:bg-primary/5 ${index % 2 === 0 ? 'bg-card' : 'bg-accent'}`}>
                  <td className="px-6 py-4">
                    <div>
                      <div className="font-medium text-foreground">
                        {channel.name}
                      </div>
                      {channel.description && (
                        <div className="text-sm text-muted-foreground mt-1 max-w-md truncate">
                          {channel.description}
                        </div>
                      )}
                    </div>
                  </td>
                  <td className="px-6 py-4">
                    <span className="text-sm text-foreground uppercase">
                      {channel.language}
                    </span>
                  </td>
                  <td className="px-6 py-4">
                    <span className="text-sm text-foreground">
                      {channel.project_count}
                    </span>
                  </td>
                  <td className="px-6 py-4">
                    <span
                      className={`inline-flex px-2 py-1 text-xs font-medium rounded-full ${
                        channel.is_active
                          ? 'bg-emerald-600/20 text-emerald-400'
                          : 'bg-muted text-muted-foreground'
                      }`}
                    >
                      {channel.is_active ? 'Active' : 'Inactive'}
                    </span>
                  </td>
                  <td className="px-6 py-4 text-right text-sm">
                    <div className="flex items-center justify-end gap-2">
                      <Link
                        href={`/admin/channels/${channel.id}`}
                        className="text-primary hover:text-primary"
                      >
                        Edit
                      </Link>
                      <span className="text-muted-foreground">|</span>
                      {deleteConfirm === channel.id ? (
                        <div className="flex items-center gap-2">
                          <button
                            onClick={() => handleDelete(channel.id)}
                            disabled={deleting}
                            className="text-primary hover:text-primary/70 disabled:opacity-50"
                          >
                            {deleting ? 'Deleting...' : 'Confirm'}
                          </button>
                          <button
                            onClick={() => setDeleteConfirm(null)}
                            disabled={deleting}
                            className="text-muted-foreground hover:text-muted-foreground"
                          >
                            Cancel
                          </button>
                        </div>
                      ) : (
                        <button
                          onClick={() => setDeleteConfirm(channel.id)}
                          className="text-primary hover:text-primary/70"
                        >
                          Delete
                        </button>
                      )}
                    </div>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {/* Summary */}
      <div className="mt-4 text-sm text-muted-foreground">
        Total: {channels.length} channels
        {channels.length > 0 &&
          ` (${channels.filter((c) => c.is_active).length} active)`}
      </div>
    </div>
  )
}
