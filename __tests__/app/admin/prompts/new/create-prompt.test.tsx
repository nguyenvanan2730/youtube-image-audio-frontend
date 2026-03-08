/**
 * TDD Tests for Admin Create Prompt Page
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
import NewPromptPage from '@/app/admin/prompts/new/page'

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
  usePathname() {
    return '/admin/prompts/new'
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
  }: {
    value: string
    onChange: (value: string) => void
    placeholder?: string
  }) => (
    <textarea
      data-testid="markdown-editor"
      value={value}
      onChange={(e) => onChange(e.target.value)}
      placeholder={placeholder}
    />
  ),
}))

// Mock channels for dropdown
const mockChannels = [
  { id: 1, name: 'Tech Tips Daily' },
  { id: 2, name: 'Creative Design Hub' },
]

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

describe('NewPromptPage', () => {
  beforeEach(() => {
    jest.clearAllMocks()

    // Default handlers
    server.use(
      // Channels list
      rest.get(`${API_BASE}/api/channels`, (_req, res, ctx) => {
        return res(ctx.status(200), ctx.json({ channels: mockChannels }))
      }),

      // Create prompt
      rest.post(`${API_BASE}/api/admin/user-prompts`, async (req, res, ctx) => {
        const body = await req.json()
        return res(
          ctx.status(201),
          ctx.json({
            id: 100,
            ...body,
            user_id: null,
            username: null,
            channel_id: body.channel_id || null,
            channel_name: body.channel_id
              ? mockChannels.find((c) => c.id === body.channel_id)?.name
              : null,
            project_id: null,
            project_title: null,
            is_default: body.is_default || false,
            is_favorite: false,
            usage_count: 0,
            created_at: new Date().toISOString(),
            updated_at: new Date().toISOString(),
          })
        )
      })
    )
  })

  // ==========================================================================
  // TEST 1: Renders form with all required fields
  // ==========================================================================
  it('renders form with all required fields', async () => {
    renderWithProviders(<NewPromptPage />)

    // Page title
    expect(screen.getByText('Create New Prompt')).toBeInTheDocument()

    // Breadcrumb
    expect(screen.getByText(/admin/i)).toBeInTheDocument()
    expect(screen.getByText(/prompts/i)).toBeInTheDocument()

    // Form fields
    expect(screen.getByLabelText(/prompt type/i)).toBeInTheDocument()
    expect(screen.getByLabelText(/prompt name/i)).toBeInTheDocument()
    expect(screen.getByTestId('markdown-editor')).toBeInTheDocument()
    expect(screen.getByLabelText(/language/i)).toBeInTheDocument()

    // Buttons
    expect(screen.getByRole('button', { name: /save/i })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: /cancel/i })).toBeInTheDocument()
  })

  // ==========================================================================
  // TEST 2: Shows validation error for empty prompt_name
  // ==========================================================================
  it('shows validation error for empty prompt_name', async () => {
    renderWithProviders(<NewPromptPage />)

    // Fill prompt_type but leave name empty
    const typeSelect = screen.getByLabelText(/prompt type/i)
    await userEvent.selectOptions(typeSelect, 'scripts')

    // Fill content
    const contentField = screen.getByTestId('markdown-editor')
    await userEvent.type(contentField, 'Test content')

    // Submit form
    const saveButton = screen.getByRole('button', { name: /save/i })
    await userEvent.click(saveButton)

    // Check for validation error
    await waitFor(() => {
      expect(screen.getByText(/prompt name is required/i)).toBeInTheDocument()
    })
  })

  // ==========================================================================
  // TEST 3: Shows validation error for empty prompt_content
  // ==========================================================================
  it('shows validation error for empty prompt_content', async () => {
    renderWithProviders(<NewPromptPage />)

    // Fill type and name
    const typeSelect = screen.getByLabelText(/prompt type/i)
    await userEvent.selectOptions(typeSelect, 'scripts')

    const nameField = screen.getByLabelText(/prompt name/i)
    await userEvent.type(nameField, 'Test Prompt')

    // Leave content empty and submit
    const saveButton = screen.getByRole('button', { name: /save/i })
    await userEvent.click(saveButton)

    await waitFor(() => {
      expect(screen.getByText(/prompt content is required/i)).toBeInTheDocument()
    })
  })

  // ==========================================================================
  // TEST 4: Shows validation error when no prompt_type selected
  // ==========================================================================
  it('shows validation error when no prompt_type selected', async () => {
    renderWithProviders(<NewPromptPage />)

    // Fill name and content but not type
    const nameField = screen.getByLabelText(/prompt name/i)
    await userEvent.type(nameField, 'Test Prompt')

    const contentField = screen.getByTestId('markdown-editor')
    await userEvent.type(contentField, 'Test content')

    // Submit form
    const saveButton = screen.getByRole('button', { name: /save/i })
    await userEvent.click(saveButton)

    await waitFor(() => {
      expect(screen.getByText(/please select a prompt type/i)).toBeInTheDocument()
    })
  })

  // ==========================================================================
  // TEST 5: Shows validation error for prompt_name > 255 chars
  // ==========================================================================
  it('shows validation error for prompt_name > 255 chars', async () => {
    renderWithProviders(<NewPromptPage />)

    // Fill type
    const typeSelect = screen.getByLabelText(/prompt type/i)
    await userEvent.selectOptions(typeSelect, 'scripts')

    // Fill name with > 255 chars
    const longName = 'a'.repeat(256)
    const nameField = screen.getByLabelText(/prompt name/i)
    await userEvent.type(nameField, longName)

    // Fill content
    const contentField = screen.getByTestId('markdown-editor')
    await userEvent.type(contentField, 'Test content')

    // Submit form
    const saveButton = screen.getByRole('button', { name: /save/i })
    await userEvent.click(saveButton)

    await waitFor(() => {
      expect(
        screen.getByText(/prompt name must be 255 characters or less/i)
      ).toBeInTheDocument()
    })
  })

  // ==========================================================================
  // TEST 6: Creates prompt and navigates to list on success
  // ==========================================================================
  it('creates prompt and navigates to list on success', async () => {
    let createCalled = false
    server.use(
      rest.post(`${API_BASE}/api/admin/user-prompts`, async (req, res, ctx) => {
        createCalled = true
        const body = await req.json()
        return res(
          ctx.status(201),
          ctx.json({
            id: 100,
            ...body,
            user_id: null,
            username: null,
            channel_id: null,
            channel_name: null,
            project_id: null,
            project_title: null,
            is_default: false,
            is_favorite: false,
            usage_count: 0,
            created_at: new Date().toISOString(),
            updated_at: new Date().toISOString(),
          })
        )
      })
    )

    renderWithProviders(<NewPromptPage />)

    // Fill all required fields
    const typeSelect = screen.getByLabelText(/prompt type/i)
    await userEvent.selectOptions(typeSelect, 'scripts')

    const nameField = screen.getByLabelText(/prompt name/i)
    await userEvent.type(nameField, 'My New Prompt')

    const contentField = screen.getByTestId('markdown-editor')
    await userEvent.type(contentField, 'Generate a script about {topic}')

    // Submit form
    const saveButton = screen.getByRole('button', { name: /save/i })
    await userEvent.click(saveButton)

    await waitFor(() => {
      expect(createCalled).toBe(true)
    })

    await waitFor(() => {
      expect(mockPush).toHaveBeenCalledWith('/admin/prompts')
    })
  })

  // ==========================================================================
  // TEST 7: Shows error message on creation failure (400/500)
  // ==========================================================================
  it('shows error message on creation failure', async () => {
    server.use(
      rest.post(`${API_BASE}/api/admin/user-prompts`, (_req, res, ctx) => {
        return res(
          ctx.status(400),
          ctx.json({ detail: 'Prompt with this name already exists' })
        )
      })
    )

    renderWithProviders(<NewPromptPage />)

    // Fill all required fields
    const typeSelect = screen.getByLabelText(/prompt type/i)
    await userEvent.selectOptions(typeSelect, 'scripts')

    const nameField = screen.getByLabelText(/prompt name/i)
    await userEvent.type(nameField, 'Duplicate Prompt')

    const contentField = screen.getByTestId('markdown-editor')
    await userEvent.type(contentField, 'Test content')

    // Submit form
    const saveButton = screen.getByRole('button', { name: /save/i })
    await userEvent.click(saveButton)

    await waitFor(() => {
      expect(
        screen.getByText(/prompt with this name already exists/i)
      ).toBeInTheDocument()
    })
  })

  // ==========================================================================
  // TEST 8: Disables Save button while submitting
  // ==========================================================================
  it('disables Save button while submitting', async () => {
    server.use(
      rest.post(`${API_BASE}/api/admin/user-prompts`, async (req, res, ctx) => {
        // Add delay to simulate network latency
        await new Promise((resolve) => setTimeout(resolve, 200))
        const body = await req.json()
        return res(
          ctx.status(201),
          ctx.json({
            id: 100,
            ...body,
            user_id: null,
            username: null,
            channel_id: null,
            channel_name: null,
            project_id: null,
            project_title: null,
            is_default: false,
            is_favorite: false,
            usage_count: 0,
            created_at: new Date().toISOString(),
            updated_at: new Date().toISOString(),
          })
        )
      })
    )

    renderWithProviders(<NewPromptPage />)

    // Fill all required fields
    const typeSelect = screen.getByLabelText(/prompt type/i)
    await userEvent.selectOptions(typeSelect, 'scripts')

    const nameField = screen.getByLabelText(/prompt name/i)
    await userEvent.type(nameField, 'Test Prompt')

    const contentField = screen.getByTestId('markdown-editor')
    await userEvent.type(contentField, 'Test content')

    // Submit form
    const saveButton = screen.getByRole('button', { name: /save/i })
    await userEvent.click(saveButton)

    // Button should be disabled or show loading
    await waitFor(() => {
      const button = screen.getByRole('button', { name: /creating|saving/i })
      expect(button).toBeDisabled()
    })
  })

  // ==========================================================================
  // TEST 9: Cancel button navigates without calling API
  // ==========================================================================
  it('cancel button navigates to /admin/prompts without calling API', async () => {
    let apiCalled = false
    server.use(
      rest.post(`${API_BASE}/api/admin/user-prompts`, async (_req, res, ctx) => {
        apiCalled = true
        return res(ctx.status(201), ctx.json({}))
      })
    )

    renderWithProviders(<NewPromptPage />)

    // Fill some data
    const nameField = screen.getByLabelText(/prompt name/i)
    await userEvent.type(nameField, 'Test Prompt')

    // Click cancel
    const cancelButton = screen.getByRole('button', { name: /cancel/i })
    await userEvent.click(cancelButton)

    expect(mockPush).toHaveBeenCalledWith('/admin/prompts')
    expect(apiCalled).toBe(false)
  })

  // ==========================================================================
  // TEST 10: Uses MarkdownEditor for content field
  // ==========================================================================
  it('uses MarkdownEditor for content field', () => {
    renderWithProviders(<NewPromptPage />)

    const editor = screen.getByTestId('markdown-editor')
    expect(editor).toBeInTheDocument()
    expect(editor.tagName.toLowerCase()).toBe('textarea')
  })

  // ==========================================================================
  // TEST 11: Displays breadcrumb navigation
  // ==========================================================================
  it('displays breadcrumb navigation', () => {
    renderWithProviders(<NewPromptPage />)

    // Check for breadcrumb elements within nav
    const nav = screen.getByRole('navigation')
    expect(nav).toBeInTheDocument()
    expect(nav).toHaveTextContent('Admin')
    expect(nav).toHaveTextContent('Prompts')
    expect(nav).toHaveTextContent('New')
  })

  // ==========================================================================
  // TEST 12: Trims whitespace from prompt_name
  // ==========================================================================
  it('trims whitespace from prompt_name', async () => {
    let submittedData: any = null
    server.use(
      rest.post(`${API_BASE}/api/admin/user-prompts`, async (req, res, ctx) => {
        submittedData = await req.json()
        return res(
          ctx.status(201),
          ctx.json({
            id: 100,
            ...submittedData,
            user_id: null,
            username: null,
            channel_id: null,
            channel_name: null,
            project_id: null,
            project_title: null,
            is_default: false,
            is_favorite: false,
            usage_count: 0,
            created_at: new Date().toISOString(),
            updated_at: new Date().toISOString(),
          })
        )
      })
    )

    renderWithProviders(<NewPromptPage />)

    // Fill with whitespace
    const typeSelect = screen.getByLabelText(/prompt type/i)
    await userEvent.selectOptions(typeSelect, 'scripts')

    const nameField = screen.getByLabelText(/prompt name/i)
    await userEvent.type(nameField, '  Test Prompt  ')

    const contentField = screen.getByTestId('markdown-editor')
    await userEvent.type(contentField, 'Test content')

    // Submit form
    const saveButton = screen.getByRole('button', { name: /save/i })
    await userEvent.click(saveButton)

    await waitFor(() => {
      expect(submittedData).not.toBeNull()
      expect(submittedData.prompt_name).toBe('Test Prompt')
    })
  })

  // ==========================================================================
  // TEST 13: Handles network error gracefully
  // ==========================================================================
  it('handles network error gracefully', async () => {
    server.use(
      rest.post(`${API_BASE}/api/admin/user-prompts`, (_req, res, ctx) => {
        return res(ctx.status(500), ctx.json({ detail: 'Network error' }))
      })
    )

    renderWithProviders(<NewPromptPage />)

    // Fill all required fields
    const typeSelect = screen.getByLabelText(/prompt type/i)
    await userEvent.selectOptions(typeSelect, 'scripts')

    const nameField = screen.getByLabelText(/prompt name/i)
    await userEvent.type(nameField, 'Test Prompt')

    const contentField = screen.getByTestId('markdown-editor')
    await userEvent.type(contentField, 'Test content')

    // Submit form
    const saveButton = screen.getByRole('button', { name: /save/i })
    await userEvent.click(saveButton)

    await waitFor(() => {
      // Should show error message from API or generic failure message
      const alert = screen.getByRole('alert')
      expect(alert).toBeInTheDocument()
    })
  })

  // ==========================================================================
  // TEST 14: Clears validation errors when user corrects input
  // ==========================================================================
  it('clears validation errors when user corrects input', async () => {
    renderWithProviders(<NewPromptPage />)

    // Submit empty form to trigger validation
    const saveButton = screen.getByRole('button', { name: /save/i })
    await userEvent.click(saveButton)

    // Should show validation error
    await waitFor(() => {
      expect(screen.getByText(/prompt name is required/i)).toBeInTheDocument()
    })

    // Now fill in the name
    const nameField = screen.getByLabelText(/prompt name/i)
    await userEvent.type(nameField, 'Fixed Name')

    // Error should be cleared
    await waitFor(() => {
      expect(screen.queryByText(/prompt name is required/i)).not.toBeInTheDocument()
    })
  })

  // ==========================================================================
  // TEST 15: Populates channels dropdown for optional channel selection
  // ==========================================================================
  it('populates channels dropdown for optional channel selection', async () => {
    renderWithProviders(<NewPromptPage />)

    // Wait for channels to load (async)
    await waitFor(
      () => {
        const channelSelect = screen.getByLabelText(/channel/i)
        const options = channelSelect.querySelectorAll('option')
        // Should have "None" option plus the channels (3 total)
        expect(options.length).toBe(3)
      },
      { timeout: 3000 }
    )

    expect(screen.getByText('Tech Tips Daily')).toBeInTheDocument()
    expect(screen.getByText('Creative Design Hub')).toBeInTheDocument()
  })
})
