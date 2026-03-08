/**
 * ProviderSelector component for choosing provider, model, and voice (for TTS).
 *
 * Renders Select dropdowns:
 * 1. Provider - loaded dynamically from system_config
 * 2. Model - loaded dynamically from system_config, filtered by provider
 * 3. Voice (TTS only) - loaded dynamically from system_config, filtered by provider+model
 *
 * Uses useProviderOptions hook to fetch options from backend API.
 * If API fails, errors are displayed to user (fail-fast approach).
 */

'use client'

import React, { useEffect, useState, useCallback } from 'react'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { Label } from '@/components/ui/label'
import { useProviderOptions } from '@/lib/hooks/useProviderOptions'
import type { ProviderSelectorProps } from './types'


interface Voice {
  id: string
  name: string
  language: string
}

export function ProviderSelector({
  tabId,
  provider,
  model,
  voiceId: externalVoiceId,
  onProviderChange,
  onModelChange,
  onVoiceChange,
  errors,
}: ProviderSelectorProps) {
  const {
    providers: providerOptions,
    models: modelOptions,
    loading,
    error: hookError,
    getModelsForProvider,
    getVoicesForModel,
  } = useProviderOptions(tabId)

  const [voices, setVoices] = useState<Voice[]>([])
  const [voiceId, setVoiceId] = useState(externalVoiceId || '')

  const providerError = errors?.provider
  const modelError = errors?.model

  /**
   * Sync external voiceId changes to internal state
   */
  useEffect(() => {
    if (externalVoiceId !== voiceId) {
      setVoiceId(externalVoiceId || '')
    }
  }, [externalVoiceId])

  /**
   * When provider changes, fetch models for that provider
   */
  useEffect(() => {
    if (provider) {
      getModelsForProvider(provider).catch((err) => {
        console.error('Failed to load models for provider:', err)
      })
      setVoices([])
      setVoiceId('')
    }
  }, [provider, getModelsForProvider])

  /**
   * When model changes (for TTS), fetch voices for that model
   */
  useEffect(() => {
    if (tabId === 'tts' && provider && model) {
      getVoicesForModel(provider, model).then((voices) => {
        setVoices(voices)
        // Only reset voiceId if no external voice is set
        if (!externalVoiceId) {
          setVoiceId('')
        }
      }).catch((err) => {
        console.error('Failed to load voices for model:', err)
        setVoices([])
      })
    }
  }, [tabId, provider, model, getVoicesForModel, externalVoiceId])

  const providerFieldError = providerError || hookError

  return (
    <div className="space-y-4" data-testid="provider-selector">
      {/* API Error Display */}
      {hookError && (
        <div
          className="rounded-md bg-red-50 p-3 text-sm text-red-700 border border-red-200"
          data-testid="error-api"
        >
          <p className="font-medium">Failed to load configuration options</p>
          <p className="text-xs mt-1">{hookError}</p>
        </div>
      )}

      {/* Provider Select */}
      <div className="space-y-1.5">
        <Label htmlFor="provider-select">Provider</Label>
        <Select value={provider} onValueChange={onProviderChange} disabled={loading}>
          <SelectTrigger
            id="provider-select"
            className={loading ? 'opacity-50' : ''}
          >
            <SelectValue placeholder={loading ? 'Loading providers...' : 'Select provider'} />
          </SelectTrigger>
          <SelectContent>
            {providerOptions.map((option) => (
              <SelectItem key={option.value} value={option.value}>
                {option.label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        {providerFieldError && (
          <p
            className="text-xs text-destructive"
            data-testid="error-provider"
          >
            {providerFieldError}
          </p>
        )}
      </div>

      {/* Model Select */}
      <div className="space-y-1.5">
        <Label htmlFor="model-select">Model</Label>
        <Select value={model} onValueChange={onModelChange} disabled={loading || !provider}>
          <SelectTrigger
            id="model-select"
            className={!provider ? 'opacity-50' : ''}
          >
            <SelectValue placeholder={!provider ? 'Select a provider first' : 'Select model'} />
          </SelectTrigger>
          <SelectContent>
            {modelOptions.map((option) => (
              <SelectItem key={option.value} value={option.value}>
                {option.label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        {modelError && (
          <p className="text-xs text-destructive" data-testid="error-model">
            {modelError}
          </p>
        )}
      </div>

      {/* Voice Select (TTS only) */}
      {tabId === 'tts' && provider && model && voices.length > 0 && (
        <div className="space-y-1.5">
          <Label htmlFor="voice-select">Voice</Label>
          <Select value={voiceId || ''} onValueChange={(value) => {
            setVoiceId(value)
            onVoiceChange?.(value)
          }}>
            <SelectTrigger id="voice-select">
              <SelectValue
                placeholder="Select voice"
              />
            </SelectTrigger>
            <SelectContent>
              {voices.map((voice) => (
                <SelectItem key={voice.id} value={voice.id}>
                  {voice.name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      )}
    </div>
  )
}
