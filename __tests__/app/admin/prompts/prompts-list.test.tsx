/**
 * TDD Tests for Admin Prompts List Page
 *
 * Test file following Red-Green-Refactor methodology:
 * - RED: Tests written FIRST before implementation
 * - GREEN: Implementation makes tests pass
 * - REFACTOR: Code quality improvements
 *
 * Coverage target: 85%+
 */

import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { rest } from 'msw'
import { server } from '@/mocks/server'
import AdminPromptsPage from '@/app/admin/prompts/page'
import type { AdminPromptResponse } from '@/lib/admin-api'

const API_BASE = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8000'

// Mock Next.js navigation
const mockPush = jest.fn()
const mockReplace = jest.fn()

jest.mock('next/navigation', () => ({
  useRouter() {
    return {
      push: mockPush,
      replace: mockReplace,
      prefetch: jest.fn(),
      back: jest.fn(),
    }
  },
  usePathname() {
    return '/admin/prompts'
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

// Mock MarkdownEditor for PromptDetailModal
jest.mock('@/components/admin/MarkdownEditor', () => ({
  MarkdownEditor: ({ value }: { value: string }) => (
    <div data-testid="markdown-preview">{value}</div>
  ),
}))

// Mock data for testing
const mockPrompts: AdminPromptResponse[] = [
  {
    id: 1,
    prompt_name: 'default-script-prompt',
    prompt_type: 'scripts',
    user_id: null,
    username: null,
    channel_id: null,
    channel_name: null,
    project_id: null,
    project_title: null,
    is_default: true,
    usage_count: 150,
    created_at: '2026-01-27T10:00:00Z',
    updated_at: '2026-01-27T10:00:00Z',
    prompt_content: 'Generate a script about {topic}...',
    language: 'en',
    is_favorite: false,
  },
  {
    id: 2,
    prompt_name: 'default-scenes-prompt',
    prompt_type: 'scenes',
    user_id: null,
    username: null,
    channel_id: null,
    channel_name: null,
    project_id: null,
    project_title: null,
    is_default: true,
    usage_count: 120,
    created_at: '2026-01-27T10:01:00Z',
    updated_at: '2026-01-27T10:01:00Z',
    prompt_content: 'Break down the script into scenes...',
    language: 'en',
    is_favorite: false,
  },
  {
    id: 3,
    prompt_name: 'user-custom-prompt',
    prompt_type: 'images',
    user_id: 2,
    username: 'alice_editor',
    channel_id: 1,
    channel_name: 'Tech Tips Daily',
    project_id: null,
    project_title: null,
    is_default: false,
    usage_count: 25,
    created_at: '2026-01-27T10:02:00Z',
    updated_at: '2026-01-27T10:02:00Z',
    prompt_content: 'Generate an image showing {description}...',
    language: 'en',
    is_favorite: true,
  },
  {
    id: 4,
    prompt_name: 'japanese-script-prompt',
    prompt_type: 'scripts',
    user_id: 3,
    username: 'bob_admin',
    channel_id: 2,
    channel_name: 'Creative Design Hub',
    project_id: 5,
    project_title: 'Design Tutorial',
    is_default: false,
    usage_count: 10,
    created_at: '2026-01-27T10:03:00Z',
    updated_at: '2026-01-27T10:03:00Z',
    prompt_content: 'Generate a script in Japanese...',
    language: 'ja',
    is_favorite: false,
  },
  {
    id: 5,
    prompt_name: 'default-voice-prompt',
    prompt_type: 'voice',
    user_id: null,
    username: null,
    channel_id: null,
    channel_name: null,
    project_id: null,
    project_title: null,
    is_default: true,
    usage_count: 80,
    created_at: '2026-01-27T10:04:00Z',
    updated_at: '2026-01-27T10:04:00Z',
    prompt_content: 'Generate voice narration...',
    language: 'en',
    is_favorite: false,
  },
]

// Mock users for filter dropdown
const mockUsers = [
  { id: 1, username: 'superadmin', email: 'super@test.com', full_name: null, avatar_url: null, is_active: true, is_superadmin: true, created_at: '', updated_at: '', channel_count: 0 },
  { id: 2, username: 'alice_editor', email: 'alice@test.com', full_name: null, avatar_url: null, is_active: true, is_superadmin: false, created_at: '', updated_at: '', channel_count: 1 },
  { id: 3, username: 'bob_admin', email: 'bob@test.com', full_name: null, avatar_url: null, is_active: true, is_superadmin: false, created_at: '', updated_at: '', channel_count: 1 },
]

// Mock channels for filter dropdown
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
    <QueryClientProvider client={queryClient}>
      {ui}
    </QueryClientProvider>
  )
}

describe('AdminPromptsPage', () => {
  beforeEach(() => {
    jest.clearAllMocks()

    // Default handlers
    server.use(
      // Prompts list
      rest.get(`${API_BASE}/api/admin/user-prompts`, (req, res, ctx) => {
        const page = parseInt(req.url.searchParams.get('page') || '1')
        const limit = parseInt(req.url.searchParams.get('limit') || '20')
        const search = req.url.searchParams.get('search')
        const promptType = req.url.searchParams.get('prompt_type')
        const userId = req.url.searchParams.get('user_id')
        const channelId = req.url.searchParams.get('channel_id')
        const isDefault = req.url.searchParams.get('is_default')

        let filtered = [...mockPrompts]

        if (search) {
          filtered = filtered.filter(
            (p) =>
              p.prompt_name.toLowerCase().includes(search.toLowerCase()) ||
              p.prompt_content.toLowerCase().includes(search.toLowerCase())
          )
        }

        if (promptType) {
          filtered = filtered.filter((p) => p.prompt_type === promptType)
        }

        if (userId) {
          const uid = parseInt(userId)
          filtered = filtered.filter((p) => p.user_id === uid)
        }

        if (channelId) {
          const cid = parseInt(channelId)
          filtered = filtered.filter((p) => p.channel_id === cid)
        }

        if (isDefault !== null && isDefault !== undefined && isDefault !== '') {
          filtered = filtered.filter(
            (p) => p.is_default === (isDefault === 'true')
          )
        }

        const total = filtered.length
        const totalPages = Math.ceil(total / limit) || 1
        const start = (page - 1) * limit
        const prompts = filtered.slice(start, start + limit)

        return res(
          ctx.status(200),
          ctx.json({
            prompts,
            total,
            page,
            limit,
            total_pages: totalPages,
          })
        )
      }),

      // Single prompt
      rest.get(`${API_BASE}/api/admin/user-prompts/:id`, (req, res, ctx) => {
        const id = parseInt(req.params.id as string)
        const prompt = mockPrompts.find((p) => p.id === id)
        if (!prompt) {
          return res(ctx.status(404), ctx.json({ detail: 'Prompt not found' }))
        }
        return res(ctx.status(200), ctx.json(prompt))
      }),

      // Users list
      rest.get(`${API_BASE}/api/admin/users`, (_req, res, ctx) => {
        return res(
          ctx.status(200),
          ctx.json({
            users: mockUsers,
            total: mockUsers.length,
            page: 1,
            limit: 100,
            total_pages: 1,
          })
        )
      }),

      // Channels list
      rest.get(`${API_BASE}/api/channels`, (_req, res, ctx) => {
        return res(ctx.status(200), ctx.json({ channels: mockChannels }))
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

  // ==========================================================================
  // RENDERING TESTS (5 tests)
  // ==========================================================================
  describe('Rendering', () => {
    it('renders page and fetches prompts on mount', async () => {
      renderWithProviders(<AdminPromptsPage />)

      await waitFor(() => {
        expect(screen.getByText('Prompt Management')).toBeInTheDocument()
      })

      await waitFor(() => {
        expect(screen.getByText('default-script-prompt')).toBeInTheDocument()
      })
    })

    it('shows loading skeleton while fetching', () => {
      server.use(
        rest.get(`${API_BASE}/api/admin/user-prompts`, async (_req, res, ctx) => {
          await new Promise((resolve) => setTimeout(resolve, 500))
          return res(
            ctx.status(200),
            ctx.json({
              prompts: mockPrompts,
              total: mockPrompts.length,
              page: 1,
              limit: 20,
              total_pages: 1,
            })
          )
        })
      )

      renderWithProviders(<AdminPromptsPage />)
      expect(screen.getByText(/loading/i)).toBeInTheDocument()
    })

    it('shows empty state when no prompts found', async () => {
      server.use(
        rest.get(`${API_BASE}/api/admin/user-prompts`, (_req, res, ctx) => {
          return res(
            ctx.status(200),
            ctx.json({
              prompts: [],
              total: 0,
              page: 1,
              limit: 20,
              total_pages: 0,
            })
          )
        })
      )

      renderWithProviders(<AdminPromptsPage />)

      await waitFor(() => {
        expect(screen.getByText(/no prompts found/i)).toBeInTheDocument()
      })
    })

    it('shows error alert when fetch fails', async () => {
      server.use(
        rest.get(`${API_BASE}/api/admin/user-prompts`, (_req, res, ctx) => {
          return res(
            ctx.status(500),
            ctx.json({ detail: 'Internal server error' })
          )
        })
      )

      renderWithProviders(<AdminPromptsPage />)

      await waitFor(() => {
        expect(screen.getByText(/internal server error/i)).toBeInTheDocument()
      })
    })

    it('displays table with correct columns', async () => {
      renderWithProviders(<AdminPromptsPage />)

      await waitFor(() => {
        expect(screen.getByText('default-script-prompt')).toBeInTheDocument()
      })

      // Check table header columns exist
      expect(screen.getByText('Name')).toBeInTheDocument()
      // Type appears in both filter label and table header
      const typeElements = screen.getAllByText('Type')
      expect(typeElements.length).toBeGreaterThanOrEqual(1)
      // Created By appears in filter dropdown label and table header
      expect(screen.getAllByText('Created By').length).toBeGreaterThanOrEqual(1)
      expect(screen.getByText('Scope')).toBeInTheDocument()
      expect(screen.getByText('Usage')).toBeInTheDocument()
      expect(screen.getByText('Actions')).toBeInTheDocument()
    })
  })

  // ==========================================================================
  // PAGINATION TESTS (3 tests)
  // ==========================================================================
  describe('Pagination', () => {
    const manyPrompts = Array.from({ length: 25 }, (_, i) => ({
      ...mockPrompts[0],
      id: i + 1,
      prompt_name: `prompt-${i + 1}`,
    }))

    beforeEach(() => {
      server.use(
        rest.get(`${API_BASE}/api/admin/user-prompts`, (req, res, ctx) => {
          const page = parseInt(req.url.searchParams.get('page') || '1')
          const limit = parseInt(req.url.searchParams.get('limit') || '20')
          const start = (page - 1) * limit
          const prompts = manyPrompts.slice(start, start + limit)

          return res(
            ctx.status(200),
            ctx.json({
              prompts,
              total: manyPrompts.length,
              page,
              limit,
              total_pages: 2,
            })
          )
        })
      )
    })

    it('displays pagination controls with correct page info', async () => {
      renderWithProviders(<AdminPromptsPage />)

      await waitFor(() => {
        expect(screen.getByText(/showing 1 to 20 of 25/i)).toBeInTheDocument()
      })

      expect(screen.getByRole('button', { name: /previous/i })).toBeInTheDocument()
      expect(screen.getByRole('button', { name: /next/i })).toBeInTheDocument()
    })

    it('fetches new page when Next button clicked', async () => {
      renderWithProviders(<AdminPromptsPage />)

      await waitFor(() => {
        expect(screen.getByText('prompt-1')).toBeInTheDocument()
      })

      const nextButton = screen.getByRole('button', { name: /next/i })
      await userEvent.click(nextButton)

      await waitFor(() => {
        expect(screen.getByText('prompt-21')).toBeInTheDocument()
      })
    })

    it('fetches new page when Previous button clicked', async () => {
      renderWithProviders(<AdminPromptsPage />)

      await waitFor(() => {
        expect(screen.getByText('prompt-1')).toBeInTheDocument()
      })

      const nextButton = screen.getByRole('button', { name: /next/i })
      await userEvent.click(nextButton)

      await waitFor(() => {
        expect(screen.getByText('prompt-21')).toBeInTheDocument()
      })

      const prevButton = screen.getByRole('button', { name: /previous/i })
      await userEvent.click(prevButton)

      await waitFor(() => {
        expect(screen.getByText('prompt-1')).toBeInTheDocument()
      })
    })
  })

  // ==========================================================================
  // FILTERING TESTS (7 tests)
  // ==========================================================================
  describe('Filtering', () => {
    it('filters by search with debounce', async () => {
      jest.useFakeTimers()
      const user = userEvent.setup({ advanceTimers: jest.advanceTimersByTime })

      renderWithProviders(<AdminPromptsPage />)

      // Wait for initial load
      await waitFor(() => {
        expect(screen.getByText('default-script-prompt')).toBeInTheDocument()
      })

      const searchInput = screen.getByPlaceholderText(/search/i)
      await user.type(searchInput, 'script')

      // Advance timers past debounce
      jest.advanceTimersByTime(350)

      await waitFor(() => {
        expect(screen.getByText('default-script-prompt')).toBeInTheDocument()
      })

      jest.useRealTimers()
    })

    it('filters by prompt_type dropdown', async () => {
      renderWithProviders(<AdminPromptsPage />)

      await waitFor(() => {
        expect(screen.getByText('default-script-prompt')).toBeInTheDocument()
      })

      const typeSelect = screen.getByLabelText(/type/i)
      await userEvent.selectOptions(typeSelect, 'scripts')

      await waitFor(() => {
        expect(screen.getByText('default-script-prompt')).toBeInTheDocument()
        expect(screen.queryByText('default-scenes-prompt')).not.toBeInTheDocument()
      })
    })

    it('filters by user_id dropdown', async () => {
      renderWithProviders(<AdminPromptsPage />)

      await waitFor(() => {
        expect(screen.getByText('default-script-prompt')).toBeInTheDocument()
      })

      // Wait for users to load in dropdown
      await waitFor(() => {
        const userSelect = screen.getByLabelText(/created by/i)
        expect(userSelect.querySelectorAll('option').length).toBeGreaterThan(1)
      })

      const userSelect = screen.getByLabelText(/created by/i)
      await userEvent.selectOptions(userSelect, '2')

      await waitFor(() => {
        expect(screen.getByText('user-custom-prompt')).toBeInTheDocument()
        expect(screen.queryByText('default-script-prompt')).not.toBeInTheDocument()
      })
    })

    it('filters by channel_id dropdown', async () => {
      renderWithProviders(<AdminPromptsPage />)

      await waitFor(() => {
        expect(screen.getByText('default-script-prompt')).toBeInTheDocument()
      })

      // Wait for channels to load
      await waitFor(() => {
        const channelSelect = screen.getByLabelText(/channel/i)
        expect(channelSelect.querySelectorAll('option').length).toBeGreaterThan(1)
      })

      const channelSelect = screen.getByLabelText(/channel/i)
      await userEvent.selectOptions(channelSelect, '1')

      await waitFor(() => {
        expect(screen.getByText('user-custom-prompt')).toBeInTheDocument()
        expect(screen.queryByText('default-script-prompt')).not.toBeInTheDocument()
      })
    })

    it('filters by is_default toggle', async () => {
      renderWithProviders(<AdminPromptsPage />)

      await waitFor(() => {
        expect(screen.getByText('default-script-prompt')).toBeInTheDocument()
      })

      const defaultSelect = screen.getByLabelText(/default only/i)
      await userEvent.selectOptions(defaultSelect, 'true')

      await waitFor(() => {
        expect(screen.getByText('default-script-prompt')).toBeInTheDocument()
        expect(screen.queryByText('user-custom-prompt')).not.toBeInTheDocument()
      })
    })

    it('clears all filters when reset clicked', async () => {
      renderWithProviders(<AdminPromptsPage />)

      await waitFor(() => {
        expect(screen.getByText('default-script-prompt')).toBeInTheDocument()
      })

      const typeSelect = screen.getByLabelText(/type/i)
      await userEvent.selectOptions(typeSelect, 'scripts')

      await waitFor(() => {
        expect(screen.queryByText('default-scenes-prompt')).not.toBeInTheDocument()
      })

      const resetButton = screen.getByRole('button', { name: /reset/i })
      await userEvent.click(resetButton)

      await waitFor(() => {
        expect(screen.getByText('default-script-prompt')).toBeInTheDocument()
        expect(screen.getByText('default-scenes-prompt')).toBeInTheDocument()
      })
    })

    it('combines multiple filters correctly', async () => {
      renderWithProviders(<AdminPromptsPage />)

      await waitFor(() => {
        expect(screen.getByText('default-script-prompt')).toBeInTheDocument()
      })

      const typeSelect = screen.getByLabelText(/type/i)
      await userEvent.selectOptions(typeSelect, 'scripts')

      const defaultSelect = screen.getByLabelText(/default only/i)
      await userEvent.selectOptions(defaultSelect, 'true')

      await waitFor(() => {
        expect(screen.getByText('default-script-prompt')).toBeInTheDocument()
        expect(screen.queryByText('japanese-script-prompt')).not.toBeInTheDocument()
        expect(screen.queryByText('default-scenes-prompt')).not.toBeInTheDocument()
      })
    })
  })

  // ==========================================================================
  // ACTION TESTS (5 tests)
  // ==========================================================================
  describe('Actions', () => {
    it('opens detail modal when View clicked', async () => {
      renderWithProviders(<AdminPromptsPage />)

      await waitFor(() => {
        expect(screen.getByText('default-script-prompt')).toBeInTheDocument()
      })

      const viewButtons = screen.getAllByRole('button', { name: /view/i })
      await userEvent.click(viewButtons[0])

      await waitFor(() => {
        expect(screen.getByRole('dialog')).toBeInTheDocument()
        expect(screen.getByText('Prompt Details')).toBeInTheDocument()
      })
    })

    it('navigates to edit page when Edit clicked', async () => {
      renderWithProviders(<AdminPromptsPage />)

      await waitFor(() => {
        expect(screen.getByText('default-script-prompt')).toBeInTheDocument()
      })

      const editButtons = screen.getAllByRole('button', { name: /edit/i })
      await userEvent.click(editButtons[0])

      expect(mockPush).toHaveBeenCalledWith('/admin/prompts/1')
    })

    it('opens delete confirmation when Delete clicked', async () => {
      renderWithProviders(<AdminPromptsPage />)

      await waitFor(() => {
        expect(screen.getByText('default-script-prompt')).toBeInTheDocument()
      })

      const deleteButtons = screen.getAllByRole('button', { name: /delete/i })
      await userEvent.click(deleteButtons[0])

      await waitFor(() => {
        expect(screen.getByText('Delete Prompt')).toBeInTheDocument()
        expect(screen.getByText(/are you sure/i)).toBeInTheDocument()
      })
    })

    it('navigates to create page when Create button clicked', async () => {
      renderWithProviders(<AdminPromptsPage />)

      await waitFor(() => {
        expect(screen.getByText('default-script-prompt')).toBeInTheDocument()
      })

      const createButton = screen.getByRole('button', { name: /create new prompt/i })
      await userEvent.click(createButton)

      expect(mockPush).toHaveBeenCalledWith('/admin/prompts/new')
    })

    it('deletes prompt and refreshes list on confirm', async () => {
      let deleteCallCount = 0

      server.use(
        rest.delete(`${API_BASE}/api/admin/user-prompts/:id`, (_req, res, ctx) => {
          deleteCallCount++
          return res(
            ctx.status(200),
            ctx.json({ message: 'Prompt deleted successfully' })
          )
        })
      )

      renderWithProviders(<AdminPromptsPage />)

      await waitFor(() => {
        expect(screen.getByText('default-script-prompt')).toBeInTheDocument()
      })

      const deleteButtons = screen.getAllByRole('button', { name: /delete/i })
      await userEvent.click(deleteButtons[0])

      await waitFor(() => {
        expect(screen.getByText('Delete Prompt')).toBeInTheDocument()
      })

      // Find the confirm button (last delete button after modal opens)
      const confirmButtons = screen.getAllByRole('button', { name: /delete/i })
      const confirmButton = confirmButtons[confirmButtons.length - 1]
      await userEvent.click(confirmButton)

      await waitFor(() => {
        expect(deleteCallCount).toBe(1)
      })

      await waitFor(() => {
        expect(screen.getByText(/deleted successfully/i)).toBeInTheDocument()
      })
    })
  })

  // ==========================================================================
  // EDGE CASES (3 tests)
  // ==========================================================================
  describe('Edge Cases', () => {
    it('handles special characters in search', async () => {
      jest.useFakeTimers()
      const user = userEvent.setup({ advanceTimers: jest.advanceTimersByTime })

      renderWithProviders(<AdminPromptsPage />)

      await waitFor(() => {
        expect(screen.getByText('default-script-prompt')).toBeInTheDocument()
      })

      const searchInput = screen.getByPlaceholderText(/search/i)
      await user.type(searchInput, 'test & query')

      jest.advanceTimersByTime(350)

      await waitFor(() => {
        expect(screen.getByPlaceholderText(/search/i)).toHaveValue('test & query')
      })

      jest.useRealTimers()
    })

    it('shows "System" for prompts without user', async () => {
      renderWithProviders(<AdminPromptsPage />)

      await waitFor(() => {
        expect(screen.getByText('default-script-prompt')).toBeInTheDocument()
      })

      const systemLabels = screen.getAllByText('System')
      expect(systemLabels.length).toBeGreaterThan(0)
    })

    it('handles API error gracefully when deleting', async () => {
      server.use(
        rest.delete(`${API_BASE}/api/admin/user-prompts/:id`, (_req, res, ctx) => {
          return res(
            ctx.status(500),
            ctx.json({ detail: 'Failed to delete prompt' })
          )
        })
      )

      renderWithProviders(<AdminPromptsPage />)

      await waitFor(() => {
        expect(screen.getByText('default-script-prompt')).toBeInTheDocument()
      })

      const deleteButtons = screen.getAllByRole('button', { name: /delete/i })
      await userEvent.click(deleteButtons[0])

      await waitFor(() => {
        expect(screen.getByText('Delete Prompt')).toBeInTheDocument()
      })

      // Find the confirm button (red delete button) in the modal
      const confirmButtons = screen.getAllByRole('button', { name: /delete/i })
      // The last delete button should be the confirm button in the modal
      const confirmButton = confirmButtons[confirmButtons.length - 1]
      await userEvent.click(confirmButton)

      await waitFor(() => {
        expect(screen.getByText(/failed to delete/i)).toBeInTheDocument()
      })
    })
  })

  // ==========================================================================
  // DISPLAY TESTS (3 more tests for coverage)
  // ==========================================================================
  describe('Display', () => {
    it('displays prompt type badges correctly', async () => {
      renderWithProviders(<AdminPromptsPage />)

      await waitFor(() => {
        expect(screen.getByText('default-script-prompt')).toBeInTheDocument()
      })

      // Check that prompt types are displayed
      expect(screen.getAllByText('scripts').length).toBeGreaterThan(0)
      expect(screen.getAllByText('scenes').length).toBeGreaterThan(0)
    })

    it('displays Default badge for default prompts', async () => {
      renderWithProviders(<AdminPromptsPage />)

      await waitFor(() => {
        expect(screen.getByText('default-script-prompt')).toBeInTheDocument()
      })

      const defaultBadges = screen.getAllByText('Default')
      expect(defaultBadges.length).toBeGreaterThan(0)
    })

    it('displays channel badge for channel-scoped prompts', async () => {
      renderWithProviders(<AdminPromptsPage />)

      await waitFor(() => {
        expect(screen.getByText('user-custom-prompt')).toBeInTheDocument()
      })

      // Tech Tips Daily appears in both dropdown and table row
      const channelLabels = screen.getAllByText('Tech Tips Daily')
      expect(channelLabels.length).toBeGreaterThanOrEqual(1)
    })
  })
})
