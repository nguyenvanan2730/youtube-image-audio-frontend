'use client'

import { useEffect, useState, useCallback } from 'react'
import { useRouter } from 'next/navigation'
import { useAuth } from '@/contexts/AuthContext'
import CreateUserModal from '@/components/admin/CreateUserModal'
import {
  getAdminUsers,
  getAdminUserDetail,
  updateAdminUser,
  deleteAdminUser,
  resetUserPassword,
  getAdminUserChannels,
  assignUserToChannel,
  removeAdminUserFromChannel,
  AdminUserItem,
  AdminUserDetailResponse,
  AdminUserChannelItem,
} from '@/lib/admin-api'
import { getChannels } from '@/lib/api'

export default function AdminUsersPage() {
  const router = useRouter()
  const { user, token, isLoading } = useAuth()

  // List state
  const [users, setUsers] = useState<AdminUserItem[]>([])
  const [totalUsers, setTotalUsers] = useState(0)
  const [totalPages, setTotalPages] = useState(1)
  const [currentPage, setCurrentPage] = useState(1)
  const [limit] = useState(20)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [success, setSuccess] = useState<string | null>(null)

  // Filters
  const [search, setSearch] = useState('')
  const [filterActive, setFilterActive] = useState<boolean | undefined>(undefined)
  const [filterSuperadmin, setFilterSuperadmin] = useState<boolean | undefined>(undefined)

  // Modal states
  const [isCreateUserModalOpen, setIsCreateUserModalOpen] = useState(false)
  const [selectedUser, setSelectedUser] = useState<AdminUserDetailResponse | null>(null)
  const [showDetailModal, setShowDetailModal] = useState(false)
  const [showAssignModal, setShowAssignModal] = useState(false)
  const [availableChannels, setAvailableChannels] = useState<Array<{ id: number; name: string }>>([])

  // Assign form
  const [assignChannelId, setAssignChannelId] = useState<number | null>(null)
  const [assignRole, setAssignRole] = useState<'viewer' | 'editor' | 'admin'>('viewer')

  // Edit form state
  const [editForm, setEditForm] = useState({
    full_name: '',
    email: '',
    is_active: true,
    is_superadmin: false,
  })

  const fetchUsers = useCallback(async () => {
    if (!token) return

    try {
      setLoading(true)
      setError(null)
      const data = await getAdminUsers(
        {
          page: currentPage,
          limit,
          search: search || undefined,
          is_active: filterActive,
          is_superadmin: filterSuperadmin,
        },
        token
      )
      setUsers(data.users)
      setTotalUsers(data.total)
      setTotalPages(data.total_pages)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load users')
    } finally {
      setLoading(false)
    }
  }, [token, currentPage, limit, search, filterActive, filterSuperadmin])

  useEffect(() => {
    if (!isLoading && (!user || !user.is_superadmin)) {
      router.push('/dashboard')
      return
    }

    if (user?.is_superadmin && token) {
      fetchUsers()
    }
  }, [user, token, isLoading, router, fetchUsers])

  async function openUserDetail(userId: number) {
    if (!token) return

    try {
      const detail = await getAdminUserDetail(userId, token)
      setSelectedUser(detail)
      setEditForm({
        full_name: detail.full_name || '',
        email: detail.email,
        is_active: detail.is_active,
        is_superadmin: detail.is_superadmin,
      })
      setShowDetailModal(true)

      // Fetch available channels
      const channelsData = await getChannels()
      setAvailableChannels(
        channelsData.channels.filter(
          (ch) => !detail.channels.some((uc) => uc.channel_id === ch.id)
        )
      )
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load user detail')
    }
  }

  async function handleUpdateUser() {
    if (!token || !selectedUser) return

    try {
      await updateAdminUser(selectedUser.id, editForm, token)
      setSuccess('User updated successfully')
      setTimeout(() => setSuccess(null), 3000)
      setShowDetailModal(false)
      fetchUsers()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to update user')
    }
  }

  async function handleDeleteUser(userId: number) {
    if (!token) return
    if (!confirm('Are you sure you want to delete this user? This action cannot be undone.')) return

    try {
      await deleteAdminUser(userId, true, token)
      setSuccess('User deleted successfully')
      setTimeout(() => setSuccess(null), 3000)
      setShowDetailModal(false)
      fetchUsers()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to delete user')
    }
  }

  async function handleResetPassword(userId: number) {
    if (!token) return
    if (!confirm('Generate a password reset token for this user?')) return

    try {
      const result = await resetUserPassword(userId, token)
      setSuccess(`Password reset token generated: ${result.reset_token}`)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to reset password')
    }
  }

  async function handleAssignChannel() {
    if (!token || !selectedUser || !assignChannelId) return

    try {
      await assignUserToChannel(
        { user_id: selectedUser.id, channel_id: assignChannelId, role: assignRole },
        token
      )
      setSuccess('Channel assigned successfully')
      setTimeout(() => setSuccess(null), 3000)
      setShowAssignModal(false)

      // Refresh user detail
      const detail = await getAdminUserDetail(selectedUser.id, token)
      setSelectedUser(detail)
      const channelsData = await getChannels()
      setAvailableChannels(
        channelsData.channels.filter(
          (ch) => !detail.channels.some((uc) => uc.channel_id === ch.id)
        )
      )
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to assign channel')
    }
  }

  async function handleRemoveFromChannel(userChannelId: number) {
    if (!token || !selectedUser) return
    if (!confirm('Remove user from this channel?')) return

    try {
      // Find the user_channel entry to get its ID
      const userChannelsData = await getAdminUserChannels({ user_id: selectedUser.id }, token)
      const entry = userChannelsData.user_channels.find((uc) => uc.id === userChannelId)
      if (!entry) {
        setError('Channel assignment not found')
        return
      }

      await removeAdminUserFromChannel(entry.id, token)
      setSuccess('Removed from channel successfully')
      setTimeout(() => setSuccess(null), 3000)

      // Refresh user detail
      const detail = await getAdminUserDetail(selectedUser.id, token)
      setSelectedUser(detail)
      const channelsData = await getChannels()
      setAvailableChannels(
        channelsData.channels.filter(
          (ch) => !detail.channels.some((uc) => uc.channel_id === ch.id)
        )
      )
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to remove from channel')
    }
  }

  function handleSearch(e: React.FormEvent) {
    e.preventDefault()
    setCurrentPage(1)
    fetchUsers()
  }

  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="text-muted-foreground">Loading...</div>
      </div>
    )
  }

  if (!user?.is_superadmin) {
    return null
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h1 className="text-2xl font-bold text-foreground">User Management</h1>
        <p className="mt-1 text-muted-foreground">
          Manage users, their roles, and channel assignments.
        </p>
      </div>

      {/* Users List Section */}
      <div>

      {/* Success/Error Messages */}
      {success && (
        <div className="mb-6 bg-emerald-600/10 border border-emerald-600/30 rounded-lg p-4">
          <p className="text-emerald-400">{success}</p>
        </div>
      )}
      {error && (
        <div className="mb-6 bg-primary/10 border border-primary/30 rounded-lg p-4">
          <p className="text-primary">{error}</p>
          <button onClick={() => setError(null)} className="text-sm text-primary/70 hover:text-primary mt-1">
            Dismiss
          </button>
        </div>
      )}

      {/* Action Bar */}
      <div className="flex items-center justify-between mb-6">
        <button
          onClick={() => setIsCreateUserModalOpen(true)}
          className="px-4 py-2 gradient-primary-btn rounded-lg font-medium"
          data-testid="create-user-btn"
        >
          Create New User
        </button>
      </div>

      {/* Filters */}
      <div className="mb-6 gradient-card p-4">
        <form onSubmit={handleSearch} className="flex flex-wrap gap-4 items-end">
          <div className="flex-1 min-w-[200px]">
            <label className="block text-sm font-medium text-muted-foreground mb-1">Search</label>
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search by username, email, or name..."
              className="w-full px-3 py-2 border border-border bg-muted text-foreground rounded-lg"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-muted-foreground mb-1">Status</label>
            <select
              value={filterActive === undefined ? '' : filterActive.toString()}
              onChange={(e) =>
                setFilterActive(e.target.value === '' ? undefined : e.target.value === 'true')
              }
              className="px-3 py-2 border border-border bg-muted text-foreground rounded-lg"
            >
              <option value="">All</option>
              <option value="true">Active</option>
              <option value="false">Inactive</option>
            </select>
          </div>
          <div>
            <label className="block text-sm font-medium text-muted-foreground mb-1">Role</label>
            <select
              value={filterSuperadmin === undefined ? '' : filterSuperadmin.toString()}
              onChange={(e) =>
                setFilterSuperadmin(e.target.value === '' ? undefined : e.target.value === 'true')
              }
              className="px-3 py-2 border border-border bg-muted text-foreground rounded-lg"
            >
              <option value="">All</option>
              <option value="true">Superadmin</option>
              <option value="false">Regular User</option>
            </select>
          </div>
          <button
            type="submit"
            className="px-4 py-2 gradient-primary-btn rounded-lg font-medium"
          >
            Search
          </button>
        </form>
      </div>

      {/* Users Table */}
      <div className="gradient-card overflow-hidden">
        {loading ? (
          <div className="p-8 text-center text-muted-foreground">Loading users...</div>
        ) : users.length === 0 ? (
          <div className="p-8 text-center text-muted-foreground">No users found</div>
        ) : (
          <table className="min-w-full divide-y divide-border">
            <thead className="bg-gradient-to-r from-muted to-secondary border-b border-primary/30">
              <tr>
                <th className="px-6 py-3 text-left text-xs font-medium text-muted-foreground uppercase tracking-wider">
                  User
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-muted-foreground uppercase tracking-wider">
                  Status
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-muted-foreground uppercase tracking-wider">
                  Channels
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-muted-foreground uppercase tracking-wider">
                  Created
                </th>
                <th className="px-6 py-3 text-right text-xs font-medium text-muted-foreground uppercase tracking-wider">
                  Actions
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {users.map((u, index) => (
                <tr
                  key={u.id}
                  className={`hover:bg-primary/5 cursor-pointer ${index % 2 === 0 ? 'bg-card' : 'bg-accent'}`}
                  onClick={() => openUserDetail(u.id)}
                >
                  <td className="px-6 py-4 whitespace-nowrap">
                    <div>
                      <div className="text-sm font-medium text-foreground">{u.username}</div>
                      <div className="text-sm text-muted-foreground">{u.email}</div>
                      {u.full_name && (
                        <div className="text-xs text-muted-foreground">{u.full_name}</div>
                      )}
                    </div>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    <div className="flex gap-2">
                      <span
                        className={`px-2 py-0.5 text-xs rounded ${
                          u.is_active
                            ? 'bg-emerald-600/20 text-emerald-400'
                            : 'bg-muted text-muted-foreground'
                        }`}
                      >
                        {u.is_active ? 'Active' : 'Inactive'}
                      </span>
                      {u.is_superadmin && (
                        <span className="px-2 py-0.5 text-xs rounded bg-gradient-to-r from-primary to-primary-dark text-foreground">
                          Superadmin
                        </span>
                      )}
                    </div>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    <span className="text-sm text-muted-foreground">{u.channel_count} channels</span>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-muted-foreground">
                    {new Date(u.created_at).toLocaleDateString()}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-right text-sm">
                    <button
                      onClick={(e) => {
                        e.stopPropagation()
                        openUserDetail(u.id)
                      }}
                      className="text-muted-foreground hover:text-foreground px-2 py-1"
                    >
                      View
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}

        {/* Pagination */}
        {totalPages > 1 && (
          <div className="px-6 py-4 border-t border-border flex items-center justify-between">
            <div className="text-sm text-muted-foreground">
              Showing {(currentPage - 1) * limit + 1} to {Math.min(currentPage * limit, totalUsers)} of{' '}
              {totalUsers} users
            </div>
            <div className="flex gap-2">
              <button
                onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
                disabled={currentPage === 1}
                className="px-3 py-1 border border-border text-muted-foreground rounded hover:bg-muted disabled:opacity-50"
              >
                Previous
              </button>
              <span className="px-3 py-1 text-muted-foreground">
                Page {currentPage} of {totalPages}
              </span>
              <button
                onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
                disabled={currentPage === totalPages}
                className="px-3 py-1 border border-border text-muted-foreground rounded hover:bg-muted disabled:opacity-50"
              >
                Next
              </button>
            </div>
          </div>
        )}
      </div>
      </div>

      {/* User Detail Modal */}
      {showDetailModal && selectedUser && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-card border border-border rounded-lg w-full max-w-2xl max-h-[90vh] overflow-y-auto">
            <div className="p-6 border-b border-border">
              <div className="flex items-center justify-between">
                <h2 className="text-lg font-semibold text-foreground">User Details</h2>
                <button
                  onClick={() => setShowDetailModal(false)}
                  className="text-muted-foreground hover:text-foreground"
                >
                  &times;
                </button>
              </div>
            </div>

            <div className="p-6 space-y-6">
              {/* Basic Info */}
              <div>
                <h3 className="text-sm font-medium text-muted-foreground mb-3">Basic Information</h3>
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs text-muted-foreground mb-1">Username</label>
                    <div className="px-3 py-2 bg-muted border border-border rounded-lg text-foreground">
                      {selectedUser.username}
                    </div>
                  </div>
                  <div>
                    <label className="block text-xs text-muted-foreground mb-1">Email</label>
                    <input
                      type="email"
                      value={editForm.email}
                      onChange={(e) => setEditForm({ ...editForm, email: e.target.value })}
                      className="w-full px-3 py-2 bg-muted border border-border rounded-lg text-foreground"
                    />
                  </div>
                  <div className="col-span-2">
                    <label className="block text-xs text-muted-foreground mb-1">Full Name</label>
                    <input
                      type="text"
                      value={editForm.full_name}
                      onChange={(e) => setEditForm({ ...editForm, full_name: e.target.value })}
                      placeholder="Full name"
                      className="w-full px-3 py-2 bg-muted border border-border rounded-lg text-foreground"
                    />
                  </div>
                  <div className="flex gap-6">
                    <label className="flex items-center gap-2 text-sm text-muted-foreground">
                      <input
                        type="checkbox"
                        checked={editForm.is_active}
                        onChange={(e) => setEditForm({ ...editForm, is_active: e.target.checked })}
                        className="w-4 h-4"
                      />
                      Active
                    </label>
                    <label className="flex items-center gap-2 text-sm text-muted-foreground">
                      <input
                        type="checkbox"
                        checked={editForm.is_superadmin}
                        onChange={(e) => setEditForm({ ...editForm, is_superadmin: e.target.checked })}
                        className="w-4 h-4"
                      />
                      Superadmin
                    </label>
                  </div>
                </div>
              </div>

              {/* Channels */}
              <div>
                <div className="flex items-center justify-between mb-3">
                  <h3 className="text-sm font-medium text-muted-foreground">Channel Assignments</h3>
                  <button
                    onClick={() => {
                      setAssignChannelId(null)
                      setAssignRole('viewer')
                      setShowAssignModal(true)
                    }}
                    className="text-sm text-primary hover:text-primary-dark"
                  >
                    + Assign Channel
                  </button>
                </div>
                <div className="space-y-2">
                  {selectedUser.channels.length === 0 ? (
                    <p className="text-sm text-muted-foreground italic">No channels assigned</p>
                  ) : (
                    selectedUser.channels.map((ch) => (
                      <div
                        key={ch.id}
                        className="flex items-center justify-between px-3 py-2 bg-muted rounded-lg"
                      >
                        <div>
                          <span className="text-foreground">{ch.channel_name}</span>
                          <span className="ml-2 px-2 py-0.5 text-xs bg-primary/10 text-primary rounded">
                            {ch.role}
                          </span>
                        </div>
                        <button
                          onClick={() => handleRemoveFromChannel(ch.id)}
                          className="text-sm text-primary hover:text-primary-dark"
                        >
                          Remove
                        </button>
                      </div>
                    ))
                  )}
                </div>
              </div>

              {/* Stats */}
              <div className="grid grid-cols-3 gap-4 text-center">
                <div className="p-3 bg-muted rounded-lg">
                  <div className="text-2xl font-bold text-foreground">{selectedUser.channels.length}</div>
                  <div className="text-xs text-muted-foreground">Channels</div>
                </div>
                <div className="p-3 bg-muted rounded-lg">
                  <div className="text-2xl font-bold text-foreground">{selectedUser.prompt_count}</div>
                  <div className="text-xs text-muted-foreground">Prompts</div>
                </div>
                <div className="p-3 bg-muted rounded-lg">
                  <div className="text-2xl font-bold text-foreground">{selectedUser.project_count}</div>
                  <div className="text-xs text-muted-foreground">Projects</div>
                </div>
              </div>
            </div>

            {/* Actions */}
            <div className="p-6 border-t border-border flex items-center justify-between">
              <div className="flex gap-2">
                <button
                  onClick={() => handleResetPassword(selectedUser.id)}
                  className="px-3 py-2 text-sm border border-border text-muted-foreground rounded-lg hover:bg-muted"
                >
                  Reset Password
                </button>
                <button
                  onClick={() => handleDeleteUser(selectedUser.id)}
                  className="px-3 py-2 text-sm border border-primary/30 text-primary rounded-lg hover:bg-primary/10"
                >
                  Delete User
                </button>
              </div>
              <div className="flex gap-2">
                <button
                  onClick={() => setShowDetailModal(false)}
                  className="px-4 py-2 border border-border text-muted-foreground rounded-lg hover:bg-muted"
                >
                  Cancel
                </button>
                <button
                  onClick={handleUpdateUser}
                  className="px-4 py-2 gradient-primary-btn rounded-lg font-medium"
                >
                  Save Changes
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Assign Channel Modal */}
      {showAssignModal && selectedUser && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
          <div className="bg-card border border-border rounded-lg p-6 w-full max-w-md">
            <h2 className="text-lg font-semibold text-foreground mb-4">
              Assign Channel to {selectedUser.username}
            </h2>
            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-muted-foreground mb-1">Channel</label>
                <select
                  value={assignChannelId || ''}
                  onChange={(e) => setAssignChannelId(Number(e.target.value) || null)}
                  className="w-full px-3 py-2 border border-border bg-muted text-foreground rounded-lg"
                >
                  <option value="">Select a channel...</option>
                  {availableChannels.map((ch) => (
                    <option key={ch.id} value={ch.id}>
                      {ch.name}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium text-muted-foreground mb-1">Role</label>
                <select
                  value={assignRole}
                  onChange={(e) => setAssignRole(e.target.value as 'viewer' | 'editor' | 'admin')}
                  className="w-full px-3 py-2 border border-border bg-muted text-foreground rounded-lg"
                >
                  <option value="viewer">Viewer</option>
                  <option value="editor">Editor</option>
                  <option value="admin">Admin</option>
                </select>
              </div>
            </div>
            <div className="flex justify-end gap-2 mt-6">
              <button
                onClick={() => setShowAssignModal(false)}
                className="px-4 py-2 border border-border text-muted-foreground rounded-lg hover:bg-muted"
              >
                Cancel
              </button>
              <button
                onClick={handleAssignChannel}
                disabled={!assignChannelId}
                className="px-4 py-2 gradient-primary-btn rounded-lg font-medium disabled:opacity-50"
              >
                Assign
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Create User Modal */}
      <CreateUserModal
        isOpen={isCreateUserModalOpen}
        onClose={() => setIsCreateUserModalOpen(false)}
        onSuccess={() => {
          setIsCreateUserModalOpen(false)
          fetchUsers()
        }}
      />
    </div>
  )
}
