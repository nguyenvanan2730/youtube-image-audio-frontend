/**
 * Admin API functions for superadmin operations
 * Extends base API with channel management and user management features
 */

const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8000'

// ============================================================================
// Channel Management
// ============================================================================

export interface ChannelCreate {
  name: string
  name_en?: string | null
  description?: string | null
  language?: string
  target_audience?: string | null
  content_type?: string | null
  is_active?: boolean
  characters?: Record<string, any> | null
  visual_style?: Record<string, any> | null
  default_character_key?: string | null
  config_imagen?: Record<string, any> | null
  config_tts?: Record<string, any> | null
  config_llm?: Record<string, any> | null
  config_video?: Record<string, any> | null
  config_subtitle?: Record<string, any> | null
  config_validation?: Record<string, any> | null
  config_pipeline?: Record<string, any> | null
}

export interface ChannelUpdate {
  name?: string
  name_en?: string | null
  description?: string | null
  language?: string
  target_audience?: string | null
  content_type?: string | null
  is_active?: boolean
  characters?: Record<string, any> | null
  visual_style?: Record<string, any> | null
  default_character_key?: string | null
  config_imagen?: Record<string, any> | null
  config_tts?: Record<string, any> | null
  config_llm?: Record<string, any> | null
  config_video?: Record<string, any> | null
  config_subtitle?: Record<string, any> | null
  config_validation?: Record<string, any> | null
  config_pipeline?: Record<string, any> | null
}

export interface ChannelDetail {
  id: number
  name: string
  name_en?: string | null
  description?: string | null
  language: string
  target_audience?: string | null
  content_type?: string | null
  is_active: boolean
  characters?: Record<string, any> | null
  visual_style?: Record<string, any> | null
  default_character_key?: string | null
  config_imagen?: Record<string, any> | null
  config_tts?: Record<string, any> | null
  config_llm?: Record<string, any> | null
  config_video?: Record<string, any> | null
  config_subtitle?: Record<string, any> | null
  config_validation?: Record<string, any> | null
  config_pipeline?: Record<string, any> | null
  project_count: number
  user_role?: string | null
}

/**
 * Get all channels (superadmin)
 */
export async function getChannels(token: string): Promise<ChannelDetail[]> {
  const response = await fetch(`${API_BASE_URL}/api/channels`, {
    headers: {
      Authorization: `Bearer ${token}`,
    },
  })

  if (!response.ok) {
    const error = await response.json()
    throw new Error(error.detail || 'Failed to fetch channels')
  }

  const data = await response.json()
  return Array.isArray(data) ? data : data.channels || []
}

/**
 * Create a new channel (superadmin only)
 */
export async function createChannel(
  data: ChannelCreate,
  token: string
): Promise<ChannelDetail> {
  const response = await fetch(`${API_BASE_URL}/api/channels`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify(data),
  })

  if (!response.ok) {
    const error = await response.json()
    throw new Error(error.detail || 'Failed to create channel')
  }

  return response.json()
}

/**
 * Update an existing channel (superadmin or channel admin)
 */
export async function updateChannel(
  channelId: number,
  data: ChannelUpdate,
  token: string
): Promise<ChannelDetail> {
  const response = await fetch(`${API_BASE_URL}/api/channels/${channelId}`, {
    method: 'PUT',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify(data),
  })

  if (!response.ok) {
    const error = await response.json()
    throw new Error(error.detail || 'Failed to update channel')
  }

  return response.json()
}

/**
 * Delete a channel (superadmin only)
 */
export async function deleteChannel(
  channelId: number,
  token: string
): Promise<void> {
  const response = await fetch(`${API_BASE_URL}/api/channels/${channelId}`, {
    method: 'DELETE',
    headers: {
      Authorization: `Bearer ${token}`,
    },
  })

  if (!response.ok) {
    const error = await response.json()
    throw new Error(error.detail || 'Failed to delete channel')
  }
}

/**
 * Get channel detail with full configuration
 */
export async function getChannelDetail(
  channelId: number,
  token: string
): Promise<ChannelDetail> {
  const response = await fetch(`${API_BASE_URL}/api/channels/${channelId}`, {
    headers: {
      Authorization: `Bearer ${token}`,
    },
  })

  if (!response.ok) {
    const error = await response.json()
    throw new Error(error.detail || 'Failed to fetch channel')
  }

  return response.json()
}

// ============================================================================
// User Management
// ============================================================================

