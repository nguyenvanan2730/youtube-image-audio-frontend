/**
 * Tests for ProviderSelector component.
 *
 * Covers:
 * - Mocks useProviderOptions hook for dynamic data loading
 * - Provider dropdown renders with dynamic options from API
 * - Model dropdown renders filtered by provider
 * - Provider change triggers getModelsForProvider callback
 * - Displays validation errors
 * - Displays API errors with fail-fast approach
 * - Loading states while fetching providers
 * - Different tab types show different providers/models
 * - Edge cases (empty values, API failures)
 *
 * Note: Radix UI Select uses portals and pointer capture which do not work
 * fully in jsdom. We test structural rendering and data-driven behavior
 * rather than click-to-open interactions, which are covered by E2E tests.
 */

import React from 'react'
import { render, screen, fireEvent, waitFor } from '@/lib/test-utils'
import { ProviderSelector } from '@/components/configurations/ProviderSelector'
import * as useProviderOptionsModule from '@/lib/hooks/useProviderOptions'

// Mock the useProviderOptions hook
jest.mock('@/lib/hooks/useProviderOptions')

// ============================================================================
// Mock Data
// ============================================================================

const imagenProviders = [
  { value: 'gemini', label: 'Gemini' },
  { value: 'vertex', label: 'Vertex AI' },
]

const imagenModels = [
  { value: 'gemini-3-pro-image-preview', label: 'Gemini 3 Pro Image Preview' },
  { value: 'gemini-2.0-flash-preview-image-generation', label: 'Gemini 2.0 Flash Preview' },
]

const ttsProviders = [
  { value: 'elevenlabs', label: 'ElevenLabs' },
  { value: 'google', label: 'Google Cloud TTS' },
]

const ttsModels = [
  { value: 'eleven_v3', label: 'Eleven V3' },
  { value: 'eleven_turbo', label: 'Eleven Turbo' },
]

const llmProviders = [
  { value: 'gemini', label: 'Gemini' },
  { value: 'openai', label: 'OpenAI' },
]

const llmModels = [
  { value: 'gemini-2.0-flash', label: 'Gemini 2.0 Flash' },
  { value: 'gpt-4', label: 'GPT-4' },
]

// ============================================================================
// Test Props
// ============================================================================

const imagenProps = {
  tabId: 'imagen' as const,
  provider: 'gemini',
  model: 'gemini-3-pro-image-preview',
  onProviderChange: jest.fn(),
  onModelChange: jest.fn(),
}

const ttsProps = {
  tabId: 'tts' as const,
  provider: 'elevenlabs',
  model: 'eleven_v3',
  onProviderChange: jest.fn(),
  onModelChange: jest.fn(),
}

const llmProps = {
  tabId: 'script' as const,
  provider: 'gemini',
  model: 'gemini-2.0-flash',
  onProviderChange: jest.fn(),
  onModelChange: jest.fn(),
}

// ============================================================================
// Mock Implementation Helpers
// ============================================================================

const mockUseProviderOptions = useProviderOptionsModule.useProviderOptions as jest.Mock

function setupMockHook(
  providers: typeof imagenProviders = imagenProviders,
  models: typeof imagenModels = imagenModels,
  loading = false,
  error: string | null = null
) {
  mockUseProviderOptions.mockReturnValue({
    providers,
    models,
    loading,
    error,
    getModelsForProvider: jest.fn().mockResolvedValue(undefined),
  })
}

// ============================================================================
// Main Test Suite
// ============================================================================

