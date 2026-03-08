'use client'

import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import { useAuth } from '@/contexts/AuthContext'
import { createChannel, ChannelCreate } from '@/lib/admin-api'
import { useChannelDefaults } from '@/hooks'
import {
  ImagenConfigEditor,
  TTSConfigEditor,
  LLMConfigEditor,
  SubtitleConfigEditor,
  PipelineConfigEditor,
} from '@/components/admin/ConfigEditors'
import CharacterEditor from '@/components/admin/CharacterEditor'
import VisualStyleEditor from '@/components/admin/VisualStyleEditor'

type TabType = 'basic' | 'characters' | 'visual' | 'imagen' | 'tts' | 'llm' | 'subtitle' | 'video' | 'pipeline'

// Helper to normalize config from nested format (legacy) to flat format (new)
function normalizeConfig<T extends Record<string, any>>(config: T | null): T | null {
  if (!config) return null;

  // If config has nested provider-specific fields (e.g., gemini sub-object), flatten them
  if (config.provider === "gemini" && config.gemini && typeof config.gemini === "object") {
    const { gemini, ...rest } = config;
    return {
      ...rest,
      ...gemini,
    } as T;
  }

  // If config is already flat, return as-is
  return config;
}

export default function NewChannelPage() {
  const router = useRouter()
  const { token } = useAuth()
  const [creating, setCreating] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [activeTab, setActiveTab] = useState<TabType>('basic')

  // Fetch system defaults for channel creation
  const {
    data: defaults,
    isLoading: defaultsLoading,
    error: defaultsError,
    refetch: refetchDefaults,
  } = useChannelDefaults()

  const [formData, setFormData] = useState<ChannelCreate>({
    name: '',
    name_en: '',
    description: '',
    language: 'en',
    target_audience: '',
    content_type: '',
    is_active: true,
    characters: {},
    visual_style: null,
    default_character_key: null,
  })

  // Pre-fill config fields with system defaults when loaded
  useEffect(() => {
    if (defaults) {
      setFormData((prev) => ({
        ...prev,
        config_imagen: normalizeConfig(defaults.config_imagen ?? null) || null,
        config_tts: defaults.config_tts ?? null,
        config_llm: defaults.config_llm ?? null,
        config_video: defaults.config_video ?? null,
        config_subtitle: defaults.config_subtitle ?? null,
        config_pipeline: defaults.config_pipeline ?? null,
      }))
    }
  }, [defaults])

  function handleInputChange(field: keyof ChannelCreate, value: any) {
    setFormData((prev) => ({ ...prev, [field]: value }))
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    if (!token) return

    try {
      setCreating(true)
      setError(null)
      const newChannel = await createChannel(formData, token)
      router.push(`/admin/channels/${newChannel.id}`)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to create channel')
      setCreating(false)
    }
  }

  const tabs = [
    { id: 'basic' as TabType, label: 'Basic Info', icon: '📝' },
    { id: 'characters' as TabType, label: 'Characters', icon: '👥' },
    { id: 'visual' as TabType, label: 'Visual Style', icon: '🎨' },
    { id: 'imagen' as TabType, label: 'Image Gen', icon: '🖼️' },
    { id: 'tts' as TabType, label: 'TTS', icon: '🔊' },
    { id: 'llm' as TabType, label: 'LLM', icon: '🤖' },
    { id: 'subtitle' as TabType, label: 'Subtitle', icon: '💬' },
    { id: 'video' as TabType, label: 'Video', icon: '🎬' },
    { id: 'pipeline' as TabType, label: 'Pipeline', icon: '⚙️' },
  ]

  // Loading state
  if (defaultsLoading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="text-center">
          <div data-testid="loading-spinner" className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary mx-auto mb-4"></div>
          <p className="text-muted-foreground">Loading channel defaults...</p>
        </div>
      </div>
    )
  }

  // Error state with retry
  if (defaultsError) {
    return (
      <div className="max-w-2xl mx-auto mt-12">
        <div className="bg-primary/10 border border-primary/30 rounded-lg p-6">
          <h3 className="text-lg font-semibold text-primary mb-2">
            Failed to Load Configuration Defaults
          </h3>
          <p className="text-muted-foreground mb-4">
            {defaultsError instanceof Error
              ? defaultsError.message
              : 'Unable to fetch system defaults. Please try again.'}
          </p>
          <div className="flex gap-3">
            <button
              onClick={() => refetchDefaults()}
              className="px-4 py-2 gradient-primary-btn rounded-lg"
            >
              Retry
            </button>
            <button
              onClick={() => router.push('/admin/channels')}
              className="px-4 py-2 bg-transparent border border-border text-muted-foreground rounded-lg hover:bg-muted"
            >
              Go Back
            </button>
          </div>
        </div>
      </div>
    )
  }

  return (
    <div>
      {/* Header */}
      <div className="mb-6">
        <button
          onClick={() => router.push('/admin/channels')}
          className="text-sm text-muted-foreground hover:text-muted-foreground mb-2"
        >
          ← Back to Channels
        </button>
        <h1 className="text-2xl font-bold text-foreground">Create New Channel</h1>
        <p className="mt-1 text-muted-foreground">
          Configure channel settings with inherited system defaults
        </p>
      </div>

      {/* Error Message */}
      {error && (
        <div data-testid="error-message" role="alert" className="mb-6 bg-primary/10 border border-primary/30 rounded-lg p-4">
          <p className="text-primary">{error}</p>
        </div>
      )}

      {/* Success message if defaults loaded */}
      {defaults && (
        <div className="mb-6 bg-emerald-600/10 border border-emerald-600/30 rounded-lg p-4">
          <p className="text-emerald-400 text-sm">
            ✓ System defaults loaded successfully. All configuration fields are pre-filled.
          </p>
        </div>
      )}

      {/* Tabs */}
      <div className="border-b border-border mb-6 overflow-x-auto">
        <nav className="flex gap-2 min-w-max">
          {tabs.map((tab) => (
            <button
              key={tab.id}
              data-testid={`tab-${tab.id}`}
              onClick={() => setActiveTab(tab.id)}
              className={`flex items-center gap-2 px-4 py-3 border-b-2 font-medium text-sm whitespace-nowrap transition-colors ${
                activeTab === tab.id
                  ? 'border-primary text-foreground'
                  : 'border-transparent text-muted-foreground hover:text-muted-foreground hover:border-border'
              }`}
            >
              <span>{tab.icon}</span>
              <span>{tab.label}</span>
            </button>
          ))}
        </nav>
      </div>

      {/* Form */}
      <form onSubmit={handleSubmit}>
        {/* Basic Information Tab */}
        {activeTab === 'basic' && (
          <div className="gradient-card p-6 space-y-6">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {/* Name */}
              <div>
                <label className="block text-sm font-medium text-muted-foreground mb-2">
                  Channel Name *
                </label>
                <input
                  type="text"
                  name="name"
                  data-testid="channel-name"
                  value={formData.name}
                  onChange={(e) => handleInputChange('name', e.target.value)}
                  required
                  placeholder="e.g., JTalk - Hoc Tieng Nhat"
                  className="w-full px-3 py-2 bg-muted border border-border text-foreground placeholder:text-muted-foreground rounded-lg focus:ring-2 focus:ring-ring/30 focus:border-primary"
                />
              </div>

              {/* English Name */}
              <div>
                <label className="block text-sm font-medium text-muted-foreground mb-2">
                  English Name
                </label>
                <input
                  type="text"
                  data-testid="channel-name-en"
                  value={formData.name_en || ''}
                  onChange={(e) => handleInputChange('name_en', e.target.value)}
                  placeholder="e.g., JTalk - Learn Japanese"
                  className="w-full px-3 py-2 bg-muted border border-border text-foreground placeholder:text-muted-foreground rounded-lg focus:ring-2 focus:ring-ring/30 focus:border-primary"
                />
              </div>

              {/* Language */}
              <div>
                <label className="block text-sm font-medium text-muted-foreground mb-2">
                  Primary Language *
                </label>
                <select
                  name="language"
                  data-testid="channel-language"
                  value={formData.language}
                  onChange={(e) => handleInputChange('language', e.target.value)}
                  required
                  className="w-full px-3 py-2 bg-muted border border-border text-foreground rounded-lg focus:ring-2 focus:ring-ring/30 focus:border-primary"
                >
                  <option value="en">English</option>
                  <option value="ja">Japanese</option>
                  <option value="vi">Vietnamese</option>
                  <option value="ko">Korean</option>
                  <option value="zh">Chinese</option>
                </select>
              </div>

              {/* Content Type */}
              <div>
                <label className="block text-sm font-medium text-muted-foreground mb-2">
                  Content Type
                </label>
                <input
                  type="text"
                  data-testid="channel-content-type"
                  value={formData.content_type || ''}
                  onChange={(e) => handleInputChange('content_type', e.target.value)}
                  placeholder="e.g., educational, storytelling"
                  className="w-full px-3 py-2 bg-muted border border-border text-foreground placeholder:text-muted-foreground rounded-lg focus:ring-2 focus:ring-ring/30 focus:border-primary"
                />
              </div>

              {/* Target Audience */}
              <div className="md:col-span-2">
                <label className="block text-sm font-medium text-muted-foreground mb-2">
                  Target Audience
                </label>
                <input
                  type="text"
                  data-testid="channel-target-audience"
                  value={formData.target_audience || ''}
                  onChange={(e) => handleInputChange('target_audience', e.target.value)}
                  placeholder="e.g., Vietnamese people learning Japanese (N5-N3)"
                  className="w-full px-3 py-2 bg-muted border border-border text-foreground placeholder:text-muted-foreground rounded-lg focus:ring-2 focus:ring-ring/30 focus:border-primary"
                />
              </div>

              {/* Description */}
              <div className="md:col-span-2">
                <label className="block text-sm font-medium text-muted-foreground mb-2">
                  Description
                </label>
                <textarea
                  name="description"
                  data-testid="channel-description"
                  value={formData.description || ''}
                  onChange={(e) => handleInputChange('description', e.target.value)}
                  rows={3}
                  placeholder="Describe the purpose and content of this channel..."
                  className="w-full px-3 py-2 bg-muted border border-border text-foreground placeholder:text-muted-foreground rounded-lg focus:ring-2 focus:ring-ring/30 focus:border-primary"
                />
              </div>

              {/* Status */}
              <div className="md:col-span-2">
                <label className="flex items-center cursor-pointer">
                  <input
                    type="checkbox"
                    checked={formData.is_active}
                    onChange={(e) => handleInputChange('is_active', e.target.checked)}
                    className="w-4 h-4 text-primary border-border rounded focus:ring-ring"
                  />
                  <span className="ml-2 text-sm font-medium text-muted-foreground">
                    Channel is active
                  </span>
                </label>
              </div>
            </div>
          </div>
        )}

        {/* Characters Tab */}
        {activeTab === 'characters' && (
          <CharacterEditor
            characters={formData.characters ?? null}
            onChange={(characters) => handleInputChange('characters', characters)}
          />
        )}

        {/* Visual Style Tab */}
        {activeTab === 'visual' && (
          <VisualStyleEditor
            visualStyle={formData.visual_style || null}
            onChange={(visualStyle) => handleInputChange('visual_style', visualStyle)}
          />
        )}

        {/* Image Generation Config Tab */}
        {activeTab === 'imagen' && (
          <ImagenConfigEditor
            config={formData.config_imagen || null}
            onChange={(config) => handleInputChange('config_imagen', config)}
          />
        )}

        {/* TTS Config Tab */}
        {activeTab === 'tts' && (
          <TTSConfigEditor
            config={formData.config_tts || null}
            onChange={(config) => handleInputChange('config_tts', config)}
          />
        )}

        {/* LLM Config Tab */}
        {activeTab === 'llm' && (
          <LLMConfigEditor
            config={formData.config_llm || null}
            onChange={(config) => handleInputChange('config_llm', config)}
          />
        )}

        {/* Subtitle Config Tab */}
        {activeTab === 'subtitle' && (
          <SubtitleConfigEditor
            config={formData.config_subtitle || null}
            onChange={(config) => handleInputChange('config_subtitle', config)}
          />
        )}

        {/* Video Config Tab */}
        {activeTab === 'video' && (
          <div className="gradient-card p-6 space-y-6">
            <h3 className="text-lg font-semibold text-foreground">Video Settings</h3>
            <div className="grid grid-cols-2 gap-6">
              <div>
                <label className="block text-sm font-medium text-muted-foreground mb-2">Resolution</label>
                <select
                  value={formData.config_video?.resolution || '1920x1080'}
                  onChange={(e) => handleInputChange('config_video', { ...formData.config_video, resolution: e.target.value })}
                  className="w-full px-3 py-2 bg-muted border border-border text-foreground rounded-lg focus:ring-2 focus:ring-ring/30 focus:border-primary"
                >
                  <option value="1280x720">1280x720 (720p)</option>
                  <option value="1920x1080">1920x1080 (1080p)</option>
                  <option value="3840x2160">3840x2160 (4K)</option>
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium text-muted-foreground mb-2">Frame Rate (FPS)</label>
                <select
                  value={formData.config_video?.fps || 30}
                  onChange={(e) => handleInputChange('config_video', { ...formData.config_video, fps: parseInt(e.target.value) })}
                  className="w-full px-3 py-2 bg-muted border border-border text-foreground rounded-lg focus:ring-2 focus:ring-ring/30 focus:border-primary"
                >
                  <option value={24}>24 FPS</option>
                  <option value={30}>30 FPS</option>
                  <option value={60}>60 FPS</option>
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium text-muted-foreground mb-2">Codec</label>
                <select
                  value={formData.config_video?.codec || 'h264'}
                  onChange={(e) => handleInputChange('config_video', { ...formData.config_video, codec: e.target.value })}
                  className="w-full px-3 py-2 bg-muted border border-border text-foreground rounded-lg focus:ring-2 focus:ring-ring/30 focus:border-primary"
                >
                  <option value="h264">H.264</option>
                  <option value="h265">H.265</option>
                  <option value="vp9">VP9</option>
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium text-muted-foreground mb-2">Bitrate</label>
                <input
                  type="text"
                  value={formData.config_video?.bitrate || '5000k'}
                  onChange={(e) => handleInputChange('config_video', { ...formData.config_video, bitrate: e.target.value })}
                  placeholder="e.g., 5000k"
                  className="w-full px-3 py-2 bg-muted border border-border text-foreground placeholder:text-muted-foreground rounded-lg focus:ring-2 focus:ring-ring/30 focus:border-primary"
                />
              </div>
            </div>
          </div>
        )}

        {/* Pipeline Config Tab */}
        {activeTab === 'pipeline' && (
          <PipelineConfigEditor
            config={formData.config_pipeline || null}
            onChange={(config) => handleInputChange('config_pipeline', config)}
          />
        )}

        {/* Form Actions */}
        <div className="mt-6 flex items-center justify-between">
          <button
            type="button"
            onClick={() => router.push('/admin/channels')}
            disabled={creating || defaultsLoading}
            className="px-4 py-2 bg-transparent border border-border text-muted-foreground rounded-lg hover:bg-muted disabled:opacity-50"
          >
            Cancel
          </button>
          <div className="flex gap-3">
            <button
              type="button"
              onClick={() => {
                if (confirm('Reset all fields to system defaults?')) {
                  refetchDefaults()
                }
              }}
              disabled={creating || defaultsLoading}
              className="px-4 py-2 bg-transparent border border-border text-muted-foreground rounded-lg hover:bg-muted disabled:opacity-50"
            >
              Reset to Defaults
            </button>
            <button
              type="submit"
              data-testid="submit-channel"
              disabled={creating || defaultsLoading}
              className="px-6 py-2 gradient-primary-btn rounded-lg disabled:opacity-50 disabled:cursor-not-allowed font-medium"
            >
              {creating ? 'Creating...' : 'Create Channel'}
            </button>
          </div>
        </div>
      </form>
    </div>
  )
}