export interface UserCreate {
  username: string
  email: string
  password: string
  full_name?: string | null
  is_active?: boolean
  is_superadmin?: boolean
}

export interface UserUpdate {
  username?: string
  email?: string
  password?: string | null
  full_name?: string | null
  is_active?: boolean
  is_superadmin?: boolean
}

export interface UserDetail {
  id: number
  username: string
  email: string
  full_name?: string | null
  avatar_url?: string | null
  is_active: boolean
  is_superadmin: boolean
  created_at: string
  updated_at: string
  user_channels: Array<{
    channel_id: number
    channel_name: string
    role: string
  }>
}

/**
 * Get all users (superadmin only)
 */
export async function getUsers(token: string): Promise<UserDetail[]> {
  const response = await fetch(`${API_BASE_URL}/api/users`, {
    headers: {
      Authorization: `Bearer ${token}`,
    },
  })

  if (!response.ok) {
    const error = await response.json()
    throw new Error(error.detail || 'Failed to fetch users')
  }

  return response.json()
}

/**
 * Create a new user (superadmin only)
 */
export async function createUser(
  data: UserCreate,
  token: string
): Promise<UserDetail> {
  const response = await fetch(`${API_BASE_URL}/api/users`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify(data),
  })

  if (!response.ok) {
    const error = await response.json()
    throw new Error(error.detail || 'Failed to create user')
  }

  return response.json()
}

/**
 * Create a new user with channel assignments in a single atomic operation
 * POST /api/users/create-with-channels
 */
export async function createUserWithChannels(
  data: {
    username: string
    email: string
    password: string
    full_name?: string | null
    channels?: Array<{ channel_id: number; role: 'viewer' | 'editor' | 'admin' }>
  },
  token: string
): Promise<{
  id: number
  username: string
  email: string
  full_name: string | null
  is_active: boolean
  is_superadmin: boolean
  channels: Array<{
    channel_id: number
    channel_name: string
    role: 'viewer' | 'editor' | 'admin'
  }>
}> {
  const response = await fetch(`${API_BASE_URL}/api/users/create-with-channels`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify(data),
  })

  if (!response.ok) {
    const error = await response.json()
    throw new Error(error.detail || 'Failed to create user with channels')
  }

  return response.json()
}

/**
 * Update user (superadmin only)
 */
export async function updateUser(
  userId: number,
  data: UserUpdate,
  token: string
): Promise<UserDetail> {
  const response = await fetch(`${API_BASE_URL}/api/users/${userId}`, {
    method: 'PUT',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify(data),
  })

  if (!response.ok) {
    const error = await response.json()
    throw new Error(error.detail || 'Failed to update user')
  }

  return response.json()
}

/**
 * Delete user (superadmin only)
 */
export async function deleteUser(userId: number, token: string): Promise<void> {
  const response = await fetch(`${API_BASE_URL}/api/users/${userId}`, {
    method: 'DELETE',
    headers: {
      Authorization: `Bearer ${token}`,
    },
  })

  if (!response.ok) {
    const error = await response.json()
    throw new Error(error.detail || 'Failed to delete user')
  }
}

/**
 * Assign channel to user with role (superadmin only)
 */
export async function assignChannelToUser(
  userId: number,
  channelId: number,
  role: 'viewer' | 'editor' | 'admin',
  token: string
): Promise<void> {
  const response = await fetch(`${API_BASE_URL}/api/users/${userId}/channels`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify({ channel_id: channelId, role }),
  })

  if (!response.ok) {
    const error = await response.json()
    throw new Error(error.detail || 'Failed to assign channel')
  }
}

/**
 * Remove user from channel (superadmin only)
 */
export async function removeUserFromChannel(
  userId: number,
  channelId: number,
  token: string
): Promise<void> {
  const response = await fetch(
    `${API_BASE_URL}/api/users/${userId}/channels/${channelId}`,
    {
      method: 'DELETE',
      headers: {
        Authorization: `Bearer ${token}`,
      },
    }
  )

  if (!response.ok) {
    const error = await response.json()
    throw new Error(error.detail || 'Failed to remove user from channel')
  }
}

// ============================================================================
// System Configuration (Channel Defaults)
// ============================================================================

export type ConfigKey =
  | 'config_imagen'
  | 'config_tts'
  | 'config_llm'
  | 'config_video'
  | 'config_subtitle'
  | 'config_pipeline'

export interface SystemConfigDefaults {
  config_imagen?: Record<string, any>
  config_tts?: Record<string, any>
  config_llm?: Record<string, any>
  config_video?: Record<string, any>
  config_subtitle?: Record<string, any>
  config_pipeline?: Record<string, any>
}

