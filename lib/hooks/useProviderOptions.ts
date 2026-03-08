'use client'

import { useEffect, useState, useCallback } from 'react'
import {
  getTTSSupportedOptions,
  getImagenSupportedOptions,
  getLLMSupportedOptions,
  getAuthHeaders,
} from '@/lib/api'
import type { SelectOption, ConfigTabId } from '@/components/configurations/types'
import type {
  TTSSupportedOptions,
  ImagenSupportedOptions,
  LLMSupportedOptions,
} from '@/lib/api'

/**
 * Voice option for select dropdowns
 */
export interface VoiceOption {
  id: string
  name: string
  language: string
}

/**
 * Return type for useProviderOptions hook
 */
export interface UseProviderOptionsReturn {
  providers: SelectOption[]
  models: SelectOption[]
  loading: boolean
  error: string | null
  getModelsForProvider: (provider: string) => Promise<void>
  getVoicesForModel: (provider: string, model: string) => Promise<VoiceOption[]>
}

/**
 * Fetches dynamic provider and model options from backend system_config.
 *
 * Features:
 * - Fetches providers on component mount
 * - Fetches models when provider changes (cascading)
 * - Fails hard with error if API fails (no hardcoded fallback)
 * - Handles three different response formats (Imagen, TTS, LLM)
 * - Type-safe with TypeScript
 *
 * Usage:
 * ```
 * const { providers, models, loading, error, getModelsForProvider } = useProviderOptions('tts')
 *
 * // When user selects provider:
 * await getModelsForProvider(selectedProvider)
 * ```
 */
export function useProviderOptions(tabId: ConfigTabId): UseProviderOptionsReturn {
  const [providers, setProviders] = useState<SelectOption[]>([])
  const [models, setModels] = useState<SelectOption[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  /**
   * Get API function based on tab type
   */
  const getApiFunction = useCallback(
    (type: ConfigTabId): (() => Promise<any>) => {
      switch (type) {
        case 'tts':
          return getTTSSupportedOptions
        case 'imagen':
          return getImagenSupportedOptions
        case 'script':
        case 'scenes':
        case 'subtitle':
          return getLLMSupportedOptions
        default:
          throw new Error(`Unknown config tab type: ${type}`)
      }
    },
    []
  )

  /**
   * Transform API response to SelectOption format
   * Handles three different response structures:
   * - Imagen: { providers: { gemini: { label, models: [...] } } }
   * - TTS: { providers: { elevenlabs: { label, models: {...} } } }
   * - LLM: { providers: { gemini: { label, models: [...] } } }
   */
  const transformProvidersToOptions = useCallback(
    (data: any): SelectOption[] => {
      if (!data || !data.providers) {
        return []
      }

      return Object.entries(data.providers).map(([key, value]: [string, any]) => ({
        value: key,
        label: value.label || key,
      }))
    },
    []
  )

  /**
   * Transform models for a specific provider
   * Handles both array format (Imagen: ["model1", "model2"])
   * and object format (TTS: { "eleven_v3": { label, ... } })
   */
  const transformModelsToOptions = useCallback((modelsData: any): SelectOption[] => {
    if (!modelsData) {
      return []
    }

    // If it's an array (Imagen, LLM style)
    if (Array.isArray(modelsData)) {
      return modelsData.map((model: string) => ({
        value: model,
        label: model,
      }))
    }

    // If it's an object (TTS style with nested model info)
    return Object.entries(modelsData).map(([key, value]: [string, any]) => ({
      value: key,
      label: value.label || key,
    }))
  }, [])

  /**
   * Load providers on mount
   */
  useEffect(() => {
    async function loadProviders() {
      try {
        setLoading(true)
        setError(null)

        const apiFunc = getApiFunction(tabId)
        const data = await apiFunc()

        const providerOptions = transformProvidersToOptions(data)
        setProviders(providerOptions)
      } catch (err) {
        const errorMessage = err instanceof Error ? err.message : 'Failed to load providers'
        setError(errorMessage)
        setProviders([])
        throw err // Fail hard - don't fall back to hardcoded
      } finally {
        setLoading(false)
      }
    }

    loadProviders()
  }, [tabId, getApiFunction, transformProvidersToOptions])

  /**
   * Get models for a specific provider
   * Called when user selects a provider
   */
  const getModelsForProvider = useCallback(
    async (provider: string) => {
      try {
        const apiFunc = getApiFunction(tabId)
        const data = await apiFunc()

        if (!data || !data.providers || !data.providers[provider]) {
          setModels([])
          return
        }

        const providerData = data.providers[provider]
        const modelOptions = transformModelsToOptions(providerData.models)
        setModels(modelOptions)
      } catch (err) {
        const errorMessage = err instanceof Error ? err.message : 'Failed to load models'
        setError(errorMessage)
        setModels([])
        throw err // Fail hard - don't fall back to hardcoded
      }
    },
    [tabId, getApiFunction, transformModelsToOptions]
  )

  /**
   * Get voices for a specific provider and model (TTS only)
   * Called when user selects a provider+model combination
   */
  const getVoicesForModel = useCallback(
    async (provider: string, modelId: string): Promise<VoiceOption[]> => {
      try {
        const apiFunc = getApiFunction(tabId)
        const data = await apiFunc()

        if (!data || !data.providers || !data.providers[provider]) {
          return []
        }

        const providerData = data.providers[provider]
        if (!providerData.models || !providerData.models[modelId]) {
          return []
        }

        const modelData = providerData.models[modelId]
        if (!modelData.voices || !Array.isArray(modelData.voices)) {
          return []
        }

        // Transform voices to VoiceOption format
        return modelData.voices.map((voice: any) => ({
          id: voice.id || voice.name || '',
          name: voice.name || voice.id || '',
          language: voice.language || '',
        }))
      } catch (err) {
        const errorMessage = err instanceof Error ? err.message : 'Failed to load voices'
        setError(errorMessage)
        throw err // Fail hard - don't fall back to hardcoded
      }
    },
    [tabId, getApiFunction]
  )

  return { providers, models, loading, error, getModelsForProvider, getVoicesForModel }
}
