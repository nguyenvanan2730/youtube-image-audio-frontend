'use client'

import { useCallback } from 'react'
import dynamic from 'next/dynamic'
import { cn } from '@/lib/utils'
import { Button } from '@/components/ui/button'
import { X } from 'lucide-react'

// Dynamic import to avoid SSR issues with the markdown editor
const MDEditor = dynamic(() => import('@uiw/react-md-editor'), { ssr: false })

/**
 * Props for the MarkdownEditor component
 */
export interface MarkdownEditorProps {
  /** Current markdown content value */
  value: string
  /** Callback fired when content changes */
  onChange: (value: string) => void
  /** Placeholder text when empty */
  placeholder?: string
  /** Maximum character limit */
  maxLength?: number
  /** If true, disables editing */
  readOnly?: boolean
  /** Editor height in pixels */
  height?: number
}

/**
 * MarkdownEditor - Reusable markdown editor with live preview
 *
 * Features:
 * - Left panel: Textarea for markdown input
 * - Right panel: Live HTML preview
 * - Character count display
 * - Clear button to reset content
 * - Read-only mode support
 * - Max length validation with visual feedback
 */
export function MarkdownEditor({
  value,
  onChange,
  placeholder,
  maxLength = 5000,
  readOnly = false,
  height = 300,
}: MarkdownEditorProps) {
  const charCount = value.length
  const isNearLimit = maxLength && charCount >= maxLength * 0.9
  const isOverLimit = maxLength && charCount > maxLength

  const handleChange = useCallback(
    (newValue?: string) => {
      // Enforce maxLength - prevent typing beyond limit
      if (maxLength && newValue && newValue.length > maxLength) {
        return
      }
      onChange(newValue || '')
    },
    [onChange, maxLength]
  )

  const handleClear = useCallback(() => {
    onChange('')
  }, [onChange])

  return (
    <div className="space-y-2" data-color-mode="dark">
      {/* Editor Container */}
      <div className={cn('relative', readOnly && 'opacity-80')}>
        <MDEditor
          value={value}
          onChange={readOnly ? undefined : handleChange}
          preview="live"
          height={height}
          data-color-mode="dark"
          textareaProps={{
            placeholder: placeholder,
            disabled: readOnly,
          }}
        />
      </div>

      {/* Footer: Character count and clear button */}
      <div className="flex items-center justify-between">
        {/* Character Count */}
        <span
          className={cn(
            'text-sm transition-colors',
            isOverLimit
              ? 'text-red-500'
              : isNearLimit
                ? 'text-yellow-500'
                : 'text-muted-foreground'
          )}
        >
          {charCount}/{maxLength}
        </span>

        {/* Clear Button - only show in edit mode */}
        {!readOnly && (
          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={handleClear}
            className="text-muted-foreground hover:text-foreground"
            aria-label="Clear content"
          >
            <X className="h-4 w-4 mr-1" />
            Clear
          </Button>
        )}
      </div>
    </div>
  )
}