export interface ConfigBulkUpdate {
  configs: Partial<Record<ConfigKey, Record<string, any>>>
  description?: string
}

/**
 * Get channel creation defaults (system-wide defaults)
 * @param token - Auth token
 * @param configKey - Optional specific config key to retrieve
 */
export async function getChannelDefaults(
  token: string,
  configKey?: ConfigKey
): Promise<SystemConfigDefaults> {
  const url = configKey
    ? `${API_BASE_URL}/api/config/defaults/channel?config_key=${configKey}`
    : `${API_BASE_URL}/api/config/defaults/channel`

  const response = await fetch(url, {
    headers: {
      Authorization: `Bearer ${token}`,
    },
  })

  if (!response.ok) {
    const error = await response.json()
    throw new Error(error.detail || 'Failed to fetch channel defaults')
  }

  return response.json()
}

/**
 * Update channel creation defaults (superadmin only)
 */
export async function updateChannelDefaults(
  data: ConfigBulkUpdate,
  token: string
): Promise<Record<string, any>> {
  const response = await fetch(`${API_BASE_URL}/api/config/defaults/channel`, {
    method: 'PUT',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify(data),
  })

  if (!response.ok) {
    const error = await response.json()
    throw new Error(error.detail || 'Failed to update channel defaults')
  }

  return response.json()
}

// ============================================================================
// Project Configuration
// ============================================================================

/**
 * Get project creation defaults (inherited from channel)
 */
export async function getProjectDefaults(
  channelId: number,
  token: string
): Promise<SystemConfigDefaults> {
  const response = await fetch(
    `${API_BASE_URL}/api/config/defaults/project?channel_id=${channelId}`,
    {
      headers: {
        Authorization: `Bearer ${token}`,
      },
    }
  )

  if (!response.ok) {
    const error = await response.json()
    throw new Error(error.detail || 'Failed to fetch project defaults')
  }

  return response.json()
}

export interface ProjectConfigUpdate {
  project_id: number
  configs: Partial<Record<ConfigKey, Record<string, any>>>
}

/**
 * Update project configurations
 */
export async function updateProjectConfigs(
  data: ProjectConfigUpdate,
  token: string
): Promise<Record<string, any>> {
  const response = await fetch(`${API_BASE_URL}/api/config/defaults/project`, {
    method: 'PUT',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify(data),
  })

  if (!response.ok) {
    const error = await response.json()
    throw new Error(error.detail || 'Failed to update project configs')
  }

  return response.json()
}

// ============================================================================
// Supported Options (Providers & Models)
// ============================================================================

export type OptionsType = 'imagen' | 'tts' | 'llm'

export interface ProviderInfo {
  label: string
  models: string[]
}

export interface ImagenOptions {
  providers: Record<string, ProviderInfo>
  aspect_ratios?: string[]
  safety_filter_levels?: string[]
  person_generation?: string[]
  output_resolutions?: string[]
}

export interface TTSOptions {
  providers: Record<string, ProviderInfo>
}

export interface LLMOptions {
  providers: Record<string, ProviderInfo>
}

export interface SupportedOptionsResponse {
  imagen?: ImagenOptions
  tts?: TTSOptions
  llm?: LLMOptions
}

/**
 * Get supported providers and models for dropdowns
 */
export async function getSupportedOptions(
  token: string,
  configType?: OptionsType
): Promise<SupportedOptionsResponse> {
  const url = configType
    ? `${API_BASE_URL}/api/config/supported-options?config_type=${configType}`
    : `${API_BASE_URL}/api/config/supported-options`

  const response = await fetch(url, {
    headers: {
      Authorization: `Bearer ${token}`,
    },
  })

  if (!response.ok) {
    const error = await response.json()
    throw new Error(error.detail || 'Failed to fetch supported options')
  }

  return response.json()
}

export interface SupportedOptionsBulkUpdate {
  options: Partial<Record<OptionsType, Record<string, any>>>
  description?: string
}

/**
 * Update supported options (superadmin only)
 */
export async function updateSupportedOptions(
  data: SupportedOptionsBulkUpdate,
  token: string
): Promise<Record<string, any>> {
  const response = await fetch(`${API_BASE_URL}/api/config/supported-options`, {
    method: 'PUT',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify(data),
  })

  if (!response.ok) {
    const error = await response.json()
    throw new Error(error.detail || 'Failed to update supported options')
  }

  return response.json()
}

