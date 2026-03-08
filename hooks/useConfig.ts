/**
 * React hooks for configuration data fetching using TanStack Query
 * Provides caching, loading states, and error handling for config APIs
 */

import { useQuery } from '@tanstack/react-query'
import { useAuth } from '@/contexts/AuthContext'
import {
  getSupportedOptions,
  getChannelDefaults,
  getProjectDefaults,
  type OptionsType,
  type SupportedOptionsResponse,
  type SystemConfigDefaults,
} from '@/lib/admin-api'

/**
 * Hook to fetch and cache supported provider options
 * Used for dynamic dropdowns in config forms
 *
 * @param configType - Optional filter for specific config type
 * @returns Query result with supported options data
 */
export function useSupportedOptions(configType?: OptionsType) {
  const { token } = useAuth()

  return useQuery<SupportedOptionsResponse>({
    queryKey: ['supported-options', configType],
    queryFn: async () => {
      if (!token) {
        throw new Error('Authentication required')
      }
      return getSupportedOptions(token, configType)
    },
    enabled: !!token, // Only run when user is authenticated
    staleTime: 5 * 60 * 1000, // Cache for 5 minutes
    retry: 2, // Retry failed requests twice
  })
}

/**
 * Hook to fetch system-wide channel creation defaults
 * Used in channel creation form to pre-fill config fields
 *
 * @returns Query result with channel defaults data
 */
export function useChannelDefaults() {
  const { token } = useAuth()

  return useQuery<SystemConfigDefaults>({
    queryKey: ['channel-defaults'],
    queryFn: async () => {
      if (!token) {
        throw new Error('Authentication required')
      }
      return getChannelDefaults(token)
    },
    enabled: !!token,
    staleTime: 5 * 60 * 1000, // Cache for 5 minutes
    retry: 2,
  })
}

/**
 * Hook to fetch project creation defaults (inherited from channel)
 * Used in project creation form to pre-fill config fields
 *
 * @param channelId - Channel ID to fetch defaults from
 * @returns Query result with project defaults data
 */
export function useProjectDefaults(channelId?: number) {
  const { token } = useAuth()

  return useQuery<SystemConfigDefaults>({
    queryKey: ['project-defaults', channelId],
    queryFn: async () => {
      if (!token) {
        throw new Error('Authentication required')
      }
      if (!channelId) {
        throw new Error('Channel ID is required')
      }
      return getProjectDefaults(channelId, token)
    },
    enabled: !!token && !!channelId, // Only run when authenticated and channelId provided
    staleTime: 2 * 60 * 1000, // Cache for 2 minutes (shorter than channel defaults)
    retry: 2,
  })
}
