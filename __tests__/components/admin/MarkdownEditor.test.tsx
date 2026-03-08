/**
 * TDD Tests for MarkdownEditor Component
 *
 * Test file following Red-Green-Refactor methodology:
 * - RED: Tests written FIRST before implementation
 * - GREEN: Implementation makes tests pass
 * - REFACTOR: Code quality improvements
 *
 * Coverage target: 90%+
 */

import { render, screen, waitFor } from '@/lib/test-utils'
import userEvent from '@testing-library/user-event'
import { MarkdownEditor } from '@/components/admin/MarkdownEditor'

// Mock next/dynamic to return the mocked component directly
jest.mock('next/dynamic', () => {
  return () => {
    const MockMDEditor = ({
      value,
      onChange,
      preview,
      height,
      'data-color-mode': colorMode,
      textareaProps,
    }: {
      value: string
      onChange?: (value?: string) => void
      preview?: string
      height?: number
      'data-color-mode'?: string
      textareaProps?: { placeholder?: string; disabled?: boolean }
    }) => {
      return (
        <div data-testid="md-editor-wrapper" data-color-mode={colorMode}>
          <textarea
            data-testid="md-editor-textarea"
            value={value}
            onChange={(e) => onChange?.(e.target.value)}
            style={{ height: height ? `${height}px` : undefined }}
            placeholder={textareaProps?.placeholder}
            disabled={textareaProps?.disabled}
          />
          {preview === 'live' && (
            <div data-testid="md-editor-preview">
              {/* Safe text-based mock preview - no HTML rendering needed for tests */}
              <div data-markdown-content={value}>
                {value.includes('# ') && '<h1>'}
                {value}
                {value.includes('# ') && '</h1>'}
              </div>
            </div>
          )}
        </div>
      )
    }
    return MockMDEditor
  }
})