describe('ProviderSelector', () => {
  beforeEach(() => {
    jest.clearAllMocks()
    setupMockHook(imagenProviders, imagenModels, false, null)
  })

  describe('provider dropdown', () => {
    it('renders provider label', () => {
      render(<ProviderSelector {...imagenProps} />)
      expect(screen.getByText('Provider')).toBeInTheDocument()
    })

    it('renders model label', () => {
      render(<ProviderSelector {...imagenProps} />)
      expect(screen.getByText('Model')).toBeInTheDocument()
    })

    it('renders two select dropdowns (provider and model)', () => {
      render(<ProviderSelector {...imagenProps} />)
      const comboboxes = screen.getAllByRole('combobox')
      expect(comboboxes.length).toBe(2)
    })

    it('shows current provider value for imagen tab', () => {
      setupMockHook(imagenProviders, imagenModels)
      render(<ProviderSelector {...imagenProps} />)
      expect(screen.getByText('Gemini')).toBeInTheDocument()
    })

    it('shows current provider value for tts tab', () => {
      setupMockHook(ttsProviders, ttsModels)
      render(<ProviderSelector {...ttsProps} />)
      expect(screen.getByText('ElevenLabs')).toBeInTheDocument()
    })

    it('shows current provider value for llm tab', () => {
      setupMockHook(llmProviders, llmModels)
      render(<ProviderSelector {...llmProps} />)
      expect(screen.getByText('Gemini')).toBeInTheDocument()
    })

    it('provider select trigger has correct accessible name via label', () => {
      render(<ProviderSelector {...imagenProps} />)
      const trigger = screen.getByLabelText('Provider')
      expect(trigger).toHaveRole('combobox')
    })

    it('model select trigger has correct accessible name via label', () => {
      render(<ProviderSelector {...imagenProps} />)
      const trigger = screen.getByLabelText('Model')
      expect(trigger).toHaveRole('combobox')
    })

    it('provider options come from hook (dynamic loading)', () => {
      setupMockHook(imagenProviders, imagenModels)
      render(<ProviderSelector {...imagenProps} />)

      // Verify hook was called with correct tabId
      expect(mockUseProviderOptions).toHaveBeenCalledWith('imagen')

      // Verify the selected provider is displayed
      expect(screen.getByText('Gemini')).toBeInTheDocument()

      // Verify hook returned the providers (they're used by the component)
      const hook = mockUseProviderOptions.mock.results[0].value
      expect(hook.providers).toEqual(imagenProviders)
    })
  })

  describe('model dropdown', () => {
    it('displays current model value for imagen', () => {
      setupMockHook(imagenProviders, imagenModels)
      render(<ProviderSelector {...imagenProps} />)
      expect(
        screen.getByText('Gemini 3 Pro Image Preview')
      ).toBeInTheDocument()
    })

    it('displays TTS model value', () => {
      setupMockHook(ttsProviders, ttsModels)
      render(<ProviderSelector {...ttsProps} />)
      expect(screen.getByText('Eleven V3')).toBeInTheDocument()
    })

    it('displays LLM model value', () => {
      setupMockHook(llmProviders, llmModels)
      render(<ProviderSelector {...llmProps} />)
      expect(screen.getByText('Gemini 2.0 Flash')).toBeInTheDocument()
    })

    it('displays different model for different provider', () => {
      setupMockHook(llmProviders, [{ value: 'gpt-4', label: 'GPT-4' }])
      render(
        <ProviderSelector
          tabId="script"
          provider="openai"
          model="gpt-4"
          onProviderChange={jest.fn()}
          onModelChange={jest.fn()}
        />
      )
      expect(screen.getByText('GPT-4')).toBeInTheDocument()
    })

    it('calls getModelsForProvider when provider changes', async () => {
      const getModelsForProvider = jest.fn().mockResolvedValue(undefined)
      setupMockHook(imagenProviders, imagenModels, false, null)
      mockUseProviderOptions.mockReturnValue({
        providers: imagenProviders,
        models: imagenModels,
        loading: false,
        error: null,
        getModelsForProvider,
      })

      render(<ProviderSelector {...imagenProps} />)

      // Wait for effect to run
      await waitFor(() => {
        expect(getModelsForProvider).toHaveBeenCalledWith('gemini')
      })
    })
  })

  // ============================================================================
  // Loading States
  // ============================================================================

  describe('loading states', () => {
    it('shows loading text when hook is loading and no value set', () => {
      setupMockHook([], [], true, null)
      render(
        <ProviderSelector
          {...imagenProps}
          provider=""
          model=""
        />
      )

      expect(screen.getByText('Loading providers...')).toBeInTheDocument()
    })

    it('disables provider select while loading', () => {
      setupMockHook([], [], true, null)
      render(<ProviderSelector {...imagenProps} />)

      const providerSelect = screen.getByLabelText('Provider')
      expect(providerSelect).toHaveAttribute('disabled')
    })

    it('disables model select while loading', () => {
      setupMockHook([], [], true, null)
      render(<ProviderSelector {...imagenProps} />)

      const modelSelect = screen.getByLabelText('Model')
      expect(modelSelect).toHaveAttribute('disabled')
    })

    it('provider select has opacity-50 class while loading', () => {
      setupMockHook([], [], true, null)
      render(<ProviderSelector {...imagenProps} />)

      const selectTrigger = screen.getByLabelText('Provider')
      expect(selectTrigger).toHaveClass('opacity-50')
    })

    it('removes loading state styling after data loads', () => {
      setupMockHook([], [], true, null)
      const { rerender } = render(
        <ProviderSelector
          {...imagenProps}
          provider=""
          model=""
        />
      )

      // Verify loading state is shown
      expect(screen.getByText('Loading providers...')).toBeInTheDocument()

      // Now set loading to false with actual data
      setupMockHook(imagenProviders, imagenModels, false, null)
      rerender(
        <ProviderSelector
          {...imagenProps}
          provider=""
          model=""
        />
      )

      const selectTrigger = screen.getByLabelText('Provider')
      expect(selectTrigger).not.toHaveClass('opacity-50')
    })
  })

  // ============================================================================
  // API Errors
  // ============================================================================

  describe('API errors (fail-fast approach)', () => {
    it('displays API error message when hook has error', () => {
      const errorMsg = 'Failed to fetch providers from API'
      setupMockHook([], [], false, errorMsg)
      render(<ProviderSelector {...imagenProps} />)

      expect(screen.getByText('Failed to load configuration options')).toBeInTheDocument()
      expect(screen.getByTestId('error-api')).toBeInTheDocument()
      expect(screen.getByTestId('error-api').textContent).toContain(errorMsg)
    })

    it('error message has correct test ID', () => {
      setupMockHook([], [], false, 'API error')
      render(<ProviderSelector {...imagenProps} />)

      expect(screen.getByTestId('error-api')).toBeInTheDocument()
    })

    it('error is displayed with red styling', () => {
      setupMockHook([], [], false, 'Network error')
      render(<ProviderSelector {...imagenProps} />)

      const errorElement = screen.getByTestId('error-api')
      expect(errorElement).toHaveClass('bg-red-50', 'text-red-700', 'border-red-200')
    })

    it('error takes precedence over validation errors', () => {
      setupMockHook([], [], false, 'API error message')
      render(
        <ProviderSelector
          {...imagenProps}
          errors={{ provider: 'Validation error' }}
        />
      )

      // Both should be displayed
      expect(screen.getByTestId('error-api').textContent).toContain('API error message')
      expect(screen.getByText('Validation error')).toBeInTheDocument()
    })

    it('provider options are empty when API fails', () => {
      setupMockHook([], [], false, 'API failed')
      render(<ProviderSelector {...imagenProps} />)

      // No provider options should be available
      expect(screen.queryByText('Gemini')).not.toBeInTheDocument()
      expect(screen.queryByText('Vertex AI')).not.toBeInTheDocument()
    })
  })

  // ============================================================================
  // Validation Errors
  // ============================================================================

  describe('validation errors', () => {
    it('displays provider validation error', () => {
      setupMockHook(imagenProviders, imagenModels)
      render(
        <ProviderSelector
          {...imagenProps}
          errors={{ provider: 'Provider is required' }}
        />
      )

      expect(screen.getByText('Provider is required')).toBeInTheDocument()
    })

    it('displays model validation error', () => {
      setupMockHook(imagenProviders, imagenModels)
      render(
        <ProviderSelector
          {...imagenProps}
          errors={{ model: 'Model is required' }}
        />
      )

      expect(screen.getByText('Model is required')).toBeInTheDocument()
    })

    it('displays both provider and model errors simultaneously', () => {
      setupMockHook(imagenProviders, imagenModels)
      render(
        <ProviderSelector
          {...imagenProps}
          errors={{
            provider: 'Provider is required',
            model: 'Model is required',
          }}
        />
      )

      expect(screen.getByText('Provider is required')).toBeInTheDocument()
      expect(screen.getByText('Model is required')).toBeInTheDocument()
    })

    it('does not display errors when not provided', () => {
      setupMockHook(imagenProviders, imagenModels)
      render(<ProviderSelector {...imagenProps} />)

      expect(
        screen.queryByText('Provider is required')
      ).not.toBeInTheDocument()
      expect(
        screen.queryByText('Model is required')
      ).not.toBeInTheDocument()
    })

    it('does not display errors when errors prop is empty object', () => {
      setupMockHook(imagenProviders, imagenModels)
      render(<ProviderSelector {...imagenProps} errors={{}} />)

      expect(
        screen.queryByTestId('error-provider')
      ).not.toBeInTheDocument()
      expect(
        screen.queryByTestId('error-model')
      ).not.toBeInTheDocument()
    })

    it('error messages have correct test IDs', () => {
      setupMockHook(imagenProviders, imagenModels)
      render(
        <ProviderSelector
          {...imagenProps}
          errors={{
            provider: 'Invalid provider',
            model: 'Invalid model',
          }}
        />
      )

      expect(screen.getByTestId('error-provider')).toHaveTextContent(
        'Invalid provider'
      )
      expect(screen.getByTestId('error-model')).toHaveTextContent(
        'Invalid model'
      )
    })
  })

  // ============================================================================
  // Tab-Specific Rendering
  // ============================================================================

  describe('tab-specific rendering', () => {
    it('renders data-testid for provider-selector', () => {
      setupMockHook(imagenProviders, imagenModels)
      render(<ProviderSelector {...imagenProps} />)
      expect(screen.getByTestId('provider-selector')).toBeInTheDocument()
    })

    it('renders imagen tab with correct hook call', () => {
      setupMockHook(imagenProviders, imagenModels)
      render(<ProviderSelector {...imagenProps} />)

      expect(mockUseProviderOptions).toHaveBeenCalledWith('imagen')
      expect(screen.getByText('Gemini')).toBeInTheDocument()
      expect(screen.getByText('Gemini 3 Pro Image Preview')).toBeInTheDocument()
    })

    it('renders tts tab with correct hook call', () => {
      setupMockHook(ttsProviders, ttsModels)
      render(<ProviderSelector {...ttsProps} />)

      expect(mockUseProviderOptions).toHaveBeenCalledWith('tts')
      expect(screen.getByText('ElevenLabs')).toBeInTheDocument()
      expect(screen.getByText('Eleven V3')).toBeInTheDocument()
    })

    it('renders script tab with correct hook call', () => {
      setupMockHook(llmProviders, llmModels)
      render(<ProviderSelector {...llmProps} />)

      expect(mockUseProviderOptions).toHaveBeenCalledWith('script')
      expect(screen.getByText('Gemini')).toBeInTheDocument()
      expect(screen.getByText('Gemini 2.0 Flash')).toBeInTheDocument()
    })

    it('renders scenes tab same as script (both use LLM)', () => {
      setupMockHook(llmProviders, llmModels)
      render(
        <ProviderSelector
          tabId="scenes"
          provider="gemini"
          model="gemini-2.0-flash"
          onProviderChange={jest.fn()}
          onModelChange={jest.fn()}
        />
      )

      expect(mockUseProviderOptions).toHaveBeenCalledWith('scenes')
      expect(screen.getByText('Gemini')).toBeInTheDocument()
      expect(screen.getByText('Gemini 2.0 Flash')).toBeInTheDocument()
    })
  })

  // ============================================================================
  // Edge Cases
  // ============================================================================

  describe('edge cases', () => {
    it('handles empty provider value without crashing', () => {
      setupMockHook(imagenProviders, imagenModels)
      render(
        <ProviderSelector
          {...imagenProps}
          provider=""
          model=""
        />
      )

      const comboboxes = screen.getAllByRole('combobox')
      expect(comboboxes.length).toBe(2)
    })

    it('disables model select when no provider selected', () => {
      setupMockHook(imagenProviders, imagenModels)
      render(
        <ProviderSelector
          {...imagenProps}
          provider=""
          model=""
        />
      )

      const modelSelect = screen.getByLabelText('Model')
      expect(modelSelect).toHaveAttribute('disabled')
      expect(screen.getByText('Select a provider first')).toBeInTheDocument()
    })

    it('renders with undefined errors prop', () => {
      setupMockHook(imagenProviders, imagenModels)
      render(
        <ProviderSelector
          {...imagenProps}
          errors={undefined}
        />
      )

      expect(
        screen.queryByTestId('error-provider')
      ).not.toBeInTheDocument()
    })

    it('handles empty providers list from hook', () => {
      setupMockHook([], imagenModels, false, null)
      render(<ProviderSelector {...imagenProps} />)

      // Should render empty dropdown with no errors
      expect(screen.getByLabelText('Provider')).toBeInTheDocument()
    })
  })
})
