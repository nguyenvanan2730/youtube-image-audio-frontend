/**
 * TDD Tests for PromptDeleteConfirm Component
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
import { PromptDeleteConfirm } from '@/components/admin/PromptDeleteConfirm'

describe('PromptDeleteConfirm Component', () => {
  // Default props for testing
  const defaultProps = {
    open: true,
    promptName: 'test-script-prompt',
    promptType: 'scripts',
    usageCount: 0,
    loading: false,
    error: null,
    onConfirm: jest.fn(),
    onCancel: jest.fn(),
  }

  beforeEach(() => {
    jest.clearAllMocks()
  })

  // ==========================================================================
  // Test Case 1: Renders confirmation modal when open=true
  // ==========================================================================
  it('renders confirmation modal when open=true', () => {
    render(<PromptDeleteConfirm {...defaultProps} />)

    expect(screen.getByRole('alertdialog')).toBeInTheDocument()
    expect(screen.getByText(/delete prompt/i)).toBeInTheDocument()
  })

  // ==========================================================================
  // Test Case 2: Does not render when open=false
  // ==========================================================================
  it('does not render when open=false', () => {
    render(<PromptDeleteConfirm {...defaultProps} open={false} />)

    expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument()
  })

  // ==========================================================================
  // Test Case 3: Shows prompt name in confirmation message
  // ==========================================================================
  it('shows prompt name in confirmation message', () => {
    render(<PromptDeleteConfirm {...defaultProps} />)

    expect(screen.getByText(/test-script-prompt/i)).toBeInTheDocument()
    expect(
      screen.getByText(/are you sure you want to delete/i)
    ).toBeInTheDocument()
  })

  // ==========================================================================
  // Test Case 4: Warns if usageCount > 0
  // ==========================================================================
  it('warns if usageCount > 0', () => {
    render(<PromptDeleteConfirm {...defaultProps} usageCount={25} />)

    // Should show warning about usage
    expect(
      screen.getByText(/this prompt is used 25 times/i)
    ).toBeInTheDocument()

    // Warning should have distinct styling (warning icon or color)
    const warningElement = screen.getByRole('alert')
    expect(warningElement).toBeInTheDocument()
  })

  // ==========================================================================
  // Test Case 5: Does NOT warn if usageCount = 0
  // ==========================================================================
  it('does NOT warn if usageCount = 0', () => {
    render(<PromptDeleteConfirm {...defaultProps} usageCount={0} />)

    // Should NOT show the usage warning
    expect(
      screen.queryByText(/this prompt is used.*times/i)
    ).not.toBeInTheDocument()
  })

  // ==========================================================================
  // Test Case 6: Calls onConfirm when Confirm button clicked
  // ==========================================================================
  it('calls onConfirm when Confirm button clicked', async () => {
    const handleConfirm = jest.fn()
    render(<PromptDeleteConfirm {...defaultProps} onConfirm={handleConfirm} />)

    const confirmButton = screen.getByRole('button', { name: /delete/i })
    await userEvent.click(confirmButton)

    expect(handleConfirm).toHaveBeenCalledTimes(1)
  })

  // ==========================================================================
  // Test Case 7: Calls onCancel when Cancel button clicked
  // ==========================================================================
  it('calls onCancel when Cancel button clicked', async () => {
    const handleCancel = jest.fn()
    render(<PromptDeleteConfirm {...defaultProps} onCancel={handleCancel} />)

    const cancelButton = screen.getByRole('button', { name: /cancel/i })
    await userEvent.click(cancelButton)

    expect(handleCancel).toHaveBeenCalledTimes(1)
  })

  // ==========================================================================
  // Test Case 8: Shows loading state when loading=true (buttons disabled)
  // ==========================================================================
  it('shows loading state when loading=true (buttons disabled)', () => {
    render(<PromptDeleteConfirm {...defaultProps} loading={true} />)

    // Delete button should be disabled
    const deleteButton = screen.getByRole('button', { name: /delete|deleting/i })
    expect(deleteButton).toBeDisabled()

    // Cancel button should be disabled
    const cancelButton = screen.getByRole('button', { name: /cancel/i })
    expect(cancelButton).toBeDisabled()

    // Should show loading indicator
    expect(screen.getByText(/deleting/i)).toBeInTheDocument()
  })

  // ==========================================================================
  // Test Case 9: Displays error message when error is provided
  // ==========================================================================
  it('displays error message when error is provided', () => {
    render(
      <PromptDeleteConfirm
        {...defaultProps}
        error="Failed to delete prompt: Database error"
      />
    )

    expect(
      screen.getByText('Failed to delete prompt: Database error')
    ).toBeInTheDocument()

    // Error should be in an alert role
    const errorElements = screen.getAllByRole('alert')
    expect(errorElements.length).toBeGreaterThan(0)
  })

  // ==========================================================================
  // Test Case 10: Confirm button has destructive styling
  // ==========================================================================
  it('confirm button has destructive styling', () => {
    render(<PromptDeleteConfirm {...defaultProps} />)

    const confirmButton = screen.getByRole('button', { name: /delete/i })

    // Should have destructive/danger styling (red color or destructive variant)
    expect(confirmButton).toHaveClass('bg-red-600')
  })

  // ==========================================================================
  // Test Case 11: Shows prompt type in message
  // ==========================================================================
  it('shows prompt type in message', () => {
    render(<PromptDeleteConfirm {...defaultProps} promptType="images" />)

    // Should indicate it's an image prompt type
    expect(screen.getByText(/images/i)).toBeInTheDocument()
  })

  // ==========================================================================
  // Test Case 12: Closes on Escape key press (calls onCancel)
  // ==========================================================================
  it('closes on Escape key press (calls onCancel)', async () => {
    const handleCancel = jest.fn()
    render(<PromptDeleteConfirm {...defaultProps} onCancel={handleCancel} />)

    // Press Escape key
    fireEvent.keyDown(document, { key: 'Escape', code: 'Escape' })

    await waitFor(() => {
      expect(handleCancel).toHaveBeenCalled()
    })
  })

  // ==========================================================================
  // Test Case 13: Modal does not close when clicking inside content
  // ==========================================================================
  it('does not close when clicking inside modal content', async () => {
    const handleCancel = jest.fn()
    render(<PromptDeleteConfirm {...defaultProps} onCancel={handleCancel} />)

    // Click inside the modal content
    const modalContent = screen.getByRole('alertdialog')
    await userEvent.click(modalContent)

    // Should NOT call onCancel
    expect(handleCancel).not.toHaveBeenCalled()
  })

  // ==========================================================================
  // Test Case 14: Shows correct warning text based on usage count
  // ==========================================================================
  it('shows correct singular/plural usage text', () => {
    const { rerender } = render(
      <PromptDeleteConfirm {...defaultProps} usageCount={1} />
    )

    // Singular form
    expect(screen.getByText(/this prompt is used 1 time/i)).toBeInTheDocument()

    // Rerender with plural
    rerender(<PromptDeleteConfirm {...defaultProps} usageCount={5} />)
    expect(screen.getByText(/this prompt is used 5 times/i)).toBeInTheDocument()
  })

  // ==========================================================================
  // Test Case 15: Error persists but buttons become enabled after loading
  // ==========================================================================
  it('shows error but enables buttons after loading completes', () => {
    const { rerender } = render(
      <PromptDeleteConfirm
        {...defaultProps}
        loading={true}
        error="Initial error"
      />
    )

    // During loading, buttons should be disabled
    expect(screen.getByRole('button', { name: /cancel/i })).toBeDisabled()

    // After loading completes with error
    rerender(
      <PromptDeleteConfirm
        {...defaultProps}
        loading={false}
        error="Failed to delete"
      />
    )

    // Error should still show
    expect(screen.getByText('Failed to delete')).toBeInTheDocument()

    // Buttons should be enabled again
    expect(screen.getByRole('button', { name: /cancel/i })).not.toBeDisabled()
    expect(screen.getByRole('button', { name: /delete/i })).not.toBeDisabled()
  })
})
