'use client'

import Link from 'next/link'
import { useState, useEffect, useCallback } from 'react'
import { useRouter, useParams } from 'next/navigation'
import { useAuth } from '@/contexts/AuthContext'
import { ChevronRight, Loader2, Trash2 } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Alert, AlertDescription } from '@/components/ui/alert'
import { MarkdownEditor } from '@/components/admin/MarkdownEditor'
import { PromptDeleteConfirm } from '@/components/admin/PromptDeleteConfirm'
import {
  getAdminPrompt,
  updateAdminPrompt,
  deleteAdminPrompt,
  type AdminPromptResponse,
  type AdminPromptUpdate,
} from '@/lib/admin-api'

// Dropdown options for mutable fields
const LANGUAGES = [
  { value: 'en', label: 'English' },
  { value: 'ja', label: 'Japanese' },
  { value: 'vi', label: 'Vietnamese' },
]

interface EditPromptPageProps {
  params: Promise<{ id: string }>
}

export default function EditPromptPage({ params }: EditPromptPageProps) {
  const router = useRouter()
  const routeParams = useParams()
  const { user, token, isLoading: authLoading } = useAuth()

  // Get prompt ID from route params (params is async in Next.js 15, use useParams instead)
  const promptId = routeParams?.id as string

  // Page state
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [prompt, setPrompt] = useState<AdminPromptResponse | null>(null)
  const [validationErrors, setValidationErrors] = useState<Record<string, string>>({})

  // Form state for mutable fields
  const [formData, setFormData] = useState<AdminPromptUpdate>({})
  const [hasChanges, setHasChanges] = useState(false)

  // Delete modal state
  const [showDeleteModal, setShowDeleteModal] = useState(false)
  const [deleteLoading, setDeleteLoading] = useState(false)
  const [deleteError, setDeleteError] = useState<string | null>(null)

  // Fetch prompt data
  useEffect(() => {
    async function fetchPrompt() {
      if (!token || !promptId) return

      try {
        setLoading(true)
        setError(null)
        const data = await getAdminPrompt(parseInt(promptId), token)
        setPrompt(data)
        // Initialize form with current values
        setFormData({
          prompt_name: data.prompt_name,
          prompt_content: data.prompt_content,
          language: data.language,
          is_favorite: data.is_favorite,
        })
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Failed to load prompt')
      } finally {
        setLoading(false)
      }
    }

    if (user?.is_superadmin && token) {
      fetchPrompt()
    }
  }, [user, token, promptId])

  // Access control
  useEffect(() => {
    if (!authLoading && (!user || !user.is_superadmin)) {
      router.push('/dashboard')
    }
  }, [user, authLoading, router])

  // Track changes for unsaved changes warning
  useEffect(() => {
    if (!prompt) return

    const changed =
      formData.prompt_name !== prompt.prompt_name ||
      formData.prompt_content !== prompt.prompt_content ||
      formData.language !== prompt.language ||
      formData.is_favorite !== prompt.is_favorite

    setHasChanges(changed)
  }, [formData, prompt])

  // Warn user when leaving with unsaved changes
  useEffect(() => {
    if (!hasChanges) return

    const handleBeforeUnload = (e: BeforeUnloadEvent) => {
      e.preventDefault()
      e.returnValue = ''
    }

    window.addEventListener('beforeunload', handleBeforeUnload)
    return () => window.removeEventListener('beforeunload', handleBeforeUnload)
  }, [hasChanges])

  // Validate form
  const validate = useCallback((): boolean => {
    const errors: Record<string, string> = {}

    const trimmedName = (formData.prompt_name || '').trim()
    if (!trimmedName) {
      errors.prompt_name = 'Prompt name is required'
    } else if (trimmedName.length > 255) {
      errors.prompt_name = 'Prompt name must be 255 characters or less'
    }

    if (!(formData.prompt_content || '').trim()) {
      errors.prompt_content = 'Prompt content is required'
    }

    setValidationErrors(errors)
    return Object.keys(errors).length === 0
  }, [formData])

  // Handle input changes for mutable fields
  function handleInputChange(field: keyof AdminPromptUpdate, value: string | boolean) {
    setFormData((prev) => ({ ...prev, [field]: value }))

    // Clear validation error for this field when user starts typing
    if (validationErrors[field]) {
      setValidationErrors((prev) => {
        const updated = { ...prev }
        delete updated[field]
        return updated
      })
    }
  }

  // Handle form submission - only send changed fields
  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()

    if (!token || !prompt) return
    if (!validate()) return

    try {
      setSaving(true)
      setError(null)

      // Build update payload with only changed fields
      const updateData: AdminPromptUpdate = {}

      if (formData.prompt_name?.trim() !== prompt.prompt_name) {
        updateData.prompt_name = formData.prompt_name?.trim()
      }
      if (formData.prompt_content?.trim() !== prompt.prompt_content) {
        updateData.prompt_content = formData.prompt_content?.trim()
      }
      if (formData.language !== prompt.language) {
        updateData.language = formData.language
      }
      if (formData.is_favorite !== prompt.is_favorite) {
        updateData.is_favorite = formData.is_favorite
      }

      await updateAdminPrompt(prompt.id, updateData, token)
      router.push('/admin/prompts')
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to update prompt')
      setSaving(false)
    }
  }

  // Handle cancel
  function handleCancel() {
    router.push('/admin/prompts')
  }

  // Handle delete
  async function handleDeleteConfirm() {
    if (!token || !prompt) return

    try {
      setDeleteLoading(true)
      setDeleteError(null)
      await deleteAdminPrompt(prompt.id, token)
      router.push('/admin/prompts')
    } catch (err) {
      setDeleteError(err instanceof Error ? err.message : 'Failed to delete prompt')
      setDeleteLoading(false)
    }
  }

  // Loading state for auth
  if (authLoading) {
    return (
      <div className="flex items-center justify-center h-64">
        <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
      </div>
    )
  }

  // Access denied
  if (!user?.is_superadmin) {
    return null
  }

  // Loading state while fetching prompt
  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="text-center">
          <Loader2 className="h-8 w-8 animate-spin text-muted-foreground mx-auto mb-2" />
          <p className="text-muted-foreground">Loading prompt...</p>
        </div>
      </div>
    )
  }

  // Error state (404 or other errors)
  if (error && !prompt) {
    return (
      <div className="max-w-2xl mx-auto">
        <Alert variant="destructive">
          <AlertDescription>{error}</AlertDescription>
        </Alert>
        <div className="mt-4">
          <Button variant="outline" onClick={() => router.push('/admin/prompts')}>
            Back to Prompts
          </Button>
        </div>
      </div>
    )
  }

  // No prompt loaded
  if (!prompt) {
    return null
  }

  return (
    <div>
      {/* Breadcrumb */}
      <nav className="flex items-center text-sm text-muted-foreground mb-6">
        <Link href="/admin" className="hover:text-foreground transition-colors">
          Admin
        </Link>
        <ChevronRight className="h-4 w-4 mx-2" />
        <Link href="/admin/prompts" className="hover:text-foreground transition-colors">
          Prompts
        </Link>
        <ChevronRight className="h-4 w-4 mx-2" />
        <span className="text-foreground">{prompt.prompt_name}</span>
      </nav>

      {/* Header */}
      <div className="mb-6 flex items-start justify-between">
        <div>
          <h1 className="text-2xl font-bold text-foreground">Edit Prompt</h1>
          <p className="mt-1 text-muted-foreground">
            Modify the prompt template settings and content.
          </p>
        </div>
        <Button
          variant="outline"
          onClick={() => setShowDeleteModal(true)}
          className="text-destructive border-destructive hover:bg-destructive/10"
        >
          <Trash2 className="h-4 w-4 mr-2" />
          Delete
        </Button>
      </div>

      {/* Error Message */}
      {error && (
        <Alert variant="destructive" className="mb-6">
          <AlertDescription>{error}</AlertDescription>
        </Alert>
      )}

      {/* Form */}
      <form onSubmit={handleSubmit}>
        {/* Immutable Fields (Read-Only) */}
        <div className="gradient-card p-6 mb-6">
          <h2 className="text-lg font-semibold text-foreground mb-4">
            Prompt Information (Read-Only)
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {/* Prompt Type */}
            <div>
              <span className="block text-sm font-medium text-muted-foreground mb-1">
                Prompt Type
              </span>
              <span className="px-2 py-1 text-sm rounded bg-primary/10 text-primary">
                {prompt.prompt_type}
              </span>
            </div>

            {/* User */}
            <div>
              <span className="block text-sm font-medium text-muted-foreground mb-1">
                Created By
              </span>
              <span className="text-foreground">
                {prompt.username || 'System'}
              </span>
            </div>

            {/* Channel */}
            <div>
              <span className="block text-sm font-medium text-muted-foreground mb-1">
                Channel
              </span>
              <span className="text-foreground">
                {prompt.channel_name || 'Global'}
              </span>
            </div>

            {/* Project */}
            {prompt.project_title && (
              <div>
                <span className="block text-sm font-medium text-muted-foreground mb-1">
                  Project
                </span>
                <span className="text-foreground">{prompt.project_title}</span>
              </div>
            )}

            {/* Is Default */}
            <div>
              <span className="block text-sm font-medium text-muted-foreground mb-1">
                Status
              </span>
              <div className="flex gap-2">
                {prompt.is_default && (
                  <span className="px-2 py-0.5 text-xs rounded bg-emerald-600/20 text-emerald-400">
                    Default
                  </span>
                )}
                <span className="px-2 py-0.5 text-xs rounded bg-muted text-muted-foreground">
                  {prompt.usage_count} uses
                </span>
              </div>
            </div>
          </div>
        </div>

        {/* Mutable Fields */}
        <div className="gradient-card p-6 space-y-6">
          <h2 className="text-lg font-semibold text-foreground mb-4">
            Editable Fields
          </h2>

          {/* Prompt Name */}
          <div>
            <label
              htmlFor="prompt_name"
              className="block text-sm font-medium text-muted-foreground mb-2"
            >
              Prompt Name *
            </label>
            <input
              id="prompt_name"
              name="prompt_name"
              type="text"
              value={formData.prompt_name || ''}
              onChange={(e) => handleInputChange('prompt_name', e.target.value)}
              className="w-full px-3 py-2 bg-muted border border-border text-foreground placeholder:text-muted-foreground rounded-lg focus:ring-2 focus:ring-ring/30 focus:border-primary"
            />
            {validationErrors.prompt_name && (
              <p className="mt-1 text-sm text-destructive">
                {validationErrors.prompt_name}
              </p>
            )}
          </div>

          {/* Prompt Content */}
          <div>
            <label
              htmlFor="prompt_content"
              className="block text-sm font-medium text-muted-foreground mb-2"
            >
              Prompt Content *
            </label>
            <MarkdownEditor
              value={formData.prompt_content || ''}
              onChange={(value) => handleInputChange('prompt_content', value)}
              placeholder="Enter your prompt template here..."
              maxLength={10000}
              height={300}
            />
            {validationErrors.prompt_content && (
              <p className="mt-1 text-sm text-destructive">
                {validationErrors.prompt_content}
              </p>
            )}
          </div>

          {/* Language and Favorite */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div>
              <label
                htmlFor="language"
                className="block text-sm font-medium text-muted-foreground mb-2"
              >
                Language
              </label>
              <select
                id="language"
                name="language"
                value={formData.language || 'en'}
                onChange={(e) => handleInputChange('language', e.target.value)}
                className="w-full px-3 py-2 bg-muted border border-border text-foreground rounded-lg focus:ring-2 focus:ring-ring/30 focus:border-primary"
              >
                {LANGUAGES.map((lang) => (
                  <option key={lang.value} value={lang.value}>
                    {lang.label}
                  </option>
                ))}
              </select>
            </div>

            <div className="flex items-center">
              <label className="flex items-center cursor-pointer">
                <input
                  type="checkbox"
                  checked={formData.is_favorite || false}
                  onChange={(e) => handleInputChange('is_favorite', e.target.checked)}
                  className="w-4 h-4 text-primary border-border rounded focus:ring-ring"
                />
                <span className="ml-2 text-sm font-medium text-muted-foreground">
                  Mark as Favorite
                </span>
              </label>
            </div>
          </div>
        </div>

        {/* Form Actions */}
        <div className="mt-6 flex items-center justify-end gap-4">
          <Button
            type="button"
            variant="outline"
            onClick={handleCancel}
            disabled={saving}
          >
            Cancel
          </Button>
          <Button
            type="submit"
            disabled={saving}
            className="gradient-primary-btn"
          >
            {saving ? (
              <>
                <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                Saving...
              </>
            ) : (
              'Save'
            )}
          </Button>
        </div>
      </form>

      {/* Delete Confirmation Modal */}
      <PromptDeleteConfirm
        open={showDeleteModal}
        promptName={prompt.prompt_name}
        promptType={prompt.prompt_type}
        usageCount={prompt.usage_count}
        loading={deleteLoading}
        error={deleteError}
        onConfirm={handleDeleteConfirm}
        onCancel={() => {
          setShowDeleteModal(false)
          setDeleteError(null)
        }}
      />
    </div>
  )
}
