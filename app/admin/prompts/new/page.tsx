'use client'

import Link from 'next/link'
import { useState, useEffect, useCallback } from 'react'
import { useRouter } from 'next/navigation'
import { useAuth } from '@/contexts/AuthContext'
import { ChevronRight, Loader2 } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Alert, AlertDescription } from '@/components/ui/alert'
import { MarkdownEditor } from '@/components/admin/MarkdownEditor'
import {
  createAdminPrompt,
  type AdminPromptCreate,
} from '@/lib/admin-api'
import { getChannels } from '@/lib/api'

// Dropdown options
const PROMPT_TYPES = [
  { value: 'scripts', label: 'Scripts' },
  { value: 'scenes', label: 'Scenes' },
  { value: 'images', label: 'Images (EN)' },
  { value: 'images_vi', label: 'Images (VI)' },
  { value: 'voiceover', label: 'Voiceover' },
  { value: 'caption', label: 'Caption' },
  { value: 'subtitle', label: 'Subtitle' },
]

const LANGUAGES = [
  { value: 'en', label: 'English' },
  { value: 'ja', label: 'Japanese' },
  { value: 'vi', label: 'Vietnamese' },
]

interface Channel {
  id: number
  name: string
}

export default function NewPromptPage() {
  const router = useRouter()
  const { user, token, isLoading } = useAuth()

  // Form state
  const [formData, setFormData] = useState<AdminPromptCreate>({
    prompt_type: '',
    prompt_name: '',
    prompt_content: '',
    language: 'en',
  })
  const [channelId, setChannelId] = useState<number | null>(null)
  const [creating, setCreating] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [validationErrors, setValidationErrors] = useState<Record<string, string>>({})

  // Channels for dropdown
  const [channels, setChannels] = useState<Channel[]>([])
  const [channelsLoading, setChannelsLoading] = useState(true)

  // Fetch channels on mount
  useEffect(() => {
    async function fetchChannels() {
      try {
        const data = await getChannels()
        setChannels(data.channels || [])
      } catch {
        // Silently fail - channels are optional
      } finally {
        setChannelsLoading(false)
      }
    }

    fetchChannels()
  }, [])

  // Access control
  useEffect(() => {
    if (!isLoading && (!user || !user.is_superadmin)) {
      router.push('/dashboard')
    }
  }, [user, isLoading, router])

  // Validate form
  const validate = useCallback((): boolean => {
    const errors: Record<string, string> = {}

    if (!formData.prompt_type) {
      errors.prompt_type = 'Please select a prompt type'
    }

    const trimmedName = formData.prompt_name.trim()
    if (!trimmedName) {
      errors.prompt_name = 'Prompt name is required'
    } else if (trimmedName.length > 255) {
      errors.prompt_name = 'Prompt name must be 255 characters or less'
    }

    if (!formData.prompt_content.trim()) {
      errors.prompt_content = 'Prompt content is required'
    }

    setValidationErrors(errors)
    return Object.keys(errors).length === 0
  }, [formData])

  // Handle input changes
  function handleInputChange(field: keyof AdminPromptCreate, value: string) {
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

  // Handle form submission
  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()

    if (!token) return
    if (!validate()) return

    try {
      setCreating(true)
      setError(null)

      // Prepare data with trimmed values and optional channelId
      const submitData: AdminPromptCreate = {
        ...formData,
        prompt_name: formData.prompt_name.trim(),
        prompt_content: formData.prompt_content.trim(),
        channel_id: channelId,
      }

      await createAdminPrompt(submitData, token)
      router.push('/admin/prompts')
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to create prompt')
      setCreating(false)
    }
  }

  // Handle cancel
  function handleCancel() {
    router.push('/admin/prompts')
  }

  // Loading state for auth
  if (isLoading) {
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
        <span className="text-foreground">New</span>
      </nav>

      {/* Header */}
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-foreground">Create New Prompt</h1>
        <p className="mt-1 text-muted-foreground">
          Add a new prompt template for script generation, scenes, images, or voice.
        </p>
      </div>

      {/* Error Message */}
      {error && (
        <Alert variant="destructive" className="mb-6">
          <AlertDescription>{error}</AlertDescription>
        </Alert>
      )}

      {/* Form */}
      <form onSubmit={handleSubmit}>
        <div className="gradient-card p-6 space-y-6">
          {/* Prompt Type */}
          <div>
            <label
              htmlFor="prompt_type"
              className="block text-sm font-medium text-muted-foreground mb-2"
            >
              Prompt Type *
            </label>
            <select
              id="prompt_type"
              name="prompt_type"
              value={formData.prompt_type}
              onChange={(e) => handleInputChange('prompt_type', e.target.value)}
              className="w-full px-3 py-2 bg-muted border border-border text-foreground rounded-lg focus:ring-2 focus:ring-ring/30 focus:border-primary"
            >
              <option value="">Select a type...</option>
              {PROMPT_TYPES.map((type) => (
                <option key={type.value} value={type.value}>
                  {type.label}
                </option>
              ))}
            </select>
            {validationErrors.prompt_type && (
              <p className="mt-1 text-sm text-destructive">
                {validationErrors.prompt_type}
              </p>
            )}
          </div>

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
              value={formData.prompt_name}
              onChange={(e) => handleInputChange('prompt_name', e.target.value)}
              placeholder="e.g., my-custom-script-prompt"
              className="w-full px-3 py-2 bg-muted border border-border text-foreground placeholder:text-muted-foreground rounded-lg focus:ring-2 focus:ring-ring/30 focus:border-primary"
            />
            {validationErrors.prompt_name && (
              <p className="mt-1 text-sm text-destructive">
                {validationErrors.prompt_name}
              </p>
            )}
            <p className="mt-1 text-xs text-muted-foreground">
              A unique identifier for this prompt (max 255 characters)
            </p>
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
              value={formData.prompt_content}
              onChange={(value) => handleInputChange('prompt_content', value)}
              placeholder="Enter your prompt template here. Use {variables} for dynamic content..."
              maxLength={10000}
              height={300}
            />
            {validationErrors.prompt_content && (
              <p className="mt-1 text-sm text-destructive">
                {validationErrors.prompt_content}
              </p>
            )}
          </div>

          {/* Language */}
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
                value={formData.language}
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

            {/* Channel (Optional) */}
            <div>
              <label
                htmlFor="channel"
                className="block text-sm font-medium text-muted-foreground mb-2"
              >
                Channel (Optional)
              </label>
              <select
                id="channel"
                value={channelId ?? ''}
                onChange={(e) =>
                  setChannelId(e.target.value ? parseInt(e.target.value) : null)
                }
                disabled={channelsLoading}
                className="w-full px-3 py-2 bg-muted border border-border text-foreground rounded-lg focus:ring-2 focus:ring-ring/30 focus:border-primary disabled:opacity-50"
              >
                <option value="">None (Global)</option>
                {channels.map((ch) => (
                  <option key={ch.id} value={ch.id}>
                    {ch.name}
                  </option>
                ))}
              </select>
              <p className="mt-1 text-xs text-muted-foreground">
                Optionally scope this prompt to a specific channel
              </p>
            </div>
          </div>
        </div>

        {/* Form Actions */}
        <div className="mt-6 flex items-center justify-end gap-4">
          <Button
            type="button"
            variant="outline"
            onClick={handleCancel}
            disabled={creating}
          >
            Cancel
          </Button>
          <Button
            type="submit"
            disabled={creating}
            className="gradient-primary-btn"
          >
            {creating ? (
              <>
                <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                Creating...
              </>
            ) : (
              'Save'
            )}
          </Button>
        </div>
      </form>
    </div>
  )
}
