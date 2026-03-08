'use client'

import { useSupportedOptions } from '@/hooks'

// ============================================================================
// Image Generation (Imagen) Config Editor
// ============================================================================

interface ImagenConfigEditorProps {
  config: Record<string, any> | null
  onChange: (config: Record<string, any>) => void
}

export function ImagenConfigEditor({ config, onChange }: ImagenConfigEditorProps) {
  const { data: options, isLoading: optionsLoading } = useSupportedOptions('imagen')

  function handleChange(field: string, value: any) {
    const updatedConfig = { ...(config || {}), [field]: value }

    // Cascading: When provider changes, reset model to first available option
    if (field === 'provider') {
      const newProvider = value
      const models = options?.imagen?.providers?.[newProvider]?.models
      if (models) {
        // Get first model from array or object
        const firstModel = Array.isArray(models) ? models[0] : Object.keys(models)[0]
        updatedConfig.model = firstModel || ''
      } else {
        updatedConfig.model = ''
      }
    }

    onChange(updatedConfig)
  }

  return (
    <div className="space-y-6">
      <div className="bg-card rounded-lg border border-border p-6">
        <h4 className="font-semibold text-foreground mb-4">Provider Settings</h4>
        <div className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-muted-foreground mb-2">Provider</label>
            {optionsLoading ? (
              <div className="w-full px-3 py-2 border border-border bg-muted text-muted-foreground rounded-lg">
                Loading providers...
              </div>
            ) : (
              <select
                data-testid="imagen-provider"
                value={config?.provider || 'gemini'}
                onChange={(e) => handleChange('provider', e.target.value)}
                className="w-full px-3 py-2 border border-border bg-muted text-foreground rounded-lg"
              >
                {options?.imagen?.providers &&
                  Object.entries(options.imagen.providers).map(([key, info]: [string, any]) => (
                    <option key={key} value={key}>
                      {info.label || key}
                    </option>
                  ))}
              </select>
            )}
          </div>

          {/* Model field - shown for all providers */}
          <div>
            <label className="block text-sm font-medium text-muted-foreground mb-2">Model</label>
            {optionsLoading ? (
              <div className="w-full px-3 py-2 border border-border bg-muted text-muted-foreground rounded-lg">
                Loading models...
              </div>
            ) : (
              <select
                data-testid="imagen-model"
                value={config?.model || ''}
                onChange={(e) => handleChange('model', e.target.value)}
                className="w-full px-3 py-2 border border-border bg-muted text-foreground rounded-lg"
              >
                {(() => {
                  const models = options?.imagen?.providers?.[config?.provider || 'gemini']?.models
                  if (!models) {
                    return <option value="">No models available</option>
                  }

                  // Check if models is an array
                  if (Array.isArray(models)) {
                    return models.map((model: string) => (
                      <option key={model} value={model}>
                        {model}
                      </option>
                    ))
                  }

                  // Otherwise, treat it as an object
                  return Object.entries(models).map(([key, info]: [string, any]) => (
                    <option key={key} value={key}>
                      {typeof info === 'object' && info.label ? info.label : key}
                    </option>
                  ))
                })()}
              </select>
            )}
          </div>

          {/* Provider-specific fields for Gemini */}
          {config?.provider === 'gemini' && (
            <>
              <div>
                <label className="block text-sm font-medium text-muted-foreground mb-2">
                  API Key Environment Variable
                </label>
                <input
                  type="text"
                  data-testid="imagen-api-key-env"
                  value={config?.api_key_env || ''}
                  onChange={(e) => handleChange('api_key_env', e.target.value)}
                  placeholder="e.g., GOOGLE_API_KEY"
                  className="w-full px-3 py-2 border border-border bg-muted text-foreground rounded-lg"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-muted-foreground mb-2">
                  Rate Limit Delay (seconds)
                </label>
                <input
                  type="number"
                  step="0.1"
                  data-testid="imagen-rate-limit-delay"
                  value={config?.rate_limit_delay || 5.0}
                  onChange={(e) => handleChange('rate_limit_delay', parseFloat(e.target.value))}
                  className="w-full px-3 py-2 border border-border bg-muted text-foreground rounded-lg"
                />
              </div>
            </>
          )}
        </div>
      </div>

      <div className="bg-card rounded-lg border border-border p-6">
        <h4 className="font-semibold text-foreground mb-4">Image Settings</h4>
        <div className="grid grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-medium text-muted-foreground mb-2">Aspect Ratio</label>
            <select
              data-testid="imagen-aspect-ratio"
              value={config?.aspect_ratio || '16:9'}
              onChange={(e) => handleChange('aspect_ratio', e.target.value)}
              className="w-full px-3 py-2 border border-border bg-muted text-foreground rounded-lg"
            >
              <option value="16:9">16:9 (Landscape)</option>
              <option value="9:16">9:16 (Portrait)</option>
              <option value="1:1">1:1 (Square)</option>
              <option value="4:3">4:3</option>
            </select>
          </div>
          <div>
            <label className="block text-sm font-medium text-muted-foreground mb-2">
              Number of Images
            </label>
            <input
              type="number"
              min="1"
              max="4"
              data-testid="imagen-number-of-images"
              value={config?.number_of_images || 1}
              onChange={(e) => handleChange('number_of_images', parseInt(e.target.value))}
              className="w-full px-3 py-2 border border-border bg-muted text-foreground rounded-lg"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-muted-foreground mb-2">Seed Base</label>
            <input
              type="number"
              data-testid="imagen-seed-base"
              value={config?.seed_base || 2000}
              onChange={(e) => handleChange('seed_base', parseInt(e.target.value))}
              className="w-full px-3 py-2 border border-border bg-muted text-foreground rounded-lg"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-muted-foreground mb-2">
              Output Resolution
            </label>
            <select
              data-testid="imagen-output-resolution"
              value={config?.output_resolution || '1K'}
              onChange={(e) => handleChange('output_resolution', e.target.value)}
              className="w-full px-3 py-2 border border-border bg-muted text-foreground rounded-lg"
            >
              <option value="1K">1K</option>
              <option value="2K">2K</option>
              <option value="4K">4K</option>
            </select>
          </div>
        </div>

        <div className="mt-4 space-y-3">
          <label className="flex items-center">
            <input
              type="checkbox"
              data-testid="imagen-use-index-as-seed"
              checked={config?.use_index_as_seed || false}
              onChange={(e) => handleChange('use_index_as_seed', e.target.checked)}
              className="w-4 h-4 text-primary border-border rounded"
            />
            <span className="ml-2 text-sm text-muted-foreground">Use index as seed</span>
          </label>
          <label className="flex items-center">
            <input
              type="checkbox"
              data-testid="imagen-enhance-prompt"
              checked={config?.enhance_prompt || false}
              onChange={(e) => handleChange('enhance_prompt', e.target.checked)}
              className="w-4 h-4 text-primary border-border rounded"
            />
            <span className="ml-2 text-sm text-muted-foreground">Enhance prompt automatically</span>
          </label>
        </div>
      </div>

      <div className="bg-card rounded-lg border border-border p-6">
        <h4 className="font-semibold text-foreground mb-4">Safety Settings</h4>
        <div className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-muted-foreground mb-2">
              Safety Filter Level
            </label>
            <select
              data-testid="imagen-safety-filter-level"
              value={config?.safety_filter_level || 'block_few'}
              onChange={(e) => handleChange('safety_filter_level', e.target.value)}
              className="w-full px-3 py-2 border border-border bg-muted text-foreground rounded-lg"
            >
              <option value="block_none">Block None</option>
              <option value="block_few">Block Few</option>
              <option value="block_some">Block Some</option>
              <option value="block_most">Block Most</option>
            </select>
          </div>
          <div>
            <label className="block text-sm font-medium text-muted-foreground mb-2">
              Person Generation
            </label>
            <select
              data-testid="imagen-person-generation"
              value={config?.person_generation || 'allow_all'}
              onChange={(e) => handleChange('person_generation', e.target.value)}
              className="w-full px-3 py-2 border border-border bg-muted text-foreground rounded-lg"
            >
              <option value="allow_all">Allow All</option>
              <option value="allow_adult">Allow Adult Only</option>
              <option value="block_all">Block All</option>
            </select>
          </div>
        </div>
      </div>
    </div>
  )
}