// ============================================================================
// Supported Languages
// ============================================================================

export interface SupportedLanguage {
  code: string
  label: string
}

/**
 * Get supported languages
 */
export async function getSupportedLanguages(
  token: string
): Promise<SupportedLanguage[]> {
  const response = await fetch(`${API_BASE_URL}/api/config/supported-languages`, {
    headers: {
      Authorization: `Bearer ${token}`,
    },
  })

  if (!response.ok) {
    const error = await response.json()
    throw new Error(error.detail || 'Failed to fetch supported languages')
  }

  return response.json()
}

// ============================================================================
// Admin User Management (Enhanced)
// ============================================================================

export interface AdminUserListParams {
  page?: number
  limit?: number
  search?: string
  is_active?: boolean
  is_superadmin?: boolean
}

export interface AdminUserItem {
  id: number
  username: string
  email: string
  full_name: string | null
  avatar_url: string | null
  is_active: boolean
  is_superadmin: boolean
  created_at: string
  updated_at: string
  channel_count: number
}

export interface AdminUserListResponse {
  users: AdminUserItem[]
  total: number
  page: number
  limit: number
  total_pages: number
}

export interface AdminUserChannel {
  id: number
  channel_id: number
  channel_name: string
  role: string
  assigned_at: string
}

export interface AdminUserDetailResponse {
  id: number
  username: string
  email: string
  full_name: string | null
  avatar_url: string | null
  is_active: boolean
  is_superadmin: boolean
  created_at: string
  updated_at: string
  channels: AdminUserChannel[]
  prompt_count: number
  project_count: number
}

export interface AdminUserUpdate {
  full_name?: string | null
  email?: string
  avatar_url?: string | null
  is_active?: boolean
  is_superadmin?: boolean
}

export interface AdminUserUpdateResponse {
  id: number
  username: string
  email: string
  full_name: string | null
  avatar_url: string | null
  is_active: boolean
  is_superadmin: boolean
  updated_at: string
}

export interface AdminPasswordResetResponse {
  user_id: number
  username: string
  reset_token: string
  expires_at: string
  message: string
}

/**
 * Get paginated list of all users (superadmin only)
 */
export async function getAdminUsers(
  params: AdminUserListParams,
  token: string
): Promise<AdminUserListResponse> {
  const searchParams = new URLSearchParams()
  if (params.page) searchParams.set('page', params.page.toString())
  if (params.limit) searchParams.set('limit', params.limit.toString())
  if (params.search) searchParams.set('search', params.search)
  if (params.is_active !== undefined)
    searchParams.set('is_active', params.is_active.toString())
  if (params.is_superadmin !== undefined)
    searchParams.set('is_superadmin', params.is_superadmin.toString())

  const response = await fetch(
    `${API_BASE_URL}/api/admin/users?${searchParams.toString()}`,
    {
      headers: {
        Authorization: `Bearer ${token}`,
      },
    }
  )

  if (!response.ok) {
    const error = await response.json()
    throw new Error(error.detail || 'Failed to fetch admin users')
  }

  return response.json()
}

/**
 * Get detailed user information (superadmin only)
 */
export async function getAdminUserDetail(
  userId: number,
  token: string
): Promise<AdminUserDetailResponse> {
  const response = await fetch(`${API_BASE_URL}/api/admin/users/${userId}`, {
    headers: {
      Authorization: `Bearer ${token}`,
    },
  })

  if (!response.ok) {
    const error = await response.json()
    throw new Error(error.detail || 'Failed to fetch user detail')
  }

  return response.json()
}

/**
 * Update user information (superadmin only)
 */
export async function updateAdminUser(
  userId: number,
  data: AdminUserUpdate,
  token: string
): Promise<AdminUserUpdateResponse> {
  const response = await fetch(`${API_BASE_URL}/api/admin/users/${userId}`, {
    method: 'PUT',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify(data),
  })

  if (!response.ok) {
    const error = await response.json()
    throw new Error(error.detail || 'Failed to update user')
  }

  return response.json()
}

/**
 * Delete user (superadmin only)
 */
export async function deleteAdminUser(
  userId: number,
  confirm: boolean,
  token: string
): Promise<{ message: string }> {
  const response = await fetch(
    `${API_BASE_URL}/api/admin/users/${userId}?confirm=${confirm}`,
    {
      method: 'DELETE',
      headers: {
        Authorization: `Bearer ${token}`,
      },
    }
  )

  if (!response.ok) {
    const error = await response.json()
    throw new Error(error.detail || 'Failed to delete user')
  }

  return response.json()
}

