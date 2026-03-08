'use client'

import { useState, useEffect } from 'react'
import { getChannels } from '@/lib/api'
import { createUserWithChannels } from '@/lib/admin-api'
import { useAuth } from '@/contexts/AuthContext'

interface Channel {
  id: number
  name: string
}

interface ChannelAssignment {
  channel_id: number
  role: 'viewer' | 'editor' | 'admin'
}

export default function UserCreationForm() {
  const { token } = useAuth()
  const [channels, setChannels] = useState<Channel[]>([])
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [success, setSuccess] = useState<string | null>(null)

  // Form state
  const [formData, setFormData] = useState({
    username: '',
    email: '',
    password: '',
    full_name: '',
  })

  // Channel assignments
  const [selectedChannels, setSelectedChannels] = useState<ChannelAssignment[]>([])
  const [pendingChannelId, setPendingChannelId] = useState<number | null>(null)
  const [pendingRole, setPendingRole] = useState<'viewer' | 'editor' | 'admin'>('viewer')

  // Confirmation modal
  const [showConfirmation, setShowConfirmation] = useState(false)

  // Load channels
  useEffect(() => {
    const loadChannels = async () => {
      try {
        const data = await getChannels()
        setChannels(data.channels)
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Failed to load channels')
      }
    }

    loadChannels()
  }, [])

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { name, value } = e.target
    setFormData((prev) => ({ ...prev, [name]: value }))
  }

  const handleAddChannel = () => {
    if (!pendingChannelId) return

    // Check for duplicates
    if (selectedChannels.some((ch) => ch.channel_id === pendingChannelId)) {
      setError('Channel already added')
      return
    }

    setSelectedChannels([
      ...selectedChannels,
      { channel_id: pendingChannelId, role: pendingRole },
    ])
    setPendingChannelId(null)
    setPendingRole('viewer')
    setError(null)
  }

  const handleRemoveChannel = (channelId: number) => {
    setSelectedChannels(selectedChannels.filter((ch) => ch.channel_id !== channelId))
  }

  const handleUpdateChannelRole = (channelId: number, newRole: 'viewer' | 'editor' | 'admin') => {
    setSelectedChannels(
      selectedChannels.map((ch) =>
        ch.channel_id === channelId ? { ...ch, role: newRole } : ch
      )
    )
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setShowConfirmation(true)
  }

  const handleConfirmSubmit = async () => {
    if (!token) {
      setError('Not authenticated')
      return
    }

    try {
      setLoading(true)
      setError(null)

      const payload = {
        username: formData.username,
        email: formData.email,
        password: formData.password,
        full_name: formData.full_name || null,
        channels: selectedChannels.length > 0 ? selectedChannels : undefined,
      }

      const response = await createUserWithChannels(payload, token)

      setSuccess(`User created successfully! User ID: ${response.id}`)
      setShowConfirmation(false)

      // Reset form
      setFormData({ username: '', email: '', password: '', full_name: '' })
      setSelectedChannels([])
      setPendingChannelId(null)

      setTimeout(() => setSuccess(null), 5000)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to create user')
    } finally {
      setLoading(false)
    }
  }

  const getChannelName = (channelId: number) => {
    return channels.find((ch) => ch.id === channelId)?.name || `Channel ${channelId}`
  }

  const availableChannelsForSelection = channels.filter(
    (ch) => !selectedChannels.some((sc) => sc.channel_id === ch.id)
  )

  return (
    <div className="gradient-card p-6 rounded-lg">
      <h2 className="text-xl font-semibold text-foreground mb-6">Create New User</h2>

      {error && (
        <div className="mb-4 bg-primary/10 border border-primary/30 rounded-lg p-4">
          <p className="text-primary">{error}</p>
          <button
            onClick={() => setError(null)}
            className="text-sm text-primary/70 hover:text-primary mt-1"
          >
            Dismiss
          </button>
        </div>
      )}

      {success && (
        <div className="mb-4 bg-emerald-600/10 border border-emerald-600/30 rounded-lg p-4">
          <p className="text-emerald-400">{success}</p>
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-6">
        {/* Basic Information */}
        <div className="space-y-4">
          <h3 className="text-sm font-medium text-muted-foreground">Basic Information</h3>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-muted-foreground mb-2">
                Username <span className="text-primary">*</span>
              </label>
              <input
                type="text"
                name="username"
                value={formData.username}
                onChange={handleInputChange}
                placeholder="john_doe"
                data-testid="username-input"
                className="w-full px-3 py-2 border border-border bg-muted text-foreground rounded-lg focus:outline-none focus:ring-2 focus:ring-primary"
                required
                minLength={3}
                maxLength={50}
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-muted-foreground mb-2">
                Email <span className="text-primary">*</span>
              </label>
              <input
                type="email"
                name="email"
                value={formData.email}
                onChange={handleInputChange}
                placeholder="john@example.com"
                data-testid="email-input"
                className="w-full px-3 py-2 border border-border bg-muted text-foreground rounded-lg focus:outline-none focus:ring-2 focus:ring-primary"
                required
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-muted-foreground mb-2">
                Password <span className="text-primary">*</span>
              </label>
              <input
                type="password"
                name="password"
                value={formData.password}
                onChange={handleInputChange}
                placeholder="••••••••"
                data-testid="password-input"
                className="w-full px-3 py-2 border border-border bg-muted text-foreground rounded-lg focus:outline-none focus:ring-2 focus:ring-primary"
                required
                minLength={8}
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-muted-foreground mb-2">
                Full Name <span className="text-muted-foreground text-xs">(optional)</span>
              </label>
              <input
                type="text"
                name="full_name"
                value={formData.full_name}
                onChange={handleInputChange}
                placeholder="John Doe"
                data-testid="fullname-input"
                className="w-full px-3 py-2 border border-border bg-muted text-foreground rounded-lg focus:outline-none focus:ring-2 focus:ring-primary"
              />
            </div>
          </div>
        </div>

        {/* Channel Assignments */}
        <div className="space-y-4" data-testid="channel-selector">
          <h3 className="text-sm font-medium text-muted-foreground">
            Channel Assignments <span className="text-muted-foreground text-xs">(optional)</span>
          </h3>

          {/* Add Channel */}
          {availableChannelsForSelection.length > 0 && (
            <div className="flex gap-2 items-end">
              <div className="flex-1">
                <label className="block text-xs text-muted-foreground mb-1">Select Channel</label>
                <select
                  value={pendingChannelId || ''}
                  onChange={(e) => setPendingChannelId(Number(e.target.value) || null)}
                  className="w-full px-3 py-2 border border-border bg-muted text-foreground rounded-lg"
                  data-testid="channel-id-select"
                >
                  <option value="">Choose a channel...</option>
                  {availableChannelsForSelection.map((ch) => (
                    <option key={ch.id} value={ch.id}>
                      {ch.name}
                    </option>
                  ))}
                </select>
              </div>

              <div className="flex-1">
                <label className="block text-xs text-muted-foreground mb-1">Role</label>
                <select
                  value={pendingRole}
                  onChange={(e) => setPendingRole(e.target.value as 'viewer' | 'editor' | 'admin')}
                  className="w-full px-3 py-2 border border-border bg-muted text-foreground rounded-lg"
                  data-testid="role-select"
                >
                  <option value="viewer">Viewer</option>
                  <option value="editor">Editor</option>
                  <option value="admin">Admin</option>
                </select>
              </div>

              <button
                type="button"
                onClick={handleAddChannel}
                disabled={!pendingChannelId}
                className="px-4 py-2 gradient-primary-btn rounded-lg font-medium disabled:opacity-50"
                data-testid="add-channel-btn"
              >
                Add Channel
              </button>
            </div>
          )}

          {/* Selected Channels */}
          {selectedChannels.length > 0 && (
            <div className="space-y-2" data-testid="channel-assignments">
              {selectedChannels.map((ch) => (
                <div
                  key={ch.channel_id}
                  className="flex items-center justify-between px-3 py-2 bg-muted rounded-lg"
                  data-testid={`channel-assignment-row-${ch.channel_id}`}
                >
                  <div className="flex-1">
                    <span className="text-foreground font-medium">{getChannelName(ch.channel_id)}</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <select
                      value={ch.role}
                      onChange={(e) =>
                        handleUpdateChannelRole(
                          ch.channel_id,
                          e.target.value as 'viewer' | 'editor' | 'admin'
                        )
                      }
                      className="px-2 py-1 text-sm border border-border bg-card text-foreground rounded"
                      data-testid={`channel-role-${ch.channel_id}`}
                    >
                      <option value="viewer">Viewer</option>
                      <option value="editor">Editor</option>
                      <option value="admin">Admin</option>
                    </select>
                    <button
                      type="button"
                      onClick={() => handleRemoveChannel(ch.channel_id)}
                      className="text-sm text-primary hover:text-primary-dark"
                      data-testid={`remove-channel-${ch.channel_id}`}
                    >
                      Remove
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}

          {selectedChannels.length === 0 && (
            <p className="text-sm text-muted-foreground italic">No channels assigned yet</p>
          )}
        </div>

        {/* Confirmation and Submission */}
        <div className="flex gap-2 justify-end">
          <button
            type="reset"
            onClick={() => {
              setFormData({ username: '', email: '', password: '', full_name: '' })
              setSelectedChannels([])
              setPendingChannelId(null)
            }}
            className="px-4 py-2 border border-border text-muted-foreground rounded-lg hover:bg-muted"
            data-testid="cancel-btn"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={loading || !formData.username || !formData.email || !formData.password}
            className="px-4 py-2 gradient-primary-btn rounded-lg font-medium disabled:opacity-50"
            data-testid="submit-btn"
          >
            {loading ? 'Creating...' : 'Create User'}
          </button>
        </div>
      </form>

      {/* Confirmation Modal */}
      {showConfirmation && (
        <div
          className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4"
          data-testid="confirmation-modal"
        >
          <div className="bg-card border border-border rounded-lg w-full max-w-md">
            <div className="p-6 border-b border-border">
              <h2 className="text-lg font-semibold text-foreground">Confirm User Creation</h2>
            </div>

            <div className="p-6 space-y-4">
              <div>
                <label className="block text-xs text-muted-foreground mb-1">Username</label>
                <div className="px-3 py-2 bg-muted border border-border rounded text-foreground">
                  {formData.username}
                </div>
              </div>

              <div>
                <label className="block text-xs text-muted-foreground mb-1">Email</label>
                <div className="px-3 py-2 bg-muted border border-border rounded text-foreground">
                  {formData.email}
                </div>
              </div>

              {formData.full_name && (
                <div>
                  <label className="block text-xs text-muted-foreground mb-1">Full Name</label>
                  <div className="px-3 py-2 bg-muted border border-border rounded text-foreground">
                    {formData.full_name}
                  </div>
                </div>
              )}

              {selectedChannels.length > 0 && (
                <div>
                  <label className="block text-xs text-muted-foreground mb-2">
                    Channel Assignments
                  </label>
                  <div className="space-y-1" data-testid="confirm-channels">
                    {selectedChannels.map((ch) => (
                      <div key={ch.channel_id} className="text-sm text-foreground">
                        {getChannelName(ch.channel_id)} - <span className="text-primary">{ch.role}</span>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>

            <div className="p-6 border-t border-border flex gap-2 justify-end">
              <button
                onClick={() => setShowConfirmation(false)}
                className="px-4 py-2 border border-border text-muted-foreground rounded-lg hover:bg-muted"
                data-testid="confirm-cancel-btn"
              >
                Cancel
              </button>
              <button
                onClick={handleConfirmSubmit}
                disabled={loading}
                className="px-4 py-2 gradient-primary-btn rounded-lg font-medium disabled:opacity-50"
                data-testid="confirm-submit-btn"
              >
                {loading ? 'Creating...' : 'Create User'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
