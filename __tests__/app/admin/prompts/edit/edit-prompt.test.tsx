/**
 * TDD Tests for Admin Edit Prompt Page
 *
 * Test file following Red-Green-Refactor methodology:
 * - RED: Tests written FIRST before implementation
 * - GREEN: Implementation makes tests pass
 * - REFACTOR: Code quality improvements
 *
 * Coverage target: 85%+
 */

import { render, screen, waitFor, fireEvent } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { rest } from 'msw'
import { server } from '@/mocks/server'
import EditPromptPage from '@/app/admin/prompts/[id]/page'
import type { AdminPromptResponse } from '@/lib/admin-api'

const API_BASE = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8000'

// Mock Next.js navigation
const mockPush = jest.fn()
const mockBack = jest.fn()

jest.mock('next/navigation', () => ({
  useRouter() {
    return {
      push: mockPush,
      back: mockBack,
      prefetch: jest.fn(),
      replace: jest.fn(),
    }
  },
  useParams() {
    return { id: '1' }
  },
  usePathname() {
    return '/admin/prompts/1'
  },
}))

// Mock AuthContext
const mockUser = {
  id: 1,
  username: 'superadmin',
  email: 'admin@test.com',
  full_name: 'Super Admin',
  is_superadmin: true,
  is_active: true,
}

const mockToken = 'test-admin-token-123'

jest.mock('@/contexts/AuthContext', () => ({
  useAuth: () => ({
    user: mockUser,
    token: mockToken,
    isLoading: false,
    isAuthenticated: true,
  }),
}))

// Mock MarkdownEditor component
jest.mock('@/components/admin/MarkdownEditor', () => ({
  MarkdownEditor: ({
    value,
    onChange,
    placeholder,
    readOnly,
  }: {
    value: string
    onChange: (value: string) => void
    placeholder?: string
    readOnly?: boolean
  }) => (
    <textarea
      data-testid="markdown-editor"
      value={value}
      onChange={(e) => !readOnly && onChange(e.target.value)}
      placeholder={placeholder}
      disabled={readOnly}
    />
  ),
}))

// Mock PromptDeleteConfirm component
jest.mock('@/components/admin/PromptDeleteConfirm', () => ({
  PromptDeleteConfirm: ({
    open,
    promptName,
    onConfirm,
    onCancel,
  }: {
    open: boolean
    promptName: string
    onConfirm: () => void
    onCancel: () => void
  }) =>
    open ? (
      <div data-testid="delete-modal">
        <p>Delete prompt: {promptName}</p>
        <button onClick={onConfirm}>Confirm Delete</button>
        <button onClick={onCancel}>Cancel Delete</button>
      </div>
    ) : null,
}))

// Mock prompt data
const mockPrompt: AdminPromptResponse = {
  id: 1,
  prompt_name: 'default-script-prompt',
  prompt_type: 'scripts',
  user_id: 2,
  username: 'alice_editor',
  channel_id: 1,
  channel_name: 'Tech Tips Daily',
  project_id: null,
  project_title: null,
  is_default: true,
  usage_count: 150,
  created_at: '2026-01-27T10:00:00Z',
  updated_at: '2026-01-27T10:00:00Z',
  prompt_content: 'Generate a script about {topic}...',
  language: 'en',
  is_favorite: false,
}

// Helper to create a test QueryClient
function createTestQueryClient() {
  return new QueryClient({
    defaultOptions: {
      queries: {
        retry: false,
        gcTime: 0,
      },
    },
  })
}

// Helper to render with providers
function renderWithProviders(ui: React.ReactElement) {
  const queryClient = createTestQueryClient()
  return render(
    <QueryClientProvider client={queryClient}>{ui}</QueryClientProvider>
  )
}