// ============================================================================
// Text-to-Speech (TTS) Config Editor
// ============================================================================

interface TTSConfigEditorProps {
  config: Record<string, any> | null
  onChange: (config: Record<string, any>) => void
}

export function TTSConfigEditor({ config, onChange }: TTSConfigEditorProps) {
  const { data: options, isLoading: optionsLoading } = useSupportedOptions('tts')

  function handleChange(field: string, value: any) {
    const updatedConfig = { ...(config || {}), [field]: value }

    // Cascading: When provider changes, reset model and voice
    if (field === 'provider') {
      const newProvider = value
      const models = options?.tts?.providers?.[newProvider]?.models
      if (models) {
        const firstModel = Array.isArray(models) ? models[0] : Object.keys(models)[0]
        updatedConfig.model_id = firstModel || ''
        updatedConfig.voice_id = '' // Reset voice when model changes
      } else {
        updatedConfig.model_id = ''
        updatedConfig.voice_id = ''
      }
    }

    // Cascading: When model changes, reset voice
    if (field === 'model_id') {
      updatedConfig.voice_id = ''
    }

    onChange(updatedConfig)
  }

  const provider = config?.provider || 'elevenlabs'

  return (
    <div className="space-y-6">
      <div className="bg-card rounded-lg border border-border p-6">
        <h4 className="font-semibold text-foreground mb-4">Provider Settings</h4>
        <div className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-muted-foreground mb-2">Provider</label>
            {optionsLoading ? (
              <div className="w-full px-3 py-2 border border-border bg-muted text-muted-foreground rounded-lg">
                Loading providers...
              </div>
            ) : (
              <select
                data-testid="tts-provider"
                value={provider}
                onChange={(e) => handleChange('provider', e.target.value)}
                className="w-full px-3 py-2 border border-border bg-muted text-foreground rounded-lg"
              >
                {options?.tts?.providers &&
                  Object.entries(options.tts.providers).map(([key, info]: [string, any]) => (
                    <option key={key} value={key}>
                      {info.label || key}
                    </option>
                  ))}
              </select>
            )}
          </div>

          {/* Model - shown for all providers */}
          <div>
            <label className="block text-sm font-medium text-muted-foreground mb-2">Model</label>
            {optionsLoading ? (
              <div className="w-full px-3 py-2 border border-border bg-muted text-muted-foreground rounded-lg">
                Loading models...
              </div>
            ) : (
              <select
                data-testid="tts-model"
                value={config?.model_id || ''}
                onChange={(e) => {
                  // When model changes, update model_id and clear voice_id in one call
                  const updatedConfig = { ...(config || {}), model_id: e.target.value, voice_id: '' }
                  onChange(updatedConfig)
                }}
                className="w-full px-3 py-2 border border-border bg-muted text-foreground rounded-lg"
              >
                {(() => {
                  const models = options?.tts?.providers?.[provider]?.models
                  if (!models) {
                    return <option value="">No models available</option>
                  }

                  // Check if models is an array
                  if (Array.isArray(models)) {
                    return models.map((model: string) => (
                      <option key={model} value={model}>
                        {model}
                      </option>
                    ))
                  }

                  // Otherwise, treat it as an object
                  return Object.entries(models).map(([key, info]: [string, any]) => (
                    <option key={key} value={key}>
                      {typeof info === 'object' && info.label ? info.label : key}
                    </option>
                  ))
                })()}
              </select>
            )}
          </div>

          {/* Voice ID - shown for all providers */}
          <div>
            <label className="block text-sm font-medium text-muted-foreground mb-2">
              Voice ID
            </label>
            {optionsLoading ? (
              <div className="w-full px-3 py-2 border border-border bg-muted text-muted-foreground rounded-lg">
                Loading voices...
              </div>
            ) : (
              <select
                data-testid="tts-voice-id"
                value={config?.voice_id || ''}
                onChange={(e) => handleChange('voice_id', e.target.value)}
                className="w-full px-3 py-2 border border-border bg-muted text-foreground rounded-lg"
              >
                <option value="">Select voice...</option>
                {(() => {
                  const modelId = config?.model_id || config?.model
                  if (!modelId) return null

                  const models = options?.tts?.providers?.[provider]?.models
                  if (!models) return null

                  // Models can be an array or object
                  let modelConfig: any
                  if (Array.isArray(models)) {
                    return null // If models is just an array of strings, no voices available
                  } else {
                    modelConfig = models[modelId]
                  }

                  const voices = modelConfig?.voices
                  if (!voices || !Array.isArray(voices)) {
                    return null
                  }

                  // Voices is an array of objects with {id, name, language}
                  // Use voice.id as the value for all providers
                  return voices.map((voice: any, index: number) => (
                    <option key={`${voice.id}-${voice.name}-${index}`} value={voice.id}>
                      {voice.name}
                    </option>
                  ))
                })()}
              </select>
            )}
          </div>

          {/* API Key Environment Variable - shown for all providers */}
          <div>
            <label className="block text-sm font-medium text-muted-foreground mb-2">
              API Key Environment Variable
            </label>
            <input
              type="text"
              data-testid="tts-api-key-env"
              value={config?.api_key_env || ''}
              onChange={(e) => handleChange('api_key_env', e.target.value)}
              placeholder={provider === 'google' || provider === 'google_cloud'
                ? 'GOOGLE_API_KEY'
                : 'e.g., ELEVENLABS_API_KEY, MINIMAX_API_KEY'}
              className="w-full px-3 py-2 border border-border bg-muted text-foreground rounded-lg"
            />
          </div>

          {/* Provider-specific settings for ElevenLabs */}
          {provider === 'elevenlabs' && (
            <div className="grid grid-cols-3 gap-4">
              <div>
                <label className="block text-sm font-medium text-muted-foreground mb-2">
                  Stability (0-1)
                </label>
                <input
                  type="number"
                  step="0.05"
                  min="0"
                  max="1"
                  data-testid="tts-stability"
                  value={config?.stability || 0.5}
                  onChange={(e) => handleChange('stability', parseFloat(e.target.value))}
                  className="w-full px-3 py-2 border border-border bg-muted text-foreground rounded-lg"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-muted-foreground mb-2">
                  Similarity (0-1)
                </label>
                <input
                  type="number"
                  step="0.05"
                  min="0"
                  max="1"
                  data-testid="tts-similarity-boost"
                  value={config?.similarity_boost || 0.5}
                  onChange={(e) => handleChange('similarity_boost', parseFloat(e.target.value))}
                  className="w-full px-3 py-2 border border-border bg-muted text-foreground rounded-lg"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-muted-foreground mb-2">
                  Style (0-1)
                </label>
                <input
                  type="number"
                  step="0.05"
                  min="0"
                  max="1"
                  data-testid="tts-style"
                  value={config?.style || 0.75}
                  onChange={(e) => handleChange('style', parseFloat(e.target.value))}
                  className="w-full px-3 py-2 border border-border bg-muted text-foreground rounded-lg"
                />
              </div>
            </div>
          )}

          {/* Provider-specific settings for Google Cloud */}
          {(provider === 'google_cloud' || provider === 'google') && (
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-muted-foreground mb-2">
                  Speaking Rate (0.25-4.0)
                </label>
                <input
                  type="number"
                  step="0.05"
                  min="0.25"
                  max="4.0"
                  data-testid="tts-speaking-rate"
                  value={config?.speaking_rate || 1.0}
                  onChange={(e) => handleChange('speaking_rate', parseFloat(e.target.value))}
                  className="w-full px-3 py-2 border border-border bg-muted text-foreground rounded-lg"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-muted-foreground mb-2">
                  Pitch (-20 to 20)
                </label>
                <input
                  type="number"
                  step="1"
                  min="-20"
                  max="20"
                  data-testid="tts-pitch"
                  value={config?.pitch || 0}
                  onChange={(e) => handleChange('pitch', parseFloat(e.target.value))}
                  className="w-full px-3 py-2 border border-border bg-muted text-foreground rounded-lg"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-muted-foreground mb-2">
                  Audio Encoding
                </label>
                <select
                  data-testid="tts-audio-encoding"
                  value={config?.audio_encoding || 'LINEAR16'}
                  onChange={(e) => handleChange('audio_encoding', e.target.value)}
                  className="w-full px-3 py-2 border border-border bg-muted text-foreground rounded-lg"
                >
                  <option value="LINEAR16">LINEAR16</option>
                  <option value="MP3">MP3</option>
                  <option value="OGG_OPUS">OGG_OPUS</option>
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium text-muted-foreground mb-2">
                  GCP Project ID (optional)
                </label>
                <input
                  type="text"
                  data-testid="tts-project-id"
                  value={config?.project_id || ''}
                  onChange={(e) => handleChange('project_id', e.target.value)}
                  placeholder="e.g., my-project-id"
                  className="w-full px-3 py-2 border border-border bg-muted text-foreground rounded-lg"
                />
              </div>
            </div>
          )}

          {/* Provider-specific settings for Minimax */}
          {provider === 'minimax' && (
            <div className="grid grid-cols-3 gap-4">
              <div>
                <label className="block text-sm font-medium text-muted-foreground mb-2">Speed</label>
                <input
                  type="number"
                  step="0.1"
                  data-testid="tts-speed"
                  value={config?.speed || 1.0}
                  onChange={(e) => handleChange('speed', parseFloat(e.target.value))}
                  className="w-full px-3 py-2 border border-border bg-muted text-foreground rounded-lg"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-muted-foreground mb-2">Volume</label>
                <input
                  type="number"
                  step="0.1"
                  data-testid="tts-volume"
                  value={config?.vol || 1.0}
                  onChange={(e) => handleChange('vol', parseFloat(e.target.value))}
                  className="w-full px-3 py-2 border border-border bg-muted text-foreground rounded-lg"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-muted-foreground mb-2">Pitch</label>
                <input
                  type="number"
                  data-testid="tts-pitch-minimax"
                  value={config?.pitch || 0}
                  onChange={(e) => handleChange('pitch', parseInt(e.target.value))}
                  className="w-full px-3 py-2 border border-border bg-muted text-foreground rounded-lg"
                />
              </div>
            </div>
          )}

          <div>
            <label className="block text-sm font-medium text-muted-foreground mb-2">Language Code</label>
            <input
              type="text"
              data-testid="tts-language-code"
              value={config?.language_code || ''}
              onChange={(e) => handleChange('language_code', e.target.value)}
              placeholder="e.g., ja-JP, vi-VN, en-US"
              className="w-full px-3 py-2 border border-border bg-muted text-foreground rounded-lg"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-muted-foreground mb-2">Output Format</label>
            <select
              data-testid="tts-output-format"
              value={config?.output_format || 'mp3_44100_128'}
              onChange={(e) => handleChange('output_format', e.target.value)}
              className="w-full px-3 py-2 border border-border bg-muted text-foreground rounded-lg"
            >
              <option value="mp3_44100_128">MP3 44.1kHz 128kbps</option>
              <option value="mp3_44100_192">MP3 44.1kHz 192kbps</option>
              <option value="pcm_16000">PCM 16kHz</option>
              <option value="pcm_22050">PCM 22.05kHz</option>
            </select>
          </div>
        </div>
      </div>
    </div>
  )
}