/**
 * Reset user password (superadmin only)
 */
export async function resetUserPassword(
  userId: number,
  token: string
): Promise<AdminPasswordResetResponse> {
  const response = await fetch(
    `${API_BASE_URL}/api/admin/users/${userId}/reset-password`,
    {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${token}`,
      },
    }
  )

  if (!response.ok) {
    const error = await response.json()
    throw new Error(error.detail || 'Failed to reset password')
  }

  return response.json()
}

// ============================================================================
// Admin User-Channel Management
// ============================================================================

export interface AdminUserChannelListParams {
  page?: number
  limit?: number
  user_id?: number
  channel_id?: number
  role?: string
}

export interface AdminUserChannelItem {
  id: number
  user_id: number
  username: string
  channel_id: number
  channel_name: string
  role: string
  assigned_at: string
}

export interface AdminUserChannelListResponse {
  user_channels: AdminUserChannelItem[]
  total: number
  page: number
  limit: number
  total_pages: number
}

export interface AdminUserChannelCreate {
  user_id: number
  channel_id: number
  role: 'viewer' | 'editor' | 'admin'
}

export interface AdminUserChannelUpdate {
  role: 'viewer' | 'editor' | 'admin'
}

export interface AdminUserChannelResponse {
  id: number
  user_id: number
  username: string
  channel_id: number
  channel_name: string
  role: string
  assigned_at: string
}

/**
 * Get paginated list of user-channel associations (superadmin only)
 */
export async function getAdminUserChannels(
  params: AdminUserChannelListParams,
  token: string
): Promise<AdminUserChannelListResponse> {
  const searchParams = new URLSearchParams()
  if (params.page) searchParams.set('page', params.page.toString())
  if (params.limit) searchParams.set('limit', params.limit.toString())
  if (params.user_id) searchParams.set('user_id', params.user_id.toString())
  if (params.channel_id)
    searchParams.set('channel_id', params.channel_id.toString())
  if (params.role) searchParams.set('role', params.role)

  const response = await fetch(
    `${API_BASE_URL}/api/admin/user-channels?${searchParams.toString()}`,
    {
      headers: {
        Authorization: `Bearer ${token}`,
      },
    }
  )

  if (!response.ok) {
    const error = await response.json()
    throw new Error(error.detail || 'Failed to fetch user-channels')
  }

  return response.json()
}

/**
 * Assign user to channel (superadmin only)
 */
export async function assignUserToChannel(
  data: AdminUserChannelCreate,
  token: string
): Promise<AdminUserChannelResponse> {
  const response = await fetch(`${API_BASE_URL}/api/admin/user-channels`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify(data),
  })

  if (!response.ok) {
    const error = await response.json()
    throw new Error(error.detail || 'Failed to assign user to channel')
  }

  return response.json()
}

/**
 * Update user role in channel (superadmin only)
 */
export async function updateUserChannelRole(
  userChannelId: number,
  data: AdminUserChannelUpdate,
  token: string
): Promise<AdminUserChannelResponse> {
  const response = await fetch(
    `${API_BASE_URL}/api/admin/user-channels/${userChannelId}`,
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
    const error = await response.json()
    throw new Error(error.detail || 'Failed to update user channel role')
  }

  return response.json()
}

/**
 * Remove user from channel (superadmin only)
 */
export async function removeAdminUserFromChannel(
  userChannelId: number,
  token: string
): Promise<{ message: string }> {
  const response = await fetch(
    `${API_BASE_URL}/api/admin/user-channels/${userChannelId}`,
    {
      method: 'DELETE',
      headers: {
        Authorization: `Bearer ${token}`,
      },
    }
  )

  if (!response.ok) {
    const error = await response.json()
    throw new Error(error.detail || 'Failed to remove user from channel')
  }

  return response.json()
}

// ============================================================================
// Admin User Prompt Management
// ============================================================================

// ============================================================================
// Re-export Admin Prompts API (from admin-api-prompts.ts)
// ============================================================================
export type {
  AdminPromptItem,
  AdminPromptResponse,
  AdminPromptCreate,
  AdminPromptUpdate,
  AdminPromptListResponse,
  AdminPromptListParams,
} from './admin-api-prompts'

export {
  getAdminPrompts,
  getAdminPrompt,
  createAdminPrompt,
  updateAdminPrompt,
  deleteAdminPrompt,
} from './admin-api-prompts'
