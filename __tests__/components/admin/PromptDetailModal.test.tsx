/**
 * TDD Tests for PromptDetailModal Component
 *
 * Test file following Red-Green-Refactor methodology:
 * - RED: Tests written FIRST before implementation
 * - GREEN: Implementation makes tests pass
 * - REFACTOR: Code quality improvements
 *
 * Coverage target: 90%+
 */

import { render, screen, fireEvent, waitFor } from '@/lib/test-utils'
import userEvent from '@testing-library/user-event'
import { PromptDetailModal } from '@/components/admin/PromptDetailModal'
import type { AdminPromptResponse } from '@/lib/admin-api'

// Mock the MarkdownEditor component
jest.mock('@/components/admin/MarkdownEditor', () => ({
  MarkdownEditor: ({ value }: { value: string }) => (
    <div data-testid="markdown-preview">{value}</div>
  ),
}))

describe('PromptDetailModal Component', () => {
  // Mock prompt data
  const mockPrompt: AdminPromptResponse = {
    id: 1,
    prompt_name: 'test-script-prompt',
    prompt_type: 'scripts',
    user_id: 2,
    username: 'alice_editor',
    channel_id: 1,
    channel_name: 'Tech Tips Daily',
    project_id: null,
    project_title: null,
    is_default: false,
    usage_count: 25,
    created_at: '2026-01-27T10:00:00Z',
    updated_at: '2026-01-27T12:00:00Z',
    prompt_content: '# Script Generation\n\nGenerate a script about {topic}...',
    language: 'en',
    is_favorite: true,
  }

  // Default props for testing
  const defaultProps = {
    open: true,
    prompt: mockPrompt,
    loading: false,
    error: null,
    onClose: jest.fn(),
    onEdit: jest.fn(),
    onDelete: jest.fn(),
  }

  beforeEach(() => {
    jest.clearAllMocks()
  })

  // ==========================================================================
  // Test Case 1: Renders modal when open=true
  // ==========================================================================
  it('renders modal when open=true', () => {
    render(<PromptDetailModal {...defaultProps} />)

    expect(screen.getByRole('dialog')).toBeInTheDocument()
    expect(screen.getByText('Prompt Details')).toBeInTheDocument()
  })

  // ==========================================================================
  // Test Case 2: Does not render when open=false
  // ==========================================================================
  it('does not render when open=false', () => {
    render(<PromptDetailModal {...defaultProps} open={false} />)

    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
  })

  // ==========================================================================
  // Test Case 3: Closes modal when close button clicked
  // ==========================================================================
  it('closes modal when close button clicked', async () => {
    const handleClose = jest.fn()
    render(<PromptDetailModal {...defaultProps} onClose={handleClose} />)

    // Find and click the X close button (aria-label="Close")
    const closeButtons = screen.getAllByRole('button', { name: /close/i })
    // Click the first one (X icon in header)
    await userEvent.click(closeButtons[0])

    expect(handleClose).toHaveBeenCalledTimes(1)
  })

  // ==========================================================================
  // Test Case 4: Closes modal when clicking overlay background
  // ==========================================================================
  it('closes modal when clicking overlay background', async () => {
    const handleClose = jest.fn()
    render(<PromptDetailModal {...defaultProps} onClose={handleClose} />)

    // Click the overlay (background)
    const overlay = screen.getByTestId('modal-overlay')
    await userEvent.click(overlay)

    expect(handleClose).toHaveBeenCalledTimes(1)
  })

  // ==========================================================================
  // Test Case 5: Displays all prompt metadata fields correctly
  // ==========================================================================
  it('displays all prompt metadata fields correctly', () => {
    render(<PromptDetailModal {...defaultProps} />)

    // ID
    expect(screen.getByText('ID:')).toBeInTheDocument()
    expect(screen.getByText('1')).toBeInTheDocument()

    // Name
    expect(screen.getByText('Name:')).toBeInTheDocument()
    expect(screen.getByText('test-script-prompt')).toBeInTheDocument()

    // Type
    expect(screen.getByText('Type:')).toBeInTheDocument()
    expect(screen.getByText('scripts')).toBeInTheDocument()

    // Scope/Owner
    expect(screen.getByText('Created By:')).toBeInTheDocument()
    expect(screen.getByText('alice_editor')).toBeInTheDocument()

    // Channel
    expect(screen.getByText('Channel:')).toBeInTheDocument()
    expect(screen.getByText('Tech Tips Daily')).toBeInTheDocument()

    // Language
    expect(screen.getByText('Language:')).toBeInTheDocument()
    expect(screen.getByText('en')).toBeInTheDocument()

    // Is Default
    expect(screen.getByText('Default:')).toBeInTheDocument()
    expect(screen.getByText('No')).toBeInTheDocument()

    // Is Favorite
    expect(screen.getByText('Favorite:')).toBeInTheDocument()
    expect(screen.getByText('Yes')).toBeInTheDocument()
  })

  // ==========================================================================
  // Test Case 6: Renders markdown preview of content
  // ==========================================================================
  it('renders markdown preview of content', () => {
    render(<PromptDetailModal {...defaultProps} />)

    // Should display the prompt content in the markdown preview
    const preview = screen.getByTestId('markdown-preview')
    // Text content collapses whitespace, so check for key parts
    expect(preview).toHaveTextContent('# Script Generation')
    expect(preview).toHaveTextContent('Generate a script about {topic}...')
  })

  // ==========================================================================
  // Test Case 7: Shows usage count and timestamps
  // ==========================================================================
  it('shows usage count and timestamps', () => {
    render(<PromptDetailModal {...defaultProps} />)

    // Usage count
    expect(screen.getByText('Usage Count:')).toBeInTheDocument()
    expect(screen.getByText('25')).toBeInTheDocument()

    // Created at
    expect(screen.getByText('Created:')).toBeInTheDocument()
    // Both created and updated dates contain "Jan 27, 2026"
    const dateElements = screen.getAllByText(/Jan 27, 2026/i)
    expect(dateElements.length).toBe(2) // Both created and updated

    // Updated at
    expect(screen.getByText('Updated:')).toBeInTheDocument()
  })

  // ==========================================================================
  // Test Case 8: Calls onEdit with promptId when Edit button clicked
  // ==========================================================================
  it('calls onEdit with promptId when Edit button clicked', async () => {
    const handleEdit = jest.fn()
    render(<PromptDetailModal {...defaultProps} onEdit={handleEdit} />)

    const editButton = screen.getByRole('button', { name: /edit/i })
    await userEvent.click(editButton)

    expect(handleEdit).toHaveBeenCalledWith(1)
    expect(handleEdit).toHaveBeenCalledTimes(1)
  })

  // ==========================================================================
  // Test Case 9: Calls onDelete with promptId when Delete button clicked
  // ==========================================================================
  it('calls onDelete with promptId when Delete button clicked', async () => {
    const handleDelete = jest.fn()
    render(<PromptDetailModal {...defaultProps} onDelete={handleDelete} />)

    const deleteButton = screen.getByRole('button', { name: /delete/i })
    await userEvent.click(deleteButton)

    expect(handleDelete).toHaveBeenCalledWith(1)
    expect(handleDelete).toHaveBeenCalledTimes(1)
  })

  // ==========================================================================
  // Test Case 10: Shows loading state when loading=true
  // ==========================================================================
  it('shows loading state when loading=true', () => {
    render(
      <PromptDetailModal {...defaultProps} prompt={null} loading={true} />
    )

    expect(screen.getByText(/loading/i)).toBeInTheDocument()
    // Should not show content
    expect(screen.queryByText('test-script-prompt')).not.toBeInTheDocument()
  })

  // ==========================================================================
  // Test Case 11: Shows error message when error is provided
  // ==========================================================================
  it('shows error message when error is provided', () => {
    render(
      <PromptDetailModal
        {...defaultProps}
        prompt={null}
        error="Failed to load prompt"
      />
    )

    expect(screen.getByText('Failed to load prompt')).toBeInTheDocument()
    expect(screen.getByRole('alert')).toBeInTheDocument()
  })

  // ==========================================================================
  // Test Case 12: Handles null prompt gracefully
  // ==========================================================================
  it('handles null prompt gracefully', () => {
    render(<PromptDetailModal {...defaultProps} prompt={null} />)

    // Modal should render but not crash
    expect(screen.getByRole('dialog')).toBeInTheDocument()

    // Should show some placeholder or empty state
    expect(screen.queryByText('test-script-prompt')).not.toBeInTheDocument()
  })

  // ==========================================================================
  // Test Case 13: Shows "System" for default prompts (no user)
  // ==========================================================================
  it('shows "System" for default prompts without user', () => {
    const defaultPrompt: AdminPromptResponse = {
      ...mockPrompt,
      user_id: null,
      username: null,
      is_default: true,
      is_favorite: false, // Make sure only Default is Yes
    }

    render(<PromptDetailModal {...defaultProps} prompt={defaultPrompt} />)

    expect(screen.getByText('System')).toBeInTheDocument()
    // Check that is_default shows Yes (there should be exactly one since is_favorite is No)
    const yesElements = screen.getAllByText('Yes')
    expect(yesElements.length).toBe(1) // Only is_default = Yes
  })

  // ==========================================================================
  // Test Case 14: Disables Edit/Delete buttons when loading
  // ==========================================================================
  it('disables Edit/Delete buttons when loading', () => {
    render(<PromptDetailModal {...defaultProps} loading={true} />)

    const editButton = screen.queryByRole('button', { name: /edit/i })
    const deleteButton = screen.queryByRole('button', { name: /delete/i })

    // When loading, buttons may be hidden or disabled
    if (editButton) {
      expect(editButton).toBeDisabled()
    }
    if (deleteButton) {
      expect(deleteButton).toBeDisabled()
    }
  })

  // ==========================================================================
  // Test Case 15: Closes on Escape key press
  // ==========================================================================
  it('closes on Escape key press', async () => {
    const handleClose = jest.fn()
    render(<PromptDetailModal {...defaultProps} onClose={handleClose} />)

    // Press Escape key
    fireEvent.keyDown(document, { key: 'Escape', code: 'Escape' })

    await waitFor(() => {
      expect(handleClose).toHaveBeenCalled()
    })
  })
})