// ============================================================================
// LLM Config Editor
// ============================================================================

interface LLMConfigEditorProps {
  config: Record<string, any> | null
  onChange: (config: Record<string, any>) => void
}

export function LLMConfigEditor({ config, onChange }: LLMConfigEditorProps) {
  const { data: options, isLoading: optionsLoading } = useSupportedOptions('llm')

  function handleChange(field: string, value: any) {
    const updatedConfig = { ...(config || {}), [field]: value }

    // Cascading: When provider changes, reset model to first available option
    if (field === 'provider') {
      const newProvider = value
      const models = options?.llm?.providers?.[newProvider]?.models
      if (models) {
        const firstModel = Array.isArray(models) ? models[0] : Object.keys(models)[0]
        updatedConfig.model = firstModel || ''
      } else {
        updatedConfig.model = ''
      }
    }

    onChange(updatedConfig)
  }

  return (
    <div className="space-y-6">
      <div className="bg-card rounded-lg border border-border p-6">
        <h4 className="font-semibold text-foreground mb-4">Provider Settings</h4>
        <div className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-muted-foreground mb-2">Provider</label>
            {optionsLoading ? (
              <div className="w-full px-3 py-2 border border-border bg-muted text-muted-foreground rounded-lg">
                Loading providers...
              </div>
            ) : (
              <select
                data-testid="llm-provider"
                value={config?.provider || 'gemini'}
                onChange={(e) => handleChange('provider', e.target.value)}
                className="w-full px-3 py-2 border border-border bg-muted text-foreground rounded-lg"
              >
                {options?.llm?.providers &&
                  Object.entries(options.llm.providers).map(([key, info]: [string, any]) => (
                    <option key={key} value={key}>
                      {info.label || key}
                    </option>
                  ))}
              </select>
            )}
          </div>

          {/* Model field - shown for all providers */}
          <div>
            <label className="block text-sm font-medium text-muted-foreground mb-2">Model</label>
            {optionsLoading ? (
              <div className="w-full px-3 py-2 border border-border bg-muted text-muted-foreground rounded-lg">
                Loading models...
              </div>
            ) : (
              <select
                data-testid="llm-model"
                value={config?.model || ''}
                onChange={(e) => handleChange('model', e.target.value)}
                className="w-full px-3 py-2 border border-border bg-muted text-foreground rounded-lg"
              >
                {(() => {
                  const models = options?.llm?.providers?.[config?.provider || 'gemini']?.models
                  if (!models) {
                    return <option value="">No models available</option>
                  }

                  // Check if models is an array
                  if (Array.isArray(models)) {
                    return models.map((model: string) => (
                      <option key={model} value={model}>
                        {model}
                      </option>
                    ))
                  }

                  // Otherwise, treat it as an object
                  return Object.entries(models).map(([key, info]: [string, any]) => (
                    <option key={key} value={key}>
                      {typeof info === 'object' && info.label ? info.label : key}
                    </option>
                  ))
                })()}
              </select>
            )}
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-muted-foreground mb-2">
                Temperature (0-2)
              </label>
              <input
                type="number"
                step="0.1"
                min="0"
                max="2"
                data-testid="llm-temperature"
                value={config?.temperature || 0.5}
                onChange={(e) => handleChange('temperature', parseFloat(e.target.value))}
                className="w-full px-3 py-2 border border-border bg-muted text-foreground rounded-lg"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-muted-foreground mb-2">Max Tokens</label>
              <input
                type="number"
                data-testid="llm-max-tokens"
                value={config?.max_tokens || 16000}
                onChange={(e) => handleChange('max_tokens', parseInt(e.target.value))}
                className="w-full px-3 py-2 border border-border bg-muted text-foreground rounded-lg"
              />
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-muted-foreground mb-2">
              Max Chars Per Chunk
            </label>
            <input
              type="number"
              data-testid="llm-max-chars-per-chunk"
              value={config?.max_chars_per_chunk || 500}
              onChange={(e) => handleChange('max_chars_per_chunk', parseInt(e.target.value))}
              className="w-full px-3 py-2 border border-border bg-muted text-foreground rounded-lg"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-muted-foreground mb-2">
              System Prompt (Optional)
            </label>
            <textarea
              data-testid="llm-system-prompt"
              value={config?.system_prompt || ''}
              onChange={(e) => handleChange('system_prompt', e.target.value)}
              rows={3}
              placeholder="e.g., You are an expert in self-improvement and mindfulness..."
              className="w-full px-3 py-2 border border-border bg-muted text-foreground rounded-lg"
            />
          </div>
        </div>
      </div>
    </div>
  )
}

