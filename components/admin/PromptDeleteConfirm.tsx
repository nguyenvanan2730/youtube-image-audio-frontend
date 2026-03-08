'use client'

import { useCallback } from 'react'
import { AlertTriangle, Loader2 } from 'lucide-react'
import * as AlertDialog from '@radix-ui/react-alert-dialog'
import { Button } from '@/components/ui/button'

/**
 * Props for the PromptDeleteConfirm component
 */
export interface PromptDeleteConfirmProps {
  /** Whether the modal is open */
  open: boolean
  /** Name of the prompt to delete */
  promptName: string
  /** Type of the prompt (scripts, scenes, images, etc.) */
  promptType: string
  /** Number of times this prompt has been used */
  usageCount: number
  /** Loading state during deletion */
  loading?: boolean
  /** Error message to display */
  error?: string | null
  /** Callback when user confirms deletion */
  onConfirm: () => void
  /** Callback when user cancels deletion */
  onCancel: () => void
}

/**
 * PromptDeleteConfirm - Confirmation modal before deleting a prompt
 *
 * Features:
 * - Confirmation message with prompt name
 * - Warning if usageCount > 0
 * - Destructive styling for Confirm button
 * - Cancel button dismisses modal
 * - Loading state during deletion
 * - Error message display if deletion fails
 */
export function PromptDeleteConfirm({
  open,
  promptName,
  promptType,
  usageCount,
  loading = false,
  error = null,
  onConfirm,
  onCancel,
}: PromptDeleteConfirmProps) {

  // Format usage text with correct singular/plural
  const getUsageText = () => {
    if (usageCount === 1) {
      return 'This prompt is used 1 time.'
    }
    return `This prompt is used ${usageCount} times.`
  }

  return (
    <AlertDialog.Root open={open} onOpenChange={(isOpen) => !isOpen && !loading && onCancel()}>
      <AlertDialog.Portal>
        <AlertDialog.Overlay
          className="fixed inset-0 bg-black/50 z-50 data-[state=open]:animate-in data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=open]:fade-in-0"
          data-testid="modal-overlay"
        />
        <AlertDialog.Content
          className="fixed left-[50%] top-[50%] z-50 translate-x-[-50%] translate-y-[-50%] bg-card border border-border rounded-lg w-full max-w-md p-6 data-[state=open]:animate-in data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=open]:fade-in-0 data-[state=closed]:zoom-out-95 data-[state=open]:zoom-in-95 data-[state=closed]:slide-out-to-left-1/2 data-[state=closed]:slide-out-to-top-[48%] data-[state=open]:slide-in-from-left-1/2 data-[state=open]:slide-in-from-top-[48%]"
        >
        {/* Title */}
        <AlertDialog.Title className="text-lg font-semibold text-foreground mb-4">
          Delete Prompt
        </AlertDialog.Title>

        {/* Description */}
        <AlertDialog.Description className="space-y-4">
          <p className="text-muted-foreground">
            Are you sure you want to delete the prompt{' '}
            <span className="font-medium text-foreground">{promptName}</span>?
          </p>

          <p className="text-sm text-muted-foreground">
            Type: <span className="text-foreground">{promptType}</span>
          </p>

          {/* Usage Warning */}
          {usageCount > 0 && (
            <div
              role="alert"
              className="flex items-start gap-3 bg-yellow-600/10 border border-yellow-600/30 rounded-lg p-4"
            >
              <AlertTriangle className="h-5 w-5 text-yellow-500 flex-shrink-0 mt-0.5" />
              <div>
                <p className="text-yellow-400 font-medium">Warning</p>
                <p className="text-yellow-400/80 text-sm">{getUsageText()}</p>
                <p className="text-yellow-400/60 text-sm mt-1">
                  Deleting this prompt may affect existing workflows.
                </p>
              </div>
            </div>
          )}

          {/* Error Message */}
          {error && (
            <div
              role="alert"
              className="bg-red-600/10 border border-red-600/30 rounded-lg p-4"
            >
              <p className="text-red-400">{error}</p>
            </div>
          )}

          <p className="text-sm text-muted-foreground">
            This action cannot be undone.
          </p>
        </AlertDialog.Description>

        {/* Actions */}
        <div className="flex justify-end gap-3 mt-6">
          <AlertDialog.Cancel asChild>
            <Button
              variant="outline"
              disabled={loading}
              aria-label="Cancel"
            >
              Cancel
            </Button>
          </AlertDialog.Cancel>
          <Button
            className="bg-red-600 hover:bg-red-700 text-white"
            onClick={onConfirm}
            disabled={loading}
            aria-label={loading ? 'Deleting' : 'Delete'}
          >
            {loading ? (
              <>
                <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                Deleting...
              </>
            ) : (
              'Delete'
            )}
          </Button>
        </div>
        </AlertDialog.Content>
      </AlertDialog.Portal>
    </AlertDialog.Root>
  )
}
