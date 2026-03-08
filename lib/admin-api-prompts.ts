/**
 * Admin Prompts API Client
 *
 * This module provides API functions for admin prompt management.
 * Extracted from admin-api.ts for better organization.
 */

const API_BASE_URL = process.env.NEXT_PUBLIC_API_BASE_URL || 'http://localhost:8000'

// ============================================================================
// TypeScript Interfaces
// ============================================================================

export interface AdminPromptItem {
  id: number
  prompt_name: string
  prompt_type: string
  user_id: number | null
  username: string | null
  channel_id: number | null
  channel_name: string | null
  project_id: number | null
  project_title: string | null
  is_default: boolean
  usage_count: number
  created_at: string
  updated_at: string
}

export interface AdminPromptResponse extends AdminPromptItem {
  prompt_content: string
  language: string
  is_favorite: boolean
}

export interface AdminPromptCreate {
  prompt_type: string
  prompt_name: string
  prompt_content: string
  language?: string
  is_default?: boolean
  channel_id?: number | null
}

export interface AdminPromptUpdate {
  prompt_name?: string
  prompt_content?: string
  language?: string
  is_favorite?: boolean
}

export interface AdminPromptListResponse {
  prompts: AdminPromptResponse[]
  total: number
  page: number
  limit: number
}

export interface AdminPromptListParams {
  page?: number
  limit?: number
  search?: string
  prompt_type?: string
  user_id?: number | null
  channel_id?: number | null
  project_id?: number | null
  is_default?: boolean
}

// ============================================================================
// API Functions
// ============================================================================

/**
 * Get paginated list of all user prompts (superadmin only)
 */
export async function getAdminPrompts(
  params: AdminPromptListParams,
  token: string
): Promise<AdminPromptListResponse> {
  const searchParams = new URLSearchParams()
  if (params.page) searchParams.set('page', params.page.toString())
  if (params.limit) searchParams.set('limit', params.limit.toString())
  if (params.search) searchParams.set('search', params.search)
  if (params.prompt_type) searchParams.set('prompt_type', params.prompt_type)
  if (params.user_id !== undefined && params.user_id !== null)
    searchParams.set('user_id', params.user_id.toString())
  if (params.channel_id !== undefined && params.channel_id !== null)
    searchParams.set('channel_id', params.channel_id.toString())
  if (params.project_id !== undefined && params.project_id !== null)
    searchParams.set('project_id', params.project_id.toString())
  if (params.is_default !== undefined)
    searchParams.set('is_default', params.is_default.toString())

  const response = await fetch(
    `${API_BASE_URL}/api/admin/user-prompts?${searchParams.toString()}`,
    {
      headers: {
        Authorization: `Bearer ${token}`,
      },
    }
  )

  if (!response.ok) {
    let errorMessage = 'Failed to fetch admin prompts'
    try {
      const error = await response.json()
      errorMessage = error.detail || errorMessage
    } catch {
      // If JSON parsing fails, use default message
    }
    throw new Error(errorMessage)
  }

  return response.json()
}

/**
 * Get single user prompt by ID (superadmin only)
 */
export async function getAdminPrompt(
  promptId: number,
  token: string
): Promise<AdminPromptResponse> {
  const response = await fetch(
    `${API_BASE_URL}/api/admin/user-prompts/${promptId}`,
    {
      headers: {
        Authorization: `Bearer ${token}`,
      },
    }
  )

  if (!response.ok) {
    let errorMessage = 'Failed to fetch admin prompt'
    try {
      const error = await response.json()
      errorMessage = error.detail || errorMessage
    } catch {
      // If JSON parsing fails, use default message
    }
    throw new Error(errorMessage)
  }

  return response.json()
}

/**
 * Create a new user prompt (superadmin only)
 */
export async function createAdminPrompt(
  data: AdminPromptCreate,
  token: string
): Promise<AdminPromptResponse> {
  const response = await fetch(`${API_BASE_URL}/api/admin/user-prompts`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify(data),
  })

  if (!response.ok) {
    let errorMessage = 'Failed to create admin prompt'
    try {
      const error = await response.json()
      errorMessage = error.detail || errorMessage
    } catch {
      // If JSON parsing fails, use default message
    }
    throw new Error(errorMessage)
  }

  return response.json()
}

/**
 * Update a user prompt (superadmin only)
 */
export async function updateAdminPrompt(
  promptId: number,
  data: AdminPromptUpdate,
  token: string
): Promise<AdminPromptResponse> {
  const response = await fetch(
    `${API_BASE_URL}/api/admin/user-prompts/${promptId}`,
    {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify(data),
    }
  )

  if (!response.ok) {
    let errorMessage = 'Failed to update admin prompt'
    try {
      const error = await response.json()
      errorMessage = error.detail || errorMessage
    } catch {
      // If JSON parsing fails, use default message
    }
    throw new Error(errorMessage)
  }

  return response.json()
}

/**
 * Delete a user prompt (superadmin only)
 */
export async function deleteAdminPrompt(
  promptId: number,
  token: string
): Promise<{ message: string }> {
  const response = await fetch(
    `${API_BASE_URL}/api/admin/user-prompts/${promptId}`,
    {
      method: 'DELETE',
      headers: {
        Authorization: `Bearer ${token}`,
      },
    }
  )

  if (!response.ok) {
    let errorMessage = 'Failed to delete admin prompt'
    try {
      const error = await response.json()
      errorMessage = error.detail || errorMessage
    } catch {
      // If JSON parsing fails, use default message
    }
    throw new Error(errorMessage)
  }

  return response.json()
}