// ============================================================================
// Subtitle Config Editor
// ============================================================================

interface SubtitleConfigEditorProps {
  config: Record<string, any> | null
  onChange: (config: Record<string, any>) => void
}

export function SubtitleConfigEditor({ config, onChange }: SubtitleConfigEditorProps) {
  function handleChange(field: string, value: any) {
    onChange({ ...(config || {}), [field]: value })
  }

  return (
    <div className="space-y-6">
      <div className="bg-card rounded-lg border border-border p-6">
        <h4 className="font-semibold text-foreground mb-4">Subtitle Settings</h4>
        <div className="space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-muted-foreground mb-2">
                Min Pause (seconds)
              </label>
              <input
                type="number"
                step="0.01"
                value={config?.min_pause || 0.15}
                onChange={(e) => handleChange('min_pause', parseFloat(e.target.value))}
                className="w-full px-3 py-2 border border-border bg-muted text-foreground rounded-lg"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-muted-foreground mb-2">
                Min Chunk Characters
              </label>
              <input
                type="number"
                value={config?.min_chunk_chars || 6}
                onChange={(e) => handleChange('min_chunk_chars', parseInt(e.target.value))}
                className="w-full px-3 py-2 border border-border bg-muted text-foreground rounded-lg"
              />
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-muted-foreground mb-2">
              Max Characters Per Line
            </label>
            <input
              type="number"
              value={config?.max_chars_per_line || 30}
              onChange={(e) => handleChange('max_chars_per_line', parseInt(e.target.value))}
              className="w-full px-3 py-2 border border-border bg-muted text-foreground rounded-lg"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-muted-foreground mb-2">Whisper Model</label>
            <select
              value={config?.whisper_model || 'base'}
              onChange={(e) => handleChange('whisper_model', e.target.value)}
              className="w-full px-3 py-2 border border-border bg-muted text-foreground rounded-lg"
            >
              <option value="tiny">Tiny</option>
              <option value="base">Base</option>
              <option value="small">Small</option>
              <option value="medium">Medium</option>
              <option value="large">Large</option>
            </select>
          </div>

          <div>
            <label className="block text-sm font-medium text-muted-foreground mb-2">Language</label>
            <input
              type="text"
              value={config?.language || ''}
              onChange={(e) => handleChange('language', e.target.value)}
              placeholder="e.g., ja, vi, en"
              className="w-full px-3 py-2 border border-border bg-muted text-foreground rounded-lg"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-muted-foreground mb-2">
              Voiceover Filename
            </label>
            <input
              type="text"
              value={config?.voiceover_filename || 'voiceover_emotion.md'}
              onChange={(e) => handleChange('voiceover_filename', e.target.value)}
              className="w-full px-3 py-2 border border-border bg-muted text-foreground rounded-lg"
            />
          </div>
        </div>
      </div>
    </div>
  )
}

