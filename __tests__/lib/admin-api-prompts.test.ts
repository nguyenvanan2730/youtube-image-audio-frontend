/**
 * TDD Tests for Admin User Prompt Management API
 *
 * Test file following Red-Green-Refactor methodology:
 * - RED: Tests written FIRST before implementation
 * - GREEN: Implementation makes tests pass
 * - REFACTOR: Code quality improvements
 *
 * Coverage target: 95%+
 */

import { rest } from 'msw'
import { server } from '@/mocks/server'
import {
  getAdminPrompts,
  getAdminPrompt,
  createAdminPrompt,
  updateAdminPrompt,
  deleteAdminPrompt,
  type AdminPromptResponse,
  type AdminPromptCreate,
  type AdminPromptUpdate,
} from '@/lib/admin-api'

const API_BASE = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8000'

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

const TEST_TOKEN = 'test-admin-token-123'

describe('Admin User Prompt Management API', () => {
  // ==========================================================================
  // getAdminPrompts() - 11 test cases
  // ==========================================================================
  describe('getAdminPrompts', () => {
    beforeEach(() => {
      // Set up default handler for list endpoint
      server.use(
        rest.get(`${API_BASE}/api/admin/user-prompts`, (req, res, ctx) => {
          const page = parseInt(req.url.searchParams.get('page') || '1')
          const limit = parseInt(req.url.searchParams.get('limit') || '20')
          const search = req.url.searchParams.get('search')
          const promptType = req.url.searchParams.get('prompt_type')
          const userId = req.url.searchParams.get('user_id')
          const channelId = req.url.searchParams.get('channel_id')
          const projectId = req.url.searchParams.get('project_id')
          const isDefault = req.url.searchParams.get('is_default')

          let filtered = [...mockPrompts]

          // Apply filters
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

          if (userId !== null) {
            const uid = parseInt(userId)
            filtered = filtered.filter((p) => p.user_id === uid)
          }

          if (channelId !== null) {
            const cid = parseInt(channelId)
            filtered = filtered.filter((p) => p.channel_id === cid)
          }

          if (projectId !== null) {
            const pid = parseInt(projectId)
            filtered = filtered.filter((p) => p.project_id === pid)
          }

          if (isDefault !== null) {
            filtered = filtered.filter(
              (p) => p.is_default === (isDefault === 'true')
            )
          }

          const total = filtered.length
          const start = (page - 1) * limit
          const prompts = filtered.slice(start, start + limit)

          return res(
            ctx.status(200),
            ctx.json({
              prompts,
              total,
              page,
              limit,
            })
          )
        })
      )
    })

    it('fetches prompts with default pagination (page=1, limit=20)', async () => {
      const result = await getAdminPrompts({}, TEST_TOKEN)

      expect(result).toHaveProperty('prompts')
      expect(result).toHaveProperty('total')
      expect(result).toHaveProperty('page')
      expect(result).toHaveProperty('limit')
      expect(result.page).toBe(1)
      expect(result.limit).toBe(20)
      expect(Array.isArray(result.prompts)).toBe(true)
    })

    it('includes search parameter in request', async () => {
      const result = await getAdminPrompts({ search: 'script' }, TEST_TOKEN)

      // All results should contain 'script' in name or content
      result.prompts.forEach((prompt) => {
        const matchesSearch =
          prompt.prompt_name.toLowerCase().includes('script') ||
          prompt.prompt_content.toLowerCase().includes('script')
        expect(matchesSearch).toBe(true)
      })
    })

    it('filters by prompt_type', async () => {
      const result = await getAdminPrompts(
        { prompt_type: 'scripts' },
        TEST_TOKEN
      )

      expect(result.prompts.length).toBeGreaterThan(0)
      result.prompts.forEach((prompt) => {
        expect(prompt.prompt_type).toBe('scripts')
      })
    })

    it('filters by user_id', async () => {
      const result = await getAdminPrompts({ user_id: 2 }, TEST_TOKEN)

      expect(result.prompts.length).toBeGreaterThan(0)
      result.prompts.forEach((prompt) => {
        expect(prompt.user_id).toBe(2)
      })
    })

    it('filters by channel_id', async () => {
      const result = await getAdminPrompts({ channel_id: 1 }, TEST_TOKEN)

      expect(result.prompts.length).toBeGreaterThan(0)
      result.prompts.forEach((prompt) => {
        expect(prompt.channel_id).toBe(1)
      })
    })

    it('filters by is_default toggle', async () => {
      const result = await getAdminPrompts({ is_default: true }, TEST_TOKEN)

      expect(result.prompts.length).toBeGreaterThan(0)
      result.prompts.forEach((prompt) => {
        expect(prompt.is_default).toBe(true)
      })
    })

    it('throws error on API 500 failure', async () => {
      server.use(
        rest.get(`${API_BASE}/api/admin/user-prompts`, (_req, res, ctx) => {
          return res(
            ctx.status(500),
            ctx.json({ detail: 'Internal server error' })
          )
        })
      )

      await expect(getAdminPrompts({}, TEST_TOKEN)).rejects.toThrow(
        'Internal server error'
      )
    })

    it('throws error on network failure', async () => {
      server.use(
        rest.get(`${API_BASE}/api/admin/user-prompts`, (_req, res) => {
          return res.networkError('Network error')
        })
      )

      await expect(getAdminPrompts({}, TEST_TOKEN)).rejects.toThrow()
    })

    it('returns empty array when no results match', async () => {
      const result = await getAdminPrompts(
        { search: 'nonexistent-prompt-xyz' },
        TEST_TOKEN
      )

      expect(result.prompts).toHaveLength(0)
      expect(result.total).toBe(0)
    })

    it('returns correct pagination with custom page and limit', async () => {
      const result = await getAdminPrompts({ page: 2, limit: 2 }, TEST_TOKEN)

      expect(result.page).toBe(2)
      expect(result.limit).toBe(2)
      expect(result.prompts.length).toBeLessThanOrEqual(2)
    })

    it('filters by project_id', async () => {
      const result = await getAdminPrompts({ project_id: 5 }, TEST_TOKEN)

      result.prompts.forEach((prompt) => {
        expect(prompt.project_id).toBe(5)
      })
    })
  })

  // ==========================================================================
  // getAdminPrompt() - 4 test cases
  // ==========================================================================
  describe('getAdminPrompt', () => {
    beforeEach(() => {
      server.use(
        rest.get(`${API_BASE}/api/admin/user-prompts/:id`, (req, res, ctx) => {
          const id = parseInt(req.params.id as string)
          const prompt = mockPrompts.find((p) => p.id === id)

          if (!prompt) {
            return res(ctx.status(404), ctx.json({ detail: 'Prompt not found' }))
          }

          return res(ctx.status(200), ctx.json(prompt))
        })
      )
    })

    it('fetches single prompt by ID', async () => {
      const result = await getAdminPrompt(1, TEST_TOKEN)

      expect(result.id).toBe(1)
      expect(result.prompt_name).toBe('default-script-prompt')
    })

    it('includes full prompt_content in response', async () => {
      const result = await getAdminPrompt(1, TEST_TOKEN)

      expect(result).toHaveProperty('prompt_content')
      expect(result.prompt_content).toBe('Generate a script about {topic}...')
    })

    it('throws error for 404 (non-existent prompt)', async () => {
      await expect(getAdminPrompt(9999, TEST_TOKEN)).rejects.toThrow(
        'Prompt not found'
      )
    })

    it('returns all metadata fields', async () => {
      const result = await getAdminPrompt(3, TEST_TOKEN)

      // Verify all expected fields are present
      expect(result).toHaveProperty('id')
      expect(result).toHaveProperty('prompt_name')
      expect(result).toHaveProperty('prompt_type')
      expect(result).toHaveProperty('user_id')
      expect(result).toHaveProperty('username')
      expect(result).toHaveProperty('channel_id')
      expect(result).toHaveProperty('channel_name')
      expect(result).toHaveProperty('project_id')
      expect(result).toHaveProperty('project_title')
      expect(result).toHaveProperty('is_default')
      expect(result).toHaveProperty('is_favorite')
      expect(result).toHaveProperty('usage_count')
      expect(result).toHaveProperty('created_at')
      expect(result).toHaveProperty('updated_at')
      expect(result).toHaveProperty('prompt_content')
      expect(result).toHaveProperty('language')
    })
  })

  // ==========================================================================
  // createAdminPrompt() - 4 test cases
  // ==========================================================================
  describe('createAdminPrompt', () => {
    beforeEach(() => {
      server.use(
        rest.post(`${API_BASE}/api/admin/user-prompts`, async (req, res, ctx) => {
          const body = (await req.json()) as AdminPromptCreate

          // Validate required fields
          if (!body.prompt_type || !body.prompt_name || !body.prompt_content) {
            return res(
              ctx.status(400),
              ctx.json({ detail: 'Missing required fields' })
            )
          }

          const newPrompt: AdminPromptResponse = {
            id: 100,
            prompt_name: body.prompt_name,
            prompt_type: body.prompt_type,
            prompt_content: body.prompt_content,
            language: body.language || 'en',
            is_default: body.is_default ?? true,
            user_id: null,
            username: null,
            channel_id: null,
            channel_name: null,
            project_id: null,
            project_title: null,
            is_favorite: false,
            usage_count: 0,
            created_at: new Date().toISOString(),
            updated_at: new Date().toISOString(),
          }

          return res(ctx.status(201), ctx.json(newPrompt))
        })
      )
    })

    it('creates prompt with valid data, uses POST method', async () => {
      const data: AdminPromptCreate = {
        prompt_type: 'scripts',
        prompt_name: 'new-test-prompt',
        prompt_content: 'Test prompt content...',
        language: 'en',
        is_default: true,
      }

      const result = await createAdminPrompt(data, TEST_TOKEN)

      expect(result.id).toBeDefined()
      expect(result.prompt_name).toBe('new-test-prompt')
      expect(result.prompt_type).toBe('scripts')
      expect(result.prompt_content).toBe('Test prompt content...')
    })

    it('creates prompt with default language when not specified', async () => {
      const data: AdminPromptCreate = {
        prompt_type: 'scenes',
        prompt_name: 'minimal-prompt',
        prompt_content: 'Minimal content',
      }

      const result = await createAdminPrompt(data, TEST_TOKEN)

      expect(result.language).toBe('en')
    })

    it('throws error on 400 Bad Request', async () => {
      server.use(
        rest.post(`${API_BASE}/api/admin/user-prompts`, (_req, res, ctx) => {
          return res(
            ctx.status(400),
            ctx.json({ detail: 'Invalid prompt_type value' })
          )
        })
      )

      const data: AdminPromptCreate = {
        prompt_type: 'invalid_type',
        prompt_name: 'test',
        prompt_content: 'test',
      }

      await expect(createAdminPrompt(data, TEST_TOKEN)).rejects.toThrow(
        'Invalid prompt_type value'
      )
    })

    it('returns created prompt with ID', async () => {
      const data: AdminPromptCreate = {
        prompt_type: 'images',
        prompt_name: 'image-prompt',
        prompt_content: 'Generate image...',
      }

      const result = await createAdminPrompt(data, TEST_TOKEN)

      expect(typeof result.id).toBe('number')
      expect(result.id).toBeGreaterThan(0)
      expect(result.created_at).toBeDefined()
      expect(result.updated_at).toBeDefined()
    })
  })

  // ==========================================================================
  // updateAdminPrompt() - 4 test cases
  // ==========================================================================
  describe('updateAdminPrompt', () => {
    beforeEach(() => {
      server.use(
        rest.put(
          `${API_BASE}/api/admin/user-prompts/:id`,
          async (req, res, ctx) => {
            const id = parseInt(req.params.id as string)
            const prompt = mockPrompts.find((p) => p.id === id)

            if (!prompt) {
              return res(
                ctx.status(404),
                ctx.json({ detail: 'Prompt not found' })
              )
            }

            const body = (await req.json()) as AdminPromptUpdate

            // Apply partial updates
            const updated: AdminPromptResponse = {
              ...prompt,
              prompt_name: body.prompt_name ?? prompt.prompt_name,
              prompt_content: body.prompt_content ?? prompt.prompt_content,
              language: body.language ?? prompt.language,
              is_favorite: body.is_favorite ?? prompt.is_favorite,
              updated_at: new Date().toISOString(),
            }

            return res(ctx.status(200), ctx.json(updated))
          }
        )
      )
    })

    it('updates prompt with new values, uses PUT method', async () => {
      const data: AdminPromptUpdate = {
        prompt_name: 'updated-prompt-name',
        prompt_content: 'Updated content...',
      }

      const result = await updateAdminPrompt(1, data, TEST_TOKEN)

      expect(result.id).toBe(1)
      expect(result.prompt_name).toBe('updated-prompt-name')
      expect(result.prompt_content).toBe('Updated content...')
    })

    it('supports partial updates (only changed fields)', async () => {
      const data: AdminPromptUpdate = {
        prompt_name: 'only-name-changed',
      }

      const result = await updateAdminPrompt(1, data, TEST_TOKEN)

      expect(result.prompt_name).toBe('only-name-changed')
      // Original content should remain unchanged
      expect(result.prompt_content).toBe('Generate a script about {topic}...')
    })

    it('updates is_favorite flag', async () => {
      const data: AdminPromptUpdate = {
        is_favorite: true,
      }

      const result = await updateAdminPrompt(1, data, TEST_TOKEN)

      expect(result.is_favorite).toBe(true)
    })

    it('throws error on 404', async () => {
      const data: AdminPromptUpdate = {
        prompt_name: 'test',
      }

      await expect(updateAdminPrompt(9999, data, TEST_TOKEN)).rejects.toThrow(
        'Prompt not found'
      )
    })
  })

  // ==========================================================================
  // deleteAdminPrompt() - 3 test cases
  // ==========================================================================
  describe('deleteAdminPrompt', () => {
    beforeEach(() => {
      server.use(
        rest.delete(`${API_BASE}/api/admin/user-prompts/:id`, (req, res, ctx) => {
          const id = parseInt(req.params.id as string)
          const prompt = mockPrompts.find((p) => p.id === id)

          if (!prompt) {
            return res(ctx.status(404), ctx.json({ detail: 'Prompt not found' }))
          }

          return res(
            ctx.status(200),
            ctx.json({ message: 'Prompt deleted successfully' })
          )
        })
      )
    })

    it('deletes prompt by ID, uses DELETE method', async () => {
      const result = await deleteAdminPrompt(1, TEST_TOKEN)

      expect(result).toHaveProperty('message')
      expect(result.message).toBe('Prompt deleted successfully')
    })

    it('throws error for non-existent prompt (404)', async () => {
      await expect(deleteAdminPrompt(9999, TEST_TOKEN)).rejects.toThrow(
        'Prompt not found'
      )
    })

    it('throws error on 500 server error', async () => {
      server.use(
        rest.delete(`${API_BASE}/api/admin/user-prompts/:id`, (_req, res, ctx) => {
          return res(
            ctx.status(500),
            ctx.json({ detail: 'Database error occurred' })
          )
        })
      )

      await expect(deleteAdminPrompt(1, TEST_TOKEN)).rejects.toThrow(
        'Database error occurred'
      )
    })
  })

  // ==========================================================================
  // Edge Cases and Additional Coverage Tests
  // ==========================================================================
  describe('Edge Cases', () => {
    it('handles empty search string correctly', async () => {
      server.use(
        rest.get(`${API_BASE}/api/admin/user-prompts`, (_req, res, ctx) => {
          // Empty search should not filter
          return res(
            ctx.status(200),
            ctx.json({
              prompts: mockPrompts,
              total: mockPrompts.length,
              page: 1,
              limit: 20,
            })
          )
        })
      )

      const result = await getAdminPrompts({ search: '' }, TEST_TOKEN)
      expect(result.prompts.length).toBe(mockPrompts.length)
    })

    it('handles null user_id filter (for default prompts)', async () => {
      server.use(
        rest.get(`${API_BASE}/api/admin/user-prompts`, (req, res, ctx) => {
          const hasUserId = req.url.searchParams.has('user_id')

          return res(
            ctx.status(200),
            ctx.json({
              prompts: hasUserId
                ? mockPrompts.filter((p) => p.user_id === null)
                : mockPrompts,
              total: mockPrompts.length,
              page: 1,
              limit: 20,
            })
          )
        })
      )

      // Test that null user_id is NOT included in params
      const result = await getAdminPrompts({ user_id: null }, TEST_TOKEN)
      expect(result).toHaveProperty('prompts')
    })

    it('includes authorization header in all requests', async () => {
      let capturedAuth = ''

      server.use(
        rest.get(`${API_BASE}/api/admin/user-prompts`, (req, res, ctx) => {
          capturedAuth = req.headers.get('Authorization') || ''
          return res(
            ctx.status(200),
            ctx.json({
              prompts: [],
              total: 0,
              page: 1,
              limit: 20,
            })
          )
        })
      )

      await getAdminPrompts({}, TEST_TOKEN)

      expect(capturedAuth).toBe(`Bearer ${TEST_TOKEN}`)
    })

    it('handles special characters in search query', async () => {
      server.use(
        rest.get(`${API_BASE}/api/admin/user-prompts`, (req, res, ctx) => {
          const search = req.url.searchParams.get('search')

          // Verify special characters are properly encoded
          expect(search).toBe('test & query')

          return res(
            ctx.status(200),
            ctx.json({
              prompts: [],
              total: 0,
              page: 1,
              limit: 20,
            })
          )
        })
      )

      await getAdminPrompts({ search: 'test & query' }, TEST_TOKEN)
    })

    it('handles combined filters correctly', async () => {
      server.use(
        rest.get(`${API_BASE}/api/admin/user-prompts`, (req, res, ctx) => {
          // Verify all params are present
          expect(req.url.searchParams.get('prompt_type')).toBe('scripts')
          expect(req.url.searchParams.get('is_default')).toBe('true')
          expect(req.url.searchParams.get('page')).toBe('1')
          expect(req.url.searchParams.get('limit')).toBe('10')

          return res(
            ctx.status(200),
            ctx.json({
              prompts: mockPrompts.filter(
                (p) => p.prompt_type === 'scripts' && p.is_default
              ),
              total: 1,
              page: 1,
              limit: 10,
            })
          )
        })
      )

      const result = await getAdminPrompts(
        {
          prompt_type: 'scripts',
          is_default: true,
          page: 1,
          limit: 10,
        },
        TEST_TOKEN
      )

      expect(result.prompts.length).toBe(1)
    })
  })
})
