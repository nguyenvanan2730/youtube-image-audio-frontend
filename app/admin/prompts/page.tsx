'use client'

import { useEffect, useState, useCallback } from 'react'
import { useRouter } from 'next/navigation'
import { useAuth } from '@/contexts/AuthContext'
import { Plus, Eye, Edit, Trash2 } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { PromptDetailModal } from '@/components/admin/PromptDetailModal'
import { PromptDeleteConfirm } from '@/components/admin/PromptDeleteConfirm'
import {
  getAdminPrompts,
  getAdminPrompt,
  deleteAdminPrompt,
  getAdminUsers,
  type AdminPromptResponse,
  type AdminUserItem,
} from '@/lib/admin-api'
import { getChannels } from '@/lib/api'

export default function AdminPromptsPage() {
  const router = useRouter()
  const { user, token, isLoading } = useAuth()

  // List state
  const [prompts, setPrompts] = useState<AdminPromptResponse[]>([])
  const [totalPrompts, setTotalPrompts] = useState(0)
  const [totalPages, setTotalPages] = useState(1)
  const [currentPage, setCurrentPage] = useState(1)
  const [limit] = useState(20)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [success, setSuccess] = useState<string | null>(null)

  // Filter state
  const [search, setSearch] = useState('')
  const [searchDebounced, setSearchDebounced] = useState('')
  const [filterType, setFilterType] = useState<string>('')
  const [filterUserId, setFilterUserId] = useState<string>('')
  const [filterChannelId, setFilterChannelId] = useState<string>('')
  const [filterIsDefault, setFilterIsDefault] = useState<string>('')

  // Filter options
  const [users, setUsers] = useState<AdminUserItem[]>([])
  const [channels, setChannels] = useState<Array<{ id: number; name: string }>>([])

  // Modal state
  const [selectedPrompt, setSelectedPrompt] = useState<AdminPromptResponse | null>(null)
  const [showDetailModal, setShowDetailModal] = useState(false)
  const [detailLoading, setDetailLoading] = useState(false)
  const [detailError, setDetailError] = useState<string | null>(null)

  // Delete confirmation state
  const [showDeleteModal, setShowDeleteModal] = useState(false)
  const [deleteTarget, setDeleteTarget] = useState<AdminPromptResponse | null>(null)
  const [deleteLoading, setDeleteLoading] = useState(false)
  const [deleteError, setDeleteError] = useState<string | null>(null)

  // Prompt types for filter dropdown
  const promptTypes = ['scripts', 'scenes', 'images', 'voice', 'metadata']


  // Debounce search input
  useEffect(() => {
    const timer = setTimeout(() => {
      setSearchDebounced(search)
    }, 300)
    return () => clearTimeout(timer)
  }, [search])

  // Fetch prompts
  const fetchPrompts = useCallback(async () => {
    if (!token) return

    try {
      setLoading(true)
      setError(null)

      const params: Parameters<typeof getAdminPrompts>[0] = {
        page: currentPage,
        limit,
        search: searchDebounced || undefined,
        prompt_type: filterType || undefined,
        user_id: filterUserId ? parseInt(filterUserId) : undefined,
        channel_id: filterChannelId ? parseInt(filterChannelId) : undefined,
        is_default: filterIsDefault === '' ? undefined : filterIsDefault === 'true',
      }

      const data = await getAdminPrompts(params, token)
      setPrompts(data.prompts)
      setTotalPrompts(data.total)
      setTotalPages(Math.ceil(data.total / limit))
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load prompts')
    } finally {
      setLoading(false)
    }
  }, [token, currentPage, limit, searchDebounced, filterType, filterUserId, filterChannelId, filterIsDefault, router])

  // Fetch filter options (users and channels)
  const fetchFilterOptions = useCallback(async () => {
    if (!token) return

    try {
      const [usersData, channelsData] = await Promise.all([
        getAdminUsers({ limit: 100 }, token),
        getChannels(),
      ])

      setUsers(usersData.users)
      setChannels(channelsData.channels || [])
    } catch (err) {
      // Silently fail - filter options are optional
    }
  }, [token])

  // Access control
  useEffect(() => {
    if (!isLoading && (!user || !user.is_superadmin)) {
      router.push('/dashboard')
    }
  }, [user, isLoading, router])

  // Fetch filter options on mount
  useEffect(() => {
    if (user?.is_superadmin && token) {
      fetchFilterOptions()
    }
  }, [user, token, fetchFilterOptions])

  // Fetch prompts when page or filters change
  useEffect(() => {
    if (user?.is_superadmin && token) {
      fetchPrompts()
    }
  }, [user, token, fetchPrompts])

  // Open detail modal
  async function openDetailModal(promptId: number) {
    if (!token) return

    setDetailLoading(true)
    setDetailError(null)
    setShowDetailModal(true)

    try {
      const detail = await getAdminPrompt(promptId, token)
      setSelectedPrompt(detail)
    } catch (err) {
      setDetailError(err instanceof Error ? err.message : 'Failed to load prompt')
    } finally {
      setDetailLoading(false)
    }
  }

  // Close detail modal
  function closeDetailModal() {
    setShowDetailModal(false)
    setSelectedPrompt(null)
    setDetailError(null)
  }

  // Handle edit from modal
  function handleEdit(promptId: number) {
    router.push(`/admin/prompts/${promptId}`)
  }

  // Open delete confirmation
  function openDeleteConfirm(prompt: AdminPromptResponse) {
    setDeleteTarget(prompt)
    setDeleteError(null)
    setShowDeleteModal(true)
    // Close detail modal if open
    setShowDetailModal(false)
  }

  // Handle delete confirmation
  async function handleDeleteConfirm() {
    if (!deleteTarget || !token) return

    setDeleteLoading(true)
    setDeleteError(null)

    try {
      await deleteAdminPrompt(deleteTarget.id, token)
      setShowDeleteModal(false)
      setDeleteTarget(null)
      setSuccess('Prompt deleted successfully')
      setTimeout(() => setSuccess(null), 3000)
      fetchPrompts() // Refresh list
    } catch (err) {
      setDeleteError(err instanceof Error ? err.message : 'Failed to delete prompt')
    } finally {
      setDeleteLoading(false)
    }
  }

  // Cancel delete
  function handleDeleteCancel() {
    setShowDeleteModal(false)
    setDeleteTarget(null)
    setDeleteError(null)
  }

  // Reset all filters
  function resetFilters() {
    setSearch('')
    setSearchDebounced('')
    setFilterType('')
    setFilterUserId('')
    setFilterChannelId('')
    setFilterIsDefault('')
    setCurrentPage(1)
    router.push('/admin/prompts')
  }

  // Navigate to create page
  function navigateToCreate() {
    router.push('/admin/prompts/new')
  }

  // Format date for display
  function formatDate(dateString: string) {
    return new Date(dateString).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
    })
  }

  // Loading state for auth
  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="text-muted-foreground">Loading...</div>
      </div>
    )
  }

  // Access denied (redirect happens in useEffect)
  if (!user?.is_superadmin) {
    return null
  }

  return (
    <div>
      {/* Header */}
      <div className="mb-6 flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-foreground">Prompt Management</h1>
          <p className="mt-1 text-muted-foreground">
            Manage system and user prompts for script generation, scenes, images, and voice.
          </p>
        </div>
        <Button onClick={navigateToCreate} className="gradient-primary-btn">
          <Plus className="h-4 w-4 mr-2" />
          Create New Prompt
        </Button>
      </div>

      {/* Success/Error Messages */}
      {success && (
        <div className="mb-6 bg-emerald-600/10 border border-emerald-600/30 rounded-lg p-4">
          <p className="text-emerald-400">{success}</p>
        </div>
      )}
      {error && (
        <div className="mb-6 bg-primary/10 border border-primary/30 rounded-lg p-4">
          <p className="text-primary">{error}</p>
          <button
            onClick={() => setError(null)}
            className="text-sm text-primary/70 hover:text-primary mt-1"
          >
            Dismiss
          </button>
        </div>
      )}

      {/* Filters */}
      <div className="mb-6 gradient-card p-4">
        <div className="flex flex-wrap gap-4 items-end">
          {/* Search */}
          <div className="flex-1 min-w-[200px]">
            <label htmlFor="search" className="block text-sm font-medium text-muted-foreground mb-1">
              Search
            </label>
            <input
              id="search"
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search by name or content..."
              className="w-full px-3 py-2 border border-border bg-muted text-foreground rounded-lg"
            />
          </div>

          {/* Type Filter */}
          <div>
            <label htmlFor="type" className="block text-sm font-medium text-muted-foreground mb-1">
              Type
            </label>
            <select
              id="type"
              name="filterType"
              value={filterType}
              onChange={(e) => setFilterType(e.target.value)}
              className="px-3 py-2 border border-border bg-muted text-foreground rounded-lg"
            >
              <option value="">All Types</option>
              {promptTypes.map((type) => (
                <option key={type} value={type}>
                  {type.charAt(0).toUpperCase() + type.slice(1)}
                </option>
              ))}
            </select>
          </div>

          {/* User Filter */}
          <div>
            <label htmlFor="created-by" className="block text-sm font-medium text-muted-foreground mb-1">
              Created By
            </label>
            <select
              id="created-by"
              value={filterUserId}
              onChange={(e) => setFilterUserId(e.target.value)}
              className="px-3 py-2 border border-border bg-muted text-foreground rounded-lg"
            >
              <option value="">All Users</option>
              {users.map((u) => (
                <option key={u.id} value={u.id}>
                  {u.username}
                </option>
              ))}
            </select>
          </div>

          {/* Channel Filter */}
          <div>
            <label htmlFor="channel" className="block text-sm font-medium text-muted-foreground mb-1">
              Channel
            </label>
            <select
              id="channel"
              value={filterChannelId}
              onChange={(e) => setFilterChannelId(e.target.value)}
              className="px-3 py-2 border border-border bg-muted text-foreground rounded-lg"
            >
              <option value="">All Channels</option>
              {channels.map((ch) => (
                <option key={ch.id} value={ch.id}>
                  {ch.name}
                </option>
              ))}
            </select>
          </div>

          {/* Default Filter */}
          <div>
            <label htmlFor="default-only" className="block text-sm font-medium text-muted-foreground mb-1">
              Default Only
            </label>
            <select
              id="default-only"
              value={filterIsDefault}
              onChange={(e) => setFilterIsDefault(e.target.value)}
              className="px-3 py-2 border border-border bg-muted text-foreground rounded-lg"
            >
              <option value="">All</option>
              <option value="true">Default Only</option>
              <option value="false">User Created</option>
            </select>
          </div>

          {/* Reset Button */}
          <Button variant="outline" onClick={resetFilters}>
            Reset Filters
          </Button>
        </div>
      </div>

      {/* Prompts Table */}
      <div className="gradient-card overflow-hidden">
        {loading ? (
          <div className="p-8 text-center text-muted-foreground">Loading prompts...</div>
        ) : prompts.length === 0 ? (
          <div className="p-8 text-center text-muted-foreground">No prompts found</div>
        ) : (
          <table className="min-w-full divide-y divide-border">
            <thead className="bg-gradient-to-r from-muted to-secondary border-b border-primary/30">
              <tr>
                <th className="px-6 py-3 text-left text-xs font-medium text-muted-foreground uppercase tracking-wider">
                  Name
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-muted-foreground uppercase tracking-wider">
                  Type
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-muted-foreground uppercase tracking-wider">
                  Created By
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-muted-foreground uppercase tracking-wider">
                  Scope
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-muted-foreground uppercase tracking-wider">
                  Usage
                </th>
                <th className="px-6 py-3 text-right text-xs font-medium text-muted-foreground uppercase tracking-wider">
                  Actions
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {prompts.map((prompt, index) => (
                <tr
                  key={prompt.id}
                  className={`hover:bg-primary/5 ${index % 2 === 0 ? 'bg-card' : 'bg-accent'}`}
                >
                  <td className="px-6 py-4 whitespace-nowrap">
                    <div>
                      <div className="text-sm font-medium text-foreground">{prompt.prompt_name}</div>
                      <div className="text-xs text-muted-foreground">
                        Created {formatDate(prompt.created_at)}
                      </div>
                    </div>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    <span className="px-2 py-0.5 text-xs rounded bg-primary/10 text-primary">
                      {prompt.prompt_type}
                    </span>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-muted-foreground">
                    {prompt.username || 'System'}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    <div className="flex gap-2">
                      {prompt.is_default && (
                        <span className="px-2 py-0.5 text-xs rounded bg-emerald-600/20 text-emerald-400">
                          Default
                        </span>
                      )}
                      {prompt.channel_name && (
                        <span className="px-2 py-0.5 text-xs rounded bg-blue-600/20 text-blue-400">
                          {prompt.channel_name}
                        </span>
                      )}
                      {prompt.project_title && (
                        <span className="px-2 py-0.5 text-xs rounded bg-purple-600/20 text-purple-400">
                          Project
                        </span>
                      )}
                    </div>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-muted-foreground">
                    {prompt.usage_count} uses
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-right text-sm">
                    <div className="flex justify-end gap-2">
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => openDetailModal(prompt.id)}
                        aria-label="View"
                      >
                        <Eye className="h-4 w-4 mr-2" />
                        View
                      </Button>
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => handleEdit(prompt.id)}
                        aria-label="Edit"
                      >
                        <Edit className="h-4 w-4 mr-2" />
                        Edit
                      </Button>
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => openDeleteConfirm(prompt)}
                        aria-label="Delete"
                        className="text-red-400 hover:text-red-300"
                      >
                        <Trash2 className="h-4 w-4 mr-2" />
                        Delete
                      </Button>
                    </div>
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
              Showing {(currentPage - 1) * limit + 1} to {Math.min(currentPage * limit, totalPrompts)} of{' '}
              {totalPrompts} prompts
            </div>
            <div className="flex gap-2">
              <Button
                variant="outline"
                size="sm"
                onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
                disabled={currentPage === 1}
              >
                Previous
              </Button>
              <span className="px-3 py-1 text-muted-foreground">
                Page {currentPage} of {totalPages}
              </span>
              <Button
                variant="outline"
                size="sm"
                onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
                disabled={currentPage === totalPages}
              >
                Next
              </Button>
            </div>
          </div>
        )}
      </div>

      {/* Detail Modal */}
      <PromptDetailModal
        open={showDetailModal}
        prompt={selectedPrompt}
        loading={detailLoading}
        error={detailError}
        onClose={closeDetailModal}
        onEdit={handleEdit}
        onDelete={(id) => {
          const prompt = prompts.find((p) => p.id === id)
          if (prompt) {
            openDeleteConfirm(prompt)
          }
        }}
      />

      {/* Delete Confirmation */}
      {deleteTarget && (
        <PromptDeleteConfirm
          open={showDeleteModal}
          promptName={deleteTarget.prompt_name}
          promptType={deleteTarget.prompt_type}
          usageCount={deleteTarget.usage_count}
          loading={deleteLoading}
          error={deleteError}
          onConfirm={handleDeleteConfirm}
          onCancel={handleDeleteCancel}
        />
      )}
    </div>
  )
}