// ============================================================================
// Pipeline Config Editor
// ============================================================================

// ============================================================================
// Video Config Editor
// ============================================================================

interface VideoConfigEditorProps {
  config: Record<string, any> | null
  onChange: (config: Record<string, any>) => void
}

export function VideoConfigEditor({ config, onChange }: VideoConfigEditorProps) {
  function handleChange(field: string, value: any) {
    onChange({ ...(config || {}), [field]: value })
  }

  return (
    <div className="space-y-6">
      <div className="bg-card rounded-lg border border-border p-6">
        <h4 className="font-semibold text-foreground mb-4">Video Settings</h4>
        <div className="space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-muted-foreground mb-2">
                FPS (Frames Per Second)
              </label>
              <input
                type="number"
                min="15"
                max="60"
                value={config?.fps || 30}
                onChange={(e) => handleChange('fps', parseInt(e.target.value))}
                className="w-full px-3 py-2 border border-border bg-muted text-foreground rounded-lg"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-muted-foreground mb-2">
                Duration Per Scene (seconds)
              </label>
              <input
                type="number"
                min="1"
                max="30"
                value={config?.duration_per_scene || 5}
                onChange={(e) => handleChange('duration_per_scene', parseInt(e.target.value))}
                className="w-full px-3 py-2 border border-border bg-muted text-foreground rounded-lg"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-muted-foreground mb-2">Transition</label>
              <select
                value={config?.transition || 'fade'}
                onChange={(e) => handleChange('transition', e.target.value)}
                className="w-full px-3 py-2 border border-border bg-muted text-foreground rounded-lg"
              >
                <option value="none">None</option>
                <option value="fade">Fade</option>
                <option value="dissolve">Dissolve</option>
                <option value="wipe">Wipe</option>
                <option value="slide">Slide</option>
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium text-muted-foreground mb-2">Resolution</label>
              <select
                value={config?.resolution || '1920x1080'}
                onChange={(e) => handleChange('resolution', e.target.value)}
                className="w-full px-3 py-2 border border-border bg-muted text-foreground rounded-lg"
              >
                <option value="1280x720">720p (1280x720)</option>
                <option value="1920x1080">1080p (1920x1080)</option>
                <option value="2560x1440">1440p (2560x1440)</option>
                <option value="3840x2160">4K (3840x2160)</option>
              </select>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-muted-foreground mb-2">
                Background Volume (0-1)
              </label>
              <input
                type="number"
                step="0.05"
                min="0"
                max="1"
                value={config?.background_volume || 0.2}
                onChange={(e) => handleChange('background_volume', parseFloat(e.target.value))}
                className="w-full px-3 py-2 border border-border bg-muted text-foreground rounded-lg"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-muted-foreground mb-2">Output Format</label>
              <select
                value={config?.format || 'mp4'}
                onChange={(e) => handleChange('format', e.target.value)}
                className="w-full px-3 py-2 border border-border bg-muted text-foreground rounded-lg"
              >
                <option value="mp4">MP4</option>
                <option value="webm">WebM</option>
                <option value="mov">MOV</option>
              </select>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}

// ============================================================================
// Pipeline Config Editor
// ============================================================================

interface PipelineConfigEditorProps {
  config: Record<string, any> | null
  onChange: (config: Record<string, any>) => void
}

export function PipelineConfigEditor({ config, onChange }: PipelineConfigEditorProps) {
  const availableSteps = [
    { value: 'scenes', label: 'Generate Scenes' },
    { value: 'voiceover', label: 'Generate Voiceover' },
    { value: 'audio', label: 'Generate Audio' },
    { value: 'images', label: 'Generate Images' },
    { value: 'scenes_vi', label: 'Translate Scenes (Vietnamese)' },
    { value: 'caption', label: 'Generate Captions' },
    { value: 'caption_translate', label: 'Translate Captions' },
    { value: 'public', label: 'Publish' },
  ]

  const allSteps = config?.all_steps || []

  function toggleStep(step: string) {
    const newSteps = allSteps.includes(step)
      ? allSteps.filter((s: string) => s !== step)
      : [...allSteps, step]

    onChange({ ...(config || {}), all_steps: newSteps })
  }

  function moveStep(index: number, direction: 'up' | 'down') {
    const newSteps = [...allSteps]
    const newIndex = direction === 'up' ? index - 1 : index + 1

    if (newIndex < 0 || newIndex >= newSteps.length) return

    ;[newSteps[index], newSteps[newIndex]] = [newSteps[newIndex], newSteps[index]]
    onChange({ ...(config || {}), all_steps: newSteps })
  }

  return (
    <div className="space-y-6">
      <div className="bg-card rounded-lg border border-border p-6">
        <h4 className="font-semibold text-foreground mb-4">Pipeline Steps</h4>
        <p className="text-sm text-muted-foreground mb-4">
          Select and order the steps to run in the video generation pipeline
        </p>

        {/* Selected Steps (Ordered) */}
        <div className="space-y-2 mb-6">
          {allSteps.map((step: string, index: number) => {
            const stepInfo = availableSteps.find((s) => s.value === step)
            return (
              <div
                key={step}
                className="flex items-center gap-3 bg-primary/10 border border-primary/30 rounded-lg p-3"
              >
                <span className="font-mono text-sm text-primary">{index + 1}</span>
                <span className="flex-1 text-sm font-medium">{stepInfo?.label || step}</span>
                <div className="flex gap-1">
                  <button
                    type="button"
                    onClick={() => moveStep(index, 'up')}
                    disabled={index === 0}
                    className="px-2 py-1 text-muted-foreground hover:text-foreground disabled:opacity-30"
                    title="Move up"
                  >
                    ↑
                  </button>
                  <button
                    type="button"
                    onClick={() => moveStep(index, 'down')}
                    disabled={index === allSteps.length - 1}
                    className="px-2 py-1 text-muted-foreground hover:text-foreground disabled:opacity-30"
                    title="Move down"
                  >
                    ↓
                  </button>
                  <button
                    type="button"
                    onClick={() => toggleStep(step)}
                    className="px-2 py-1 text-primary hover:text-primary-dark"
                    title="Remove"
                  >
                    ✕
                  </button>
                </div>
              </div>
            )
          })}
        </div>

        {/* Available Steps */}
        <div className="border-t pt-4">
          <p className="text-sm font-medium text-muted-foreground mb-3">Available Steps:</p>
          <div className="flex flex-wrap gap-2">
            {availableSteps
              .filter((step) => !allSteps.includes(step.value))
              .map((step) => (
                <button
                  type="button"
                  key={step.value}
                  onClick={() => toggleStep(step.value)}
                  className="px-3 py-1 text-sm bg-muted text-muted-foreground rounded-lg hover:bg-border"
                >
                  + {step.label}
                </button>
              ))}
          </div>
        </div>
      </div>
    </div>
  )
}