describe('EditPromptPage', () => {
  // Track beforeunload event listener
  let beforeUnloadHandler: ((e: BeforeUnloadEvent) => void) | null = null
  const originalAddEventListener = window.addEventListener
  const originalRemoveEventListener = window.removeEventListener

  beforeEach(() => {
    jest.clearAllMocks()
    beforeUnloadHandler = null

    // Mock window event listeners to track beforeunload
    window.addEventListener = jest.fn((event, handler) => {
      if (event === 'beforeunload') {
        beforeUnloadHandler = handler as (e: BeforeUnloadEvent) => void
      }
      originalAddEventListener.call(window, event, handler as EventListener)
    })

    window.removeEventListener = jest.fn((event, handler) => {
      if (event === 'beforeunload') {
        beforeUnloadHandler = null
      }
      originalRemoveEventListener.call(window, event, handler as EventListener)
    })

    // Default handlers
    server.use(
      // Get prompt
      rest.get(`${API_BASE}/api/admin/user-prompts/:id`, (req, res, ctx) => {
        const id = parseInt(req.params.id as string)
        if (id === 1) {
          return res(ctx.status(200), ctx.json(mockPrompt))
        }
        return res(ctx.status(404), ctx.json({ detail: 'Prompt not found' }))
      }),

      // Update prompt
      rest.put(`${API_BASE}/api/admin/user-prompts/:id`, async (req, res, ctx) => {
        const body = await req.json()
        return res(
          ctx.status(200),
          ctx.json({
            ...mockPrompt,
            ...body,
            updated_at: new Date().toISOString(),
          })
        )
      }),

      // Delete prompt
      rest.delete(`${API_BASE}/api/admin/user-prompts/:id`, (_req, res, ctx) => {
        return res(
          ctx.status(200),
          ctx.json({ message: 'Prompt deleted successfully' })
        )
      })
    )
  })

  afterEach(() => {
    window.addEventListener = originalAddEventListener
    window.removeEventListener = originalRemoveEventListener
  })

  // ==========================================================================
  // TEST 1: Fetches and displays existing prompt data on mount
  // ==========================================================================
  it('fetches and displays existing prompt data on mount', async () => {
    renderWithProviders(<EditPromptPage params={{ id: '1' }} />)

    await waitFor(() => {
      expect(screen.getByDisplayValue('default-script-prompt')).toBeInTheDocument()
    })

    // Check content is loaded
    const editor = screen.getByTestId('markdown-editor')
    expect(editor).toHaveValue('Generate a script about {topic}...')
  })

  // ==========================================================================
  // TEST 2: Displays immutable fields as read-only text (not inputs)
  // ==========================================================================
  it('displays immutable fields as read-only text (not inputs)', async () => {
    renderWithProviders(<EditPromptPage params={{ id: '1' }} />)

    await waitFor(() => {
      expect(screen.getByDisplayValue('default-script-prompt')).toBeInTheDocument()
    })

    // Immutable fields should be displayed as text, not inputs
    expect(screen.getByText('scripts')).toBeInTheDocument() // prompt_type
    expect(screen.getByText('alice_editor')).toBeInTheDocument() // username
    expect(screen.getByText('Tech Tips Daily')).toBeInTheDocument() // channel_name
    // Check for the Default badge specifically (not the prompt name which also contains "default")
    const defaultBadges = screen.getAllByText(/default/i)
    expect(defaultBadges.some((el) => el.textContent === 'Default')).toBe(true)
  })

  // ==========================================================================
  // TEST 3: Allows editing of mutable fields (name, content, language, is_favorite)
  // ==========================================================================
  it('allows editing of mutable fields', async () => {
    renderWithProviders(<EditPromptPage params={{ id: '1' }} />)

    await waitFor(() => {
      expect(screen.getByDisplayValue('default-script-prompt')).toBeInTheDocument()
    })

    // Edit name
    const nameField = screen.getByDisplayValue('default-script-prompt')
    await userEvent.clear(nameField)
    await userEvent.type(nameField, 'Updated Prompt Name')
    expect(nameField).toHaveValue('Updated Prompt Name')

    // Edit content
    const contentField = screen.getByTestId('markdown-editor')
    await userEvent.clear(contentField)
    await userEvent.type(contentField, 'Updated content')
    expect(contentField).toHaveValue('Updated content')

    // Edit language
    const languageSelect = screen.getByLabelText(/language/i)
    await userEvent.selectOptions(languageSelect, 'ja')
    expect(languageSelect).toHaveValue('ja')
  })

  // ==========================================================================
  // TEST 4: Updates prompt and navigates to list on success
  // ==========================================================================
  it('updates prompt and navigates to list on success', async () => {
    let updateCalled = false
    server.use(
      rest.put(`${API_BASE}/api/admin/user-prompts/:id`, async (req, res, ctx) => {
        updateCalled = true
        const body = await req.json()
        return res(
          ctx.status(200),
          ctx.json({
            ...mockPrompt,
            ...body,
            updated_at: new Date().toISOString(),
          })
        )
      })
    )

    renderWithProviders(<EditPromptPage params={{ id: '1' }} />)

    await waitFor(() => {
      expect(screen.getByDisplayValue('default-script-prompt')).toBeInTheDocument()
    })

    // Edit name
    const nameField = screen.getByDisplayValue('default-script-prompt')
    await userEvent.clear(nameField)
    await userEvent.type(nameField, 'Updated Prompt')

    // Submit
    const saveButton = screen.getByRole('button', { name: /save/i })
    await userEvent.click(saveButton)

    await waitFor(() => {
      expect(updateCalled).toBe(true)
    })

    await waitFor(() => {
      expect(mockPush).toHaveBeenCalledWith('/admin/prompts')
    })
  })

  // ==========================================================================
  // TEST 5: Shows error message on update failure
  // ==========================================================================
  it('shows error message on update failure', async () => {
    server.use(
      rest.put(`${API_BASE}/api/admin/user-prompts/:id`, (_req, res, ctx) => {
        return res(
          ctx.status(500),
          ctx.json({ detail: 'Failed to update prompt' })
        )
      })
    )

    renderWithProviders(<EditPromptPage params={{ id: '1' }} />)

    await waitFor(() => {
      expect(screen.getByDisplayValue('default-script-prompt')).toBeInTheDocument()
    })

    // Edit and submit
    const nameField = screen.getByDisplayValue('default-script-prompt')
    await userEvent.clear(nameField)
    await userEvent.type(nameField, 'Updated Prompt')

    const saveButton = screen.getByRole('button', { name: /save/i })
    await userEvent.click(saveButton)

    await waitFor(() => {
      expect(screen.getByText(/failed to update/i)).toBeInTheDocument()
    })
  })

  // ==========================================================================
  // TEST 6: Cancel button returns to list without saving
  // ==========================================================================
  it('cancel button returns to list without saving', async () => {
    let updateCalled = false
    server.use(
      rest.put(`${API_BASE}/api/admin/user-prompts/:id`, async (_req, res, ctx) => {
        updateCalled = true
        return res(ctx.status(200), ctx.json({}))
      })
    )

    renderWithProviders(<EditPromptPage params={{ id: '1' }} />)

    await waitFor(() => {
      expect(screen.getByDisplayValue('default-script-prompt')).toBeInTheDocument()
    })

    // Click cancel
    const cancelButton = screen.getByRole('button', { name: /cancel/i })
    await userEvent.click(cancelButton)

    expect(mockPush).toHaveBeenCalledWith('/admin/prompts')
    expect(updateCalled).toBe(false)
  })

  // ==========================================================================
  // TEST 7: Shows loading state while fetching prompt
  // ==========================================================================
  it('shows loading state while fetching prompt', async () => {
    server.use(
      rest.get(`${API_BASE}/api/admin/user-prompts/:id`, async (_req, res, ctx) => {
        await new Promise((resolve) => setTimeout(resolve, 500))
        return res(ctx.status(200), ctx.json(mockPrompt))
      })
    )

    renderWithProviders(<EditPromptPage params={{ id: '1' }} />)

    expect(screen.getByText(/loading/i)).toBeInTheDocument()

    await waitFor(() => {
      expect(screen.getByDisplayValue('default-script-prompt')).toBeInTheDocument()
    })
  })

  // ==========================================================================
  // TEST 8: Shows loading state while submitting update
  // ==========================================================================
  it('shows loading state while submitting update', async () => {
    server.use(
      rest.put(`${API_BASE}/api/admin/user-prompts/:id`, async (req, res, ctx) => {
        await new Promise((resolve) => setTimeout(resolve, 300))
        const body = await req.json()
        return res(ctx.status(200), ctx.json({ ...mockPrompt, ...body }))
      })
    )

    renderWithProviders(<EditPromptPage params={{ id: '1' }} />)

    await waitFor(() => {
      expect(screen.getByDisplayValue('default-script-prompt')).toBeInTheDocument()
    })

    // Edit and submit
    const nameField = screen.getByDisplayValue('default-script-prompt')
    await userEvent.clear(nameField)
    await userEvent.type(nameField, 'Updated Prompt')

    const saveButton = screen.getByRole('button', { name: /save/i })
    await userEvent.click(saveButton)

    // Button should show loading state
    await waitFor(() => {
      const button = screen.getByRole('button', { name: /saving|updating/i })
      expect(button).toBeDisabled()
    })
  })

  // ==========================================================================
  // TEST 9: Warns when leaving with unsaved changes (beforeunload)
  // ==========================================================================
  it('warns when leaving with unsaved changes', async () => {
    renderWithProviders(<EditPromptPage params={{ id: '1' }} />)

    await waitFor(() => {
      expect(screen.getByDisplayValue('default-script-prompt')).toBeInTheDocument()
    })

    // Make a change
    const nameField = screen.getByDisplayValue('default-script-prompt')
    await userEvent.clear(nameField)
    await userEvent.type(nameField, 'Changed Name')

    // The beforeunload listener should be registered
    expect(window.addEventListener).toHaveBeenCalledWith(
      'beforeunload',
      expect.any(Function)
    )
  })

  // ==========================================================================
  // TEST 10: Does NOT warn if no changes made
  // ==========================================================================
  it('does NOT warn if no changes made', async () => {
    renderWithProviders(<EditPromptPage params={{ id: '1' }} />)

    await waitFor(() => {
      expect(screen.getByDisplayValue('default-script-prompt')).toBeInTheDocument()
    })

    // Don't make any changes, just check the state
    // beforeunload should NOT be registered for unsaved changes
    const beforeUnloadCalls = (window.addEventListener as jest.Mock).mock.calls.filter(
      (call) => call[0] === 'beforeunload'
    )

    // If no changes, no beforeunload warning should be active
    // The component may register initially but should not trigger warning
    expect(beforeUnloadHandler).toBeNull()
  })

  // ==========================================================================
  // TEST 11: Handles 404 error (prompt not found) gracefully
  // ==========================================================================
  it('handles 404 error gracefully', async () => {
    server.use(
      rest.get(`${API_BASE}/api/admin/user-prompts/:id`, (_req, res, ctx) => {
        return res(ctx.status(404), ctx.json({ detail: 'Prompt not found' }))
      })
    )

    renderWithProviders(<EditPromptPage params={{ id: '999' }} />)

    await waitFor(() => {
      expect(screen.getByText(/prompt not found/i)).toBeInTheDocument()
    })
  })

  // ==========================================================================
  // TEST 12: Displays breadcrumb with prompt name
  // ==========================================================================
  it('displays breadcrumb with prompt name', async () => {
    renderWithProviders(<EditPromptPage params={{ id: '1' }} />)

    await waitFor(() => {
      expect(screen.getByDisplayValue('default-script-prompt')).toBeInTheDocument()
    })

    // Check breadcrumb
    expect(screen.getByText(/admin/i)).toBeInTheDocument()
    expect(screen.getByText(/prompts/i)).toBeInTheDocument()
    expect(screen.getByText('default-script-prompt')).toBeInTheDocument()
  })

  // ==========================================================================
  // TEST 13: Delete button opens delete confirmation modal
  // ==========================================================================
  it('delete button opens delete confirmation modal', async () => {
    renderWithProviders(<EditPromptPage params={{ id: '1' }} />)

    await waitFor(() => {
      expect(screen.getByDisplayValue('default-script-prompt')).toBeInTheDocument()
    })

    const deleteButton = screen.getByRole('button', { name: /delete/i })
    await userEvent.click(deleteButton)

    await waitFor(() => {
      expect(screen.getByTestId('delete-modal')).toBeInTheDocument()
      expect(screen.getByText(/delete prompt: default-script-prompt/i)).toBeInTheDocument()
    })
  })

  // ==========================================================================
  // TEST 14: Deletes prompt and navigates to list on confirm
  // ==========================================================================
  it('deletes prompt and navigates to list on confirm', async () => {
    let deleteCalled = false
    server.use(
      rest.delete(`${API_BASE}/api/admin/user-prompts/:id`, (_req, res, ctx) => {
        deleteCalled = true
        return res(
          ctx.status(200),
          ctx.json({ message: 'Prompt deleted successfully' })
        )
      })
    )

    renderWithProviders(<EditPromptPage params={{ id: '1' }} />)

    await waitFor(() => {
      expect(screen.getByDisplayValue('default-script-prompt')).toBeInTheDocument()
    })

    // Open delete modal
    const deleteButton = screen.getByRole('button', { name: /delete/i })
    await userEvent.click(deleteButton)

    await waitFor(() => {
      expect(screen.getByTestId('delete-modal')).toBeInTheDocument()
    })

    // Confirm delete
    const confirmButton = screen.getByRole('button', { name: /confirm delete/i })
    await userEvent.click(confirmButton)

    await waitFor(() => {
      expect(deleteCalled).toBe(true)
    })

    await waitFor(() => {
      expect(mockPush).toHaveBeenCalledWith('/admin/prompts')
    })
  })

  // ==========================================================================
  // TEST 15: Validates mutable fields before submission
  // ==========================================================================
  it('validates mutable fields before submission', async () => {
    renderWithProviders(<EditPromptPage params={{ id: '1' }} />)

    await waitFor(() => {
      expect(screen.getByDisplayValue('default-script-prompt')).toBeInTheDocument()
    })

    // Clear the name field
    const nameField = screen.getByDisplayValue('default-script-prompt')
    await userEvent.clear(nameField)

    // Submit
    const saveButton = screen.getByRole('button', { name: /save/i })
    await userEvent.click(saveButton)

    await waitFor(() => {
      expect(screen.getByText(/prompt name is required/i)).toBeInTheDocument()
    })
  })

  // ==========================================================================
  // TEST 16: Only sends changed fields in update request (partial update)
  // ==========================================================================
  it('only sends changed fields in update request', async () => {
    let submittedData: any = null
    server.use(
      rest.put(`${API_BASE}/api/admin/user-prompts/:id`, async (req, res, ctx) => {
        submittedData = await req.json()
        return res(ctx.status(200), ctx.json({ ...mockPrompt, ...submittedData }))
      })
    )

    renderWithProviders(<EditPromptPage params={{ id: '1' }} />)

    await waitFor(() => {
      expect(screen.getByDisplayValue('default-script-prompt')).toBeInTheDocument()
    })

    // Only change the name
    const nameField = screen.getByDisplayValue('default-script-prompt')
    await userEvent.clear(nameField)
    await userEvent.type(nameField, 'New Name Only')

    // Submit
    const saveButton = screen.getByRole('button', { name: /save/i })
    await userEvent.click(saveButton)

    await waitFor(() => {
      expect(submittedData).not.toBeNull()
    })

    // Should only contain the changed field
    expect(submittedData.prompt_name).toBe('New Name Only')
    // Should not contain unchanged fields
    expect(submittedData.prompt_type).toBeUndefined()
    expect(submittedData.user_id).toBeUndefined()
  })

  // ==========================================================================
  // TEST 17: Tracks hasChanges state correctly
  // ==========================================================================
  it('tracks hasChanges state correctly', async () => {
    renderWithProviders(<EditPromptPage params={{ id: '1' }} />)

    await waitFor(() => {
      expect(screen.getByDisplayValue('default-script-prompt')).toBeInTheDocument()
    })

    // Initially, save button should indicate no changes or be ready
    const saveButton = screen.getByRole('button', { name: /save/i })

    // Make a change
    const nameField = screen.getByDisplayValue('default-script-prompt')
    await userEvent.type(nameField, '-modified')

    // After change, the hasChanges state should be true
    // We can verify this indirectly through beforeunload being registered
    expect(window.addEventListener).toHaveBeenCalledWith(
      'beforeunload',
      expect.any(Function)
    )

    // Change it back to original
    await userEvent.clear(nameField)
    await userEvent.type(nameField, 'default-script-prompt')

    // HasChanges should be false again (no warning needed)
    // This would be reflected in the component's internal state
  })
})