describe('MarkdownEditor Component', () => {
  // Default props for testing
  const defaultProps = {
    value: '',
    onChange: jest.fn(),
  }

  beforeEach(() => {
    jest.clearAllMocks()
  })

  // ==========================================================================
  // Test Case 1: Renders editor and preview panels
  // ==========================================================================
  it('renders editor and preview panels', () => {
    render(<MarkdownEditor {...defaultProps} />)

    // Should have editor wrapper
    expect(screen.getByTestId('md-editor-wrapper')).toBeInTheDocument()

    // Should have textarea for input
    expect(screen.getByTestId('md-editor-textarea')).toBeInTheDocument()

    // Should have preview panel
    expect(screen.getByTestId('md-editor-preview')).toBeInTheDocument()
  })

  // ==========================================================================
  // Test Case 2: Calls onChange when text is entered
  // ==========================================================================
  it('calls onChange when text is entered', async () => {
    const handleChange = jest.fn()
    render(<MarkdownEditor value="" onChange={handleChange} />)

    const textarea = screen.getByTestId('md-editor-textarea')
    await userEvent.type(textarea, 'Hello World')

    expect(handleChange).toHaveBeenCalled()
    // Check the last call contains some text
    expect(handleChange).toHaveBeenLastCalledWith(expect.stringContaining('d'))
  })

  // ==========================================================================
  // Test Case 3: Renders markdown preview correctly
  // ==========================================================================
  it('renders markdown preview correctly', () => {
    render(<MarkdownEditor value="# Hello Header" onChange={jest.fn()} />)

    const preview = screen.getByTestId('md-editor-preview')
    expect(preview).toBeInTheDocument()
    expect(preview.textContent).toContain('Hello Header')
  })

  // ==========================================================================
  // Test Case 4: Displays character count (e.g., "150/5000")
  // ==========================================================================
  it('displays character count', () => {
    const content = 'Hello World' // 11 characters
    render(
      <MarkdownEditor value={content} onChange={jest.fn()} maxLength={5000} />
    )

    expect(screen.getByText('11/5000')).toBeInTheDocument()
  })

  // ==========================================================================
  // Test Case 5: Clear button resets content to empty string
  // ==========================================================================
  it('clears content when clear button is clicked', async () => {
    const handleChange = jest.fn()
    render(
      <MarkdownEditor value="Some content" onChange={handleChange} />
    )

    const clearButton = screen.getByRole('button', { name: /clear/i })
    await userEvent.click(clearButton)

    expect(handleChange).toHaveBeenCalledWith('')
  })

  // ==========================================================================
  // Test Case 6: Respects readOnly mode (disables editing)
  // ==========================================================================
  it('respects readOnly mode and disables editing', () => {
    render(
      <MarkdownEditor
        value="Read only content"
        onChange={jest.fn()}
        readOnly={true}
      />
    )

    // Editor should be disabled/readonly
    const textarea = screen.getByTestId('md-editor-textarea')
    expect(textarea).toHaveAttribute('disabled')

    // Clear button should not be visible in readOnly mode
    expect(
      screen.queryByRole('button', { name: /clear/i })
    ).not.toBeInTheDocument()
  })

  // ==========================================================================
  // Test Case 7: Enforces maxLength validation
  // ==========================================================================
  it('enforces maxLength validation and shows warning when near limit', () => {
    const maxLength = 100
    const content = 'a'.repeat(95) // 95 characters, near the limit

    render(
      <MarkdownEditor
        value={content}
        onChange={jest.fn()}
        maxLength={maxLength}
      />
    )

    // Should show warning when near limit (within 10%)
    expect(screen.getByText('95/100')).toBeInTheDocument()
    // Character count should have warning styling
    const charCount = screen.getByText('95/100')
    expect(charCount).toHaveClass('text-yellow-500')
  })

  // ==========================================================================
  // Test Case 8: Handles empty value gracefully
  // ==========================================================================
  it('handles empty value gracefully', () => {
    render(<MarkdownEditor value="" onChange={jest.fn()} maxLength={5000} />)

    // Should show 0 character count
    expect(screen.getByText('0/5000')).toBeInTheDocument()

    // Editor should still render
    expect(screen.getByTestId('md-editor-textarea')).toBeInTheDocument()
  })

  // ==========================================================================
  // Test Case 9: Displays placeholder text when provided
  // ==========================================================================
  it('displays placeholder text when provided', () => {
    render(
      <MarkdownEditor
        value=""
        onChange={jest.fn()}
        placeholder="Enter your markdown here..."
      />
    )

    const textarea = screen.getByTestId('md-editor-textarea')
    expect(textarea).toHaveAttribute(
      'placeholder',
      'Enter your markdown here...'
    )
  })

  // ==========================================================================
  // Test Case 10: Uses dark color mode by default
  // ==========================================================================
  it('uses dark color mode by default', () => {
    render(<MarkdownEditor {...defaultProps} />)

    const wrapper = screen.getByTestId('md-editor-wrapper')
    expect(wrapper).toHaveAttribute('data-color-mode', 'dark')
  })

  // ==========================================================================
  // Test Case 11: Applies custom height when provided
  // ==========================================================================
  it('applies custom height when provided', () => {
    render(<MarkdownEditor {...defaultProps} height={500} />)

    const textarea = screen.getByTestId('md-editor-textarea')
    expect(textarea).toHaveStyle({ height: '500px' })
  })

  // ==========================================================================
  // Test Case 12: Shows error state when maxLength exceeded
  // ==========================================================================
  it('shows error state when maxLength exceeded', () => {
    const maxLength = 100
    const content = 'a'.repeat(105) // Exceeds limit

    render(
      <MarkdownEditor
        value={content}
        onChange={jest.fn()}
        maxLength={maxLength}
      />
    )

    // Character count should have error styling
    const charCount = screen.getByText('105/100')
    expect(charCount).toHaveClass('text-red-500')
  })
})
