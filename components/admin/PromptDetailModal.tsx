'use client'

import { useCallback } from 'react'
import { X, Edit, Trash2, Loader2 } from 'lucide-react'
import * as Dialog from '@radix-ui/react-dialog'
import { Button } from '@/components/ui/button'
import { MarkdownEditor } from '@/components/admin/MarkdownEditor'
import type { AdminPromptResponse } from '@/lib/admin-api'

/**
 * Props for the PromptDetailModal component
 */
export interface PromptDetailModalProps {
  /** Whether the modal is open */
  open: boolean
  /** The prompt to display (null when loading or on error) */
  prompt: AdminPromptResponse | null
  /** Loading state while fetching prompt */
  loading?: boolean
  /** Error message to display */
  error?: string | null
  /** Callback when modal should close */
  onClose: () => void
  /** Callback when Edit button is clicked */
  onEdit: (promptId: number) => void
  /** Callback when Delete button is clicked */
  onDelete: (promptId: number) => void
}

/**
 * PromptDetailModal - Modal to display full prompt details in read-only view
 *
 * Features:
 * - Modal overlay with close button
 * - Display all prompt fields (ID, Name, Type, Scope, Created By, timestamps)
 * - Markdown preview of prompt_content
 * - Usage count display
 * - Edit and Delete action buttons
 * - Loading state while fetching
 * - Error state display
 */
export function PromptDetailModal({
  open,
  prompt,
  loading = false,
  error = null,
  onClose,
  onEdit,
  onDelete,
}: PromptDetailModalProps) {

  const handleEdit = useCallback(() => {
    if (prompt) {
      onEdit(prompt.id)
    }
  }, [prompt, onEdit])

  const handleDelete = useCallback(() => {
    if (prompt) {
      onDelete(prompt.id)
    }
  }, [prompt, onDelete])

  // Format date for display
  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    })
  }

  return (
    <Dialog.Root open={open} onOpenChange={(isOpen) => !isOpen && onClose()}>
      <Dialog.Portal>
        <Dialog.Overlay
          className="fixed inset-0 bg-black/50 z-50 data-[state=open]:animate-in data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=open]:fade-in-0"
          data-testid="modal-overlay"
        />
        <Dialog.Content
          className="fixed left-[50%] top-[50%] z-50 translate-x-[-50%] translate-y-[-50%] bg-card border border-border rounded-lg w-full max-w-3xl max-h-[90vh] overflow-hidden flex flex-col p-0 data-[state=open]:animate-in data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=open]:fade-in-0 data-[state=closed]:zoom-out-95 data-[state=open]:zoom-in-95 data-[state=closed]:slide-out-to-left-1/2 data-[state=closed]:slide-out-to-top-[48%] data-[state=open]:slide-in-from-left-1/2 data-[state=open]:slide-in-from-top-[48%]"
        >
        {/* Header */}
        <div className="p-6 border-b border-border flex items-center justify-between">
          <Dialog.Title className="text-lg font-semibold text-foreground">
            Prompt Details
          </Dialog.Title>
          <Dialog.Close asChild>
            <Button
              variant="ghost"
              size="icon"
              aria-label="Close"
            >
              <X className="h-4 w-4" />
            </Button>
          </Dialog.Close>
        </div>

        {/* Hidden description for accessibility */}
        <Dialog.Description className="sr-only">
          View complete details of the selected prompt including content, metadata, and usage information
        </Dialog.Description>

        {/* Content */}
        <div className="flex-1 overflow-y-auto p-6">
          {/* Loading State */}
          {loading && (
            <div className="flex items-center justify-center py-12">
              <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
              <span className="ml-2 text-muted-foreground">Loading...</span>
            </div>
          )}

          {/* Error State */}
          {error && (
            <div
              role="alert"
              className="mb-6 bg-red-600/10 border border-red-600/30 rounded-lg p-4"
            >
              <p className="text-red-400">{error}</p>
            </div>
          )}

          {/* Prompt Details */}
          {prompt && !loading && (
            <div className="space-y-6">
              {/* Metadata Grid */}
              <div className="grid grid-cols-2 gap-4">
                <MetadataItem label="ID:" value={String(prompt.id)} />
                <MetadataItem label="Name:" value={prompt.prompt_name} />
                <MetadataItem label="Type:" value={prompt.prompt_type} />
                <MetadataItem
                  label="Created By:"
                  value={prompt.username || 'System'}
                />
                <MetadataItem
                  label="Channel:"
                  value={prompt.channel_name || 'N/A'}
                />
                <MetadataItem label="Language:" value={prompt.language} />
                <MetadataItem
                  label="Default:"
                  value={prompt.is_default ? 'Yes' : 'No'}
                />
                <MetadataItem
                  label="Favorite:"
                  value={prompt.is_favorite ? 'Yes' : 'No'}
                />
                <MetadataItem
                  label="Usage Count:"
                  value={String(prompt.usage_count)}
                />
                <MetadataItem
                  label="Created:"
                  value={formatDate(prompt.created_at)}
                />
                <MetadataItem
                  label="Updated:"
                  value={formatDate(prompt.updated_at)}
                />
              </div>

              {/* Prompt Content Preview */}
              <div>
                <h3 className="text-sm font-medium text-muted-foreground mb-2">
                  Content Preview
                </h3>
                <div className="border border-border rounded-lg overflow-hidden">
                  <MarkdownEditor
                    value={prompt.prompt_content}
                    onChange={() => {}}
                    readOnly={true}
                    height={250}
                  />
                </div>
              </div>
            </div>
          )}

          {/* Empty state when no prompt and not loading */}
          {!prompt && !loading && !error && (
            <div className="text-center py-12 text-muted-foreground">
              No prompt selected
            </div>
          )}
        </div>

        {/* Footer Actions */}
        {prompt && !loading && (
          <div className="p-6 border-t border-border flex items-center justify-between">
            <Button
              variant="destructive"
              onClick={handleDelete}
              disabled={loading}
            >
              <Trash2 className="h-4 w-4 mr-2" />
              Delete
            </Button>
            <div className="flex gap-2">
              <Button variant="outline" onClick={onClose}>
                Close
              </Button>
              <Button onClick={handleEdit} disabled={loading}>
                <Edit className="h-4 w-4 mr-2" />
                Edit
              </Button>
            </div>
          </div>
        )}
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  )
}

/**
 * MetadataItem - Helper component for displaying label/value pairs
 */
function MetadataItem({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <span className="text-sm text-muted-foreground">{label}</span>
      <p className="text-foreground font-medium">{value}</p>
    </div>
  )
}
